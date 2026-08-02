#!/usr/bin/env python3
"""賃金構造基本統計調査の Excel から、サイトが使う JSON を組み立てる。

e-Stat の統計表は「閲覧用 Excel」しか配布されていない（CSV も API も、
この表については提供がない）。人が読む前提のレイアウトなので、
表頭分割・性別ブロック・階級行を手で剥がすしかない。

年1回、3月中旬に翌年版が公開される。そのときは ESTAT_FILES の
statInfId を差し替えて再実行する。それ以外に更新の必要はない。

  python3 scripts/estat/build-data.py

出力:
  src/data/distribution.json  全国の所定内給与額の分布（パーセンタイル計算用）
  src/data/prefecture.json    都道府県 × 職種 × 性別の平均値
"""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[2]
XLSX_DIR = Path(__file__).resolve().parent
OUT_DIR = ROOT / "src" / "data"

SURVEY_YEAR = 2024
SURVEY_NAME = "令和6年賃金構造基本統計調査"
PUBLISHED = "2025-03-17"

# 都道府県別第3表は4分割で配布されている。
PREF_FILES = [
    "pref_000040247952.xlsx",
    "pref_000040247953.xlsx",
    "pref_000040247954.xlsx",
    "pref_000040247955.xlsx",
]
# （職種）第19表①。所定内給与額階級別の労働者数と分位数が入っている唯一の表。
DIST_FILE = "000040247873.xlsx"

# e-Stat の職種名は表記ゆれがないので、そのまま照合キーにできる。
# label は利用者に見せる名前で、e-Stat の正式名称とは別に持つ。
OCCUPATIONS = [
    {
        "key": "software-developer",
        "estat": "ソフトウェア作成者",
        "label": "ソフトウェア作成者（プログラマー・SE）",
    },
    {
        "key": "system-consultant",
        "estat": "システムコンサルタント・設計者",
        "label": "システムコンサルタント・設計者",
    },
    {
        "key": "it-engineer-other",
        "estat": "その他の情報処理・通信技術者",
        "label": "その他の情報処理・通信技術者",
    },
    {
        "key": "electrical-engineer",
        "estat": "電気・電子・電気通信技術者（通信ネットワーク技術者を除く）",
        "label": "電気・電子・電気通信技術者",
    },
    {"key": "mechanical-engineer", "estat": "機械技術者", "label": "機械技術者"},
    {
        "key": "automotive-engineer",
        "estat": "輸送用機器技術者",
        "label": "輸送用機器技術者（自動車・航空機など）",
    },
    {"key": "architect", "estat": "建築技術者", "label": "建築技術者"},
    {"key": "civil-engineer", "estat": "土木技術者", "label": "土木技術者"},
]


def norm(value: object) -> str:
    """セルの文字列を照合用に正規化する。

    e-Stat のセルは全角スペース・改行・NBSP が混ざっている。
    職種名そのものは全角カンマを含む（「理学療法士，作業療法士」）ので、
    全角→半角の変換はかけない。空白だけ落とす。
    """
    if value is None:
        return ""
    return re.sub(r"[\s　 ]+", "", str(value))


def num(value: object) -> float | None:
    """統計値を数値にする。'-'（該当なし）と 'x'（秘匿）は欠測として扱う。"""
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    text = str(value).strip()
    if text in ("", "-", "‐", "－", "x", "X", "…", "***"):
        return None
    text = unicodedata.normalize("NFKC", text).replace(",", "")
    try:
        return float(text)
    except ValueError:
        return None


# ---------------------------------------------------------------- 都道府県別第3表

# 1都道府県あたりの列構成。第3表はこの8列が都道府県の数だけ横に並ぶ。
PREF_COLUMNS = [
    "age",  # 年齢（歳）
    "tenure",  # 勤続年数（年）
    "scheduledHours",  # 所定内実労働時間数（時間）
    "overtimeHours",  # 超過実労働時間数（時間）
    "cashMonthly",  # きまって支給する現金給与額（千円）
    "scheduledMonthly",  # 所定内給与額（千円）
    "annualBonus",  # 年間賞与その他特別給与額（千円）
    "workers",  # 労働者数（十人）
]

SEX_BLOCK = {"男女計": "total", "男": "male", "女": "female"}


def parse_prefecture_sheet(ws) -> dict:
    """1シート（都道府県2〜3件分）から {職種: {性別: {都道府県: {...}}}} を返す。"""
    rows = [list(r) for r in ws.iter_rows(values_only=True)]

    # 行5に都道府県名が8列おきに入る。「０１北海道」のように番号が前置される。
    pref_at: dict[int, str] = {}
    for col, cell in enumerate(rows[5]):
        if col < 3:
            continue  # 左端は「区分」の見出しで、都道府県ではない。
        name = norm(cell)
        if not name:
            continue
        name = re.sub(r"^[0-9０-９]+", "", name)
        if name:
            pref_at[col] = name

    # 職種行は性別ブロックの先頭でだけ「　男女計管理的職業従事者」のように
    # 性別と連結される。そこを境に、以降の行の性別が決まる。
    result: dict[str, dict[str, dict[str, dict]]] = {}
    current_sex: str | None = None

    for row in rows:
        label = norm(row[1])
        if not label:
            continue

        for jp, key in SEX_BLOCK.items():
            if label.startswith(jp):
                current_sex = key
                label = label[len(jp) :]
                break

        if current_sex is None or not label:
            continue

        occ = next((o for o in OCCUPATIONS if norm(o["estat"]) == label), None)
        if occ is None:
            continue

        for col, pref in pref_at.items():
            values = {
                name: num(row[col + i] if col + i < len(row) else None)
                for i, name in enumerate(PREF_COLUMNS)
            }
            if values["scheduledMonthly"] is None:
                continue  # 標本が足りず秘匿・欠測の県。持たない。
            # 労働者数は「十人」単位で公表されている。人に直す。
            if values["workers"] is not None:
                values["workers"] = round(values["workers"] * 10)
            result.setdefault(occ["key"], {}).setdefault(current_sex, {})[pref] = values

    return result


def build_prefecture() -> dict:
    merged: dict[str, dict[str, dict[str, dict]]] = {}
    for filename in PREF_FILES:
        path = XLSX_DIR / filename
        wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
        for sheet in wb.sheetnames:
            part = parse_prefecture_sheet(wb[sheet])
            for occ_key, by_sex in part.items():
                for sex, by_pref in by_sex.items():
                    merged.setdefault(occ_key, {}).setdefault(sex, {}).update(by_pref)
        wb.close()

    return {
        "meta": {
            "year": SURVEY_YEAR,
            "survey": SURVEY_NAME,
            "table": "都道府県別第3表 都道府県、職種（特掲）、性別",
            "published": PUBLISHED,
            "units": {
                "cashMonthly": "千円/月",
                "scheduledMonthly": "千円/月",
                "annualBonus": "千円/年",
                "workers": "人",
            },
        },
        "occupations": [
            {**occ, "data": merged.get(occ["key"], {})}
            for occ in OCCUPATIONS
            if occ["key"] in merged
        ],
    }


# ------------------------------------------------------------- （職種）第19表①

BIN_RE = re.compile(r"^(?:（千円）)?([\d.]*)～([\d.]+)?$")
QUANTILE_ROWS = {
    "第1・十分位数": "p10",
    "第1・四分位数": "p25",
    "中位数": "p50",
    "第3・四分位数": "p75",
    "第9・十分位数": "p90",
}
# 第19表は同じ階級表を企業規模ごとに縦へ4回繰り返す。使うのは先頭の合計だけで、
# 「1,000人以上」以降に入ったらそこで読み終わる。
SECTION_START = "企業規模計"
SECTION_END = re.compile(r"^[\d,]+人(以上)?$|^[\d,]+～[\d,]+人$")


def parse_distribution_sheet(ws, sex: str, out: dict) -> list[tuple[float | None, float | None]]:
    """職種×所定内給与額階級の労働者数と、公表されている分位数を抜く。"""
    rows = [list(r) for r in ws.iter_rows(values_only=True)]

    # 表頭分割ブロックごとに、職種名の行（分割行+3）から列位置を引く。
    occ_at: dict[int, str] = {}
    for i, row in enumerate(rows):
        if norm(row[2]) != "表頭分割":
            continue
        for col, cell in enumerate(rows[i + 3]):
            name = norm(cell)
            if name and not name.startswith("単位"):
                occ_at[col] = name

    bins: list[tuple[float | None, float | None]] = []
    counts: dict[str, list[float]] = {}
    quantiles: dict[str, dict[str, float]] = {}
    totals: dict[str, float] = {}
    in_section = False

    for row in rows:
        label = norm(row[1])
        if not label:
            continue

        if label.startswith(SECTION_START):
            in_section = True
            for col, name in occ_at.items():
                value = num(row[col])
                if value is not None:
                    totals[name] = value * 10  # 十人単位
            continue

        if not in_section:
            continue
        if SECTION_END.match(label):
            break  # 企業規模別のセクションに入った。ここで終わり。

        matched = BIN_RE.match(label)
        if matched:
            # 最下位階級は「（千円）～99.9」で、下限が示されない。
            lower = float(matched.group(1)) if matched.group(1) else None
            upper = float(matched.group(2)) if matched.group(2) else None
            index = len(bins)
            bins.append((lower, upper))
            for col, name in occ_at.items():
                series = counts.setdefault(name, [])
                while len(series) < index:
                    series.append(0.0)
                value = num(row[col])
                series.append((value or 0.0) * 10)
            continue

        for jp, key in QUANTILE_ROWS.items():
            if label.startswith(jp):
                for col, name in occ_at.items():
                    value = num(row[col])
                    if value is not None:
                        quantiles.setdefault(name, {})[key] = value
                break

    for occ in OCCUPATIONS:
        name = norm(occ["estat"])
        if name not in counts:
            continue
        out.setdefault(occ["key"], {})[sex] = {
            "workers": round(totals.get(name, 0.0)),
            "counts": [round(c) for c in counts[name]],
            "quantiles": quantiles.get(name, {}),
        }

    return bins


def build_distribution() -> dict:
    wb = openpyxl.load_workbook(XLSX_DIR / DIST_FILE, read_only=True, data_only=True)
    out: dict[str, dict] = {}
    bins: list[tuple[float, float | None]] = []
    for sheet, sex in (("男", "male"), ("女", "female")):
        bins = parse_distribution_sheet(wb[sheet], sex, out) or bins
    wb.close()

    return {
        "meta": {
            "year": SURVEY_YEAR,
            "survey": SURVEY_NAME,
            "table": "（職種）第19表 職種（特掲）、性、所定内給与額階級別",
            "published": PUBLISHED,
            "unit": "所定内給与額（千円/月）",
            "note": "所定内給与額は、残業代と賞与を含まない月額の税込支給額。",
        },
        # 最上位の階級は上限なし（1200.0～）なので upper が null になる。
        "bins": [{"lower": lo, "upper": up} for lo, up in bins],
        "occupations": [
            {**occ, "sex": out[occ["key"]]} for occ in OCCUPATIONS if occ["key"] in out
        ],
    }


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    distribution = build_distribution()
    prefecture = build_prefecture()

    for name, payload in (
        ("distribution.json", distribution),
        ("prefecture.json", prefecture),
    ):
        path = OUT_DIR / name
        path.write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n"
        )
        print(f"{name}: {path.stat().st_size:,} bytes")

    print(f"\n階級数: {len(distribution['bins'])}")
    for occ in distribution["occupations"]:
        pref_count = next(
            (
                len(o["data"].get("total", {}))
                for o in prefecture["occupations"]
                if o["key"] == occ["key"]
            ),
            0,
        )
        female = occ["sex"].get("female", {})
        median = female.get("quantiles", {}).get("p50")
        print(
            f"  {occ['label'][:22]:24} 女性中位 {median or '-':>7} 千円"
            f"  都道府県 {pref_count:2}件"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
