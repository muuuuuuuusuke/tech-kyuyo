import type { Metadata } from "next";
import Link from "next/link";
import { META, OCCUPATIONS, PREF_META } from "@/lib/wage";

export const metadata: Metadata = {
  title: "このサイトについて",
  description:
    "掲載している金額の出典、計算方法、その限界、運営者についての情報です。",
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 px-5 py-12 text-[0.8125rem] leading-7 text-ink-soft sm:py-16">
      <h1 className="display text-[clamp(1.75rem,5.5vw,2.5rem)] text-ink">
        このサイトについて
      </h1>

      <h2 className="display !mt-12 text-xl text-ink">何をするサイトか</h2>
      <p>
        技術職の給料が、
        <strong className="font-bold text-ink">同じ職種の中で下から何％か</strong>
        を出します。「平均◯◯万円」は一部の高い人に引っ張られるため、
        自分がどのあたりにいるのかは平均からは分かりません。
        公表されている分布そのものを使って位置を出しています。
      </p>

      <h2 className="display !mt-12 text-xl text-ink">出典</h2>
      <p>
        すべて厚生労働省「{META.survey}」（{META.published} 公表、調査は{META.year}年）です。
        推計値や独自集計の相場は使っていません。
      </p>
      <ul className="space-y-1.5">
        <li className="ml-5 list-disc">
          分布と分位数：{META.table}
        </li>
        <li className="ml-5 list-disc">都道府県別の平均：{PREF_META.table}</li>
      </ul>
      <p>
        e-Stat ではこれらの表が Excel でしか配布されていないため、
        機械で読める形に変換したうえでサイトに載せています。
        変換の正しさは、公表されている第1・四分位数／中位数／第3・四分位数と
        突き合わせて確認しました（最大の差は 4.1 千円）。
      </p>

      <h2 className="display !mt-12 text-xl text-ink">計算方法と、その限界</h2>
      <ul className="space-y-1.5">
        <li className="ml-5 list-disc">
          「下から何％」は、所定内給与額の階級別労働者数から求めています。
          階級の中は一様に分布しているとみなす近似が入ります。
        </li>
        <li className="ml-5 list-disc">
          <strong className="font-bold text-ink">
            都道府県別に公表されているのは平均値だけで、分布はありません。
          </strong>
          そのため順位は全国の分布で計算し、都道府県は平均の比較に留めています。
          都道府県ごとの順位を出すことはできますが、それは推計になるのでやりません。
        </li>
        <li className="ml-5 list-disc">
          統計は男女別にしか公表されていないため、性別の選択が必要です。
        </li>
        <li className="ml-5 list-disc">
          対象は一般労働者（短時間労働者を除く）、企業規模10人以上、産業計。
          パート・アルバイトは含まれません。
        </li>
        <li className="ml-5 list-disc">
          標本が足りない都道府県・職種は公表されていません。
          その場合は数字を作らず、公表されていないと表示します。
        </li>
        <li className="ml-5 list-disc">
          調査は年1回で、公表は翌年3月です。最新の相場ではありません。
        </li>
      </ul>

      <h2 className="display !mt-12 text-xl text-ink">扱っている職種</h2>
      <ul className="space-y-1.5">
        {OCCUPATIONS.map((occ) => (
          <li key={occ.key} className="ml-5 list-disc">
            <Link
              href={`/shokushu/${occ.key}`}
              className="text-accent underline underline-offset-2"
            >
              {occ.label}
            </Link>
            <span className="text-ink-faint">（統計上の区分名：{occ.estat}）</span>
          </li>
        ))}
      </ul>

      <h2 className="display !mt-12 text-xl text-ink">運営者</h2>
      <p>しがないランナー（個人運営・東京都）</p>
      <p className="text-xs text-ink-faint">
        個人運営のため詳細な住所は非公開としています。
      </p>

      <h2 className="display !mt-12 text-xl text-ink">使用技術</h2>
      <ul className="space-y-1.5">
        <li className="ml-5 list-disc">フレームワーク: Next.js</li>
        <li className="ml-5 list-disc">ホスティング: Vercel</li>
        <li className="ml-5 list-disc">
          入力した給与額はブラウザ内でのみ扱い、送信も保存もされません
        </li>
      </ul>

      {/*
        同一運営者であることの開示。運営情報としての記載であり、
        評価を渡すための相互リンクではないので、このページに限定する。
      */}
      <h2 className="display !mt-12 text-xl text-ink">同じ運営者のサイト</h2>
      <ul className="space-y-1.5">
        <li className="ml-5 list-disc">
          <a
            href="https://circle-map.com"
            className="text-accent underline underline-offset-2"
          >
            circle-map
          </a>
          ：地図上に同心円を描き、商圏や通勤圏の距離を確認できるツール
        </li>
        <li className="ml-5 list-disc">
          <a
            href="https://setsuritsu-cost.vercel.app"
            className="text-accent underline underline-offset-2"
          >
            会社設立の費用計算
          </a>
          ：資本金と会社形態から法定費用を計算するツール
        </li>
        <li className="ml-5 list-disc">
          <a
            href="https://kyuyo-rank.vercel.app"
            className="text-accent underline underline-offset-2"
          >
            医療・介護の給与相場ランキング
          </a>
          ：看護師・保育士・介護職などの給与相場を公的統計から見られるツール
        </li>
        <li className="ml-5 list-disc">
          <a
            href="https://jikka-chika.vercel.app"
            className="text-accent underline underline-offset-2"
          >
            実家の地価
          </a>
          ：全国の住宅地の地価と30年の推移を市区町村別に見られるツール
        </li>
        <li className="ml-5 list-disc">
          <a
            href="https://animal-videos-six.vercel.app"
            className="text-accent underline underline-offset-2"
          >
            どうぶつじゅかん
          </a>
          ：世界中の動物の動画を、種類別に集めた図鑑サイト
        </li>
      </ul>
    </main>
  );
}
