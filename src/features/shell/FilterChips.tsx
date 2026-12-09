import { Check } from 'lucide-react';
import { useUi } from '@/stores/ui';
import { catColor, cn } from '@/lib/utils';

type Props = { counts: Map<string, number> };

export function FilterChips({ counts }: Props) {
  const cats = useUi((s) => s.cats);
  const toggleCat = useUi((s) => s.toggleCat);
  const clearCats = useUi((s) => s.clearCats);

  // 分类多时单行横向滚动，避免吃掉两行网格高度；按命中数降序，常用分类靠前
  const list = [...counts.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div className="mx-auto w-full max-w-[1680px] px-6 pb-2">
      <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:thin]">
        {list.map(([cat, n]) => {
          const on = cats.includes(cat);
          const color = catColor(cat);
          return (
            <button
              key={cat}
              type="button"
              onClick={() => toggleCat(cat)}
              aria-pressed={on}
              className={cn(
                'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[12px] transition-colors',
                on
                  ? 'border-transparent text-[var(--bg)]'
                  : 'border-[var(--line2)] text-[var(--tx2)] hover:bg-[var(--sf)]',
              )}
              style={on ? { backgroundColor: color } : { borderColor: color }}
            >
              {on ? <Check className="size-3" /> : null}
              {cat}
              <span className={cn('text-[11px]', on ? 'text-[var(--bg)]/70' : 'text-[var(--mu)]')}>{n}</span>
            </button>
          );
        })}
        {cats.length > 0 ? (
          <button
            type="button"
            onClick={clearCats}
            className="ml-1 shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] text-[var(--ac)] hover:bg-[var(--acs)]"
          >
            清空筛选
          </button>
        ) : null}
      </div>
    </div>
  );
}
