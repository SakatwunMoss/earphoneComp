import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { resolveColumnLink } from "@/lib/column-links";
import { columns } from "@/lib/columns";
import { findEarphoneByBrandAndName } from "@/lib/earphones-data";

describe("コラムのリンクと関連製品", () => {
  for (const column of columns) {
    it(`${column.slug}: 本文のリンクがすべて実在ページに解決できる`, () => {
      for (const match of column.body.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
        assert.ok(
          resolveColumnLink(match[2]),
          `「${match[1]}」(${match[2]}) のリンク先が見つからない`,
        );
      }
    });

    it(`${column.slug}: 関連製品がすべてデータにある`, () => {
      for (const { brand, name } of column.relatedProducts ?? []) {
        assert.ok(
          findEarphoneByBrandAndName(brand, name),
          `${brand} ${name} が earphones.json にない`,
        );
      }
    });
  }
});
