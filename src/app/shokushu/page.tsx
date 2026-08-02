import type { Metadata } from "next";
import Link from "next/link";
import {
  META,
  OCCUPATIONS,
  PREF_SLUG,
  annualIncome,
  getPrefectureStat,
  man,
  manYear,
  prefFullName,
} from "@/lib/wage";

export const metadata: Metadata = {
  title: "職種別の給与相場一覧",
  description:
    "ソフトウェア作成者・システムコンサルタント・電気電子・機械・輸送用機器・建築・土木の技術職の給与相場を、" +
    `厚生労働省「${META.survey}」の数値で職種別・都道府県別にまとめています。`,
};

export default function ShokushuIndex() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:py-14">
      <p className="label">厚生労働省 {META.survey}</p>
      <h1 className="display mt-3 text-[clamp(1.75rem,5.5vw,2.75rem)]">
        職種別の給与相場
      </h1>
      <p className="mt-5 text-[0.8125rem] leading-7 text-ink-soft">
        技術系の職種のうち、統計に単独の区分がある8職種を扱っています。
        金額は所定内給与額（残業代と賞与を含まない月額、税込）の全国平均です。
      </p>

      <ul className="mt-9 border-t border-line">
        {OCCUPATIONS.map((occ) => {
          const stat = getPrefectureStat(occ.key, "total", "全国");
          if (!stat) return null;
          return (
            <li key={occ.key} className="border-b border-line">
              <Link
                href={`/shokushu/${occ.key}`}
                className="block py-4 transition-colors hover:text-accent"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="display text-base">{occ.label}</span>
                  <span className="figure shrink-0 text-lg">
                    {man(stat.scheduledMonthly)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-faint">
                  年収の目安 {manYear(annualIncome(stat))}／対象{" "}
                  {stat.workers.toLocaleString("ja-JP")}人／平均{stat.age.toFixed(1)}歳
                </p>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* 都道府県からも入れるようにする。県名で検索した人の受け皿になる。 */}
      <section className="mt-14">
        <p className="label">都道府県から探す（ソフトウェア作成者）</p>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {Object.entries(PREF_SLUG).map(([pref, slug]) => (
            <Link
              key={slug}
              href={`/shokushu/software-developer/${slug}`}
              className="text-ink-soft transition-colors hover:text-accent"
            >
              {prefFullName(pref)}
            </Link>
          ))}
        </div>
      </section>

      <p className="mt-12 text-sm">
        <Link href="/" className="text-accent underline underline-offset-2">
          自分の月給が下から何％かを調べる
        </Link>
      </p>
    </main>
  );
}
