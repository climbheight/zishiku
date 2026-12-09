import { useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { SearchX, Loader2 } from 'lucide-react';
import type { CostumeCard, PoseGroup } from '@/domain/schema';
import { CatalogCard } from './CatalogCard';

type Props = {
  items: (PoseGroup | CostumeCard)[];
  loading: boolean;
  favorites: string[];
  onOpen: (item: PoseGroup | CostumeCard) => void;
  onFavorite: (id: string) => void;
};

const GAP_X = 16;
const GAP_Y = 28;
const MIN_COL = 232;

export function CardGrid({ items, loading, favorites, onOpen, onFavorite }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { cols, rowHeight } = useMemo(() => {
    const c = Math.max(1, Math.floor((width + GAP_X) / (MIN_COL + GAP_X)));
    const colW = (width - GAP_X * (c - 1)) / c;
    const mediaH = colW * 1.25;
    return { cols: c, rowHeight: mediaH + 46 + GAP_Y };
  }, [width]);

  const rows = useMemo(() => {
    const out: (PoseGroup | CostumeCard)[][] = [];
    for (let i = 0; i < items.length; i += cols) out.push(items.slice(i, i + cols));
    return out;
  }, [items, cols]);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 3,
  });

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 text-[13px] text-[var(--mu)]">
        <Loader2 className="size-4 animate-spin" />
        正在加载参考库…
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-[var(--mu)]">
        <SearchX className="size-8" />
        <p className="text-[14px] text-[var(--tx2)]">没有匹配的条目</p>
        <p className="text-[12px]">试试换个关键词，或清空筛选条件</p>
      </div>
    );
  }

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
      <div className="relative mx-auto max-w-[1680px] px-6 pb-10" style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((vRow) => {
          const row = rows[vRow.index];
          if (!row) return null;
          return (
            <div
              key={vRow.key}
              className="absolute inset-x-6 grid"
              style={{
                top: 0,
                transform: `translateY(${vRow.start}px)`,
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                columnGap: GAP_X,
                rowGap: GAP_Y,
              }}
            >
              {row.map((item) => {
                const id = 'no' in item ? item.no : item.id;
                return (
                  <CatalogCard
                    key={id}
                    item={item}
                    favorite={favorites.includes(id)}
                    onOpen={() => onOpen(item)}
                    onFavorite={() => onFavorite(id)}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
