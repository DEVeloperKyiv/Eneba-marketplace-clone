import type { ProductCardData } from '../types';
import { formatMoney } from '../api';
import { CoverArt } from './CoverArt';

interface ProductCardProps {
  product: ProductCardData;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (offerId: number) => void;
  busy?: boolean;
}

export function ProductCard({ product, onOpenProduct, onQuickAdd, busy = false }: ProductCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-[#3d2180] bg-[#1f0a4d] transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:border-[#fad318]/70">
      <button
        type="button"
        onClick={() => onOpenProduct(product.slug)}
        className="relative aspect-[3/4] w-full overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fad318]"
      >
        <CoverArt
          title={product.title}
          platform={product.platform}
          region={product.region}
          imageUrl={product.imageUrl}
          artTheme={product.artTheme}
          artAccent={product.artAccent}
          productType={product.productType}
        />
        {product.discountPct > 0 && (
          <span className="absolute right-2.5 top-2.5 rounded-sm bg-[#fad318] px-2 py-0.5 font-mono text-[11px] font-bold text-[#140732] tabular-nums">
            -{product.discountPct}%
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs text-[#c2b8e0]">
          <span className="truncate">{product.platform}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{product.region}</span>
        </div>

        <button
          type="button"
          onClick={() => onOpenProduct(product.slug)}
          className="mb-3 line-clamp-2 min-h-[2.5rem] text-left font-display text-[15px] font-semibold leading-snug text-white transition-colors hover:text-[#fad318]"
        >
          {product.title}
        </button>

        <div className="mt-auto border-t border-[#341a72] pt-3">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-lg font-bold text-white tabular-nums">
                  {formatMoney(product.lowestPriceCents)}
                </span>
                {product.discountPct > 0 && (
                  <span className="font-mono text-xs text-[#a99cd1] line-through tabular-nums">
                    {formatMoney(product.msrpCents)}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#63e3b4] tabular-nums">
                {product.cashbackPct}% cashback · {product.offerCount} {product.offerCount === 1 ? 'offer' : 'offers'}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onQuickAdd(product.lowestOfferId)}
              className="shrink-0 whitespace-nowrap rounded-md bg-[#fad318] px-3 py-1.5 text-xs font-bold text-[#140732] transition-colors hover:bg-[#ffe047] disabled:opacity-60"
            >
              Add
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
