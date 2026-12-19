/**
 * 機種の `url` 列（公式・参考ページ）を、表示してよいリンクかどうか判定し、
 * 飛び先の種類に合ったラベルを付ける。
 *
 * 許可リストにないドメイン（個人ブログ・ニュース記事など）、検索結果ページ、
 * 広告クリック計測付き URL はリンクを出さない（AdSense のナビゲーション
 * ポリシー対策：リンク名と飛び先が一致しないリンクを作らない）。
 */

export type OfficialLink = {
  href: string;
  label: string;
};

/** ブランド名 → そのブランドの公式ドメイン（サブドメインも含む） */
const BRAND_OFFICIAL_DOMAINS: Record<string, string[]> = {
  AKG: ["akg.com"],
  Anker: ["ankerjapan.com", "anker.com", "soundcore.com"],
  Apple: ["apple.com"],
  Baseus: ["baseus.com"],
  Beats: ["beatsbydre.com", "apple.com"],
  Bose: ["bose.co.jp", "bose.com"],
  FiiO: ["fiio.jp", "fiio.com"],
  Final: ["final-audio.com"],
  Google: ["store.google.com"],
  JBL: ["jbl.com"],
  Jabra: ["jabra.com"],
  Nothing: ["nothing.tech"],
  OPPO: ["oppo.com"],
  Philips: ["philips.co.jp", "philips.com"],
  Sennheiser: ["sennheiser-hearing.com", "sennheiser.com"],
  Shure: ["shure.com"],
  Sony: ["sony.jp", "sony.co.jp"],
  Victor: ["victor.jp"],
  radius: ["radius.co.jp"],
};

/** 公式以外で表示を許可するサイト → ラベル */
const THIRD_PARTY_SITES: { domain: string; label: string; path?: RegExp }[] = [
  { domain: "kakaku.com", label: "価格.comで見る", path: /^\/item\/[A-Z0-9]+\/?$/ },
];

/** 検索結果・一覧ページや、広告クリック計測の付いた URL */
const SEARCH_PATH = /\/search(\/|$)|\/s\?|\/category\//i;
const SEARCH_PARAMS = ["q", "p", "keyword", "s_maker_cd", "k"];
const AD_CLICK_PARAMS = ["gclid", "gbraid", "wbraid", "gad_source", "fbclid", "yclid"];

function hostMatches(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

export function resolveOfficialLink(
  brand: string,
  rawUrl: string | null | undefined,
): OfficialLink | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (SEARCH_PATH.test(url.pathname + url.search)) return null;
  if (SEARCH_PARAMS.some((key) => url.searchParams.has(key))) return null;
  if (AD_CLICK_PARAMS.some((key) => url.searchParams.has(key))) return null;

  const hostname = url.hostname.toLowerCase();
  url.hash = "";
  const href = url.href;

  const officialDomains = BRAND_OFFICIAL_DOMAINS[brand] ?? [];
  if (officialDomains.some((domain) => hostMatches(hostname, domain))) {
    const isSupport = hostname.startsWith("support.") || /\/support\//i.test(url.pathname);
    return { href, label: `${brand}公式${isSupport ? "サポート" : "サイト"}` };
  }

  for (const site of THIRD_PARTY_SITES) {
    if (hostname === site.domain || hostname === `www.${site.domain}`) {
      if (site.path && !site.path.test(url.pathname)) return null;
      return { href, label: site.label };
    }
  }

  return null;
}
