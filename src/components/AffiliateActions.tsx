import { PrLabel } from "@/components/AdDisclosure";
import { AffiliateButton } from "@/components/AffiliateButton";
import {
  formatAffiliatePriceLine,
  normalizeExternalUrl,
  type AffiliateDensity,
  type AffiliatePlacement,
  type AffiliateProduct,
  type AffiliateProvider,
} from "@/lib/affiliate-display";
import { resolveOfficialLink } from "@/lib/official-link";

type ShopLink = {
  provider: AffiliateProvider;
  href: string;
  priceLabel: string | null;
};

type AffiliateActionsProps = {
  product: AffiliateProduct;
  placement: AffiliatePlacement;
  /** default: 詳細向けの縦積み。compact: カード向けの横並び。 */
  density?: AffiliateDensity;
  /** compact でも横並びせず、列の幅に合わせて縦に積む。 */
  stack?: boolean;
  className?: string;
};

function shopLinks(product: AffiliateProduct): ShopLink[] {
  const links: ShopLink[] = [];

  const rakutenUrl = normalizeExternalUrl(product.rakuten_url);
  if (rakutenUrl) {
    links.push({
      provider: "rakuten",
      href: rakutenUrl,
      priceLabel: formatAffiliatePriceLine(
        product.rakuten_price,
        product.rakuten_updated_at,
      ),
    });
  }

  const yahooUrl = normalizeExternalUrl(product.yahoo_url);
  if (yahooUrl) {
    links.push({
      provider: "yahoo",
      href: yahooUrl,
      priceLabel: formatAffiliatePriceLine(
        product.yahoo_price,
        product.yahoo_updated_at,
      ),
    });
  }

  return links;
}

export function AffiliateActions({
  product,
  placement,
  density = "default",
  stack = false,
  className = "",
}: AffiliateActionsProps) {
  const shops = shopLinks(product);
  const official = resolveOfficialLink(product.brand, product.url);
  const compact = density === "compact";

  if (shops.length === 0 && !official) {
    return null;
  }

  const shopLayout =
    compact && !stack && shops.length > 1
      ? "grid grid-cols-2 gap-2"
      : compact
        ? "flex flex-col gap-2"
        : "flex w-full max-w-md flex-col gap-4";

  return (
    <div className={className}>
      {shops.length > 0 ? (
        <>
          <p className="mb-1">
            <PrLabel />
          </p>
          <div className={shopLayout}>
            {shops.map((shop) => (
              <AffiliateButton
                key={shop.provider}
                href={shop.href}
                provider={shop.provider}
                productId={product.id}
                productName={product.name}
                placement={placement}
                density={density}
                priceLabel={shop.priceLabel}
              />
            ))}
          </div>
        </>
      ) : null}
      {official ? (
        <p className={shops.length > 0 ? "mt-2" : ""}>
          <a
            href={official.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-gray-500 underline decoration-gray-300 underline-offset-2 transition-colors hover:text-gray-700"
          >
            {official.label}
            <span className="sr-only">（新しいタブで開きます）</span>
          </a>
        </p>
      ) : null}
    </div>
  );
}
