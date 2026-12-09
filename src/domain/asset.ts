import type { Angle, CatalogItem } from './schema';

/**
 * @brief 角度中文 → 文件名 token，与 scripts/assets-build.mjs 的 ANGLE_TOKENS 保持同一套。
 * 下载脚本、素材构建、前端三处只认这一组 token，原站的 `_diag` 不进入本地命名。
 */
export const ANGLE_TOKENS: Record<string, string> = {
  正面: 'front',
  俯拍: 'high',
  仰拍: 'low',
  侧面: 'side',
  斜侧: 'tq',
};

export type AssetVariant = 'thumb' | 'raw';
/** source=开发期直接读 assets/source；built=构建产物 public/img（assets:build 生成） */
export type AssetMode = 'source' | 'built';

const FALLBACK_TOKEN = 'front';
const COSTUME_TOKEN = 'cover';

/** @brief 取角度 token，未知角度回落 front（与构建脚本一致） */
export function angleToken(angle?: Angle | null): string {
  if (!angle) return FALLBACK_TOKEN;
  return ANGLE_TOKENS[angle.zh] ?? FALLBACK_TOKEN;
}

/** @brief 图片文件名主幹（不含扩展名），即 assets-build 的 `<id>_<angle>` 键 */
export function assetStem(item: CatalogItem, angleIndex = 0): string {
  if ('line' in item) {
    return `${item.id}_${angleToken(item.angles[angleIndex])}`;
  }
  return `${item.id}_${COSTUME_TOKEN}`;
}

/**
 * @brief 拼图片路径。
 * - source 模式：thumb 读 assets/source/thumbs 的 8KB webp，raw 读 assets/source/raw 的原图 PNG
 * - built 模式：统一读 public/img 的构建产物 webp（原图不进交付包，raw 也回落构建图）
 */
export function assetPath(item: CatalogItem, variant: AssetVariant, angleIndex: number, mode: AssetMode): string {
  const stem = assetStem(item, angleIndex);
  if (mode === 'built') return `/img/${stem}.webp`;
  const kind = 'line' in item ? 'poses' : 'costumes';
  const folder = variant === 'thumb' ? 'thumbs' : 'raw';
  const ext = variant === 'thumb' ? 'webp' : 'png';
  return `/assets/source/${folder}/${kind}/${stem}.${ext}`;
}

/** @brief 详情兜底链：当前角度 → 首角度（仅 built）→ 空（调用方回落渐变占位） */
export function assetCandidates(item: CatalogItem, variant: AssetVariant, angleIndex: number, mode: AssetMode): string[] {
  const primary = assetPath(item, variant, angleIndex, mode);
  if (mode !== 'built' || angleIndex === 0) return [primary];
  const first = assetPath(item, variant, 0, mode);
  return first === primary ? [primary] : [primary, first];
}
