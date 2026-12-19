import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { resolveOfficialLink } from "@/lib/official-link";

describe("resolveOfficialLink", () => {
  it("ブランドの公式ドメインは「{ブランド}公式サイト」", () => {
    assert.deepEqual(resolveOfficialLink("JBL", "https://jp.jbl.com/TOUR-PRO-3.html"), {
      href: "https://jp.jbl.com/TOUR-PRO-3.html",
      label: "JBL公式サイト",
    });
    assert.equal(
      resolveOfficialLink("Google", "https://store.google.com/jp/product/pixel_buds_pro_2?hl=ja")?.label,
      "Google公式サイト",
    );
  });

  it("サポートページは「公式サポート」", () => {
    assert.equal(
      resolveOfficialLink("Nothing", "https://support.nothing.tech/hc/ja/categories/1-CMF-Buds-Neo")?.label,
      "Nothing公式サポート",
    );
  });

  it("価格.com は商品ページだけ許可", () => {
    assert.equal(resolveOfficialLink("Sony", "https://kakaku.com/item/J0000045600/")?.label, "価格.comで見る");
    assert.equal(resolveOfficialLink("Jabra", "https://review.kakaku.com/review/J0000037714/"), null);
  });

  it("他ブランドの公式ドメインやブログ・ニュースは出さない", () => {
    assert.equal(resolveOfficialLink("Beats", "https://www.sony.jp/x"), null);
    assert.equal(resolveOfficialLink("Sennheiser", "https://kajetblog.com/momentum-true-wireless-4-review/"), null);
    assert.equal(resolveOfficialLink("Philips", "https://www.phileweb.com/news/d-av/202508/22/63299.html"), null);
  });

  it("検索結果ページ・広告クリック URL・不正な URL は出さない", () => {
    assert.equal(resolveOfficialLink("Philips", "https://www.philips.co.jp/search?q=tat"), null);
    assert.equal(resolveOfficialLink("Sony", "https://www.sony.jp/x/?gclid=abc"), null);
    assert.equal(resolveOfficialLink("Sony", "http://www.sony.jp/x/"), null);
    assert.equal(resolveOfficialLink("Sony", "not a url"), null);
    assert.equal(resolveOfficialLink("Sony", "  "), null);
    assert.equal(resolveOfficialLink("Sony", null), null);
  });

  it("末尾の # は取り除く", () => {
    assert.equal(resolveOfficialLink("Sony", "https://www.sony.jp/x/#")?.href, "https://www.sony.jp/x/");
  });
});
