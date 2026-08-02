import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  META,
  OCCUPATIONS,
  PREF_SLUG,
  SEX_LABEL,
  annualIncome,
  getOccupation,
  getPrefectureStat,
  man,
  manYear,
  prefFromSlug,
  prefFullName,
  rankPrefectures,
  type Sex,
} from "@/lib/wage";

export function generateStaticParams() {
  return OCCUPATIONS.flatMap((o) =>
    Object.values(PREF_SLUG).map((pref) => ({ occupation: o.key, pref })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ occupation: string; pref: string }>;
}): Promise<Metadata> {
  const { occupation, pref: slug } = await params;
  const occ = getOccupation(occupation);
  const pref = prefFromSlug(slug);
  if (!occ || !pref) return {};
  const stat = getPrefectureStat(occupation, "total", pref);
  if (!stat) return {};
  return {
    title: {
      absolute: `${prefFullName(pref)}の${occ.label}の給与相場｜平均月給・年収と全国順位`,
    },
    description:
      `${prefFullName(pref)}の${occ.label}の給与相場は、所定内給与額が月${man(stat.scheduledMonthly)}、` +
      `年収の目安が${manYear(annualIncome(stat))}。全国平均や他県との比較を、` +
      `厚生労働省「${META.survey}」の数値で載せています。`,
  };
}

export default async function PrefectureOccupationPage({
  params,
}: {
  params: Promise<{ occupation: string; pref: string }>;
}) {
  const { occupation, pref: slug } = await params;
  const occ = getOccupation(occupation);
  const pref = prefFromSlug(slug);
  if (!occ || !pref) notFound();

  const stat = getPrefectureStat(occupation, "total", pref);
  const national = getPrefectureStat(occupation, "total", "全国");
  const ranked = rankPrefectures(occupation, "total");
  const here = ranked.find((r) => r.pref === pref);

  // 標本が足りず、その県のその職種が公表されていないことがある。
  if (!stat || !national || !here) {
    return (
      <main className="mx-auto w-full max-w-3xl px-5 py-14">
        <h1 className="display text-2xl">
          {prefFullName(pref)}の{occ.label}
        </h1>
        <p className="mt-5 text-sm leading-7 text-ink-soft">
          {prefFullName(pref)}の{occ.label}は、調査の標本数が足りず
          「{META.survey}」では公表されていません。推計した数字を置くことはしません。
        </p>
        <p className="mt-6 text-sm">
          <Link
            href={`/shokushu/${occupation}`}
            className="text-accent underline underline-offset-2"
          >
            {occ.label}の全国の数字と都道府県ランキングを見る
          </Link>
        </p>
      </main>
    );
  }

  const diff = stat.scheduledMonthly - national.scheduledMonthly;
  const neighbours = ranked.filter(
    (r) => Math.abs(r.rank - here.rank) <= 2 && r.pref !== pref,
  );

  const rows: { label: string; value: string; note?: string }[] = [
    {
      label: "所定内給与額（月額）",
      value: man(stat.scheduledMonthly),
      note: `全国 ${man(national.scheduledMonthly)}`,
    },
    {
      label: "きまって支給する現金給与額",
      value: man(stat.cashMonthly),
      note: "残業代を含む月額",
    },
    {
      label: "年間賞与その他特別給与額",
      value: manYear(stat.annualBonus),
      note: `全国 ${manYear(national.annualBonus)}`,
    },
    {
      label: "年収の目安",
      value: manYear(annualIncome(stat)),
      note: "残業代込みの月額×12＋賞与",
    },
    { label: "平均年齢", value: `${stat.age.toFixed(1)}歳` },
    { label: "平均勤続年数", value: `${stat.tenure.toFixed(1)}年` },
    {
      label: "所定内実労働時間",
      value: `${stat.scheduledHours}時間/月`,
      note: `残業 ${stat.overtimeHours}時間`,
    },
    {
      label: "対象となった労働者数",
      value: `${stat.workers.toLocaleString("ja-JP")}人`,
    },
  ];

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:py-14">
      <nav className="text-xs text-ink-faint">
        <Link href="/shokushu" className="hover:text-ink">
          職種別
        </Link>
        <span className="mx-1.5">/</span>
        <Link href={`/shokushu/${occupation}`} className="hover:text-ink">
          {occ.label}
        </Link>
      </nav>

      <h1 className="display mt-4 text-[clamp(1.75rem,5.5vw,2.75rem)]">
        {prefFullName(pref)}の{occ.label}の給与相場
      </h1>

      <p className="figure mt-7 text-[clamp(3rem,12vw,5rem)] text-accent">
        {man(stat.scheduledMonthly)}
      </p>
      <p className="mt-2 text-sm leading-7 text-ink-soft">
        月額の所定内給与額（残業代・賞与を含まない、税込）。全国平均より{" "}
        <strong className="font-bold text-ink">
          {diff >= 0 ? `${man(diff)} 高い` : `${man(-diff)} 低い`}
        </strong>
        水準で、
        <strong className="font-bold text-ink">
          {ranked.length}都道府県中 {here.rank}位
        </strong>
        です。
      </p>

      <dl className="mt-9 border-t border-line">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between gap-4 border-b border-line py-3"
          >
            <dt className="text-sm text-ink-soft">{row.label}</dt>
            <dd className="text-right">
              <span className="tabular-nums text-sm">{row.value}</span>
              {row.note && (
                <span className="ml-3 text-xs text-ink-faint">{row.note}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>

      <section className="mt-12">
        <p className="label">男女別</p>
        <div className="mt-3 border-t border-line">
          {(["female", "male"] as Sex[]).map((sex) => {
            const s = getPrefectureStat(occupation, sex, pref);
            if (!s) return null;
            return (
              <div
                key={sex}
                className="flex items-baseline justify-between gap-4 border-b border-line py-3"
              >
                <dt className="text-sm text-ink-soft">{SEX_LABEL[sex]}</dt>
                <dd className="text-right">
                  <span className="tabular-nums text-sm">
                    {man(s.scheduledMonthly)}
                  </span>
                  <span className="ml-3 text-xs text-ink-faint">
                    年収 {manYear(annualIncome(s))}
                  </span>
                </dd>
              </div>
            );
          })}
        </div>
      </section>

      {neighbours.length > 0 && (
        <section className="mt-12">
          <p className="label">近い順位の都道府県</p>
          <ul className="mt-3 border-t border-line">
            {neighbours.map(({ pref: p, stat: s, rank }) => (
              <li key={p} className="border-b border-line">
                <Link
                  href={`/shokushu/${occupation}/${PREF_SLUG[p]}`}
                  className="flex items-baseline gap-4 py-3 text-sm transition-colors hover:text-accent"
                >
                  <span className="w-7 shrink-0 text-xs tabular-nums text-ink-faint">
                    {rank}
                  </span>
                  <span className="flex-1">{prefFullName(p)}</span>
                  <span className="tabular-nums">{man(s.scheduledMonthly)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <p className="label">{prefFullName(pref)}のほかの職種</p>
        <ul className="mt-3 border-t border-line">
          {OCCUPATIONS.filter((o) => o.key !== occupation).map((o) => {
            const s = getPrefectureStat(o.key, "total", pref);
            return (
              <li key={o.key} className="border-b border-line">
                <Link
                  href={`/shokushu/${o.key}/${slug}`}
                  className="flex items-baseline gap-4 py-3 text-sm transition-colors hover:text-accent"
                >
                  <span className="flex-1">{o.label}</span>
                  <span className="tabular-nums text-ink-faint">
                    {s ? man(s.scheduledMonthly) : "—"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-sm">
          <Link href="/" className="text-accent underline underline-offset-2">
            自分の月給が下から何％かを調べる
          </Link>
        </p>
      </section>

      <section className="mt-12 text-xs leading-6 text-ink-faint">
        <p>
          出典：厚生労働省「{META.survey}」都道府県別第3表（{META.published} 公表）。
          e-Stat の職種区分は「{occ.estat}」。対象は一般労働者、企業規模10人以上、産業計。
          パート・アルバイトは含まれません。金額は税込で、手取りではありません。
        </p>
      </section>
    </main>
  );
}
