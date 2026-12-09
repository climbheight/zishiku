import { describe, expect, it } from 'vitest';
import { applyFilters, countByCat, keyOf, textOf } from '@/domain/filter';
import type { CatalogItem, CostumeCard, PoseCard } from '@/domain/schema';

function pose(no: string, line: string, cat: string, zh: string, en = 'prompt'): PoseCard {
  return {
    id: `id_${no}_${line}`,
    no,
    line,
    lineEn: 'full body',
    cat,
    ja: '',
    zh,
    en,
    key: `${no}-${line}`,
    catColor: '#ccc',
    angles: [
      { zh: '正面', en: 'front', t: 'a.png', i: '', o: '' },
      { zh: '侧面', en: 'side', t: 'b.png', i: '', o: '' },
    ],
  };
}

function costume(id: string, cat: string, ti: string): CostumeCard {
  return {
    id,
    cat,
    catEn: 'spring',
    kw: 'coat',
    zh: '一件外套',
    en: 'a coat',
    ti,
    t: 'c.png',
    m: '',
    i: '',
    o: '',
    catColor: '#ddd',
  };
}

const ITEMS: CatalogItem[] = [
  pose('P001', '全身·标准', '坐姿', '后仰坐姿'),
  pose('P001', '上半身', '坐姿', '上半身坐姿'),
  pose('P002', '全身·标准', '站姿', '自然站立'),
  costume('SPR-0001', '春季', '大衣 + 短裙'),
  costume('SPR-0002', '夏季', '吊带连衣裙'),
];

const base = { query: '', cats: [], favOnly: false, favorites: [], sort: 'default' as const };

describe('domain/filter · keyOf', () => {
  it('姿势卡取 no-line 作为唯一键', () => {
    expect(keyOf(ITEMS[0])).toBe('P001-全身·标准');
  });

  it('服装卡取 id 作为唯一键', () => {
    expect(keyOf(ITEMS[3])).toBe('SPR-0001');
  });
});

describe('domain/filter · 分类筛选', () => {
  it('只选一个分类时返回该分类全部条目', () => {
    const out = applyFilters(ITEMS, { ...base, cats: ['坐姿'] });
    expect(out.map(keyOf)).toEqual(['P001-全身·标准', 'P001-上半身']);
  });

  it('多选分类时按并集返回，且不含未选分类', () => {
    const out = applyFilters(ITEMS, { ...base, cats: ['站姿', '春季'] });
    expect(out.map(keyOf)).toEqual(['P002-全身·标准', 'SPR-0001']);
  });
});

describe('domain/filter · 关键词搜索', () => {
  it('中文关键词命中标题', () => {
    const out = applyFilters(ITEMS, { ...base, query: '自然站立' });
    expect(out).toHaveLength(1);
    expect(keyOf(out[0]!)).toBe('P002-全身·标准');
  });

  it('关键词命中分类字段（分类名参与搜索文本）', () => {
    expect(textOf(ITEMS[4]!)).toContain('夏季');
    const out = applyFilters(ITEMS, { ...base, query: '夏季' });
    expect(out.map(keyOf)).toEqual(['SPR-0002']);
  });

  it('大小写与首尾空格不影响命中', () => {
    const out = applyFilters(ITEMS, { ...base, query: '  FULL BODY  ' });
    expect(out).toHaveLength(3);
  });
});

describe('domain/filter · 收藏与排序', () => {
  it('只看收藏时只返回收藏集合内的条目', () => {
    const out = applyFilters(ITEMS, { ...base, favOnly: true, favorites: ['SPR-0002'] });
    expect(out.map(keyOf)).toEqual(['SPR-0002']);
  });

  it('按分类排序给出明确的中文拼音序序列（春季→夏季→站姿→坐姿）', () => {
    const out = applyFilters(ITEMS, { ...base, sort: 'cat' });
    expect(out.map((i) => i.cat)).toEqual(['春季', '夏季', '站姿', '坐姿', '坐姿']);
    expect(out.map(keyOf)).toEqual([
      'SPR-0001',
      'SPR-0002',
      'P002-全身·标准',
      'P001-全身·标准',
      'P001-上半身',
    ]);
  });

  it('收藏优先排序把已收藏项提到最前', () => {
    const out = applyFilters(ITEMS, { ...base, sort: 'fav', favorites: ['SPR-0002'] });
    expect(keyOf(out[0]!)).toBe('SPR-0002');
  });

  it('筛选不修改入参数组的顺序', () => {
    const before = ITEMS.map(keyOf);
    applyFilters(ITEMS, { ...base, sort: 'fav', favorites: ['SPR-0002'] });
    expect(ITEMS.map(keyOf)).toEqual(before);
  });
});

describe('domain/filter · countByCat', () => {
  it('统计各分类条目数', () => {
    const map = countByCat(ITEMS);
    expect(map.get('坐姿')).toBe(2);
    expect(map.get('春季')).toBe(1);
    expect(map.size).toBe(4);
  });
});
