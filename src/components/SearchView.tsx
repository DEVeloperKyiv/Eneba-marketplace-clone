import { useCallback, useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { fetchSearch } from '../api';
import type { ProductCardData, SearchFacets } from '../types';
import { ProductCard } from './ProductCard';

interface SearchViewProps {
  queryString: string;
  onUpdateQuery: (nextQueryString: string) => void;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (offerId: number) => void;
  addingOfferId: number | null;
}

export function SearchView({
  queryString,
  onUpdateQuery,
  onOpenProduct,
  onQuickAdd,
  addingOfferId,
}: SearchViewProps) {
  const [items, setItems] = useState<ProductCardData[]>([]);
  const [total, setTotal] = useState(0);
  const [facets, setFacets] = useState<SearchFacets>({ platforms: [], regions: [], categories: [] });
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const params = new URLSearchParams(queryString);
  const q = params.get('q') || '';
  const platform = params.get('platform') || 'all';
  const region = params.get('region') || 'all';
  const category = params.get('category') || 'all';
  const type = params.get('type') || 'all';
  const dealsOnly = params.get('deals') === '1';
  const sort = params.get('sort') || 'best_selling';

  const load = useCallback(async (isRetry = false) => {
    if (isRetry) {
      setRetrying(true);
    } else {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await fetchSearch(new URLSearchParams(queryString));
      setItems(res.items);
      setTotal(res.total);
      setFacets(res.facets);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search request failed.');
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  }, [queryString]);

  useEffect(() => {
    void load();
  }, [load]);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(queryString);
    if (!value || value === 'all' || value === '0') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    onUpdateQuery(next.toString());
  };

  const clearFilters = () => {
    onUpdateQuery('');
  };

  const hasActiveFilters = Boolean(q || platform !== 'all' || region !== 'all' || category !== 'all' || type !== 'all' || dealsOnly);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#3d2180] pb-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white">
            {q ? `Results for "${q}"` : dealsOnly ? 'Daily deals' : type === 'gift_card' ? 'Gift cards & top-ups' : 'Browse catalog'}
          </h1>
          <p className="mt-1 text-sm text-[#c2b8e0] tabular-nums">
            {total} {total === 1 ? 'digital product' : 'digital products'} available
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="search-sort" className="text-xs font-medium text-[#c2b8e0]">
            Sort by
          </label>
          <select
            id="search-sort"
            value={sort}
            onChange={(e) => setParam('sort', e.target.value)}
            className="rounded-md border border-[#4f2ca8] bg-[#1f0a4d] px-3 py-2 text-sm text-white focus:border-[#fad318] focus:outline-none"
          >
            <option value="best_selling">Best selling</option>
            <option value="discount_desc">Biggest discount</option>
            <option value="price_asc">Lowest price</option>
            <option value="price_desc">Highest price</option>
            <option value="rating_desc">Top rated</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-5 rounded-lg border border-[#3d2180] bg-[#1f0a4d] p-5 h-fit">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-white">
              <SlidersHorizontal className="h-4 w-4 text-[#fad318]" />
              Filters
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#fad318] hover:underline"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-platform" className="block text-xs font-semibold text-[#c2b8e0]">
              Platform
            </label>
            <select
              id="filter-platform"
              value={platform}
              onChange={(e) => setParam('platform', e.target.value)}
              className="w-full rounded-md border border-[#4f2ca8] bg-[#140732] px-3 py-2 text-sm text-white focus:border-[#fad318] focus:outline-none"
            >
              <option value="all">All platforms</option>
              {facets.platforms.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-region" className="block text-xs font-semibold text-[#c2b8e0]">
              Region
            </label>
            <select
              id="filter-region"
              value={region}
              onChange={(e) => setParam('region', e.target.value)}
              className="w-full rounded-md border border-[#4f2ca8] bg-[#140732] px-3 py-2 text-sm text-white focus:border-[#fad318] focus:outline-none"
            >
              <option value="all">All regions</option>
              {facets.regions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-category" className="block text-xs font-semibold text-[#c2b8e0]">
              Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => setParam('category', e.target.value)}
              className="w-full rounded-md border border-[#4f2ca8] bg-[#140732] px-3 py-2 text-sm text-white focus:border-[#fad318] focus:outline-none"
            >
              <option value="all">All categories</option>
              {facets.categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-type" className="block text-xs font-semibold text-[#c2b8e0]">
              Product type
            </label>
            <select
              id="filter-type"
              value={type}
              onChange={(e) => setParam('type', e.target.value)}
              className="w-full rounded-md border border-[#4f2ca8] bg-[#140732] px-3 py-2 text-sm text-white focus:border-[#fad318] focus:outline-none"
            >
              <option value="all">Games & Gift cards</option>
              <option value="game_key">Game keys</option>
              <option value="gift_card">Gift cards & top-ups</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-white">
            <input
              type="checkbox"
              checked={dealsOnly}
              onChange={(e) => setParam('deals', e.target.checked ? '1' : '0')}
              className="h-4 w-4 rounded accent-[#fad318]"
            />
            <span>Deals only</span>
          </label>
        </aside>

        <div>
          {loading && !retrying ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-[320px] animate-pulse rounded-lg border border-[#3d2180] bg-[#1f0a4d]" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-[#3d2180] bg-[#1f0a4d] p-8 text-center">
              <p className="text-sm text-[#c2b8e0]">{error}</p>
              <button
                type="button"
                disabled={loading || retrying}
                onClick={() => void load(true)}
                className="mt-4 rounded-md bg-[#fad318] px-4 py-2 text-xs font-bold text-[#140732] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {retrying ? 'Retrying…' : 'Retry search'}
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-lg border border-[#3d2180] bg-[#1f0a4d] p-12 text-center">
              <h2 className="font-display text-lg font-bold text-white">No matching titles found</h2>
              <p className="mt-2 text-sm text-[#c2b8e0]">Adjust search keywords or clear active filters.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 rounded-md bg-[#fad318] px-5 py-2.5 text-sm font-bold text-[#140732]"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
        </div>
      </div>
    </div>
  );
}
