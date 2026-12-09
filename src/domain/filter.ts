/**
 * @brief 列表筛选 / 排序 / 计数的纯计算（不依赖 React、不读 localStorage、不碰 window）。
 *
 * 供 `features/catalog/useCatalog` 调用，测试见 `tests/domain/filter.test.ts`。
 */

import type { CatalogItem } from './schema';

/** @brief 排序键：默认（数据顺序）/ 按分类 / 收藏优先 */
export type SortKey = 'default' | 'cat' | 'fav';

/** @brief 筛选条件集合 */
export type FilterCriteria = {
  query: string;
  cats: string[];
  favOnly: boolean;
  favorites: string[];
  sort: SortKey;
};

/** @brief 取条目的稳定标识：姿势卡 `no-line`，服装取 id */
export function keyOf(item: CatalogItem): string {
  return 'key' in item ? item.key : item.id;
}

/** @brief 拼出可搜索文本（编号 / 标题 / 中英提示词 / 分类 / 角度） */
export function textOf(item: CatalogItem): string {
  const parts: string[] = [keyOf(item), item.zh, item.en, item.cat];
  if ('ti' in item) parts.push(item.ti);
  if ('catEn' in item) parts.push(item.catEn);
  if ('kw' in item) parts.push(item.kw);
  if ('line' in item) parts.push(item.no, item.line, item.lineEn, ...item.angles.map((a) => a.zh));
  return parts.filter(Boolean).join(' ').toLowerCase();
}

/**
 * @brief 应用筛选与排序
 * @param items 原始条目
 * @param criteria 查询 / 分类 / 只看收藏 / 收藏集合 / 排序键
 * @return 过滤后的新数组（不修改入参）
 */
export function applyFilters(items: CatalogItem[], criteria: FilterCriteria): CatalogItem[] {
  const { query, cats, favOnly, favorites, sort } = criteria;
  const q = query.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (favOnly && !favorites.includes(keyOf(item))) return false;
    if (cats.length > 0 && !cats.includes(item.cat)) return false;
    if (q && !textOf(item).includes(q)) return false;
    return true;
  });

  if (sort === 'cat') {
    return filtered.slice().sort((a, b) => a.cat.localeCompare(b.cat, 'zh'));
  }
  if (sort === 'fav') {
    return filtered
      .slice()
      .sort((a, b) => Number(favorites.includes(keyOf(b))) - Number(favorites.includes(keyOf(a))));
  }
  return filtered;
}

/** @brief 按分类统计数量（用于 chips 角标） */
export function countByCat(items: CatalogItem[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) map.set(item.cat, (map.get(item.cat) ?? 0) + 1);
  return map;
}
