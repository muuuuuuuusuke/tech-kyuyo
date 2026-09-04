import type { Metadata } from "next";
import Link from "next/link";
import { META } from "@/lib/wage";
import "./globals.css";

const SITE_URL = "https://tech-kyuyo.vercel.app";
const SITE_NAME = "技術職の給与相場ランキング";
/** タイトルの接尾辞。ページ側で十分に名乗れているところは absolute で外す。 */
const TITLE_SUFFIX = "給与相場ランキング";
const DESCRIPTION =
  "ソフトウェア作成者・システムコンサルタント・機械・電気電子・建築土木など技術職の給与相場を、都道府県別のランキングで。" +
  `自分の月給が同じ職種の中で下から何%かも分かります。厚生労働省「${META.survey}」の実際の分布を使った計算です。`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "技術職の給与相場ランキング｜エンジニアの給料は都道府県でいくら違うか",
    template: `%s｜${TITLE_SUFFIX}`,
  },
  description: DESCRIPTION,
  // Search Console の所有権確認。トークンは Google アカウント単位で発行されるため
  // 他サイトと同じ値になる。確認後に外すと所有権が失効するので残しておく。
  verification: {
    google: "KPe0iMIzhr19t3Ml_nAZBxmRBeS5A_svFCPMSfH3Tv4",
  },
  // Pinterest のサイト認証。認証すると、他人がこのサイトのページを
  // ピンしたときにも運営者名とアナリティクスが紐づく。値はアカウント共通。
  other: { "p:domain_verify": "5cfd1657f375c7632807a4e178b6b032" },
  openGraph: {
    title: SITE_NAME,
    description: DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    locale: "ja_JP",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+JP:wght@400;500;600&family=IBM+Plex+Mono:wght@500;600&display=swap"
        />
      </head>
      <body className="flex min-h-full flex-col antialiased">
        <header className="border-b border-line bg-paper-raised">
          <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-3.5">
            <Link href="/" className="display text-sm hover:text-accent">
              {SITE_NAME}
            </Link>
            <Link
              href="/shokushu"
              className="text-xs text-ink-soft transition-colors hover:text-accent"
            >
              職種別に見る
            </Link>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="mt-16 border-t border-line">
          <div className="mx-auto w-full max-w-3xl px-5 py-8 text-xs leading-6 text-ink-faint">
            <p>
              出典：厚生労働省「{META.survey}」（{META.published} 公表）。
              金額はすべて税込で、手取りではありません。
            </p>
            <p className="mt-3">
              <Link href="/shokushu" className="hover:text-ink">
                職種別に見る
              </Link>
              <span className="mx-2">|</span>
              <Link href="/about" className="hover:text-ink">
                このサイトについて
              </Link>
              <span className="mx-2">|</span>
              <Link href="/privacy" className="hover:text-ink">
                プライバシーポリシー
              </Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
