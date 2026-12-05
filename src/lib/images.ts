/* ============================================================
   Image registry
   - loads user images (device, URL, data)
   - keeps HTMLImageElements hot for canvas rendering
   - compresses imports and moves big payloads into IndexedDB
   ============================================================ */

import { getBlob, putBlob } from './storage';
import { hashString, uid } from './rng';

interface LoadedImage {
  img: HTMLImageElement;
  width: number;
  height: number;
  error?: boolean;
}

const loaded = new Map<string, LoadedImage>();
const pending = new Map<string, Promise<LoadedImage | null>>();

let proxyBases: string[] = ['/api/img'];
export function setProxyBases(bases: string[]) { proxyBases = bases; }

export function imageKey(src: string): string {
  return src.length > 4096 ? `h${hashString(src)}` : src;
}

export function getLoadedImage(src: string): LoadedImage | undefined {
  if (!src) return undefined;
  return loaded.get(src);
}

function loadViaElement(src: string, crossOrigin: string | null): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = crossOrigin;
    img.decoding = 'async';
    img.onload = () => resolve({ img, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('load failed'));
    img.src = src;
  });
}

export async function loadImage(src: string): Promise<LoadedImage | null> {
  if (!src) return null;
  const cached = loaded.get(src);
  if (cached) return cached;
  if (pending.has(src)) return pending.get(src)!;

  const task = (async () => {
    if (src.startsWith('local:')) {
      const key = src.slice(6);
      const blob = await getBlob(key);
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      const res = await loadViaElement(url, null);
      loaded.set(src, res);
      return res;
    }
    const isRemote = /^https?:\/\//i.test(src);
    if (isRemote) {
      try {
        const res = await loadViaElement(src, 'anonymous');
        loaded.set(src, res);
        return res;
      } catch {
        for (const base of proxyBases) {
          try {
            const proxied = `${base}?url=${encodeURIComponent(src)}`;
            const res = await loadViaElement(proxied, null);
            loaded.set(src, res);
            return res;
          } catch { /* try next */ }
        }
        loaded.set(src, { img: new Image(), width: 0, height: 0, error: true });
        return null;
      }
    }
    try {
      const res = await loadViaElement(src, null);
      loaded.set(src, res);
      return res;
    } catch {
      return null;
    }
  })();

  pending.set(src, task);
  const res = await task;
  pending.delete(src);
  return res;
}

/** Compress a file/bitmap to a bounded JPEG/WebP data URL used inline or in storage. */
export async function fileToDataUrl(file: File, maxDim = 1500, quality = 0.86): Promise<{ src: string; width: number; height: number } | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale), h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  // preserve transparency for PNG-ish sources
  const hasAlpha = /png|webp|gif|svg/i.test(file.type);
  const mime = hasAlpha ? 'image/webp' : 'image/jpeg';
  const dataUrl = canvas.toDataURL(mime, quality);
  return { src: dataUrl, width: w, height: h };
}

/** Store very large images in IndexedDB and return a stable local: src. */
export async function maybeExternalize(src: string): Promise<string> {
  if (src.length < 900_000) return src;
  const key = uid('img');
  const res = await fetch(src);
  const blob = await res.blob();
  await putBlob(key, blob);
  return `local:${key}`;
}

export async function importFiles(files: FileList | File[]): Promise<{ src: string; width: number; height: number; name: string }[]> {
  const out: { src: string; width: number; height: number; name: string }[] = [];
  for (const file of Array.from(files)) {
    if (!file.type.startsWith('image/')) continue;
    const converted = await fileToDataUrl(file);
    if (!converted) continue;
    const src = await maybeExternalize(converted.src);
    await loadImage(src);
    out.push({ ...converted, src, name: file.name.replace(/\.[a-z0-9]+$/i, '') });
  }
  return out;
}

/** Import from a URL through the proxy when necessary. */
export async function importUrl(url: string): Promise<{ src: string; width: number; height: number } | null> {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const loadedImg = await loadImage(trimmed);
  if (!loadedImg) return null;
  return { src: trimmed, width: loadedImg.width, height: loadedImg.height };
}

/** Downscale an image for thumbnails. */
export async function makeThumbnail(src: string, maxW = 320): Promise<string | null> {
  const l = await loadImage(src);
  if (!l) return null;
  const scale = Math.min(1, maxW / l.width);
  const c = document.createElement('canvas');
  c.width = Math.round(l.width * scale);
  c.height = Math.round(l.height * scale);
  c.getContext('2d')!.drawImage(l.img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}

export async function preloadAll(sources: string[]): Promise<void> {
  await Promise.all(sources.filter(Boolean).map((s) => loadImage(s).catch(() => null)));
}
