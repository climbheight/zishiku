import { Search, X, SlidersHorizontal, Heart } from 'lucide-react';
import { useUi } from '@/stores/ui';
import { Button } from '@/components/ui/button';

type Props = { total: number; shown: number };

export function ToolBar({ total, shown }: Props) {
  const query = useUi((s) => s.query);
  const setQuery = useUi((s) => s.setQuery);
  const sort = useUi((s) => s.sort);
  const setSort = useUi((s) => s.setSort);
  const favOnly = useUi((s) => s.favOnly);
  const toggleFavOnly = useUi((s) => s.toggleFavOnly);

  return (
    <div className="mx-auto flex max-w-[1680px] flex-wrap items-center gap-2 px-6 py-3">
      <label className="relative flex h-9 min-w-[220px] flex-1 items-center gap-2 rounded-full border border-[var(--line2)] bg-[var(--sf)] px-3">
        <Search className="size-4 shrink-0 text-[var(--mu)]" aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索编号、动作、服装或关键词"
          aria-label="搜索"
          className="h-full w-full border-0 bg-transparent text-[13px] outline-none placeholder:text-[var(--mu)]"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="清空搜索"
            className="shrink-0 rounded-full p-1 text-[var(--mu)] hover:bg-[var(--sf2)]"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </label>

      <label className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--line2)] px-3 text-[12px] text-[var(--tx2)]">
        <SlidersHorizontal className="size-3.5" aria-hidden />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as 'default' | 'cat' | 'fav')}
          aria-label="排序"
          className="bg-transparent text-[12px] outline-none"
        >
          <option value="default">默认编号</option>
          <option value="cat">按分类</option>
          <option value="fav">收藏优先</option>
        </select>
      </label>

      <Button size="sm" variant={favOnly ? 'solid' : 'outline'} onClick={toggleFavOnly} aria-pressed={favOnly}>
        <Heart className="size-3.5" />
        只看收藏
      </Button>

      <span className="ml-auto text-[12px] text-[var(--mu)]">
        共 <b className="text-[var(--tx)]">{total}</b> 项 · 当前 {shown}
      </span>
    </div>
  );
}
