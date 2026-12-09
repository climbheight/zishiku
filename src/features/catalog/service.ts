import type { Costume, CostumeCard, PoseCard, PoseRow } from '@/domain/schema';
import { loadPoseRows, loadCostumes } from '@/lib/repository/catalog';
import { catColor } from '@/lib/utils';

const LINE_ORDER = ['全身·标准', '上半身', '全身·性感', '双人互动'];

/**
 * @brief 姿势卡：数据里 288 行 = 80 个 no × 2–4 条 line，每条 line 带 5 个角度。
 * 当前按「一行一卡」出 288 张（无图源时唯一客观可展示的粒度）；
 * 卡内保留 angles，详情抽屉按角度切换，为后续接真图后按 no 聚合留出数据结构。
 */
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
