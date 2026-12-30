import Link from "next/link";
import type { Metadata } from "next";

import { createPageMetadata } from "@/lib/site-metadata";

export const metadata: Metadata = createPageMetadata({
  title: "プライバシーポリシー",
  description: "Earphone Compareのプライバシーポリシー",
  path: "/privacy-policy",
});

const linkClassName =
  "text-teal-600 underline underline-offset-2 transition-colors hover:text-teal-700";

export default function PrivacyPolicyPage() {
  return (
    <div className="flex flex-1 flex-col px-6 py-10">
      <main className="mx-auto w-full max-w-3xl">
        <Link
          href="/"
          className="mb-6 inline-block text-sm text-gray-600 transition-colors hover:text-teal-700"
        >
          ← ホームへ戻る
        </Link>

        <h1 className="mb-8 text-3xl font-semibold tracking-tight text-gray-900">
          プライバシーポリシー
        </h1>

        <div className="space-y-8 text-sm leading-relaxed text-gray-600">
          <section>
            <h2 className="mb-3 text-lg font-medium text-gray-900">
              サイトについて
            </h2>
            <p>
              当サイト「Earphone
              Compare」は、イヤホンの比較情報を提供する個人運営のウェブサイトです。
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-medium text-gray-900">
              広告について
            </h2>
            <p className="mb-3">
              当サイトでは、第三者配信の広告サービス「Google アドセンス」を利用する場合があります。Google などの第三者配信事業者は Cookie を使用して、ユーザーが当サイトや他のウェブサイトに過去にアクセスした際の情報に基づいて広告を配信します。
            </p>
            <p className="mb-3">
              Google が広告 Cookie を使用することにより、Google やそのパートナーは当サイトや他のサイトへのアクセス情報に基づいて、適切な広告をユーザーに表示できます。ユーザーは
              <a
                href="https://adssettings.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClassName}
              >
                Google の広告設定
              </a>
              でパーソナライズ広告を無効にできます。また、
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClassName}
              >
                www.aboutads.info
              </a>
              にアクセスすると、第三者配信事業者の Cookie を無効にできます。
            </p>
            <p>
              Google による情報の取り扱いについては、
              <a
                href="https://policies.google.com/technologies/ads?hl=ja"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClassName}
              >
                Google の広告に関するポリシー
              </a>
              をご覧ください。広告を掲載する場合は、本文やナビゲーションと区別できるよう「スポンサーリンク」と表示します。
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-medium text-gray-900">
              アフィリエイトプログラムについて
            </h2>
            <p className="mb-3">
              当サイトは、楽天アフィリエイト、およびバリューコマース（Yahoo!ショッピング）のアフィリエイトプログラムに参加しています。「楽天で価格を見る」「Yahoo!ショッピングで価格を見る」のボタンは各ショップの商品ページへのアフィリエイトリンクで、リンク経由で商品が購入された場合、当サイトが紹介料を受け取ることがあります。
            </p>
            <p>
              当サイトでは、全ページの上部に「当サイトはアフィリエイト広告(PR)を利用しています」と表示し、購入ボタンの近くに「PR」と表示しています。商品の販売・発送・返品は各ショップが行い、当サイトでは商品を販売していません。
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-medium text-gray-900">
              アクセス解析ツールについて
            </h2>
            <p className="mb-3">
              当サイトでは、サイトの利用状況を把握するために Google アナリティクス、および Vercel Web Analytics を利用しています。Google アナリティクスは Cookie を使用してトラフィックデータを収集しますが、このデータは匿名で収集されており、個人を特定するものではありません。
            </p>
            <p>
              Cookie を無効にすることでデータの収集を拒否できます。詳しくは
              <a
                href="https://marketingplatform.google.com/about/analytics/terms/jp/"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClassName}
              >
                Google アナリティクス利用規約
              </a>
              および
              <a
                href="https://policies.google.com/technologies/partner-sites?hl=ja"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClassName}
              >
                Google のサービスを使用するサイトやアプリから収集した情報の Google による使用
              </a>
              をご覧ください。
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-medium text-gray-900">
              ブラウザに保存する情報について
            </h2>
            <p>
              好み診断の回答と結果は、診断を再開できるようにお使いのブラウザのセッションストレージに一時的に保存します。タブを閉じると消去され、当サイトのサーバーには送信しません。
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-medium text-gray-900">
              掲載情報について
            </h2>
            <p>
              当サイトに掲載している商品名・価格・画像等の情報は変更される場合があり、その正確性を保証するものではありません。商品の購入を検討される際は、必ず各販売元の最新情報をご確認ください。
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-medium text-gray-900">
              プライバシーポリシーの変更
            </h2>
            <p>
              本ポリシーの内容は、予告なく変更される場合があります。変更後のプライバシーポリシーは、当サイトに掲載した時点から効力を生じるものとします。
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-medium text-gray-900">
              お問い合わせ
            </h2>
            <p>
              本ポリシーに関するお問い合わせは、
              <Link href="/contact" className={linkClassName}>
                お問い合わせページ
              </Link>
              の連絡先までお願いいたします。
            </p>
          </section>

          <p className="pt-4 text-gray-500">
            制定日: 2026年8月23日
            <br />
            最終改定日: 2026年12月30日
          </p>
        </div>
      </main>
    </div>
  );
}
