/* Sticker rasterizer for the canvas renderer (live preview + MP4).
   The DOM board draws stickers as real SVG; canvas draws cached bitmaps. */

import { STICKER_PATHS } from './stickers';

const cache = new Map<string, HTMLCanvasElement>();
const pending = new Map<string, Promise<HTMLCanvasElement | null>>();

function svgFor(asset: string, color: string): string {
  const def = STICKER_PATHS[asset] ?? STICKER_PATHS.star;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${def.viewBox}" color="${color}" fill="${color}" stroke="${color}">${def.body}</svg>`;
}

function keyOf(asset: string, color: string, size: number) {
  return `${asset}|${color}|${size}`;
}

export function getStickerCanvas(asset: string, color: string): HTMLCanvasElement | null {
  for (const size of [512, 256]) {
    const c = cache.get(keyOf(asset, color, size));
    if (c) return c;
  }
  return null;
}

export function prepareSticker(asset: string, color: string): Promise<HTMLCanvasElement | null> {
  const key = keyOf(asset, color, 512);
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  if (pending.has(key)) return pending.get(key)!;
  const task = new Promise<HTMLCanvasElement | null>((resolve) => {
    let settled = false;
    const done = (value: HTMLCanvasElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      pending.delete(key);
      resolve(value);
    };
    // never let a stuck decode block preview or an export
    const timer = window.setTimeout(() => done(null), 4000);
    const img = new Image();
    const svg = svgFor(asset, color);
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0, 512, 512);
        cache.set(key, c);
        done(c);
      } catch { done(null); }
    };
    img.onerror = () => done(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
  pending.set(key, task);
  return task;
}

export async function prepareAllStickers(elements: { type: string; sticker?: { asset: string; color: string } }[]): Promise<void> {
  const seen = new Set<string>();
  const jobs: Promise<unknown>[] = [];
  for (const el of elements) {
    if (el.type !== 'sticker' || !el.sticker) continue;
    const k = `${el.sticker.asset}|${el.sticker.color}`;
    if (seen.has(k)) continue;
    seen.add(k);
    jobs.push(prepareSticker(el.sticker.asset, el.sticker.color));
  }
  await Promise.all(jobs);
}
