import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchBlockItems } from '../../api';
import type { BannerItem } from '../../types';

interface BannerBlockProps {
  endpoint: string;
  onNavigate: (target: string) => void;
}

export function BannerBlock({ endpoint, onNavigate }: BannerBlockProps) {
  const [items, setItems] = useState<BannerItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchBlockItems<BannerItem>(endpoint);
      setItems(res.items);
      setActiveIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load featured banner.');
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <section className="overflow-hidden rounded-xl border border-[#3d2180] bg-[#1f0a4d]">
        <div className="h-[340px] w-full animate-pulse bg-[#27105c] sm:h-[400px]" />
      </section>
    );
  }

  if (error) {
    return (
      <section className="flex flex-col items-center justify-center rounded-xl border border-[#3d2180] bg-[#1f0a4d] px-6 py-12 text-center">
        <p className="text-sm text-[#c2b8e0]">{error}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 rounded-md bg-[#fad318] px-4 py-2 text-xs font-bold text-[#140732] hover:bg-[#ffe047]"
        >
          Retry banner
        </button>
      </section>
    );
  }

  if (items.length === 0) return null;

  const current = items[activeIndex % items.length];

  return (
    <section aria-label="Featured promotions" className="relative overflow-hidden rounded-xl border border-[#4f2ca8] bg-[#140732]">
      <div className="relative min-h-[340px] w-full sm:min-h-[410px]">
        <img
          src={current.imageUrl}
          alt={current.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#140732]/95 via-[#1a0842]/80 to-[#140732]/20" />

        <div className="relative z-10 flex min-h-[340px] flex-col justify-center px-6 py-10 sm:min-h-[410px] sm:max-w-xl sm:px-12">
          <p className="mb-2 text-xs font-semibold text-[#63e3b4]">
            {current.eyebrow}
            {current.accentLabel ? (
              <>
                <span className="mx-2 text-[#c2b8e0]/60">·</span>
                <span className="text-[#fad318]">{current.accentLabel}</span>
              </>
            ) : null}
          </p>
          <h1 className="font-display text-[clamp(2rem,4vw,3.1rem)] font-extrabold leading-[1.08] tracking-tight text-white">
            {current.title}
          </h1>
          <p className="mt-4 max-w-[52ch] text-sm leading-relaxed text-[#e0d9f5] sm:text-base">
            {current.description}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(current.ctaTarget)}
              className="whitespace-nowrap rounded-md bg-[#fad318] px-6 py-3 text-sm font-bold text-[#140732] transition-colors hover:bg-[#ffe047]"
            >
              {current.ctaLabel}
            </button>
            {current.secondaryLabel && current.secondaryTarget && (
              <button
                type="button"
                onClick={() => onNavigate(current.secondaryTarget)}
                className="whitespace-nowrap rounded-md border border-white/30 bg-[#1f0a4d]/60 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-[#2a0f66]"
              >
                {current.secondaryLabel}
              </button>
            )}
          </div>
        </div>

        {items.length > 1 && (
          <div className="relative z-10 flex items-center justify-between px-6 pb-5 sm:absolute sm:inset-x-0 sm:bottom-5 sm:px-12 sm:pb-0">
            <div className="flex items-center gap-2">
              {items.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Show banner ${idx + 1}: ${slide.title}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex ? 'w-8 bg-[#fad318]' : 'w-3 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous banner"
                onClick={() => setActiveIndex((prev) => (prev - 1 + items.length) % items.length)}
                className="flex h-9 w-9 items-center justify-center rounded-md border border-white/25 bg-[#140732]/70 text-white hover:border-[#fad318] hover:text-[#fad318]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next banner"
                onClick={() => setActiveIndex((prev) => (prev + 1) % items.length)}
                className="flex h-9 w-9 items-center justify-center rounded-md border border-white/25 bg-[#140732]/70 text-white hover:border-[#fad318] hover:text-[#fad318]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
