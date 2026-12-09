import { useEffect, useMemo, useState } from 'react';
import { AppHeader } from '@/features/shell/AppHeader';
import { CategoryTabs } from '@/features/shell/CategoryTabs';
import { ToolBar } from '@/features/shell/ToolBar';
import { FilterChips } from '@/features/shell/FilterChips';
import { CardGrid } from '@/features/catalog/CardGrid';
import { DetailDrawer } from '@/features/catalog/DetailDrawer';
import { useCatalog } from '@/features/catalog/useCatalog';
import { keyOf } from '@/features/catalog/service';
import { useUi } from '@/stores/ui';
import type { CatalogItem } from '@/domain/schema';

export function App() {
  const { data, loading, error, visible, catsCount, total } = useCatalog();
  const favorites = useUi((s) => s.favorites);
  const toggleFavorite = useUi((s) => s.toggleFavorite);
  const tray = useUi((s) => s.tray);
  const toggleTray = useUi((s) => s.toggleTray);
  const theme = useUi((s) => s.theme);

  const [active, setActive] = useState<CatalogItem | null>(null);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const counts = useMemo(
    () => ({ poses: data?.poses.length ?? 0, costumes: data?.costumes.length ?? 0 }),
    [data],
  );

  const activeId = active ? keyOf(active) : null;

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--bg)]">
      <AppHeader favoriteCount={favorites.length} />
      <CategoryTabs counts={counts} onUnavailable={(label) => setToast(`${label}栏目将在后续版本开放`)} />
      <ToolBar total={total} shown={visible.length} />
      <FilterChips counts={catsCount} />

      {error ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-[var(--mu)]">
          <p className="text-[14px] text-[var(--bad)]">{error}</p>
          <p className="text-[12px]">请确认 public/data 下数据文件存在后刷新</p>
        </div>
      ) : (
        <CardGrid
          items={visible}
          loading={loading}
          favorites={favorites}
          onOpen={(item) => {
            setActive(item);
            setOpen(true);
          }}
          onFavorite={toggleFavorite}
        />
      )}

      <DetailDrawer
        item={active}
        open={open}
        onOpenChange={setOpen}
        favorite={activeId ? favorites.includes(activeId) : false}
        trayed={activeId ? tray.includes(activeId) : false}
        onFavorite={() => activeId && toggleFavorite(activeId)}
        onTray={() => {
          if (!activeId) return;
          toggleTray(activeId);
          setToast(tray.includes(activeId) ? '已从托盘移除' : '已加入托盘');
        }}
      />

      {toast ? (
        <div
          role="status"
          className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--tx)] px-4 py-2 text-[12px] text-[var(--bg)] shadow-[var(--sh2)]"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
