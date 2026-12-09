import { TABS, useUi } from '@/stores/ui';
import { cn } from '@/lib/utils';

type Props = { counts: { poses: number; costumes: number }; onUnavailable: (label: string) => void };

export function CategoryTabs({ counts, onUnavailable }: Props) {
  const tab = useUi((s) => s.tab);
  const setTab = useUi((s) => s.setTab);

  return (
    <nav aria-label="栏目" className="border-b border-[var(--line)] bg-[var(--bg)]">
      <div className="mx-auto flex max-w-[1680px] items-center gap-1 overflow-x-auto px-6 py-1.5 [scrollbar-width:none]">
        {TABS.map((t) => {
          const active = t.key === tab;
          const count = t.key === 'poses' ? counts.poses : t.key === 'costumes' ? counts.costumes : 0;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                if (!t.ready) {
                  onUnavailable(t.label);
                  return;
                }
                setTab(t.key);
              }}
              className={cn(
                'relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] transition-colors',
                active
                  ? 'bg-[var(--acs)] font-medium text-[var(--ac)]'
                  : 'text-[var(--tx2)] hover:bg-[var(--sf)]',
              )}
              aria-current={active ? 'page' : undefined}
            >
              {t.label}
              {t.ready && count > 0 ? (
                <span className={cn('text-[11px]', active ? 'text-[var(--ac)]' : 'text-[var(--mu)]')}>{count}</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
