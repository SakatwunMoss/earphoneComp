import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CompareTable } from "@/components/CompareTable";
import { PromotionNote } from "@/components/PromotionNote";
import { hasAffiliateLink } from "@/lib/affiliate-display";
import { comparePagePath } from "@/lib/brand-url";
import { getEarphonesByIds } from "@/lib/earphones-data";
import { createPageMetadata } from "@/lib/site-metadata";

type PageProps = {
  searchParams: Promise<{
    ids?: string | string[];
    from?: string | string[];
    q?: string | string[];
  }>;
};

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/** 遷移元に合わせた「戻る」リンク。不明なときはホームへ戻す。 */
function backLink(from: string, query: string): { href: string; label: string } {
  if (from === "search" && query) {
    return { href: `/search?q=${encodeURIComponent(query)}`, label: "← 検索結果に戻る" };
  }
  if (from === "diagnose") {
    return { href: "/diagnose", label: "← 診断結果に戻る" };
  }
  return { href: "/", label: "← ホームへ戻る" };
}

const MAX_COMPARE = 3;

function parseCompareIds(raw: string | string[] | undefined): string[] {
  const value = Array.isArray(raw) ? raw.join(",") : (raw ?? "");
  const ids = value
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  return [...new Set(ids)];
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const ids = parseCompareIds((await searchParams).ids);

  return createPageMetadata({
    title: "イヤホン比較",
    description:
      "選択したイヤホンをスペック比較。価格・NC・バッテリーなどをブランドをまたいで横並びで確認できます。",
    // 並び順で URL が揺れないよう canonical 用にだけソートする（表示順はユーザー選択順のまま）
    path: comparePagePath([...ids].sort()),
    // 組み合わせが無数にあり内容も近いため検索インデックスに載せない
    noindex: true,
  });
}

export default async function ComparePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const ids = parseCompareIds(params.ids);
  const back = backLink(firstParam(params.from), firstParam(params.q));

  if (ids.length === 0 || ids.length > MAX_COMPARE) {
    notFound();
  }

  const earphones = getEarphonesByIds(ids);

  if (earphones.length === 0 || earphones.length !== ids.length) {
    notFound();
  }

  return (
    <div className="flex flex-1 flex-col px-6 py-10">
      <main className="mx-auto w-full max-w-6xl">
        <Breadcrumbs
          items={[{ label: "ホーム", href: "/" }, { label: "比較" }]}
        />

        <header className="mb-8">
          <p className="mb-3">
            <Link
              href={back.href}
              className="text-sm font-medium text-teal-600 transition-colors hover:text-teal-700"
            >
              {back.label}
            </Link>
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
            イヤホン比較
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            {earphones.length} 機種を比較中
          </p>
        </header>

        {earphones.some(hasAffiliateLink) ? (
          <PromotionNote className="mb-4" />
        ) : null}
        <CompareTable earphones={earphones} showBrandColumn />

        <p className="mt-6 text-xs text-gray-400">
          ※表示価格は変動する場合があります。購入の際は各販売元の最新価格をご確認ください。
        </p>
      </main>
    </div>
  );
}
