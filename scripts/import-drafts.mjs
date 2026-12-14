// scripts/output/drafts の下書き JSON を earphones テーブルへ投入する。
// デフォルトは dry-run（表示のみ）。本番投入は --execute を明示する。
//
// 実行例:
//   node scripts/import-drafts.mjs
//   node scripts/import-drafts.mjs scripts/output/drafts/sony-linkbuds-s.json
//   node scripts/import-drafts.mjs --execute
//   node scripts/import-drafts.mjs --execute scripts/output/drafts/*.json
//
// 注意:
//   - "_" 始まりのキーは投入しない
//   - scripts/output/drafts/_hold/ は自動対象外（直下の *.json のみ）
//   - 同名 (brand+name) が既にあればスキップして警告

import { createClient } from "@supabase/supabase-js";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "fs";
import { basename, dirname, resolve } from "path";

const INSERT_COLUMNS = [
  "name",
  "brand",
  "price",
  "url",
  "rakuten_url",
  "rakuten_price",
  "rakuten_updated_at",
  "yahoo_url",
  "yahoo_price",
  "yahoo_updated_at",
  "image_url",
  "category",
  "noise_cancelling",
  "battery_life",
  "water_resistance",
  "description",
  "long_description",
];

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

function parseArgs(argv) {
  const flags = new Set();
  const files = [];
  for (const arg of argv) {
    if (arg.startsWith("--")) flags.add(arg);
    else files.push(arg);
  }
  const execute = flags.has("--execute");
  const dryRun = !execute || flags.has("--dry-run");
  if (flags.has("--execute") && flags.has("--dry-run")) {
    console.error("--execute と --dry-run は同時に指定できません");
    process.exit(1);
  }
  return { execute: !dryRun, dryRun, files, help: flags.has("--help") };
}

function defaultDraftFiles() {
  const dir = resolve(process.cwd(), "scripts/output/drafts");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
    .map((f) => resolve(dir, f))
    .sort();
}

function toInsertRow(draft, sourcePath) {
  /** @type {Record<string, unknown>} */
  const row = {};
  for (const col of INSERT_COLUMNS) {
    if (Object.prototype.hasOwnProperty.call(draft, col)) {
      row[col] = draft[col];
    } else {
      row[col] = null;
    }
  }
  if (row.name == null || String(row.name).trim() === "") {
    throw new Error(`name が空です: ${sourcePath}`);
  }
  if (row.brand == null || String(row.brand).trim() === "") {
    throw new Error(`brand が空です: ${sourcePath}`);
  }
  if (typeof row.noise_cancelling !== "boolean") {
    throw new Error(
      `noise_cancelling は boolean 必須です: ${sourcePath} (got ${row.noise_cancelling})`,
    );
  }
  if (row.category == null || String(row.category).trim() === "") {
    throw new Error(`category が空です: ${sourcePath}`);
  }
  return row;
}

function formatPreview(row) {
  return {
    brand: row.brand,
    name: row.name,
    price: row.price,
    category: row.category,
    noise_cancelling: row.noise_cancelling,
    battery_life: row.battery_life,
    water_resistance: row.water_resistance,
    url: row.url,
    image_url: row.image_url,
    description:
      row.description == null
        ? null
        : `${String(row.description).slice(0, 60)}…`,
    long_description:
      row.long_description == null
        ? null
        : `${String(row.long_description).slice(0, 60)}…`,
  };
}

async function main() {
  loadEnvLocal();
  const { execute, dryRun, files, help } = parseArgs(process.argv.slice(2));

  if (help) {
    console.log(`Usage:
  node scripts/import-drafts.mjs [--dry-run|--execute] [json...]

Default: dry-run, scripts/output/drafts/*.json (_hold 除外)
`);
    process.exit(0);
  }

  const targets = (files.length > 0 ? files : defaultDraftFiles()).map((f) =>
    resolve(process.cwd(), f),
  );

  if (targets.length === 0) {
    console.error("投入対象の JSON がありません");
    process.exit(1);
  }

  const rows = [];
  for (const path of targets) {
    if (!existsSync(path)) {
      console.error(`ファイルなし: ${path}`);
      process.exit(1);
    }
    if (path.includes(`${"/"}drafts/_hold${"/"}`) || path.includes("drafts\\_hold\\")) {
      console.warn(`SKIP (hold): ${path}`);
      continue;
    }
    const draft = JSON.parse(readFileSync(path, "utf-8"));
    const row = toInsertRow(draft, path);
    rows.push({ path, row, draft });
  }

  if (rows.length === 0) {
    console.error("有効な下書きがありません");
    process.exit(1);
  }

  console.log(`モード: ${dryRun ? "DRY-RUN（書き込みなし）" : "EXECUTE（INSERT実行）"}`);
  console.log(`対象: ${rows.length}件\n`);

  const SUPABASE_URL =
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const SUPABASE_KEY =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.error(
      "SUPABASE_URL（または NEXT_PUBLIC_SUPABASE_URL）と " +
        "SUPABASE_SERVICE_ROLE_KEY（または NEXT_PUBLIC_SUPABASE_ANON_KEY）が必要です",
    );
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

  const { data: existing, error: fetchError } = await supabase
    .from("earphones")
    .select("id, brand, name");
  if (fetchError) {
    console.error("既存レコード取得失敗:", fetchError.message);
    process.exit(1);
  }

  const existingKeys = new Set(
    (existing ?? []).map(
      (e) => `${String(e.brand).trim()}|${String(e.name).trim()}`,
    ),
  );

  const toInsert = [];
  const skipped = [];

  for (const item of rows) {
    const key = `${item.row.brand}|${item.row.name}`;
    if (existingKeys.has(key)) {
      skipped.push(item);
      console.warn(`SKIP 既存あり: ${key} (${basename(item.path)})`);
      continue;
    }
    toInsert.push(item);
    console.log(`INSERT予定: ${key}`);
    console.log(JSON.stringify(formatPreview(item.row), null, 2));
  }

  console.log(
    `\n集計: 投入予定=${toInsert.length} / スキップ=${skipped.length} / 読込=${rows.length}`,
  );

  const outDir = resolve(process.cwd(), "scripts/output");
  mkdirSync(outDir, { recursive: true });
  const previewPath = resolve(outDir, "import-drafts-preview.json");
  writeFileSync(
    previewPath,
    `${JSON.stringify(
      {
        mode: dryRun ? "dry-run" : "execute",
        generated_at: new Date().toISOString(),
        insert: toInsert.map((i) => ({
          source: i.path,
          row: i.row,
        })),
        skipped: skipped.map((i) => ({
          source: i.path,
          brand: i.row.brand,
          name: i.row.name,
        })),
      },
      null,
      2,
    )}\n`,
    "utf-8",
  );
  console.log(`プレビュー出力: ${previewPath}`);

  if (dryRun) {
    console.log("\nDRY-RUN のため DB への書き込みは行いません。本番は --execute を指定してください。");
    return;
  }

  if (toInsert.length === 0) {
    console.log("投入対象なし");
    return;
  }

  const payload = toInsert.map((i) => i.row);
  const { data: inserted, error: insertError } = await supabase
    .from("earphones")
    .insert(payload)
    .select("id, brand, name");

  if (insertError) {
    console.error("INSERT 失敗:", insertError.message);
    process.exit(1);
  }

  console.log(`\nINSERT 完了: ${(inserted ?? []).length}件`);
  for (const row of inserted ?? []) {
    console.log(`  ${row.id}  ${row.brand} | ${row.name}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
