import { useCallback, useEffect, useState } from 'react';
import { fetchBlockItems } from '../../api';
import type { ProductCardData } from '../../types';
import { ProductCard } from '../ProductCard';

interface ProductGridBlockProps {
  title: string;
  subtitle: string;
  endpoint: string;
  viewAllLabel: string;
  viewAllQuery: string;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (offerId: number) => void;
  onViewAll: (query: string) => void;
  addingOfferId: number | null;
}

export function ProductGridBlock({
  title,
  subtitle,
  endpoint,
  viewAllLabel,
  viewAllQuery,
  onOpenProduct,
  onQuickAdd,
  onViewAll,
  addingOfferId,
}: ProductGridBlockProps) {
  const [items, setItems] = useState<ProductCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchBlockItems<ProductCardData>(endpoint);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to load ${title}.`);
    } finally {
      setLoading(false);
    }
  }, [endpoint, title]);

  useEffect(() => {
    void load();
  }, [load]);

  const gridColsClass =
    items.length === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6';

  return (
    <section aria-label={title} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-[#c2b8e0]">{subtitle}</p>}
        </div>
        {viewAllLabel && (
          <button
            type="button"
            onClick={() => onViewAll(viewAllQuery)}
            className="whitespace-nowrap text-sm font-semibold text-[#fad318] underline-offset-4 hover:underline"
          >
            {viewAllLabel}
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-[320px] animate-pulse rounded-lg border border-[#3d2180] bg-[#1f0a4d]" />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center justify-between rounded-lg border border-[#3d2180] bg-[#1f0a4d] p-4 text-sm text-[#c2b8e0]">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-md bg-[#fad318] px-3 py-1.5 text-xs font-bold text-[#140732]"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-[#3d2180] bg-[#1f0a4d] p-8 text-center text-sm text-[#c2b8e0]">
          No products available in this block.
        </div>
      ) : (
        <div className={`grid gap-4 ${gridColsClass}`}>
          {items.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOpenProduct={onOpenProduct}
              onQuickAdd={onQuickAdd}
              busy={addingOfferId === product.lowestOfferId}
            />
          ))}
        </div>
      )}
    </section>
  );
}
