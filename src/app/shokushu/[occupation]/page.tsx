import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DistributionChart } from "@/components/DistributionChart";
import {
  META,
  OCCUPATIONS,
  PREF_SLUG,
  SEX_LABEL,
  annualIncome,
  getDistribution,
  getOccupation,
  getPrefectureStat,
  man,
  manYear,
  prefFullName,
  rankPrefectures,
  type Sex,
} from "@/lib/wage";

export function generateStaticParams() {
  return OCCUPATIONS.map((o) => ({ occupation: o.key }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ occupation: string }>;
}): Promise<Metadata> {
  const { occupation } = await params;
  const occ = getOccupation(occupation);
  if (!occ) return {};
  const national = getPrefectureStat(occupation, "total", "全国");
  return {
    // ページ名だけで内容も媒体名も足りているので、サイト名の接尾辞を付けない。
    title: {
      absolute: `${occ.label}の給与相場ランキング｜都道府県別の平均給与と分布`,
    },
    description:
      `${occ.label}の給与相場は、所定内給与額が全国平均で月${man(national?.scheduledMonthly ?? 0)}、` +
      `年収の目安が${manYear(annualIncome(national!))}。` +
      `47都道府県のランキングと実際の分布を、厚生労働省「${META.survey}」の数値で掲載しています。`,
  };
}

export default async function OccupationPage({
  params,
}: {
  params: Promise<{ occupation: string }>;
}) {
  const { occupation } = await params;
  const occ = getOccupation(occupation);
  if (!occ) notFound();

  const national = getPrefectureStat(occupation, "total", "全国");
  const ranked = rankPrefectures(occupation, "total");
  if (!national || ranked.length === 0) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:py-14">
      <p className="label">厚生労働省 {META.survey}</p>
      <h1 className="display mt-3 text-[clamp(1.75rem,5.5vw,2.75rem)]">
        {occ.label}の給与相場
      </h1>
      <p className="mt-5 text-[0.8125rem] leading-7 text-ink-soft">
        全国の{occ.label}は
        <strong className="font-bold text-ink">
          {national.workers.toLocaleString("ja-JP")}人
        </strong>
        （調査対象となった一般労働者）。所定内給与額の平均は月{" "}
        <strong className="font-bold text-ink">{man(national.scheduledMonthly)}</strong>
        、年間賞与は <strong className="font-bold text-ink">{manYear(national.annualBonus)}</strong>
        、残業代と賞与を含めた年収の目安は{" "}
        <strong className="font-bold text-ink">{manYear(annualIncome(national))}</strong>
        です。
      </p>

      {/* 男女で分布が明確に違うので、まとめずに並べる。 */}
      <section className="mt-10 space-y-10">
        {(["female", "male"] as Sex[]).map((sex) => {
          const dist = getDistribution(occupation, sex);
          const stat = getPrefectureStat(occupation, sex, "全国");
          if (!dist || !stat) return null;
          const q = dist.quantiles;
          return (
            <div key={sex}>
              <p className="label">
                {SEX_LABEL[sex]}の分布（全国 {dist.workers.toLocaleString("ja-JP")}人）
              </p>
              <DistributionChart dist={dist} median={q.p50} />
              <dl className="mt-4 grid grid-cols-2 gap-px bg-line sm:grid-cols-5">
                {(
                  [
                    ["p10", "下から10％"],
                    ["p25", "下から25％"],
                    ["p50", "中位数"],
                    ["p75", "下から75％"],
                    ["p90", "下から90％"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="bg-paper-raised px-3 py-3">
                    <dt className="label">{label}</dt>
                    <dd className="figure mt-1.5 text-lg">
                      {q[key] !== undefined ? man(q[key]!) : "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </section>

      <section className="mt-14">
        <h2 className="display text-xl">給与相場の都道府県ランキング</h2>
        <p className="mt-3 text-[0.8125rem] leading-7 text-ink-soft">
          所定内給与額（月額）の高い順。男女を合わせた数値です。
          都道府県名を押すと、その県の{occ.label}の詳しい数字が見られます。
        </p>
        <ol className="mt-6 border-t border-line">
          {ranked.map(({ pref, stat, rank }) => (
            <li key={pref} className="border-b border-line">
              <Link
                href={`/shokushu/${occupation}/${PREF_SLUG[pref]}`}
                className="flex items-baseline gap-4 py-3 transition-colors hover:text-accent"
              >
                <span className="w-7 shrink-0 text-xs tabular-nums text-ink-faint">
                  {rank}
                </span>
                <span className="flex-1 text-sm">{prefFullName(pref)}</span>
                <span className="tabular-nums text-sm">
                  {man(stat.scheduledMonthly)}
                </span>
                <span className="hidden w-24 text-right text-xs tabular-nums text-ink-faint sm:block">
                  年収 {manYear(annualIncome(stat))}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14">
        <p className="label">ほかの職種</p>
        <ul className="mt-4 border-t border-line">
          {OCCUPATIONS.filter((o) => o.key !== occupation).map((o) => (
            <li key={o.key} className="border-b border-line">
              <Link
                href={`/shokushu/${o.key}`}
                className="block py-3.5 text-sm transition-colors hover:text-accent"
              >
                {o.label}の給与相場
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm">
          <Link href="/" className="text-accent underline underline-offset-2">
            自分の月給が下から何％かを調べる
          </Link>
        </p>
      </section>

      <section className="mt-12 text-xs leading-6 text-ink-faint">
        <p>
          出典：厚生労働省「{META.survey}」（{META.published} 公表）。
          e-Stat の職種区分は「{occ.estat}」。対象は一般労働者、企業規模10人以上、産業計。
          {META.note}
        </p>
      </section>
    </main>
  );
}
