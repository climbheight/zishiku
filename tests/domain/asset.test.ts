import { describe, expect, it } from 'vitest';
import { angleToken, assetCandidates, assetPath, assetStem } from '@/domain/asset';
import type { CostumeCard, PoseCard } from '@/domain/schema';

const pose = {
  id: 'full_single_P001',
  no: 'P001',
  line: '全身·标准',
  lineEn: 'full body, solo',
  cat: '坐姿',
  ja: '',
  zh: '',
  en: '',
  key: 'P001-全身·标准',
  catColor: '#000',
  angles: [
    { zh: '正面', en: 'front view', t: 'p/t/ac_front.webp', i: 'p/i/ac_front.webp', o: 'o/p/ac_front.png' },
    { zh: '斜侧', en: 'three-quarter view', t: 'p/t/ac_diag.webp', i: 'p/i/ac_diag.webp', o: 'o/p/ac_diag.png' },
  ],
} as unknown as PoseCard;

const costume = {
  id: 'SPR-0001',
  cat: '春季',
  catEn: 'spring',
  kw: '',
  zh: '',
  en: '',
  ti: '大衣 + 短裙',
  catColor: '#000',
} as unknown as CostumeCard;

describe('角度 token 与管线对齐', () => {
  it('五个中文角度映射到 front/high/low/side/tq', () => {
    const tokens = ['正面', '俯拍', '仰拍', '侧面', '斜侧'].map((zh) => angleToken({ zh } as never));
    expect(tokens).toEqual(['front', 'high', 'low', 'side', 'tq']);
  });

  it('斜侧落 tq，不沿用原站 diag', () => {
    expect(angleToken(pose.angles[1])).toBe('tq');
  });

  it('未知角度与缺失角度回落 front', () => {
    expect(angleToken({ zh: '俯视' } as never)).toBe('front');
    expect(angleToken(null)).toBe('front');
  });
});

describe('文件主干与路径', () => {
  it('姿势主干 = <id>_<token>，服装主干 = <id>_cover', () => {
    expect(assetStem(pose, 0)).toBe('full_single_P001_front');
    expect(assetStem(pose, 1)).toBe('full_single_P001_tq');
    expect(assetStem(costume)).toBe('SPR-0001_cover');
  });

  it('source 模式：缩略 webp 与 raw 原图 PNG 分别落 thumbs/raw', () => {
    expect(assetPath(pose, 'thumb', 0, 'source')).toBe('/assets/source/thumbs/poses/full_single_P001_front.webp');
    expect(assetPath(pose, 'raw', 0, 'source')).toBe('/assets/source/raw/poses/full_single_P001_front.png');
    expect(assetPath(costume, 'thumb', 0, 'source')).toBe('/assets/source/thumbs/costumes/SPR-0001_cover.webp');
    expect(assetPath(costume, 'raw', 0, 'source')).toBe('/assets/source/raw/costumes/SPR-0001_cover.png');
  });

  it('built 模式统一读 public/img，raw 也回落构建 webp', () => {
    expect(assetPath(pose, 'thumb', 0, 'built')).toBe('/img/full_single_P001_front.webp');
    expect(assetPath(pose, 'raw', 1, 'built')).toBe('/img/full_single_P001_tq.webp');
  });

  it('详情兜底链：built 非首角度补首角度；首角度与 source 模式只有一条', () => {
    expect(assetCandidates(pose, 'raw', 1, 'built')).toEqual([
      '/img/full_single_P001_tq.webp',
      '/img/full_single_P001_front.webp',
    ]);
    expect(assetCandidates(pose, 'raw', 0, 'built')).toEqual(['/img/full_single_P001_front.webp']);
    expect(assetCandidates(pose, 'raw', 1, 'source')).toEqual(['/assets/source/raw/poses/full_single_P001_tq.png']);
  });

  it('角度越界时回落 front，不产生 undefined', () => {
    expect(assetStem(pose, 9)).toBe('full_single_P001_front');
  });
});
