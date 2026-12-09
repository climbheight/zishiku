import { useEffect, useState } from 'react';
import { Heart, Layers } from 'lucide-react';
import type { CatalogItem } from '@/domain/schema';
import { cn } from '@/lib/utils';
import { keyOf } from '@/domain/filter';
import { assetPath } from '@/domain/asset';
import { ASSET_MODE } from '@/lib/asset-mode';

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
  const itemKey = keyOf(item);
  // 本地缩略 webp：开发期读 assets/source/thumbs，构建期读 public/img
  const thumb = assetPath(item, 'thumb', 0, ASSET_MODE);
  const [broken, setBroken] = useState(false);

  // 换卡（虚拟列表复用节点）时重置失败状态，避免上一张的破图状态带过来
  useEffect(() => {
    setBroken(false);
  }, [itemKey, thumb]);

  return (
    <article className="group flex min-w-0 flex-col">
      <div className="relative overflow-hidden rounded-[var(--r)]" style={{ aspectRatio: '4 / 5' }}>
        <button
          type="button"
          onClick={onOpen}
          className="absolute inset-0 h-full w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac)]"
          aria-label={`查看 ${label} ${title} 详情`}
        >
          {/* 封面：优先本地缩略 webp，加载失败回落分类色渐变占位 */}
          {broken ? (
            <span
              aria-hidden
              className="absolute inset-0"
              style={{
                background: `linear-gradient(155deg, ${item.catColor} 0%, color-mix(in oklab, ${item.catColor} 55%, var(--bg)) 62%, var(--bg) 100%)`,
              }}
            />
          ) : (
            <img
              src={thumb}
              alt=""
              aria-hidden
              loading="lazy"
              decoding="async"
              draggable={false}
              onError={() => setBroken(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/55 via-black/20 to-transparent"
          />
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-0 select-none p-3 text-left text-[24px] font-semibold leading-none tracking-tight text-white drop-shadow"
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
