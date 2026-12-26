import { useCallback, useEffect, useState } from 'react';
import { fetchHomepageLayout } from '../api';
import type { HomepageBlockDescriptor } from '../types';
import { BannerBlock } from './blocks/BannerBlock';
import { CategoriesBlock } from './blocks/CategoriesBlock';
import { ProductGridBlock } from './blocks/ProductGridBlock';

interface HomepageViewProps {
  onNavigateTarget: (target: string) => void;
  onOpenProduct: (slug: string) => void;
  onOpenSearchQuery: (query: string) => void;
  onSelectCategory: (param: string, value: string) => void;
  onQuickAdd: (offerId: number) => void;
  addingOfferId: number | null;
}

export function HomepageView({
  onNavigateTarget,
  onOpenProduct,
  onOpenSearchQuery,
  onSelectCategory,
  onQuickAdd,
  addingOfferId,
}: HomepageViewProps) {
  const [blocks, setBlocks] = useState<HomepageBlockDescriptor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLayout = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHomepageLayout();
      setBlocks(res.blocks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load homepage layout.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLayout();
  }, [loadLayout]);

  if (loading) {
    return (
      <div className="space-y-10">
        <div className="h-[380px] animate-pulse rounded-xl border border-[#3d2180] bg-[#1f0a4d]" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-lg border border-[#3d2180] bg-[#1f0a4d]" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-[#3d2180] bg-[#1f0a4d] p-10 text-center">
        <p className="text-sm text-[#e0d9f5]">{error}</p>
        <button
          type="button"
          onClick={() => void loadLayout()}
          className="mt-4 rounded-md bg-[#fad318] px-5 py-2.5 text-sm font-bold text-[#140732]"
        >
          Retry loading homepage
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {blocks.map((block) => {
        if (block.blockType === 'banner') {
          return (
            <BannerBlock
              key={block.blockKey}
              endpoint={block.endpoint}
              onNavigate={onNavigateTarget}
            />
          );
        }
        if (block.blockType === 'categories') {
          return (
            <CategoriesBlock
              key={block.blockKey}
              title={block.title}
              subtitle={block.subtitle}
              endpoint={block.endpoint}
              viewAllLabel={block.viewAllLabel}
              viewAllQuery={block.viewAllQuery}
              onSelectCategory={onSelectCategory}
              onViewAll={onOpenSearchQuery}
            />
          );
        }
        return (
          <ProductGridBlock
            key={block.blockKey}
            title={block.title}
            subtitle={block.subtitle}
            endpoint={block.endpoint}
            viewAllLabel={block.viewAllLabel}
            viewAllQuery={block.viewAllQuery}
            onOpenProduct={onOpenProduct}
            onQuickAdd={onQuickAdd}
            onViewAll={onOpenSearchQuery}
            addingOfferId={addingOfferId}
          />
        );
      })}
    </div>
  );
}
