import { brandFromUrlParam, earphonePagePath } from "@/lib/brand-url";
import {
  findEarphoneByBrandAndName,
  getEarphonesByBrand,
} from "@/lib/earphones-data";

const PRODUCT_SCHEME = "product:";

/**
 * コラム本文のリンク先を、実在するページの内部パスに解決する。
 *
 * - `product:{ブランド}/{機種名}` → その機種の詳細ページ
 * - `/brands/{ブランド}...` → ブランドがデータにあるときだけそのまま
 * - その他の `/` 始まり → そのまま
 *
 * 解決できないとき（機種・ブランドがデータから消えた、外部 URL など）は null。
 * 呼び出し側はリンクにせずテキストだけを出す。
 */
export function resolveColumnLink(href: string): string | null {
  if (href.startsWith(PRODUCT_SCHEME)) {
    const rest = href.slice(PRODUCT_SCHEME.length);
    const slash = rest.indexOf("/");
    if (slash <= 0) return null;
    const brand = rest.slice(0, slash);
    const name = rest.slice(slash + 1);
    const earphone = findEarphoneByBrandAndName(brand, name);
    return earphone ? earphonePagePath(earphone.brand, earphone.id) : null;
  }

  if (!href.startsWith("/")) return null;

  const brandMatch = href.match(/^\/brands\/([^/?#]+)/);
  if (brandMatch) {
    const brand = brandFromUrlParam(brandMatch[1]);
    return getEarphonesByBrand(brand).length > 0 ? href : null;
  }

  return href;
}
