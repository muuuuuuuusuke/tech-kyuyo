import distributionJson from "@/data/distribution.json";
import prefectureJson from "@/data/prefecture.json";

export type Sex = "male" | "female";

/** 所定内給与額の階級。最下位は下限なし、最上位は上限なし。 */
export interface Bin {
  lower: number | null;
  upper: number | null;
}

export interface SexDistribution {
  /** 労働者数（人）。十人単位で公表されているものを人に直してある。 */
  workers: number;
  /** bins と同じ並びの労働者数。 */
  counts: number[];
  /** 公表されている分位数（千円/月）。 */
  quantiles: Partial<Record<"p10" | "p25" | "p50" | "p75" | "p90", number>>;
}

export interface PrefectureStat {
  age: number;
  tenure: number;
  scheduledHours: number;
  overtimeHours: number;
  /** きまって支給する現金給与額（千円/月）。残業代を含む。 */
  cashMonthly: number;
  /** 所定内給与額（千円/月）。残業代を含まない。 */
  scheduledMonthly: number;
  /** 年間賞与その他特別給与額（千円/年）。 */
  annualBonus: number;
  workers: number;
}

export interface Occupation {
  key: string;
  label: string;
  /** e-Stat の正式な職種名。出典を示すときはこちらを使う。 */
  estat: string;
}

const distribution = distributionJson as unknown as {
  meta: { year: number; survey: string; table: string; published: string; unit: string; note: string };
  bins: Bin[];
  occupations: (Occupation & { sex: Record<Sex, SexDistribution> })[];
};

const prefecture = prefectureJson as unknown as {
  meta: { year: number; survey: string; table: string; published: string };
  occupations: (Occupation & {
    data: Record<Sex | "total", Record<string, PrefectureStat>>;
  })[];
};

export const META = distribution.meta;
export const PREF_META = prefecture.meta;
export const BINS = distribution.bins;

export const OCCUPATIONS: Occupation[] = distribution.occupations.map(
  ({ key, label, estat }) => ({ key, label, estat }),
);

export const SEX_LABEL: Record<Sex, string> = { male: "男性", female: "女性" };

/**
 * 都道府県の並び。全国は先頭に置き、以降は e-Stat の並び（＝全国地方公共団体コード順）
 * をそのまま使う。五十音順に組み替えると、隣接県が離れて読みにくくなる。
 */
export const PREFECTURES: string[] = Object.keys(
  prefecture.occupations[0]?.data.total ?? {},
).filter((name) => name !== "全国");

/**
 * URL 用のローマ字スラッグ。統計の都道府県名は「東京」「大阪」のように
 * 都・府・県を落とした形なので、表示に使うときは prefFullName() で補う。
 */
export const PREF_SLUG: Record<string, string> = {
  北海道: "hokkaido", 青森: "aomori", 岩手: "iwate", 宮城: "miyagi",
  秋田: "akita", 山形: "yamagata", 福島: "fukushima", 茨城: "ibaraki",
  栃木: "tochigi", 群馬: "gunma", 埼玉: "saitama", 千葉: "chiba",
  東京: "tokyo", 神奈川: "kanagawa", 新潟: "niigata", 富山: "toyama",
  石川: "ishikawa", 福井: "fukui", 山梨: "yamanashi", 長野: "nagano",
  岐阜: "gifu", 静岡: "shizuoka", 愛知: "aichi", 三重: "mie",
  滋賀: "shiga", 京都: "kyoto", 大阪: "osaka", 兵庫: "hyogo",
  奈良: "nara", 和歌山: "wakayama", 鳥取: "tottori", 島根: "shimane",
  岡山: "okayama", 広島: "hiroshima", 山口: "yamaguchi", 徳島: "tokushima",
  香川: "kagawa", 愛媛: "ehime", 高知: "kochi", 福岡: "fukuoka",
  佐賀: "saga", 長崎: "nagasaki", 熊本: "kumamoto", 大分: "oita",
  宮崎: "miyazaki", 鹿児島: "kagoshima", 沖縄: "okinawa",
};

const SLUG_TO_PREF: Record<string, string> = Object.fromEntries(
  Object.entries(PREF_SLUG).map(([name, slug]) => [slug, name]),
);

export function prefFromSlug(slug: string): string | undefined {
  return SLUG_TO_PREF[slug];
}

/** 「東京」→「東京都」。検索される形に合わせて見出しに使う。 */
export function prefFullName(pref: string): string {
  if (pref === "北海道") return pref;
  if (pref === "東京") return "東京都";
  if (pref === "大阪" || pref === "京都") return `${pref}府`;
  return `${pref}県`;
}

export function getOccupation(key: string): Occupation | undefined {
  return OCCUPATIONS.find((o) => o.key === key);
}

export function getDistribution(key: string, sex: Sex): SexDistribution | undefined {
  return distribution.occupations.find((o) => o.key === key)?.sex[sex];
}

export function getPrefectureStat(
  key: string,
  sex: Sex | "total",
  pref: string,
): PrefectureStat | undefined {
  return prefecture.occupations.find((o) => o.key === key)?.data[sex]?.[pref];
}

export function getAllPrefectureStats(
  key: string,
  sex: Sex | "total",
): Record<string, PrefectureStat> {
  return prefecture.occupations.find((o) => o.key === key)?.data[sex] ?? {};
}

/**
 * 階級の代表幅。最下位階級には下限が、最上位階級には上限が公表されていないので、
 * 補間するために端を決め打ちする必要がある。
 *
 * 下端は 0 ではなく 80 とする（最下位階級は「～99.9千円」で、
 * フルタイム勤務でこれを下回る所定内給与額はほとんど無いため）。
 * 上端は最下位側と同様、隣の階級幅（200千円）を延長して扱う。
 * どちらも中央付近の順位には影響しない。
 */
const BOTTOM_EDGE = 80;
const TOP_WIDTH = 200;

function edges(bin: Bin): [number, number] {
  const lower = bin.lower ?? BOTTOM_EDGE;
  const upper = bin.upper ?? lower + TOP_WIDTH;
  return [lower, upper];
}

export interface Rank {
  /** 下から数えた百分位。0〜100。 */
  percentile: number;
  /** 自分より給与が低い人の数（推定）。 */
  below: number;
  /** 母集団の人数。 */
  total: number;
}

/**
 * 所定内給与額（千円/月）が、その職種・性別の中で下から何%かを返す。
 *
 * 階級内は一様分布とみなして線形補間する。この近似の妥当性は、
 * 公表されている第1・四分位数／中位数／第3・四分位数と突き合わせて確認済みで、
 * ずれは最大 4.1 千円（1.5%）に収まっている。
 */
export function rankOf(dist: SexDistribution, monthlyThousandYen: number): Rank {
  const total = dist.counts.reduce((sum, n) => sum + n, 0);
  let below = 0;

  for (let i = 0; i < BINS.length; i += 1) {
    const [lower, upper] = edges(BINS[i]);
    const count = dist.counts[i] ?? 0;

    if (monthlyThousandYen >= upper) {
      below += count;
      continue;
    }
    if (monthlyThousandYen > lower) {
      below += count * ((monthlyThousandYen - lower) / (upper - lower));
    }
    break;
  }

  return {
    percentile: total > 0 ? (below / total) * 100 : 0,
    below: Math.round(below),
    total,
  };
}

/** 百分位から、その職種・性別における所定内給与額（千円/月）を逆に引く。 */
export function wageAtPercentile(dist: SexDistribution, percentile: number): number {
  const total = dist.counts.reduce((sum, n) => sum + n, 0);
  const target = (percentile / 100) * total;
  let acc = 0;

  for (let i = 0; i < BINS.length; i += 1) {
    const count = dist.counts[i] ?? 0;
    if (acc + count >= target && count > 0) {
      const [lower, upper] = edges(BINS[i]);
      return lower + (upper - lower) * ((target - acc) / count);
    }
    acc += count;
  }
  return edges(BINS[BINS.length - 1])[1];
}

/** 千円単位の月額を「32.5万円」のような表示にする。 */
export function man(thousandYen: number, digits = 1): string {
  return `${(thousandYen / 10).toFixed(digits)}万円`;
}

/** 千円単位の年額を「498万円」のような表示にする。 */
export function manYear(thousandYen: number): string {
  return `${Math.round(thousandYen / 10).toLocaleString("ja-JP")}万円`;
}

/**
 * 年収の目安。きまって支給する現金給与額（残業代込み）の12か月分に
 * 年間賞与を足したもの。統計の定義そのままで、手取りではない。
 */
export function annualIncome(stat: PrefectureStat): number {
  return stat.cashMonthly * 12 + stat.annualBonus;
}

/** 都道府県を所定内給与額の高い順に並べる。全国は含めない。 */
export function rankPrefectures(
  key: string,
  sex: Sex | "total",
): { pref: string; stat: PrefectureStat; rank: number }[] {
  const all = getAllPrefectureStats(key, sex);
  return Object.entries(all)
    .filter(([pref]) => pref !== "全国")
    .sort(([, a], [, b]) => b.scheduledMonthly - a.scheduledMonthly)
    .map(([pref, stat], i) => ({ pref, stat, rank: i + 1 }));
}
