/**
 * @brief 收藏集合的纯函数：增删幂等、判重，不触碰 store 与持久化。
 */

/** @brief 判断 id 是否已收藏 */
export function isFavorite(favorites: string[], id: string): boolean {
  return favorites.includes(id);
}

/**
 * @brief 切换收藏状态（存在则删除，不存在则追加）
 * @param favorites 当前收藏集合
 * @param id 条目稳定标识（姿势卡为 `no-line`，服装为 id）
 * @return 新数组；重复调用同一 id 会回到原状态，且不会产生重复项
 */
export function toggleId(favorites: string[], id: string): string[] {
  if (!id) return favorites;
  if (favorites.includes(id)) return favorites.filter((x) => x !== id);
  return [...favorites, id];
}
