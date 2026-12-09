import { z } from 'zod';
import { poseRowSchema, costumeSchema, type PoseRow, type Costume } from '@/domain/schema';

const cache = new Map<string, unknown>();

async function fetchJson<S extends z.ZodTypeAny>(url: string, schema: S): Promise<z.output<S>> {
  const hit = cache.get(url);
  if (hit) return hit as z.output<S>;
  const res = await fetch(url, { cache: 'force-cache' });
  if (!res.ok) throw new Error(`加载数据失败：${url} (${res.status})`);
  const raw: unknown = await res.json();
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(`数据契约校验失败：${url} → ${issue?.path.join('.') ?? ''} ${issue?.message ?? ''}`);
  }
  cache.set(url, parsed.data);
  return parsed.data as z.output<S>;
}

/** 姿势原始行（288 条） */
export function loadPoseRows(): Promise<PoseRow[]> {
  return fetchJson('/data/poses.json', z.array(poseRowSchema));
}

/** 服装（1,407 条） */
export function loadCostumes(): Promise<Costume[]> {
  return fetchJson('/data/costumes.json', z.array(costumeSchema));
}
