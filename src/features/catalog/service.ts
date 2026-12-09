import type { Angle, CatalogItem, CostumeCard, PoseGroup, PoseRow } from '@/domain/schema';
import { loadPoseRows, loadCostumes } from '@/lib/repository/catalog';
import { catColor } from '@/lib/utils';

/** 内容分级：按压势/服装分类映射到 general / sensitive */
const SENSITIVE_CATS = new Set([
  '性感·大胆', '挤胸·乳沟', '后入位', '骑乘位', '立位贴身', '对面坐位',
  '内衣', '性感', '性感·夜', '泳装',
]);

export function ratingOf(cat: string): 'general' | 'sensitive' {
  return SENSITIVE_CATS.has(cat) ? 'sensitive' : 'general';
}

/** 姿势按 no 聚合：80 组，每组 2–4 条 line，每条 5 角度 */
export function groupPoses(rows: PoseRow[]): PoseGroup[] {
  const map = new Map<string, PoseRow[]>();
  for (const row of rows) {
    const list = map.get(row.no);
    if (list) list.push(row);
    else map.set(row.no, [row]);
  }
  const groups: PoseGroup[] = [];
  for (const [no, list] of map) {
    const first = list[0];
    if (!first) continue;
    const lines = list.map((r) => ({ line: r.line, lineEn: r.lineEn, angles: r.angles }));
    const coverRow = list.find((r) => r.line === '全身·标准') ?? first;
    const cover: Angle | null = coverRow.angles[0] ?? null;
    groups.push({
      no,
      ti: first.zh,
      zh: first.zh,
      en: first.en,
      cat: first.cat,
      catColor: catColor(first.cat),
      lines,
      cover,
      rating: list.some((r) => ratingOf(r.cat) === 'sensitive') ? 'sensitive' : 'general',
    });
  }
  return groups.sort((a, b) => a.no.localeCompare(b.no));
}

export function toCostumeCards(items: Awaited<ReturnType<typeof loadCostumes>>): CostumeCard[] {
  return items.map((c) => ({ ...c, catColor: catColor(c.cat), rating: ratingOf(c.cat) }));
}

export type LoadedCatalog = { poses: PoseGroup[]; costumes: CostumeCard[] };

export async function loadCatalog(): Promise<LoadedCatalog> {
  const [rows, costumes] = await Promise.all([loadPoseRows(), loadCostumes()]);
  return { poses: groupPoses(rows), costumes: toCostumeCards(costumes) };
}

type FilterArgs = {
  items: CatalogItem[];
  query: string;
  cats: string[];
  favOnly: boolean;
  favorites: string[];
  allowSensitive: boolean;
  sort: 'default' | 'cat' | 'fav';
};

function labelOf(item: CatalogItem): string {
  return 'no' in item ? item.no : item.id;
}

function textOf(item: CatalogItem): string {
  const parts = [labelOf(item), item.zh, item.en, item.ti];
  if ('kw' in item) parts.push(item.kw);
  return parts.join(' ').toLowerCase();
}

export function applyFilters({
  items, query, cats, favOnly, favorites, allowSensitive, sort,
}: FilterArgs): CatalogItem[] {
  const q = query.trim().toLowerCase();
  let out = items.filter((item) => {
    if (!allowSensitive && item.rating === 'sensitive') return false;
    if (favOnly && !favorites.includes(labelOf(item))) return false;
    if (cats.length > 0 && !cats.includes(item.cat)) return false;
    if (q && !textOf(item).includes(q)) return false;
    return true;
  });
  if (sort === 'cat') out = out.slice().sort((a, b) => a.cat.localeCompare(b.cat, 'zh'));
  if (sort === 'fav') {
    out = out.slice().sort(
      (a, b) => Number(favorites.includes(labelOf(b))) - Number(favorites.includes(labelOf(a))),
    );
  }
  return out;
}

export function countByCat(items: CatalogItem[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) map.set(item.cat, (map.get(item.cat) ?? 0) + 1);
  return map;
}
