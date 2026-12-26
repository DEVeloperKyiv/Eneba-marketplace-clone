import { useCallback, useEffect, useState } from 'react';
import { Compass, Gamepad2, Gift, Monitor, Sword, Trophy } from 'lucide-react';
import { fetchBlockItems } from '../../api';
import type { CategoryItem } from '../../types';

interface CategoriesBlockProps {
  title: string;
  subtitle: string;
  endpoint: string;
  viewAllLabel: string;
  viewAllQuery: string;
  onSelectCategory: (param: string, value: string) => void;
  onViewAll: (query: string) => void;
}

const ICONS = {
  monitor: Monitor,
  gamepad: Gamepad2,
  sword: Sword,
  trophy: Trophy,
  gift: Gift,
  compass: Compass,
};

export function CategoriesBlock({
  title,
  subtitle,
  endpoint,
  viewAllLabel,
  viewAllQuery,
  onSelectCategory,
  onViewAll,
}: CategoriesBlockProps) {
  const [items, setItems] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchBlockItems<CategoryItem>(endpoint);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    void load();
  }, [load]);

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
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-28 animate-pulse rounded-lg border border-[#3d2180] bg-[#1f0a4d]" />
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
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {items.map((cat) => {
            const Icon = ICONS[cat.iconKey as keyof typeof ICONS] || Gamepad2;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.queryParam, cat.queryValue)}
                className="group flex flex-col justify-between rounded-lg border border-[#3d2180] p-4 text-left transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:border-[#fad318]/80"
                style={{ background: `linear-gradient(155deg, ${cat.paletteFrom}, ${cat.paletteTo})` }}
              >
                <Icon className="h-5 w-5 text-[#fad318]" />
                <div className="mt-5">
                  <p className="font-display text-sm font-bold text-white group-hover:text-[#fad318]">
                    {cat.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[#c2b8e0] tabular-nums">
                    {cat.itemCount.toLocaleString()} listings
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
