import { Heart, Layers } from 'lucide-react';
import type { CostumeCard, PoseGroup } from '@/domain/schema';
import { cn } from '@/lib/utils';

type Props = {
  item: PoseGroup | CostumeCard;
  favorite: boolean;
  onOpen: () => void;
  onFavorite: () => void;
};

function isPose(item: PoseGroup | CostumeCard): item is PoseGroup {
  return 'lines' in item;
}

export function CatalogCard({ item, favorite, onOpen, onFavorite }: Props) {
  const pose = isPose(item);
  const label = pose ? item.no : item.id;
  const angleCount = pose ? item.lines.reduce((n, l) => n + l.angles.length, 0) : 0;

  return (
    <article className="group flex min-w-0 flex-col">
      <div className="relative overflow-hidden rounded-[var(--r)]" style={{ aspectRatio: '4 / 5' }}>
        <button
          type="button"
          onClick={onOpen}
          className="absolute inset-0 h-full w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac)]"
          aria-label={`查看 ${label} 详情`}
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
            className="absolute inset-x-0 bottom-0 select-none p-3 text-left text-[26px] font-semibold leading-none tracking-tight text-white/85"
          >
            {label}
          </span>
          <span className="absolute left-2.5 top-2.5 rounded-full bg-black/25 px-2 py-0.5 text-[11px] text-white/90 backdrop-blur">
            {item.cat}
          </span>
        </button>

        <button
          type="button"
          aria-label={favorite ? `取消收藏 ${label}` : `收藏 ${label}`}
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
        <span className="truncate text-[13px] font-medium text-[var(--tx)]">{item.ti || label}</span>
        <span className="flex items-center gap-1.5 text-[11px] text-[var(--mu)]">
          <span className="truncate">{item.en}</span>
          {pose ? (
            <span className="ml-auto inline-flex shrink-0 items-center gap-0.5">
              <Layers className="size-3" />
              {angleCount}
            </span>
          ) : null}
        </span>
      </div>
    </article>
  );
}
