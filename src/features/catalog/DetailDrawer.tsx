import { useMemo, useState } from 'react';
import { Copy, Heart, Check, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { CostumeCard, PoseGroup } from '@/domain/schema';
import { cn } from '@/lib/utils';

type Props = {
  item: PoseGroup | CostumeCard | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  favorite: boolean;
  trayed: boolean;
  onFavorite: () => void;
  onTray: () => void;
};

type Pick = { line: string; angleZh: string; zh: string; en: string; cat: string };

function pickList(item: PoseGroup | CostumeCard | null): Pick[] {
  if (!item) return [];
  if ('lines' in item) {
    return item.lines.flatMap((l) =>
      l.angles.map((a) => ({ line: l.line, angleZh: a.zh, zh: item.zh, en: item.en, cat: item.cat })),
    );
  }
  return [{ line: item.cat, angleZh: '单图', zh: item.zh, en: item.en, cat: item.cat }];
}

export function DetailDrawer({ item, open, onOpenChange, favorite, trayed, onFavorite, onTray }: Props) {
  const picks = useMemo(() => pickList(item), [item]);
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState<'zh' | 'en' | null>(null);

  const current = picks[index] ?? picks[0];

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

  if (!item) return null;
  const label = 'no' in item ? item.no : item.id;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent side="right" className="flex flex-col gap-0 overflow-y-auto">
        <div className="flex items-start gap-2 px-5 pb-3 pt-5">
          <div className="min-w-0">
            <DialogTitle className="truncate text-[15px] font-semibold">{label} · {item.ti || item.zh}</DialogTitle>
            <p className="mt-0.5 truncate text-[12px] text-[var(--mu)]">{item.cat} · {'rating' in item ? item.rating : 'general'}</p>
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
          className="mx-5 mb-3 overflow-hidden rounded-[var(--r)]"
          style={{ aspectRatio: '4 / 5', background: `linear-gradient(155deg, ${item.catColor}, var(--bg))` }}
        >
          <div className="flex h-full items-end p-4 text-[24px] font-semibold text-white/85">
            {label}
            <span className="ml-auto text-[12px] font-normal text-white/80">
              {current?.line} · {current?.angleZh}
            </span>
          </div>
        </div>

        <div className="mx-5 mb-4 flex flex-wrap gap-1.5">
          {picks.map((p, i) => (
            <button
              key={`${p.line}-${p.angleZh}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              aria-pressed={i === index}
              className={cn(
                'rounded-full border px-2.5 py-1 text-[12px]',
                i === index
                  ? 'border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)]'
                  : 'border-[var(--line2)] text-[var(--tx2)] hover:bg-[var(--sf)]',
              )}
            >
              {p.line} · {p.angleZh}
            </button>
          ))}
        </div>

        <div className="space-y-3 px-5 pb-8">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--mu)]">
            <span
              className="rounded-full px-2.5 py-1 text-[var(--bg)]"
              style={{ backgroundColor: item.catColor }}
            >
              {item.cat}
            </span>
            <span>{picks.length} 个视角</span>
          </div>

          {(['zh', 'en'] as const).map((k) => (
            <section key={k}>
              <div className="mb-1 flex items-center gap-2">
                <h3 className="text-[12px] font-medium text-[var(--tx2)]">{k === 'zh' ? '中文提示词' : 'English prompt'}</h3>
                <Button size="sm" variant="outline" onClick={() => copy(k === 'zh' ? current?.zh ?? '' : current?.en ?? '', k)}>
                  {copied === k ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied === k ? '已复制' : '复制'}
                </Button>
              </div>
              <p className="rounded-[10px] bg-[var(--sf)] p-3 text-[12px] leading-relaxed text-[var(--tx2)]">
                {k === 'zh' ? current?.zh : current?.en}
              </p>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
