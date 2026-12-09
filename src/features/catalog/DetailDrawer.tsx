import { useEffect, useState } from 'react';
import { Copy, Heart, Check, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { CatalogItem } from '@/domain/schema';
import { cn } from '@/lib/utils';
import { assetCandidates } from '@/domain/asset';
import { ASSET_MODE } from '@/lib/asset-mode';

type Props = {
  item: CatalogItem | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  favorite: boolean;
  trayed: boolean;
  onFavorite: () => void;
  onTray: () => void;
};

export function DetailDrawer({ item, open, onOpenChange, favorite, trayed, onFavorite, onTray }: Props) {
  const [angleIdx, setAngleIdx] = useState(0);
  const [srcIdx, setSrcIdx] = useState(0);
  const [copied, setCopied] = useState<'zh' | 'en' | null>(null);

  // 换素材或切角度都从头试图；失败则沿兜底链下探，走完回落渐变占位
  useEffect(() => {
    setAngleIdx(0);
    setSrcIdx(0);
  }, [item]);
  useEffect(() => {
    setSrcIdx(0);
  }, [angleIdx]);

  if (!item) return null;

  const isPose = 'line' in item;
  const label = isPose ? item.no : item.id;
  const title = isPose ? item.line : item.ti;
  const angles = isPose ? item.angles : [];
  const activeAngle = angles[angleIdx] ?? null;
  // 详情看原图：开发期读 assets/source/raw 的 PNG，构建期回落 public/img 的 webp
  const candidates = assetCandidates(item, 'raw', angleIdx, ASSET_MODE);
  const src = candidates[Math.min(srcIdx, candidates.length - 1)];
  const showPlaceholder = srcIdx >= candidates.length;

  async function copy(text: string, which: 'zh' | 'en') {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(which);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent side="right" className="flex flex-col gap-0 overflow-y-auto">
        <div className="flex items-start gap-2 px-5 pb-3 pt-5">
          <div className="min-w-0">
            <DialogTitle className="truncate text-[15px] font-semibold">
              {label} · {title}
            </DialogTitle>
            <p className="mt-0.5 truncate text-[12px] text-[var(--mu)]">
              {item.cat}
              {isPose ? ` · ${angles.length} 个角度` : ''}
            </p>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <Button size="sm" variant={favorite ? 'solid' : 'outline'} onClick={onFavorite} aria-pressed={favorite}>
              <Heart className={cn('size-3.5', favorite && 'fill-current')} />
              收藏
            </Button>
            <Button size="sm" variant={trayed ? 'solid' : 'outline'} onClick={onTray} aria-pressed={trayed}>
              <Plus className="size-3.5" />
              托盘
            </Button>
          </div>
        </div>

        <div
          className="relative mx-5 mb-3 overflow-hidden rounded-[var(--r)]"
          style={{ aspectRatio: '4 / 5', background: `linear-gradient(155deg, ${item.catColor}, var(--bg))` }}
        >
          {showPlaceholder ? (
            <div className="absolute inset-0 flex flex-col justify-end p-4">
              <span className="text-[26px] font-semibold leading-none text-[var(--bg)]">{label}</span>
              <span className="mt-1 text-[12px] text-[var(--bg)] opacity-80">
                {isPose ? `${title}${activeAngle ? ` · ${activeAngle.zh}` : ''}` : item.cat}
              </span>
            </div>
          ) : (
            <>
              <img
                key={src}
                src={src}
                alt={`${label} ${title}${activeAngle ? ` ${activeAngle.zh}` : ''}`}
                decoding="async"
                draggable={false}
                onError={() => setSrcIdx((i) => i + 1)}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/45 to-transparent"
              />
              <span
                aria-hidden
                className="absolute bottom-3 left-4 select-none text-[12px] font-medium text-white/90 drop-shadow"
              >
                {activeAngle ? activeAngle.zh : item.cat}
              </span>
            </>
          )}
        </div>

        {isPose && angles.length > 0 ? (
          <div className="mx-5 mb-3 flex flex-wrap gap-1.5">
            {angles.map((a, i) => (
              <button
                key={`${a.zh}-${i}`}
                type="button"
                onClick={() => setAngleIdx(i)}
                aria-pressed={i === angleIdx}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[12px]',
                  i === angleIdx
                    ? 'border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)]'
                    : 'border-[var(--line2)] text-[var(--tx2)] hover:bg-[var(--sf)]',
                )}
              >
                {a.zh}
              </button>
            ))}
          </div>
        ) : null}

        <div className="space-y-3 px-5 pb-8">
          {(['zh', 'en'] as const).map((k) => (
            <section key={k}>
              <div className="mb-1 flex items-center gap-2">
                <h3 className="text-[12px] font-medium text-[var(--tx2)]">
                  {k === 'zh' ? '中文提示词' : 'English prompt'}
                </h3>
                <Button size="sm" variant="outline" onClick={() => copy(k === 'zh' ? item.zh : item.en, k)}>
                  {copied === k ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied === k ? '已复制' : '复制'}
                </Button>
              </div>
              <p className="rounded-[10px] bg-[var(--sf)] p-3 text-[12px] leading-relaxed text-[var(--tx2)]">
                {k === 'zh' ? item.zh : item.en}
              </p>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
