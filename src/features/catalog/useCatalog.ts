import { useEffect, useMemo, useRef, useState } from 'react';
import { loadCatalog, type LoadedCatalog } from './service';
import { applyFilters, countByCat } from '@/domain/filter';
import { useUi } from '@/stores/ui';
import type { CatalogItem } from '@/domain/schema';

export function useCatalog() {
  const [data, setData] = useState<LoadedCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    const id = ++requestId.current;
    loadCatalog()
      .then((res) => {
        if (id !== requestId.current) return;
        setData(res);
      })
      .catch((err: unknown) => {
        if (id !== requestId.current) return;
        setError(err instanceof Error ? err.message : '数据加载失败');
      })
      .finally(() => {
        if (id !== requestId.current) return;
        setLoading(false);
      });
  }, []);

  const tab = useUi((s) => s.tab);
  const query = useUi((s) => s.query);
  const cats = useUi((s) => s.cats);
  const sort = useUi((s) => s.sort);
  const favOnly = useUi((s) => s.favOnly);
  const favorites = useUi((s) => s.favorites);

  const [debounced, setDebounced] = useState(query);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const base: CatalogItem[] =
    tab === 'poses' ? (data?.poses ?? []) : tab === 'costumes' ? (data?.costumes ?? []) : [];

  const visible = useMemo(
    () => applyFilters(base, { query: debounced, cats, favOnly, favorites, sort }),
    [base, debounced, cats, favOnly, favorites, sort],
  );

  const catsCount = useMemo(() => countByCat(base), [base]);

  return { data, loading, error, visible, catsCount, total: base.length };
}
