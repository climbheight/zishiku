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

/**
 * 姿势卡：一条 line 一行一张卡（288 张）。
 * 卡内保留该 line 的 5 个角度，详情抽屉按角度切换。
 * favorites 用 `no-line` 作键，避免 288 行共用 80 个 no 互相顶掉。
 */
export type PoseCard = PoseRow & {
  key: string;
  catColor: string;
};

export type CostumeCard = Costume & {
  catColor: string;
};

/** 列表视图统一类型 */
export type CatalogItem = PoseCard | CostumeCard;
