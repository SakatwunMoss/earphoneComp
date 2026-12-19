#!/usr/bin/env node
/**
 * ビルド済みサイトを起動した状態で内部リンクをクロールし、
 * AdSense「Site Behavior: Navigation」に引っかかりやすい問題を検出する。
 *
 *   npm run build && npx next start -p 3917 &
 *   npm run check-links -- http://localhost:3917
 *
 * 検出するもの:
 *   - 内部リンク先が 200 以外（404 / 5xx / リダイレクト）
 *   - href="#"・空 href・javascript: リンク
 *   - 「準備中」「Coming soon」などの未完成表示
 *   - 本文がほぼ空のページ
 *   - 旧ドメイン（earphone-comp.vercel.app）への絶対 URL
 *   - sitemap.xml に載っている URL が 200 でない / noindex
 *   - 外部リンク: アフィリエイト URL に rel="sponsored" がない、
 *     楽天・Yahoo! の検索結果ページへのリンク
 * 1 件でも見つかれば exit 1。
 */

const BASE = new URL(process.argv[2] ?? "http://localhost:3000");
const SITE_ORIGINS = new Set([BASE.origin, "https://earphone-compare.com"]);
const OLD_DOMAIN = /earphone-comp\.vercel\.app/i;
const PLACEHOLDER = /準備中|coming soon|今後対応予定|工事中|under construction|lorem ipsum/i;
const AFFILIATE_HOST = /(hb\.afl\.rakuten\.co\.jp|ck\.jp\.ap\.valuecommerce\.com|afl\.rakuten|valuecommerce|amzn\.to|amazon\.co\.jp\/.*tag=)/i;
const SEARCH_PAGE = /search\.rakuten\.co\.jp|shopping\.yahoo\.co\.jp\/search|[?&](s_maker_cd|p|q|keyword)=/i;
const MAX_PAGES = 2000;
const CONCURRENCY = 8;

const problems = [];
const report = (type, page, detail) => problems.push({ type, page, detail });

function decodeEntities(s) {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

function extractAnchors(html) {
  const anchors = [];
  const markup = html.replace(/<script[\s\S]*?<\/script>/gi, " ");
  for (const m of markup.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attrs = m[1];
    const get = (name) => {
      const r = attrs.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"));
      return r ? decodeEntities(r[2] ?? r[3] ?? "") : null;
    };
    const text = m[2].replace(/<span class="sr-only">[\s\S]*?<\/span>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    anchors.push({ href: get("href"), rel: get("rel") ?? "", text });
  }
  return anchors;
}

function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<header[\s\S]*?<\/header>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchPage(url) {
  const res = await fetch(url, { redirect: "manual", headers: { "user-agent": "check-links" } });
  const body = res.headers.get("content-type")?.includes("text/html") ? await res.text() : "";
  return { status: res.status, location: res.headers.get("location"), body };
}

function normalizeInternal(href, from) {
  const u = new URL(href, from);
  if (!SITE_ORIGINS.has(u.origin)) return null;
  const local = new URL(u.pathname + u.search, BASE);
  return local.href;
}

const seen = new Set();
const queue = [];
const linkedFrom = new Map();
const enqueue = (url, from) => {
  if (!linkedFrom.has(url)) linkedFrom.set(url, from);
  if (seen.has(url) || seen.size >= MAX_PAGES) return;
  seen.add(url);
  queue.push(url);
};

async function crawlOne(url) {
  let page;
  try {
    page = await fetchPage(url);
  } catch (e) {
    report("fetch-error", url, String(e));
    return;
  }
  const from = linkedFrom.get(url) ?? "(start)";
  if (page.status >= 300 && page.status < 400) {
    report("internal-redirect", url, `${page.status} → ${page.location}（リンク元: ${from}）`);
    return;
  }
  if (page.status !== 200) {
    report("broken-internal-link", url, `HTTP ${page.status}（リンク元: ${from}）`);
    return;
  }
  const html = page.body;
  if (OLD_DOMAIN.test(html)) report("old-domain", url, "earphone-comp.vercel.app が含まれる");
  const text = visibleText(html);
  const placeholder = text.match(PLACEHOLDER);
  if (placeholder) report("placeholder", url, `「${placeholder[0]}」を含む`);
  if (text.length < 200) report("thin-page", url, `本文 ${text.length} 文字`);

  for (const a of extractAnchors(html)) {
    const href = a.href?.trim() ?? "";
    if (!href || href === "#" || /^javascript:/i.test(href)) {
      report("dead-anchor", url, `href="${href}" text="${a.text}"`);
      continue;
    }
    if (href.startsWith("#") || /^(mailto|tel):/i.test(href)) continue;
    const internal = normalizeInternal(href, url);
    if (internal) {
      enqueue(internal, url);
      continue;
    }
    // 外部リンク
    const rel = a.rel.toLowerCase();
    if (AFFILIATE_HOST.test(href) && !rel.includes("sponsored")) {
      report("affiliate-without-sponsored", url, `${a.text} → ${href}`);
    }
    let dest = href;
    try {
      const u = new URL(href);
      dest = u.searchParams.get("pc") ?? u.searchParams.get("vc_url") ?? href;
    } catch {
      report("invalid-external-url", url, href);
      continue;
    }
    if (SEARCH_PAGE.test(dest)) report("links-to-search-results", url, `${a.text} → ${dest}`);
    if (/[?&](gclid|gbraid|gad_source)=/.test(dest)) report("ad-click-tracking-url", url, `${a.text} → ${dest}`);
    if (/のページ$/.test(a.text) && !a.text.includes("お問い合わせ")) report("ambiguous-link-label", url, `「${a.text}」→ ${dest}`);
  }
}

async function checkSitemap() {
  const res = await fetch(new URL("/sitemap.xml", BASE));
  if (!res.ok) {
    report("sitemap", "/sitemap.xml", `HTTP ${res.status}`);
    return [];
  }
  const xml = await res.text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decodeEntities(m[1]));
  for (const loc of urls) {
    if (OLD_DOMAIN.test(loc)) report("sitemap-old-domain", loc, "");
    const local = normalizeInternal(loc, BASE);
    if (!local) {
      report("sitemap-foreign-url", loc, "");
      continue;
    }
    const page = await fetchPage(local);
    if (page.status !== 200) report("sitemap-non-200", loc, `HTTP ${page.status}`);
    else if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(page.body)) report("sitemap-noindex", loc, "");
    enqueue(local, "sitemap.xml");
  }
  return urls;
}

async function main() {
  enqueue(BASE.href, "(start)");
  const sitemapUrls = await checkSitemap();
  while (queue.length > 0) {
    const batch = queue.splice(0, CONCURRENCY);
    await Promise.all(batch.map(crawlOne));
  }

  // 内部リンクから到達できるのに sitemap にない URL（クエリなし）
  const sitemapPaths = new Set(sitemapUrls.map((u) => new URL(u).pathname));
  const orphanCandidates = [...seen]
    .map((u) => new URL(u))
    .filter((u) => !u.search && !sitemapPaths.has(u.pathname))
    .map((u) => u.pathname);

  console.log(`crawled ${seen.size} URLs, sitemap ${sitemapUrls.length} URLs`);
  if (orphanCandidates.length) {
    console.log(`\n[info] sitemap 未掲載のページ (${orphanCandidates.length}):`);
    for (const p of orphanCandidates.sort()) console.log("  " + p);
  }
  const grouped = Object.groupBy(problems, (p) => p.type);
  for (const [type, list] of Object.entries(grouped)) {
    const unique = [...new Map(list.map((p) => [`${p.detail}`, p])).values()];
    console.log(`\n[${type}] ${list.length} 件（重複除外 ${unique.length}）`);
    for (const p of unique.slice(0, 30)) console.log(`  ${p.page}  ${p.detail}`);
  }
  process.exit(problems.length ? 1 : 0);
}

main();
