import { describe, expect, it } from 'vitest';
import { costumeSchema, poseRowSchema } from '@/domain/schema';

const validPose = {
  id: 'full_single_P001',
  no: 'P001',
  line: '全身·标准',
  cat: '坐姿',
  zh: '后仰坐姿',
  en: 'sitting leaning back',
  angles: [{ zh: '正面', en: 'front', t: 'a.webp', i: '', o: '' }],
};

const validCostume = {
  id: 'SPR-0001',
  cat: '春季',
  zh: '大衣',
  en: 'coat',
  ti: '大衣 + 短裙',
  t: 'c.webp',
};

describe('domain/schema · 姿势行', () => {
  it('合法姿势行通过校验，并保留 angles 长度', () => {
    const parsed = poseRowSchema.parse(validPose);
    expect(parsed.angles).toHaveLength(1);
    expect(parsed.id).toBe('full_single_P001');
  });

  it('缺 zh 字段时拒绝', () => {
    const bad: Record<string, unknown> = { ...validPose };
    delete bad.zh;
    expect(poseRowSchema.safeParse(bad).success).toBe(false);
  });

  it('angles 为空数组时拒绝（每张卡至少 1 个角度）', () => {
    expect(poseRowSchema.safeParse({ ...validPose, angles: [] }).success).toBe(false);
  });

  it('角度缺 t（图片路径）时拒绝', () => {
    const angles = [{ zh: '正面', en: 'front', i: '' }];
    expect(poseRowSchema.safeParse({ ...validPose, angles }).success).toBe(false);
  });

  it('lineEn 缺省时归一为空字符串（不返回 undefined）', () => {
    const parsed = poseRowSchema.parse(validPose);
    expect(parsed.lineEn).toBe('');
  });
});

describe('domain/schema · 服装行', () => {
  it('合法服装行通过校验', () => {
    expect(costumeSchema.safeParse(validCostume).success).toBe(true);
  });

  it('缺 id 时拒绝', () => {
    const bad: Record<string, unknown> = { ...validCostume };
    delete bad.id;
    expect(costumeSchema.safeParse(bad).success).toBe(false);
  });

  it('id 类型错误（数字）时拒绝', () => {
    expect(costumeSchema.safeParse({ ...validCostume, id: 123 }).success).toBe(false);
  });

  it('可选字段缺省时不产生 undefined', () => {
    const parsed = costumeSchema.parse(validCostume);
    expect(parsed.catEn).toBe('');
    expect(parsed.kw).toBe('');
  });
});
