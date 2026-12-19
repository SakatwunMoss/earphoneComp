import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { DiagnoseQuiz } from "@/components/diagnose/DiagnoseQuiz";
import { diagnoseCopy } from "@/lib/diagnose/copy";
import { getAllEarphones } from "@/lib/earphones-data";
import { createPageMetadata } from "@/lib/site-metadata";

const { meta } = diagnoseCopy;

export const metadata: Metadata = createPageMetadata({
  title: `${meta.title.en} / ${meta.title.ja}`,
  description: `${meta.description.en} ${meta.description.ja}`,
  path: "/diagnose",
});

export default function DiagnosePage() {
  const earphones = getAllEarphones();

  return (
    <div className="flex flex-1 flex-col px-6 py-10">
      <main className="mx-auto w-full max-w-6xl">
        <Breadcrumbs
          items={[
            { label: "ホーム", href: "/" },
            {
              label: `${meta.breadcrumb.en} / ${meta.breadcrumb.ja}`,
              href: "/diagnose",
            },
          ]}
        />
        <DiagnoseQuiz earphones={earphones} />

        <section
          aria-labelledby="diagnose-about-heading"
          className="mt-12 max-w-3xl border-t border-gray-200 pt-10 text-sm leading-relaxed text-gray-600"
        >
          <h2
            id="diagnose-about-heading"
            className="mb-3 text-lg font-medium text-gray-900"
          >
            好み診断について
          </h2>
          <p className="mb-4">
            6つの質問に答えると、当サイトに登録している{earphones.length}
            機種の中から、使い方や予算に合うイヤホンをスコア順に提案します。結果の上位機種はそのまま比較表で見比べたり、詳細ページでスペックを確認したりできます。
          </p>
          <h3 className="mb-2 font-medium text-gray-900">質問の内容</h3>
          <ul className="mb-4 list-disc space-y-1 pl-5">
            <li>主な使用シーン（通勤・通学、スポーツ、在宅・デスクワーク、ゲームなど）</li>
            <li>ノイズキャンセリングの必要性</li>
            <li>接続方式（有線・ワイヤレス）</li>
            <li>予算の上限</li>
            <li>重視するポイント（音質、バッテリー持ち、装着感、コスパ、通話・マイク）</li>
            <li>汗・水濡れ対策の必要性</li>
          </ul>
          <h3 className="mb-2 font-medium text-gray-900">スコアの付け方</h3>
          <p>
            各機種のカテゴリ・ノイズキャンセリングの有無・価格・防水性能と、説明文に含まれるキーワード（バッテリー持ちや装着感、通話品質など）を回答と照らし合わせて点数を付けています。条件に完全に合う機種がない場合は、条件を少しゆるめた近い候補を表示します。回答と結果はお使いのブラウザ内にのみ一時保存され、サーバーには送信しません。
          </p>
        </section>
      </main>
    </div>
  );
}
