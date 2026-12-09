import { Heart, Layers } from 'lucide-react';
import type { CatalogItem } from '@/domain/schema';
import { cn } from '@/lib/utils';
import { keyOf } from '@/features/catalog/service';

type Props = {
  item: CatalogItem;
  favorite: boolean;
  onOpen: () => void;
  onFavorite: () => void;
};

export function CatalogCard({ item, favorite, onOpen, onFavorite }: Props) {
  const isPose = 'line' in item;
  const label = isPose ? item.no : item.id;
  const title = isPose ? item.line : item.ti;
  const sub = isPose ? item.lineEn || item.en : item.en;
  const angleCount = isPose ? item.angles.length : 0;

  return (
    <article className="group flex min-w-0 flex-col">
      <div className="relative overflow-hidden rounded-[var(--r)]" style={{ aspectRatio: '4 / 5' }}>
        <button
          type="button"
          onClick={onOpen}
          className="absolute inset-0 h-full w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac)]"
          aria-label={`查看 ${label} ${title} 详情`}
        >
          {/* 占位封面：分类色渐变 + 编号；真图接入后由 asset-pipeline 替换 */}
          <span
            aria-hidden
            className="absolute inset-0"
            style={{
              background: `linear-gradient(155deg, ${item.catColor} 0%, color-mix(in oklab, ${item.catColor} 55%, var(--bg)) 62%, var(--bg) 100%)`,
            }}
          />
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-0 select-none p-3 text-left text-[24px] font-semibold leading-none tracking-tight text-[var(--bg)]"
          >
            {label}
          </span>
          <span className="absolute left-2.5 top-2.5 rounded-full bg-black/25 px-2 py-0.5 text-[11px] text-white/90 backdrop-blur">
            {item.cat}
          </span>
        </button>

        <button
          type="button"
          aria-label={favorite ? `取消收藏 ${label} ${title}` : `收藏 ${label} ${title}`}
          aria-pressed={favorite}
          onClick={onFavorite}
          className={cn(
            'absolute right-2.5 top-2.5 inline-flex size-8 items-center justify-center rounded-full text-white backdrop-blur transition-colors',
            favorite ? 'bg-[var(--ac)]' : 'bg-black/25 hover:bg-black/40',
          )}
        >
          <Heart className={cn('size-4', favorite && 'fill-current')} />
        </button>
      </div>

      <div className="mt-2 flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13px] font-medium text-[var(--tx)]">{title}</span>
        <span className="flex items-center gap-1.5 text-[11px] text-[var(--mu)]">
          <span className="truncate">{sub}</span>
          {isPose ? (
            <span className="ml-auto inline-flex shrink-0 items-center gap-0.5">
              <Layers className="size-3" />
              {angleCount}
            </span>
          ) : null}
        </span>
      </div>
      <span className="sr-only">{keyOf(item)}</span>
    </article>
  );
}
