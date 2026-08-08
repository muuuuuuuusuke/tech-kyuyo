"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DistributionChart } from "@/components/DistributionChart";
import {
  META,
  OCCUPATIONS,
  PREFECTURES,
  SEX_LABEL,
  annualIncome,
  getDistribution,
  getPrefectureStat,
  man,
  manYear,
  rankOf,
  rankPrefectures,
  wageAtPercentile,
  type Sex,
} from "@/lib/wage";

const PRESETS = [220, 250, 280, 320, 380];

function Choice({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`border px-4 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        active
          ? "border-ink bg-ink text-paper"
          : "border-line bg-paper-raised text-ink-soft hover:border-ink-faint hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

export default function Home() {
  const [occKey, setOccKey] = useState("software-developer");
  const [sex, setSex] = useState<Sex>("male");
  const [pref, setPref] = useState("東京");
  /** 単位は千円。入力欄は万円で受けるので、内部で10倍して持つ。 */
  const [monthly, setMonthly] = useState(280);

  const occ = OCCUPATIONS.find((o) => o.key === occKey)!;
  const dist = getDistribution(occKey, sex);
  const national = getPrefectureStat(occKey, sex, "全国");
  const local = getPrefectureStat(occKey, sex, pref);

  const rank = useMemo(
    () => (dist ? rankOf(dist, monthly) : undefined),
    [dist, monthly],
  );

  const prefRank = useMemo(() => {
    const ranked = rankPrefectures(occKey, sex);
    const found = ranked.find((r) => r.pref === pref);
    return found ? { ...found, count: ranked.length } : undefined;
  }, [occKey, sex, pref]);

  const median = dist?.quantiles.p50;

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:py-14">
      {/*
        キービジュアル。技術職。医療・介護側(kyuyo-rank)と揃えて、こちらも手だけにする。
        顔の写った写真は推薦と読まれうるので使わない。
        写真は Pexels（商用可・クレジット不要／出典は PEXELS_CREDITS.md）。
      */}
      <div className="-mx-5 -mt-10 mb-10 sm:-mt-14">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/kv.jpg"
          alt=""
          width={1600}
          height={600}
          className="h-[180px] w-full object-cover sm:h-[240px]"
        />
      </div>
      <p className="label">厚生労働省 {META.survey}</p>
      <h1 className="display mt-3 text-[clamp(1.9rem,6vw,3rem)]">
        その給料は、同じ職種の
        <br />
        なかで何番目か
      </h1>
      <p className="mt-5 max-w-xl text-[0.8125rem] leading-7 text-ink-soft">
        ソフトウェア作成者・システムコンサルタント・機械・電気電子・建築土木など
        技術職の給与相場を、「平均◯◯万円」ではなく実際の分布で見ます。
        平均は一部の高い人に引っ張られるため、
        <strong className="font-bold text-ink">
          自分がどのあたりにいるかは平均では分かりません
        </strong>
        。
      </p>

      {/* 入力。到着した人が最初に触るものが計算フォームであるべき。 */}
      <section className="mt-9 border border-line bg-paper-raised px-5 py-7 sm:px-8">
        <div className="space-y-6">
          <div>
            <label htmlFor="occupation" className="mb-2 block text-sm">
              職種
            </label>
            <select
              id="occupation"
              value={occKey}
              onChange={(e) => setOccKey(e.target.value)}
              className="w-full border border-line bg-paper-raised px-3 py-2.5 text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {OCCUPATIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-sm">性別</span>
              <div className="grid grid-cols-2 gap-px bg-line">
                {(["female", "male"] as Sex[]).map((s) => (
                  <Choice key={s} active={sex === s} onClick={() => setSex(s)}>
                    {SEX_LABEL[s]}
                  </Choice>
                ))}
              </div>
              <p className="mt-2 text-xs leading-5 text-ink-faint">
                統計が男女別にしか公表されていないため、選択が必要です。
              </p>
            </div>

            <div>
              <label htmlFor="prefecture" className="mb-2 block text-sm">
                都道府県
              </label>
              <select
                id="prefecture"
                value={pref}
                onChange={(e) => setPref(e.target.value)}
                className="w-full border border-line bg-paper-raised px-3 py-2.5 text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {PREFECTURES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="monthly" className="mb-2 block text-sm">
              月給（残業代と賞与を除いた、税込の額）
            </label>
            <div className="flex items-stretch border border-line bg-paper-raised">
              <input
                id="monthly"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={monthly === 0 ? "" : monthly / 10}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/[^0-9.]/g, "");
                  const parsed = Number(cleaned);
                  setMonthly(
                    cleaned === "" || Number.isNaN(parsed)
                      ? 0
                      : Math.min(Math.round(parsed * 10), 20_000),
                  );
                }}
                className="w-full bg-transparent px-3 py-2.5 text-right text-lg tabular-nums focus:outline-none"
              />
              <span className="flex items-center border-l border-line px-3 text-xs text-ink-faint">
                万円
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESETS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setMonthly(v)}
                  className={`border px-2.5 py-1 text-xs transition-colors ${
                    monthly === v
                      ? "border-ink text-ink"
                      : "border-line text-ink-faint hover:border-ink-faint hover:text-ink-soft"
                  }`}
                >
                  {v / 10}万
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-5 text-ink-faint">
              統計の「所定内給与額」に合わせています。基本給に、役職手当・
              資格手当・通勤手当などの毎月決まって出る手当を足した額です。
              残業代と賞与は含めません。
            </p>
          </div>
        </div>
      </section>

      {/* 結果 */}
      {dist && rank && monthly > 0 && (
        <section className="mt-10">
          <p className="label">
            全国の{occ.label}（{SEX_LABEL[sex]}）の中での位置
          </p>
          <p className="figure mt-3 text-[clamp(3.5rem,15vw,6.5rem)] text-you">
            下から{rank.percentile.toFixed(0)}
            <span className="text-[0.35em]">％</span>
          </p>
          <p className="mt-3 text-sm leading-7 text-ink-soft">
            同じ職種・同じ性別の{rank.total.toLocaleString("ja-JP")}人のうち、
            およそ <strong className="font-bold text-ink">
              {rank.below.toLocaleString("ja-JP")}人
            </strong>{" "}
            があなたより低い月給です。
            {median !== undefined && (
              <>
                {" "}
                ちょうど真ん中の人は <strong className="font-bold text-ink">{man(median)}</strong>
                で、あなたはそこから{" "}
                <strong className="font-bold text-ink">
                  {monthly >= median ? "+" : "−"}
                  {man(Math.abs(monthly - median))}
                </strong>
                です。
              </>
            )}
          </p>

          <DistributionChart dist={dist} you={monthly} median={median} />

          {/* 分位点。順位だけだと、あと何万円で何%上がるのかが分からない。 */}
          <div className="mt-8 grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
            {([25, 50, 75, 90] as const).map((p) => {
              const value = wageAtPercentile(dist, p);
              return (
                <div key={p} className="bg-paper-raised px-4 py-4">
                  <p className="label">下から{p}％</p>
                  <p className="figure mt-1.5 text-xl">{man(value)}</p>
                  <p className="mt-1 text-xs text-ink-faint">
                    {monthly >= value
                      ? "到達している"
                      : `あと ${man(value - monthly)}`}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 都道府県。分布は全国分しか公表されていないので、ここは平均の比較に留める。 */}
      {local && national && prefRank && (
        <section className="mt-12">
          <p className="label">
            {pref}の{occ.label}（{SEX_LABEL[sex]}）の平均
          </p>
          <div className="mt-3 border-t border-line">
            {[
              {
                label: "所定内給与額（月額）",
                value: man(local.scheduledMonthly),
                note: `全国 ${man(national.scheduledMonthly)}`,
              },
              {
                label: "年間賞与",
                value: manYear(local.annualBonus),
                note: `全国 ${manYear(national.annualBonus)}`,
              },
              {
                label: "年収の目安",
                value: manYear(annualIncome(local)),
                note: "残業代込みの月額×12＋賞与",
              },
              {
                label: "平均年齢",
                value: `${local.age.toFixed(1)}歳`,
                note: `勤続 ${local.tenure.toFixed(1)}年`,
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-4 border-b border-line py-3"
              >
                <dt className="text-sm text-ink-soft">{row.label}</dt>
                <dd className="text-right">
                  <span className="tabular-nums">{row.value}</span>
                  <span className="ml-3 text-xs text-ink-faint">{row.note}</span>
                </dd>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm leading-7 text-ink-soft">
            {pref}の{occ.label}（{SEX_LABEL[sex]}）は、所定内給与額が全国{" "}
            <strong className="font-bold text-ink">
              {prefRank.count}都道府県中 {prefRank.rank}位
            </strong>
            です。{" "}
            <Link
              href={`/shokushu/${occKey}`}
              className="text-accent underline underline-offset-2"
            >
              {occ.label}の給与相場ランキングを見る
            </Link>
          </p>
          <p className="mt-3 text-xs leading-6 text-ink-faint">
            都道府県別に公表されているのは平均値だけで、分布はありません。
            そのため「下から何％」は全国の分布で計算しています。
          </p>
        </section>
      )}

      <section className="mt-14">
        <p className="label">職種別に見る</p>
        <ul className="mt-4 border-t border-line">
          {OCCUPATIONS.map((o) => (
            <li key={o.key} className="border-b border-line">
              <Link
                href={`/shokushu/${o.key}`}
                className="block py-3.5 text-sm transition-colors hover:text-accent"
              >
                {o.label}の給与相場と都道府県ランキング
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 text-xs leading-6 text-ink-faint">
        <p className="label mb-3">この数字について</p>
        <p>
          出典は厚生労働省「{META.survey}」（{META.published} 公表、
          調査は{META.year}年）。{META.note}
          「下から何％」は、公表されている所定内給与額階級別の労働者数から計算しています。
          階級の中は一様分布とみなしているため、公表されている四分位数・中位数との差が
          最大で 4.1 千円あります。
        </p>
        <p className="mt-3">
          対象は一般労働者（常用労働者のうち短時間労働者を除く）、企業規模10人以上、産業計です。
          パート・アルバイトは含まれません。
        </p>
      </section>
    </main>
  );
}
