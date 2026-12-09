import { Check } from 'lucide-react';
import { useUi } from '@/stores/ui';
import { catColor, cn } from '@/lib/utils';

type Props = { counts: Map<string, number> };

export function FilterChips({ counts }: Props) {
  const cats = useUi((s) => s.cats);
  const toggleCat = useUi((s) => s.toggleCat);
  const clearCats = useUi((s) => s.clearCats);

  const list = [...counts.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div className="mx-auto flex max-w-[1680px] flex-wrap items-center gap-1.5 px-6 pb-2">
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
              'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] transition-colors',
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
          className="ml-1 rounded-full px-2.5 py-1 text-[12px] text-[var(--ac)] hover:bg-[var(--acs)]"
        >
          清空筛选
        </button>
      ) : null}
    </div>
  );
}
