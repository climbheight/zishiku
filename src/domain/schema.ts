import { z } from 'zod';

const optionalText = z.string().optional().transform((v) => v ?? '');

/** 角度：正面/俯拍/仰拍/侧面/斜侧，图片路径相对数据基址 */
export const angleSchema = z.object({
  zh: z.string(),
  en: z.string(),
  t: z.string(),
  i: z.string(),
  o: optionalText,
});

export const poseRowSchema = z.object({
  id: z.string(),
  no: z.string(),
  line: z.string(),
  lineEn: optionalText,
  cat: z.string(),
  ja: optionalText,
  zh: z.string(),
  en: z.string(),
  angles: z.array(angleSchema).min(1),
});

export const costumeSchema = z.object({
  id: z.string(),
  cat: z.string(),
  catEn: optionalText,
  kw: optionalText,
  zh: z.string(),
  en: z.string(),
  ti: z.string(),
  t: optionalText,
  m: optionalText,
  i: optionalText,
  o: optionalText,
});

export type Angle = z.infer<typeof angleSchema>;
export type PoseRow = z.infer<typeof poseRowSchema>;
export type Costume = z.infer<typeof costumeSchema>;

/** 按 no 聚合后的姿势组：一个动作的多个视角/线条 */
export type PoseGroup = {
  no: string;
  ti: string;
  zh: string;
  en: string;
  cat: string;
  catColor: string;
  lines: { line: string; lineEn: string; angles: Angle[] }[];
  cover: Angle | null;
  rating: 'general' | 'sensitive';
};

export type CostumeCard = Costume & {
  catColor: string;
  rating: 'general' | 'sensitive';
};

/** 列表视图统一类型：姿势组或服装条目 */
export type CatalogItem = PoseGroup | CostumeCard;
