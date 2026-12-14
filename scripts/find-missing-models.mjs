// candidates.txt の機種名を既存カタログと突き合わせ、未登録候補を CSV 出力する。
// DB書き込み・外部アクセスは行わない（読み取りのみ）。
//
// 実行:
//   node scripts/find-missing-models.mjs
//
// 任意 env:
//   CANDIDATES   入力ファイル（既定: scripts/data/candidates.txt）
//   OUT          出力 CSV（既定: scripts/output/missing-models.csv）
//   CATALOG      カタログ JSON（既定: src/data/earphones.json）

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import {
  csvEscape,
  normalize,
  parseModelName,
} from "./lib/affiliate-match.mjs";

const CANDIDATES_PATH = resolve(
  process.cwd(),
  process.env.CANDIDATES?.trim() || "scripts/data/candidates.txt",
);
const OUT_PATH = resolve(
  process.cwd(),
  process.env.OUT?.trim() || "scripts/output/missing-models.csv",
);
const CATALOG_PATH = resolve(
  process.cwd(),
  process.env.CATALOG?.trim() || "src/data/earphones.json",
);

/** 末尾の色コード括弧（大文字1〜3文字）だけ除去。Ear (a) や (第2世代) は残す */
const COLOR_CODE_PAREN_RE =
  /\s*[\(（]([A-Z]{1,3}|BK|BL|WH|RD|GN|GR|SV|SL|GL|OG|PK|PU|YE|BE|NV)[\)）]\s*$/;

/** 角括弧のカラー／注記 */
const COLOR_BRACKET_RE = /[\[【][^\]】]*[\]】]/g;

const GENERATION_PATTERNS = [
  { re: /第\s*2\s*世代/gi, token: "gen2" },
  { re: /第\s*3\s*世代/gi, token: "gen3" },
  { re: /第\s*4\s*世代/gi, token: "gen4" },
  { re: /\b2nd\s*gen(?:eration)?\b/gi, token: "gen2" },
  { re: /\b3rd\s*gen(?:eration)?\b/gi, token: "gen3" },
  { re: /\b4th\s*gen(?:eration)?\b/gi, token: "gen4" },
  { re: /\bgen(?:eration)?\s*2\b/gi, token: "gen2" },
  { re: /\bgen(?:eration)?\s*3\b/gi, token: "gen3" },
  { re: /\bgen(?:eration)?\s*4\b/gi, token: "gen4" },
  { re: /\bgen\s*2\b/gi, token: "gen2" },
  { re: /\bgen\s*3\b/gi, token: "gen3" },
  { re: /\bmark\s*ii\b/gi, token: "mk2" },
  { re: /\bmk\s*ii\b/gi, token: "mk2" },
  { re: /\bmk\s*2\b/gi, token: "mk2" },
];

/**
 * 色表記のみ除去。製品名の括弧（Ear (a)、第2世代、ANCモデル等）は残す。
 */
export function preprocessCandidate(raw) {
  let s = String(raw ?? "").normalize("NFKC").trim();
  if (!s) return "";

  s = s.replace(COLOR_BRACKET_RE, " ");
  // コラボ区切りは空白化（中身は残す）
  s = s.replace(/\s*[×]\s+/g, " ");
  s = s.replace(COLOR_CODE_PAREN_RE, " ");
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

export function extractGeneration(str) {
  const s = String(str ?? "").normalize("NFKC");
  for (const { re, token } of GENERATION_PATTERNS) {
    if (re.test(s)) return token;
    re.lastIndex = 0;
  }
  return null;
}

export function stripGeneration(str) {
  let s = String(str ?? "").normalize("NFKC");
  for (const { re } of GENERATION_PATTERNS) {
    s = s.replace(re, " ");
    re.lastIndex = 0;
  }
  return s.replace(/\s+/g, " ").trim();
}

/** 比較用キー（世代は畳み込まず、色だけ除去） */
export function matchKey(str) {
  return normalize(preprocessCandidate(str));
}

/** 世代を除いたベース比較キー */
export function baseMatchKey(str) {
  return normalize(stripGeneration(preprocessCandidate(str)));
}

export function displayNormalized(str) {
  return preprocessCandidate(str).replace(/\s+/g, " ").trim();
}

function charBigrams(text) {
  const set = new Set();
  const t = String(text ?? "");
  for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2));
  return set;
}

export function jaccardBigram(a, b) {
  const A = charBigrams(a);
  const B = charBigrams(b);
  if (A.size === 0 && B.size === 0) return 1;
  let inter = 0;
  for (const g of A) if (B.has(g)) inter++;
  const union = A.size + B.size - inter;
  return union === 0 ? 0 : inter / union;
}

/** 型番っぽいトークン（英数字混合・十分な長さ） */
function modelCodeTokens(str) {
  const raw = String(str ?? "").normalize("NFKC");
  const parts = raw.split(/[\s\-_/／]+/).filter(Boolean);
  const out = [];
  for (const p of parts) {
    const n = normalize(p);
    if (!n) continue;
    if (/[a-z]/i.test(n) && /\d/.test(n) && n.length >= 4) out.push(n);
    else if (/^[a-z]{2,}\d+[a-z0-9]*$/i.test(n) && n.length >= 4) out.push(n);
  }
  return [...new Set(out)];
}

function generationsDiffer(a, b) {
  const ga = extractGeneration(a);
  const gb = extractGeneration(b);
  if (ga == null && gb == null) return false;
  return ga !== gb;
}

function loadCatalog() {
  if (!existsSync(CATALOG_PATH)) {
    console.error(`カタログが見つかりません: ${CATALOG_PATH}`);
    process.exit(1);
  }
  const data = JSON.parse(readFileSync(CATALOG_PATH, "utf-8"));
  const earphones = data.earphones ?? data;
  return earphones.map((ep) => {
    const name = String(ep.name ?? "").trim();
    const brand = String(ep.brand ?? "").trim();
    const { baseName } = parseModelName(name);
    return {
      brand,
      name,
      label: `${brand} | ${name}`,
      /** 完全一致用（フル名のみ。世代付き括弧を落としたキーは載せない） */
      keys: new Set(
        [matchKey(name), matchKey(`${brand} ${name}`)].filter(Boolean),
      ),
      codes: new Set([
        ...modelCodeTokens(name),
        ...modelCodeTokens(baseName),
      ]),
      primaryKey: matchKey(name),
      baseKey: baseMatchKey(name),
      baseNameKey: matchKey(baseName),
      generation: extractGeneration(name),
    };
  });
}

function loadCandidates() {
  if (!existsSync(CANDIDATES_PATH)) {
    console.error(`候補ファイルが見つかりません: ${CANDIDATES_PATH}`);
    process.exit(1);
  }
  return readFileSync(CANDIDATES_PATH, "utf-8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
}

/**
 * @returns {{ verdict: '登録済み'|'要確認'|'未登録', nearest: string|null, score: number }}
 */
export function judgeCandidate(raw, catalog) {
  const pre = preprocessCandidate(raw);
  const key = matchKey(raw);
  const baseKey = baseMatchKey(raw);
  const codes = modelCodeTokens(pre);
  const candidateGen = extractGeneration(raw);

  // Pass 1: 正規化キーの完全一致（世代込みのフル名）
  const exactHits = [];
  for (const ep of catalog) {
    if (ep.keys.has(key)) exactHits.push(ep);
  }
  if (exactHits.length > 0) {
    exactHits.sort((a, b) => b.primaryKey.length - a.primaryKey.length);
    return { verdict: "登録済み", nearest: exactHits[0].label, score: 1 };
  }

  // Pass 2: ソフト一致。世代差がある場合は要確認に格下げ
  /** @type {{ score: number, label: string, len: number, review: boolean }[]} */
  const softHits = [];
  let bestFuzzy = { score: 0, label: null, review: false };

  for (const ep of catalog) {
    const genDiff = generationsDiffer(raw, ep.name);

    // カタログ側フル名／ベース名が候補に含まれる
    if (ep.primaryKey.length >= 6 && key.includes(ep.primaryKey)) {
      softHits.push({
        score: 0.99,
        label: ep.label,
        len: ep.primaryKey.length,
        review: genDiff,
      });
      continue;
    }
    if (ep.baseNameKey.length >= 6 && key.includes(ep.baseNameKey)) {
      softHits.push({
        score: 0.98,
        label: ep.label,
        len: ep.baseNameKey.length,
        review: genDiff || candidateGen == null && ep.generation != null,
      });
      continue;
    }

    // 世代を除いたベース同士が一致（QuietComfort Ultra Earbuds ↔ …(第2世代)）
    if (
      baseKey &&
      baseKey.length >= 6 &&
      (baseKey === ep.baseKey ||
        baseKey === ep.baseNameKey ||
        ep.baseKey === baseKey)
    ) {
      softHits.push({
        score: 0.97,
        label: ep.label,
        len: baseKey.length,
        review: genDiff,
      });
      continue;
    }

    // 候補ベースがカタログフル名に含まれる／その逆（世代差は要確認）
    if (baseKey.length >= 6 && ep.primaryKey.includes(baseKey)) {
      softHits.push({
        score: 0.96,
        label: ep.label,
        len: baseKey.length,
        review: genDiff,
      });
      continue;
    }

    // 型番トークン一致
    const codeHit = codes.find(
      (c) =>
        ep.codes.has(c) ||
        ep.primaryKey.includes(c) ||
        ep.baseNameKey.includes(c),
    );
    if (codeHit) {
      softHits.push({
        score: 0.95,
        label: ep.label,
        len: codeHit.length,
        review: genDiff,
      });
      continue;
    }

    const score = Math.max(
      jaccardBigram(key, ep.primaryKey),
      jaccardBigram(baseKey, ep.baseKey),
      jaccardBigram(baseKey, ep.baseNameKey),
    );
    if (score > bestFuzzy.score) {
      bestFuzzy = {
        score,
        label: ep.label,
        review: genDiff && score >= 0.72,
      };
    }
  }

  if (softHits.length > 0) {
    softHits.sort((a, b) => b.len - a.len || b.score - a.score);
    const best = softHits[0];
    return {
      verdict: best.review ? "要確認" : "登録済み",
      nearest: best.label,
      score: best.score,
    };
  }

  if (bestFuzzy.score >= 0.88) {
    return {
      verdict: bestFuzzy.review ? "要確認" : "登録済み",
      nearest: bestFuzzy.label,
      score: bestFuzzy.score,
    };
  }
  if (bestFuzzy.score >= 0.72) {
    return {
      verdict: "要確認",
      nearest: bestFuzzy.label,
      score: bestFuzzy.score,
    };
  }
  return {
    verdict: "未登録",
    nearest: bestFuzzy.score >= 0.4 ? bestFuzzy.label : null,
    score: bestFuzzy.score,
  };
}

function main() {
  const catalog = loadCatalog();
  const candidates = loadCandidates();
  console.log(`カタログ: ${catalog.length}件 (${CATALOG_PATH})`);
  console.log(`候補: ${candidates.length}件 (${CANDIDATES_PATH})`);

  const rows = [];
  const counts = { 登録済み: 0, 要確認: 0, 未登録: 0 };

  for (const raw of candidates) {
    const { verdict, nearest, score } = judgeCandidate(raw, catalog);
    counts[verdict] += 1;
    rows.push({
      入力名: raw,
      正規化後の名前: displayNormalized(raw),
      判定: verdict,
      近い既存レコード名: nearest ?? "",
    });
    console.log(
      `[${verdict}] ${raw} → ${nearest ?? "-"} (${score.toFixed(3)})`,
    );
  }

  const headers = ["入力名", "正規化後の名前", "判定", "近い既存レコード名"];
  const lines = [
    headers.map(csvEscape).join(","),
    ...rows.map((r) => headers.map((h) => csvEscape(r[h])).join(",")),
  ];

  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, `${lines.join("\n")}\n`, "utf-8");

  console.log(
    `\n集計: 登録済み=${counts.登録済み} / 要確認=${counts.要確認} / 未登録=${counts.未登録}`,
  );
  console.log(`出力: ${OUT_PATH}`);
}

const isDirectRun =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  main();
}
