import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "プライバシーポリシー",
  description: "当サイトにおける個人情報・アクセス解析・広告の取り扱いについて。",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 px-5 py-12 text-[0.8125rem] leading-7 text-ink-soft sm:py-16">
      <h1 className="display text-[clamp(1.75rem,5.5vw,2.5rem)] text-ink">
        プライバシーポリシー
      </h1>

      <h2 className="display !mt-12 text-xl text-ink">入力された給与額の扱い</h2>
      <p>
        計算はすべて閲覧者のブラウザ内で完結します。入力された月給や職種・
        都道府県が当サイトのサーバーへ送信されることはなく、保存もしません。
      </p>

      <h2 className="display !mt-12 text-xl text-ink">アクセス解析</h2>
      <p>
        当サイトでは、利用状況を把握するためにアクセス解析ツールを使用する場合があります。
        収集されるのは閲覧されたページや参照元などの情報で、個人を特定するものではありません。
      </p>

      <h2 className="display !mt-12 text-xl text-ink">広告について</h2>
      <p>
        当サイトは第三者配信の広告サービスを利用する場合があります。
        広告配信事業者は、利用者の興味に応じた広告を表示するために Cookie
        を使用することがあります。Cookie の使用は、ブラウザの設定で無効にできます。
      </p>
      <p>
        アフィリエイトプログラムによる広告を掲載する場合は、
        その旨を広告の近くに明示します。
      </p>

      <h2 className="display !mt-12 text-xl text-ink">免責事項</h2>
      <p>
        掲載している金額は厚生労働省の公表統計にもとづく参考値です。
        個々の職場の給与を保証するものではなく、
        当サイトの情報を用いた判断について責任を負いかねます。
      </p>

      <h2 className="display !mt-12 text-xl text-ink">改定</h2>
      <p>
        本ポリシーは、必要に応じて予告なく変更することがあります。
      </p>
    </main>
  );
}
