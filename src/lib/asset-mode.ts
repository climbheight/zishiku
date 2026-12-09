import type { AssetMode } from '@/domain/asset';

/** @brief 运行期素材来源：开发服务器直接读 assets/source，构建产物读 public/img */
export const ASSET_MODE: AssetMode = import.meta.env.DEV ? 'source' : 'built';
