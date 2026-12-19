import type { Metadata } from "next";
import Link from "next/link";

import { createPageMetadata } from "@/lib/site-metadata";

import { ContactEmail } from "./ContactEmail";

export const metadata: Metadata = createPageMetadata({
  title: "お問い合わせ",
  description: "Earphone Compareへのお問い合わせ先",
  path: "/contact",
});

/** 連絡先メールアドレス。ビルド時に CONTACT_EMAIL から読む。 */
function getContactEmail(): { user: string; domain: string } | null {
  const raw = process.env.CONTACT_EMAIL?.trim();
  const match = raw?.match(/^([^@\s]+)@([^@\s]+\.[^@\s]+)$/);
  if (match) {
    return { user: match[1], domain: match[2] };
  }
  // 本番で連絡先のないお問い合わせページを公開しないよう、ビルドを止める
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("CONTACT_EMAIL が未設定か、メールアドレスの形式ではありません");
  }
  return null;
}

export default function ContactPage() {
  const email = getContactEmail();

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
          お問い合わせ
        </h1>

        <div className="space-y-8 text-sm leading-relaxed text-gray-600">
          <section>
            <h2 className="mb-3 text-lg font-medium text-gray-900">連絡先</h2>
            <p className="mb-3">
              当サイトに関するご質問・ご意見、掲載情報の誤りのご指摘などは、下記のメールアドレスまでお送りください。
            </p>
            <p className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-4">
              メール:{" "}
              {email ? (
                <ContactEmail user={email.user} domain={email.domain} />
              ) : (
                <span className="text-amber-700">
                  （CONTACT_EMAIL が未設定です）
                </span>
              )}
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-medium text-gray-900">
              お問い合わせの際のお願い
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                掲載情報の誤りについては、該当ページの URL と機種名を添えていただけると確認がスムーズです。
              </li>
              <li>
                個人で運営しているため、返信までにお時間をいただく場合や、内容によっては返信を差し控える場合があります。
              </li>
              <li>
                商品の在庫・配送・返品については、各販売店に直接お問い合わせください。当サイトでは商品の販売を行っていません。
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-medium text-gray-900">
              個人情報の取り扱い
            </h2>
            <p>
              お送りいただいたメールアドレスなどの情報は、お問い合わせへの回答のためにのみ利用します。詳しくは
              <Link
                href="/privacy-policy"
                className="text-teal-600 underline-offset-2 transition-colors hover:text-teal-700 hover:underline"
              >
                プライバシーポリシー
              </Link>
              をご覧ください。
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
