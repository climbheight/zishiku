import { describe, expect, it } from 'vitest';
import { isFavorite, toggleId } from '@/domain/favorites';

describe('domain/favorites · toggleId', () => {
  it('未收藏时加入，并保持原有顺序在末尾', () => {
    const out = toggleId(['a'], 'b');
    expect(out).toEqual(['a', 'b']);
  });

  it('已收藏时移除，不动其他项', () => {
    const out = toggleId(['a', 'b', 'c'], 'b');
    expect(out).toEqual(['a', 'c']);
  });

  it('连续切换两次回到原状态（幂等）', () => {
    const once = toggleId([], 'P001-全身·标准');
    const twice = toggleId(once, 'P001-全身·标准');
    expect(twice).toEqual([]);
  });

  it('同一 id 重复加入不会产生重复项', () => {
    const first = toggleId([], 'SPR-0001');
    const addAgain = toggleId(toggleId(first, 'SPR-0001'), 'SPR-0001');
    expect(addAgain).toEqual(['SPR-0001']);
  });

  it('空 id 视为无效输入，原样返回', () => {
    expect(toggleId(['a'], '')).toEqual(['a']);
  });

  it('不修改入参数组', () => {
    const origin = ['a'];
    toggleId(origin, 'b');
    expect(origin).toEqual(['a']);
  });
});

describe('domain/favorites · isFavorite', () => {
  it('命中已收藏 id 返回 true，未命中返回 false', () => {
    expect(isFavorite(['a', 'b'], 'a')).toBe(true);
    expect(isFavorite(['a', 'b'], 'z')).toBe(false);
  });
});
