import clsx, { type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 分类色：对齐原站 palette.js 的分类色板，按分类名散列取色 */
const CAT_COLORS = [
  '#a2b6bf', '#95928e', '#739e9c', '#88a48a', '#9689ae',
  '#be929a', '#849dbb', '#b08fad', '#968071', '#ab7870',
  '#c49a82', '#a2778b', '#ff9bac',
];

export function catColor(cat: string): string {
  let h = 0;
  for (let i = 0; i < cat.length; i += 1) h = (h * 31 + cat.charCodeAt(i)) % 4096;
  return CAT_COLORS[h % CAT_COLORS.length] as string;
}
