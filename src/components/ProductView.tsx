import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Globe2, Monitor, ShieldCheck, Star, Zap } from 'lucide-react';
import { fetchProductBySlug, formatMoney } from '../api';
import type { ProductDetailData } from '../types';
import { CoverArt } from './CoverArt';
import { FlowProgress } from './FlowProgress';
import { ProductCard } from './ProductCard';

interface ProductViewProps {
  slug: string;
  onBack: () => void;
  onOpenProduct: (slug: string) => void;
  onAddToCart: (offerId: number, goToCart: boolean) => void;
  addingOfferId: number | null;
}

export function ProductView({
  slug,
  onBack,
  onOpenProduct,
  onAddToCart,
  addingOfferId,
}: ProductViewProps) {
  const [product, setProduct] = useState<ProductDetailData | null>(null);
  const [selectedOfferId, setSelectedOfferId] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProductBySlug(slug);
      setProduct(res.product);
      setSelectedOfferId(res.product.offers[0]?.id ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load product.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-48 animate-pulse rounded bg-[#27105c]" />
        <div className="grid gap-8 lg:grid-cols-[340px_1fr_340px]">
          <div className="aspect-[3/4] animate-pulse rounded-xl bg-[#1f0a4d]" />
          <div className="h-80 animate-pulse rounded-xl bg-[#1f0a4d]" />
          <div className="h-72 animate-pulse rounded-xl bg-[#1f0a4d]" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="rounded-xl border border-[#3d2180] bg-[#1f0a4d] p-10 text-center">
        <p className="text-sm text-[#e0d9f5]">{error || 'Product not found.'}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 rounded-md bg-[#fad318] px-5 py-2.5 text-sm font-bold text-[#140732]"
        >
          Back to store
        </button>
      </div>
    );
  }

  const activeOffer = product.offers.find((o) => o.id === selectedOfferId) ?? product.offers[0];
  const discountPct =
    product.msrpCents > activeOffer.priceCents
      ? Math.round(((product.msrpCents - activeOffer.priceCents) / product.msrpCents) * 100)
      : 0;
  const cashbackCents = Math.round((activeOffer.priceCents * product.cashbackPct) / 100);

  return (
    <div className="space-y-10">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-[#c2b8e0] hover:text-[#fad318]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to marketplace
        </button>
        <FlowProgress current="product" />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[300px_1fr_340px]">
        <div className="overflow-hidden rounded-xl border border-[#3d2180] bg-[#1f0a4d]">
          <div className="aspect-[3/4] w-full">
            <CoverArt
              title={product.title}
              platform={product.platform}
              region={product.region}
              imageUrl={product.imageUrl}
              artTheme={product.artTheme}
              artAccent={product.artAccent}
              productType={product.productType}
            />
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#c2b8e0]">
              {product.publisher} · {product.releaseYear} · {product.category}
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
              {product.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#e0d9f5]">
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 text-[#fad318]" />
                <span className="tabular-nums font-semibold">{product.ratingAvg.toFixed(1)}</span>
                <span className="text-[#c2b8e0]">({product.ratingCount.toLocaleString()} reviews)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5 text-[#63e3b4]" />
                {product.platform}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="h-3.5 w-3.5 text-[#63e3b4]" />
                {product.region}
              </span>
            </div>
          </div>

          <p className="max-w-[65ch] text-sm leading-relaxed text-[#e0d9f5] sm:text-base">
            {product.description}
          </p>

          <div className="space-y-3 border-t border-[#3d2180] pt-5">
            <h2 className="font-display text-lg font-bold text-white">
              Seller offers ({product.offers.length})
            </h2>
            <div className="divide-y divide-[#341a72] overflow-hidden rounded-lg border border-[#3d2180] bg-[#1f0a4d]">
              {product.offers.map((offer) => {
                const selected = offer.id === activeOffer.id;
                return (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => setSelectedOfferId(offer.id)}
                    className={`flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors ${
                      selected ? 'bg-[#2f146f]' : 'hover:bg-[#27105c]'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{offer.sellerName}</p>
                      <p className="mt-0.5 text-xs text-[#c2b8e0] tabular-nums">
                        {offer.sellerRating.toFixed(1)}% positive · {offer.completedOrders.toLocaleString()} orders · {offer.stockQty} in stock
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-base font-bold text-white tabular-nums">
                        {formatMoney(offer.priceCents)}
                      </span>
                      <span className={`text-xs font-semibold ${selected ? 'text-[#fad318]' : 'text-[#c2b8e0]'}`}>
                        {selected ? 'Selected' : 'Select'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-6 border-t border-[#3d2180] pt-5 sm:grid-cols-2">
            <div>
              <h3 className="font-display text-sm font-bold text-white">How to activate</h3>
              <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#c2b8e0]">
                {product.activationSteps.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono font-bold text-[#fad318]">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-white">Requirements & compatibility</h3>
              <p className="mt-2.5 text-xs leading-relaxed text-[#c2b8e0]">
                {product.systemRequirements}
              </p>
            </div>
          </div>
        </div>

        <aside className="sticky top-24 space-y-5 rounded-xl border border-[#4f2ca8] bg-[#1f0a4d] p-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#c2b8e0]">Selected seller: {activeOffer.sellerName}</p>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-3xl font-extrabold text-white tabular-nums">
                {formatMoney(activeOffer.priceCents)}
              </span>
              {discountPct > 0 && (
                <>
                  <span className="font-mono text-sm text-[#a99cd1] line-through tabular-nums">
                    {formatMoney(product.msrpCents)}
                  </span>
                  <span className="rounded-sm bg-[#fad318] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#140732]">
                    -{discountPct}%
                  </span>
                </>
              )}
            </div>
            <p className="text-xs font-medium text-[#63e3b4] tabular-nums">
              Earn {formatMoney(cashbackCents)} ({product.cashbackPct}% cashback)
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={addingOfferId === activeOffer.id}
              onClick={() => onAddToCart(activeOffer.id, true)}
              className="w-full rounded-md bg-[#fad318] px-5 py-3 text-sm font-extrabold text-[#140732] transition-colors hover:bg-[#ffe047] disabled:opacity-60"
            >
              Buy now
            </button>
            <button
              type="button"
              disabled={addingOfferId === activeOffer.id}
              onClick={() => onAddToCart(activeOffer.id, false)}
              className="w-full rounded-md border border-[#5b3fa3] bg-transparent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#fad318] hover:text-[#fad318] disabled:opacity-60"
            >
              Add to cart
            </button>
          </div>

          <div className="space-y-2.5 border-t border-[#341a72] pt-4 text-xs text-[#c2b8e0]">
            <p className="flex items-center gap-2">
              <Zap className="h-4 w-4 shrink-0 text-[#fad318]" />
              <span>Instant digital key delivery after payment</span>
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#63e3b4]" />
              <span>Valid for {product.region} activation on {product.platform}</span>
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#63e3b4]" />
              <span>Sign-in required at checkout to bind keys</span>
            </p>
          </div>
        </aside>
      </div>

      {product.related.length > 0 && (
        <section className="space-y-4 border-t border-[#3d2180] pt-8">
          <h2 className="font-display text-2xl font-bold text-white">Related keys</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {product.related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onOpenProduct={onOpenProduct}
                onQuickAdd={(offerId) => onAddToCart(offerId, false)}
                busy={addingOfferId === item.lowestOfferId}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
