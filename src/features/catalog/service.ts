import type { CatalogItem, Costume, CostumeCard, PoseCard, PoseRow } from '@/domain/schema';
import { loadPoseRows, loadCostumes } from '@/lib/repository/catalog';
import { catColor } from '@/lib/utils';

/**
 * 姿势卡：数据里 288 行 = 80 个 no × 2–4 条 line，每条 line 带 5 个角度。
 * 当前按「一行一卡」出 288 张（无图源时唯一客观可展示的粒度）；
 * 卡内保留 angles，详情抽屉按角度切换，为后续接真图后按 no 聚合留出数据结构。
 */
const LINE_ORDER = ['全身·标准', '上半身', '全身·性感', '双人互动'];

export function toPoseCards(rows: PoseRow[]): PoseCard[] {
  const cards = rows.map((row) => ({
    ...row,
    key: `${row.no}-${row.line}`,
    catColor: catColor(row.cat),
  }));
  // 默认按编号排序，同编号内按线条固定顺序，避免整屏都是同一线条
  const rank = (line: string) => {
    const i = LINE_ORDER.indexOf(line);
    return i < 0 ? LINE_ORDER.length : i;
  };
  return cards.sort((a, b) => a.no.localeCompare(b.no) || rank(a.line) - rank(b.line));
}

export function toCostumeCards(items: Costume[]): CostumeCard[] {
  return items.map((c) => ({ ...c, catColor: catColor(c.cat) }));
}

export type LoadedCatalog = { poses: PoseCard[]; costumes: CostumeCard[] };

export async function loadCatalog(): Promise<LoadedCatalog> {
  const [rows, costumes] = await Promise.all([loadPoseRows(), loadCostumes()]);
  return { poses: toPoseCards(rows), costumes: toCostumeCards(costumes) };
}

type FilterArgs = {
  items: CatalogItem[];
  query: string;
  cats: string[];
  favOnly: boolean;
  favorites: string[];
  sort: 'default' | 'cat' | 'fav';
};

export function keyOf(item: CatalogItem): string {
  return 'key' in item ? item.key : item.id;
}

function textOf(item: CatalogItem): string {
  const parts: string[] = [keyOf(item), item.zh, item.en, item.cat];
  if ('ti' in item) parts.push(item.ti);
  if ('catEn' in item) parts.push(item.catEn);
  if ('kw' in item) parts.push(item.kw);
  if ('line' in item) parts.push(item.no, item.line, item.lineEn, ...item.angles.map((a) => a.zh));
  return parts.filter(Boolean).join(' ').toLowerCase();
}

export function applyFilters({ items, query, cats, favOnly, favorites, sort }: FilterArgs): CatalogItem[] {
  const q = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (favOnly && !favorites.includes(keyOf(item))) return false;
    if (cats.length > 0 && !cats.includes(item.cat)) return false;
    if (q && !textOf(item).includes(q)) return false;
    return true;
  });
  if (sort === 'cat') return filtered.slice().sort((a, b) => a.cat.localeCompare(b.cat, 'zh'));
  if (sort === 'fav') {
    return filtered
      .slice()
      .sort((a, b) => Number(favorites.includes(keyOf(b))) - Number(favorites.includes(keyOf(a))));
  }
  return filtered;
}

export function countByCat(items: CatalogItem[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) map.set(item.cat, (map.get(item.cat) ?? 0) + 1);
  return map;
}
