import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { SearchX, Loader2 } from 'lucide-react';
import type { CatalogItem } from '@/domain/schema';
import { CatalogCard } from './CatalogCard';
import { keyOf } from '@/domain/filter';

type Props = {
  items: CatalogItem[];
  loading: boolean;
  favorites: string[];
  onOpen: (item: CatalogItem) => void;
  onFavorite: (id: string) => void;
};

const GAP_X = 16;
const GAP_Y = 28;
const MIN_COL = 232;
const MAX_W = 1680;

export function CardGrid({ items, loading, favorites, onOpen, onFavorite }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  // 同步测量：先取 clientWidth 再挂 ResizeObserver，避免 StrictMode 下 RO 回调晚于首帧
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { cols, rowHeight } = useMemo(() => {
    const usable = Math.max(0, Math.min(width, MAX_W) - 48);
    const c = Math.max(1, Math.floor((usable + GAP_X) / (MIN_COL + GAP_X)));
    const colW = (usable - GAP_X * (c - 1)) / c;
    const mediaH = colW * 1.25;
    return { cols: c, rowHeight: Math.round(mediaH + 46 + GAP_Y) };
  }, [width]);

  const rows = useMemo(() => {
    const out: CatalogItem[][] = [];
    for (let i = 0; i < items.length; i += cols) out.push(items.slice(i, i + cols));
    return out;
  }, [items, cols]);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 3,
  });

  // 容器始终挂载，保证测量 effect 首帧就能拿到真实宽度（loading 时提前 return 会让 ref 为空）
  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
      {loading ? (
        <div className="flex h-full items-center justify-center gap-2 text-[13px] text-[var(--mu)]">
          <Loader2 className="size-4 animate-spin" />
          正在加载参考库…
        </div>
      ) : items.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-[var(--mu)]">
          <SearchX className="size-8" />
          <p className="text-[14px] text-[var(--tx2)]">没有匹配的条目</p>
          <p className="text-[12px]">试试换个关键词，或清空筛选条件</p>
        </div>
      ) : (
        <div className="relative mx-auto max-w-[1680px] pb-10" style={{ height: virtualizer.getTotalSize() }}>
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
                const id = keyOf(item);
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
      )}
    </div>
  );
}
