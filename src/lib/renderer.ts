/* ============================================================
   Canvas 2D scene renderer — shared by Preview Mode and the
   MP4 exporter. Renders background, textures, choppy-cropped
   images, shapes, stickers, text and connections.
   The DOM board mirrors this output; exports use this path so
   the video is a true render of the composition.
   ============================================================ */

import type {
  BoardElement, BoardProject, Connection, Point, Rect, TextureSettings,
} from '../types';
import { getCropShape, traceCrop, roundRectPath } from './choppy';
import { getImageOverlay, getTextureTile, makePattern } from './textures';
import { getLoadedImage, loadImage } from './images';
import { shapePath } from './shapes';
import { STICKER_PATHS } from './stickers';
import { fontCss } from './defaults';
import { stopMotionTransform } from './stopmotion';
import {
  connectionCurve, elementCenter, portPoint,
} from './geom';
import { rgba, contrastRatio, surfaceColor, readableInk } from './color';

export interface RenderOptions {
  /** the project being rendered (set by renderScene) */
  project?: BoardProject;
  viewport: { width: number; height: number };
  /** canvas pixels per CSS pixel: 1 for export, 2-3 on retina screens */
  pixelRatio?: number;
  camera: { cx: number; cy: number; zoom: number; rotation: number };
  timeSec: number;
  /** draw the infinite background texture + gradient */
  withBackground?: boolean;
  /** elements skipped (used for preview emphasis layering) */
  filter?: (el: BoardElement) => boolean;
  /** 0..1 extra dim for non-highlighted elements */
  dim?: number;
  highlightId?: string | null;
  highlightStyle?: 'ring' | 'glow' | 'none';
  highlightAmount?: number;
  /** connections dim as well */
  dimConnections?: number;
  /** paper grain overlay + vignette (preview/export look) */
  withFinish?: boolean;
  vignette?: number;
  grain?: number;
  dpr?: number;
  drawingLayer?: boolean;
  /** static mode: stop-motion frozen (thumbnails) */
  staticTime?: boolean;
  /** extra scale so exports can render at higher resolution */
  quality?: number;
  /** show the start element badge etc. */
  decorations?: boolean;
  /** time-based reveal for intro transitions */
  reveal?: number;
}

export interface SceneTransform {
  a: number; b: number; c: number; d: number; e: number; f: number;
}

export function sceneTransform(opts: RenderOptions): SceneTransform {
  const { width, height } = opts.viewport;
  const { cx, cy, zoom, rotation } = opts.camera;
  const rad = (rotation * Math.PI) / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  return {
    a: zoom * cos, b: zoom * sin, c: -zoom * sin, d: zoom * cos,
    e: width / 2 - (zoom * cos * cx - zoom * sin * cy),
    f: height / 2 - (zoom * sin * cx + zoom * cos * cy),
  };
}

export function applyTransform(ctx: CanvasRenderingContext2D, t: SceneTransform) {
  ctx.transform(t.a, t.b, t.c, t.d, t.e, t.f);
}

/* ---------------- background ---------------- */

/* The board surface (gradient + paper tooth + texture + vignette) is static for
   a given project/export size, but costs hundreds of milliseconds to paint with
   CanvasPattern fills. Cache it once per signature: preview and MP4 export share
   the cache, which is what makes a 1000-frame encode practical. */
let bgCache: { key: string; canvas: HTMLCanvasElement } | null = null;
let grainCache: { key: string; canvas: HTMLCanvasElement } | null = null;

/** Canvas pixels per CSS pixel for cached layers. */
function drawRatio(opts: RenderOptions): number {
  const r = opts.pixelRatio ?? 1;
  return Number.isFinite(r) && r > 0 ? Math.min(4, Math.max(1, r)) : 1;
}

function backgroundKey(project: BoardProject, width: number, height: number): string {
  const bg = project.background;
  return [
    width, height, bg.mode, bg.color, bg.vignette,
    bg.gradient.from, bg.gradient.to, bg.gradient.angle, bg.gradient.style,
    bg.texture.id, bg.texture.intensity, bg.texture.opacity, bg.texture.scale,
    bg.texture.rotation, bg.texture.repeat, bg.texture.blend,
    bg.texture.overlayAlpha, bg.texture.overlayColor,
  ].join('|');
}

export function drawBackground(ctx: CanvasRenderingContext2D, project: BoardProject, opts: RenderOptions) {
  const { width, height } = opts.viewport;
  const ratio = drawRatio(opts);
  const key = `${backgroundKey(project, width, height)}@${ratio}`;
  if (!bgCache || bgCache.key !== key) {
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(width * ratio));
    off.height = Math.max(1, Math.round(height * ratio));
    const bctx = off.getContext('2d')!;
    // paint in CSS pixels, at device resolution
    bctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    paintBackground(bctx, project, { ...opts, viewport: { width, height } });
    bgCache = { key, canvas: off };
  }
  // Draw through the caller's transform so the cache lands in the right
  // coordinate space whether the canvas is 1x (export) or 2x/3x (retina).
  ctx.drawImage(bgCache.canvas, 0, 0, width, height);
}

function paintBackground(ctx: CanvasRenderingContext2D, project: BoardProject, opts: RenderOptions) {
  const { width, height } = opts.viewport;
  const bg = project.background;
  ctx.save();
  // Never reset the transform here: the caller may have established a
  // device-pixel-ratio scale (2x/3x on retina, 1x for export).

  if (bg.mode === 'solid') {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, width, height);
  } else if (bg.mode === 'gradient') {
    const { from, to, angle, style } = bg.gradient;
    const rad = (angle * Math.PI) / 180;
    const x1 = width / 2 - (Math.cos(rad) * width) / 2, y1 = height / 2 - (Math.sin(rad) * height) / 2;
    const x2 = width / 2 + (Math.cos(rad) * width) / 2, y2 = height / 2 + (Math.sin(rad) * height) / 2;
    const g = style === 'radial'
      ? ctx.createRadialGradient(width / 2, height / 2, 10, width / 2, height / 2, Math.max(width, height) * 0.75)
      : ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, width, height);
    drawTextureLayer(ctx, bg.texture, opts, { width, height });
  }

  // subtle paper tooth everywhere so solid/gradient backgrounds still feel physical
  if (bg.mode !== 'texture') {
    drawTextureLayer(ctx, { ...bg.texture, id: bg.texture.id ?? 'grain-fine', intensity: 0.16, opacity: 0.5 }, opts, { width, height });
  }

  if (bg.vignette > 0.001) {
    const g = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.25, width / 2, height / 2, Math.max(width, height) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(24,18,10,${bg.vignette * 0.5})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}

/** Draw a texture layer in screen space (already transformed by caller when needed). */
export function drawTextureLayer(
  ctx: CanvasRenderingContext2D,
  texture: TextureSettings,
  opts: RenderOptions,
  size: { width: number; height: number },
  worldTransform?: SceneTransform,
) {
  if (!texture.id || texture.opacity <= 0 || texture.intensity <= 0) return;
  const tile = getTextureTile(texture.id);
  if (!tile) return;
  ctx.save();
  if (worldTransform) {
    applyTransform(ctx, worldTransform);
    const tl = screenToWorldScale(opts, 0, 0);
    const br = screenToWorldScale(opts, size.width, size.height);
    const pattern = makePattern(ctx, tile, { ...texture, scale: texture.scale }, tl.x, tl.y);
    if (pattern) {
      ctx.globalCompositeOperation = texture.blend === 'normal' ? 'source-over' : (texture.blend as GlobalCompositeOperation);
      ctx.globalAlpha = texture.opacity * texture.intensity;
      ctx.fillStyle = pattern;
      ctx.fillRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
    }
    ctx.restore();
    return;
  }
  const pattern = makePattern(ctx, tile, texture, 0, 0);
  if (pattern) {
    ctx.globalCompositeOperation = texture.blend === 'normal' ? 'source-over' : (texture.blend as GlobalCompositeOperation);
    ctx.globalAlpha = texture.opacity * texture.intensity;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, size.width, size.height);
  }
  ctx.restore();

  if (texture.overlayAlpha > 0.001) {
    ctx.save();
    ctx.globalAlpha = texture.overlayAlpha;
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = texture.overlayColor;
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.restore();
  }
}

function screenToWorldScale(opts: RenderOptions, x: number, y: number): Point {
  const { width, height } = opts.viewport;
  const { cx, cy, zoom, rotation } = opts.camera;
  const rad = (-rotation * Math.PI) / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const dx = x - width / 2, dy = y - height / 2;
  return { x: cx + (dx * cos - dy * sin) / zoom, y: cy + (dx * sin + dy * cos) / zoom };
}

/* ---------------- elements ---------------- */

function smTransform(el: BoardElement, opts: RenderOptions) {
  if (!el.image) return { x: 0, y: 0, rotation: 0, scale: 1, visible: true };
  // stop motion is stored on the element via image settings? it lives on element root in older shape.
  return stopMotionTransform((el as any).stopMotion, opts.timeSec, Math.max(el.width, el.height));
}

export function drawElement(ctx: CanvasRenderingContext2D, el: BoardElement, project: BoardProject, opts: RenderOptions) {
  if (el.hidden) return;
  const sm = el.stopMotion ? stopMotionTransform(el.stopMotion, opts.timeSec, Math.max(el.width, el.height, 120)) : null;
  const cx = el.x + el.width / 2 + (sm?.x ?? 0);
  const cy = el.y + el.height / 2 + (sm?.y ?? 0);
  const scale = sm?.scale ?? 1;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((el.rotation + (sm?.rotation ?? 0)) * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.globalAlpha = el.opacity;

  if (opts.dim && opts.highlightId && opts.highlightId !== el.id) {
    // Keep neighbours readable: soft veil, never a blackout.
    ctx.globalAlpha *= 1 - Math.min(0.55, opts.dim * 0.62);
  }

  const shadow = el.shadow;
  if (shadow?.enabled) {
    ctx.shadowColor = shadow.color;
    ctx.shadowBlur = shadow.blur;
    ctx.shadowOffsetX = shadow.x;
    ctx.shadowOffsetY = shadow.y;
  }

  switch (el.type) {
    case 'image': drawImageElement(ctx, el, opts); break;
    case 'text': drawTextElement(ctx, el, project, opts); break;
    case 'shape': drawShapeElement(ctx, el); break;
    case 'sticker': drawStickerElement(ctx, el); break;
  }
  ctx.restore();
}

function drawFrame(ctx: CanvasRenderingContext2D, el: BoardElement, w: number, h: number) {
  const frame = el.image?.frame;
  if (!frame || frame.kind === 'none') return null;
  switch (frame.kind) {
    case 'polaroid': {
      const bw = Math.max(10, Math.min(w, h) * 0.055);
      const bottom = bw * 3.4;
      ctx.fillStyle = frame.color;
      ctx.fillRect(-w / 2 - bw, -h / 2 - bw, w + bw * 2, h + bw + bottom);
      return { clip: { x: -w / 2, y: -h / 2, w, h } };
    }
    case 'paper': {
      const bw = Math.max(6, Math.min(w, h) * 0.04);
      ctx.fillStyle = frame.color;
      ctx.fillRect(-w / 2 - bw, -h / 2 - bw, w + bw * 2, h + bw * 2);
      return null;
    }
    case 'tape': {
      const tapeW = Math.min(w * 0.34, 110), tapeH = Math.max(18, tapeW * 0.26);
      ctx.save();
      ctx.globalAlpha *= 0.82;
      ctx.fillStyle = frame.color;
      for (const [rot, px, py] of [[-32, -w / 2 + tapeW * 0.42, -h / 2], [26, w / 2 - tapeW * 0.42, h / 2]] as [number, number, number][]) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate((rot * Math.PI) / 180);
        ctx.fillRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
        ctx.restore();
      }
      ctx.restore();
      return null;
    }
    case 'film': {
      const bw = Math.max(14, Math.min(w, h) * 0.09);
      ctx.fillStyle = '#15130f';
      ctx.fillRect(-w / 2 - bw, -h / 2 - bw, w + bw * 2, h + bw * 2);
      ctx.fillStyle = frame.color;
      const holeW = bw * 0.45, holeH = bw * 0.3;
      for (let x = -w / 2; x < w / 2; x += bw * 1.1) {
        ctx.fillRect(x, -h / 2 - bw / 2 - holeH / 2, holeW, holeH);
        ctx.fillRect(x, h / 2 + bw / 2 - holeH / 2, holeW, holeH);
      }
      return null;
    }
    case 'sticker': {
      const bw = Math.max(8, Math.min(w, h) * 0.045);
      ctx.strokeStyle = frame.color;
      ctx.lineWidth = bw;
      roundRectPath(ctx, -w / 2 - bw / 2, -h / 2 - bw / 2, w + bw, h + bw, bw * 2.2);
      ctx.stroke();
      return null;
    }
    default:
      return null;
  }
}

function applyImageFx(ctx: CanvasRenderingContext2D, el: BoardElement) {
  const fx = el.image?.fx;
  if (!fx) return;
  const parts: string[] = [];
  if (fx.grayscale > 0.01) parts.push(`grayscale(${fx.grayscale})`);
  if (Math.abs(fx.contrast) > 0.01) parts.push(`contrast(${1 + fx.contrast})`);
  if (Math.abs(fx.brightness) > 0.01) parts.push(`brightness(${1 + fx.brightness})`);
  if (Math.abs(fx.saturation) > 0.01) parts.push(`saturate(${1 + fx.saturation})`);
  if (fx.sepia > 0.01) parts.push(`sepia(${fx.sepia})`);
  if (parts.length) ctx.filter = parts.join(' ');
}

function drawImageElement(ctx: CanvasRenderingContext2D, el: BoardElement, _opts: RenderOptions) {
  const img = el.image;
  if (!img) return;
  const w = el.width, h = el.height;
  const shape = getCropShape(w, h, img.crop);
  // frames are drawn in centered coordinates (behind the image)
  drawFrame(ctx, el, w, h);

  // switch to top-left coordinates so crops, textures and photos all agree
  ctx.save();
  ctx.translate(-w / 2, -h / 2);

  if (img.blend && img.blend !== 'normal') ctx.globalCompositeOperation = img.blend;

  traceCrop(ctx, shape);
  ctx.clip();

  applyImageFx(ctx, el);
  const loadedImg = getLoadedImage(img.src);
  if (loadedImg) {
    const iw = loadedImg.width || img.naturalWidth || 1;
    const ih = loadedImg.height || img.naturalHeight || 1;
    const base = Math.max(w / iw, h / ih);
    const s = base * Math.max(0.2, img.zoom);
    const dw = iw * s, dh = ih * s;
    const ox = (w - dw) / 2 + (img.offsetX * w) / 2;
    const oy = (h - dh) / 2 + (img.offsetY * h) / 2;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(loadedImg.img, ox, oy, dw, dh);
  } else {
    ctx.fillStyle = rgba('#d9cdb6', 1);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#8a8170';
    ctx.font = `${Math.max(10, w * 0.045)}px 'Manrope', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Loading image…', w / 2, h / 2);
  }
  ctx.filter = 'none';

  // film grain directly on the photo
  if ((img.fx?.grain ?? 0) > 0.001) {
    const tile = getImageOverlay('grain');
    if (tile) {
      const pattern = makePattern(ctx, tile, { scale: Math.max(w, h) / 512, rotation: 0, repeat: 1 });
      if (pattern) {
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha *= img.fx!.grain;
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = el.opacity;
        ctx.globalCompositeOperation = img.blend === 'normal' ? 'source-over' : img.blend;
      }
    }
  }

  // printed-paper texture over the photo
  if (img.texture.id) {
    const overlay = getImageOverlay(img.texture.id) ?? getTextureTile(img.texture.id);
    if (overlay) {
      const pattern = makePattern(ctx, overlay, {
        scale: (Math.max(w, h) / 512) * img.texture.scale,
        rotation: img.texture.rotation,
        repeat: img.texture.repeat,
      });
      if (pattern) {
        ctx.globalCompositeOperation = img.texture.blend === 'normal' ? 'source-over' : (img.texture.blend as GlobalCompositeOperation);
        ctx.globalAlpha = el.opacity * img.texture.opacity * img.texture.intensity;
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
        if (img.texture.overlayAlpha > 0.001) {
          ctx.globalCompositeOperation = 'multiply';
          ctx.globalAlpha = el.opacity * img.texture.overlayAlpha * img.texture.intensity;
          ctx.fillStyle = img.texture.overlayColor;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.globalAlpha = el.opacity;
        ctx.globalCompositeOperation = img.blend && img.blend !== 'normal' ? img.blend : 'source-over';
      }
    }
  }

  // paper cut edge: thin light rim + soft shadow bloom
  if (img.crop.pattern !== 'none' && img.crop.thickness > 0.001) {
    const thickness = 0.5 + img.crop.thickness * 4.5;
    ctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.globalAlpha = el.opacity * 0.9;
    traceCrop(ctx, shape);
    ctx.strokeStyle = 'rgba(252,248,238,0.92)';
    ctx.lineWidth = thickness;
    ctx.lineJoin = 'round';
    ctx.stroke();
    if (img.crop.softness > 0.001) {
      ctx.globalAlpha = el.opacity * img.crop.softness * 0.45;
      ctx.strokeStyle = 'rgba(60,48,32,0.4)';
      ctx.lineWidth = thickness * 2.4;
      ctx.filter = `blur(${Math.min(6, img.crop.softness * 4)}px)`;
      ctx.stroke();
      ctx.filter = 'none';
    }
    ctx.restore();
  }
  ctx.restore();

  // caption strip (centered coordinates again)
  if (img.caption?.trim()) {
    ctx.save();
    ctx.globalAlpha = el.opacity;
    ctx.fillStyle = 'rgba(251,246,234,0.94)';
    const capH = Math.max(18, h * 0.12);
    ctx.fillRect(-w / 2, h / 2 - capH, w, capH);
    ctx.fillStyle = '#201d18';
    ctx.font = `${Math.max(9, capH * 0.46)}px 'Space Mono', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(img.caption.toUpperCase(), 0, h / 2 - capH / 2, w * 0.9);
    ctx.restore();
  }
}

function drawTextElement(ctx: CanvasRenderingContext2D, el: BoardElement, project: BoardProject, _opts: RenderOptions) {
  const t = el.text;
  if (!t) return;
  // when the board surface changes, keep the type legible (adapt only if the
  // user's ink and the surface would clash)
  let ink = t.color;
  if (project.background && t.paper !== 'label' && t.paper !== 'tape') {
    const surface = surfaceColor(project.background);
    if (contrastRatio(ink, surface) < 1.9) ink = readableInk(surface);
  }
  const w = el.width, h = el.height;
  if (t.paper && t.paper !== 'none') {
    ctx.save();
    if (t.paper === 'transparent') {
      // no paper
    } else {
      ctx.fillStyle = t.paper === 'label' ? t.paperColor : t.paperColor;
      const padY = h * 0.14;
      if (t.paper === 'tape') {
        ctx.globalAlpha = el.opacity * 0.86;
        ctx.fillRect(-w / 2 - 10, -h / 2 + padY * 0.4, w + 20, h - padY * 0.8);
      } else if (t.paper === 'label') {
        roundRectPath(ctx, -w / 2, -h / 2, w, h, 10);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  const content = t.uppercase ? t.content.toUpperCase() : t.content;
  const size = t.fontSize;
  const family = fontCss(t.fontFamily);
  ctx.font = `${t.italic ? 'italic ' : ''}${t.fontWeight} ${size}px ${family}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = t.align === 'center' ? 'center' : t.align === 'right' ? 'right' : 'left';
  const x = t.align === 'center' ? 0 : t.align === 'right' ? w / 2 : -w / 2;
  const lineHeight = size * t.lineHeight;
  const lines = wrapLines(ctx, content, w, t.letterSpacing);

  if (t.highlight) {
    ctx.save();
    ctx.globalAlpha = el.opacity * 0.85;
    ctx.fillStyle = t.highlightColor;
    let y = -h / 2;
    for (const line of lines) {
      if (line.trim()) {
        const m = ctx.measureText(line);
        const lx = t.align === 'center' ? -m.width / 2 : t.align === 'right' ? w / 2 - m.width : -w / 2;
        ctx.fillRect(lx - 4, y + size * 0.62, m.width + 8, size * 0.42);
      }
      y += lineHeight;
    }
    ctx.restore();
  }

  ctx.fillStyle = ink;
  let y = -h / 2;
  for (const line of lines) {
    drawSpacedText(ctx, line, x, y, t.letterSpacing);
    y += lineHeight;
    if (y > h / 2 + lineHeight) break;
  }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, spacing: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split('\n')) {
    if (!paragraph.trim()) { out.push(''); continue; }
    const words = paragraph.split(/\s+/);
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      const width = ctx.measureText(test).width + spacing * test.length;
      if (width > maxW && line) {
        out.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  return out;
}

function drawSpacedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number) {
  if (!spacing) { ctx.fillText(text, x, y); return; }
  const total = ctx.measureText(text).width + spacing * Math.max(0, text.length - 1);
  const start = ctx.textAlign === 'center' ? x - total / 2 : ctx.textAlign === 'right' ? x - total : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  let cx = start;
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
  ctx.textAlign = prevAlign;
}

function drawShapeElement(ctx: CanvasRenderingContext2D, el: BoardElement) {
  const s = el.shape;
  if (!s) return;
  const w = el.width, h = el.height;
  const path = shapePath(s.kind, w, h, s, 7);
  ctx.save();
  ctx.translate(-w / 2, -h / 2);
  const p = new Path2D(path.d);
  if (!path.isLine) {
    if (s.gradient) {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, s.fill);
      g.addColorStop(1, s.fill2);
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = s.fill;
    }
    ctx.globalAlpha = el.opacity;
    ctx.fill(p, path.fillRule ?? 'nonzero');
    // paper tooth
    if (s.opacityTexture > 0.01) {
      const tile = getTextureTile('paper-cardstock');
      if (tile) {
        const pattern = makePattern(ctx, tile, { scale: Math.max(w, h) / 512, rotation: 0, repeat: 1 });
        if (pattern) {
          ctx.save();
          ctx.clip(p, path.fillRule ?? 'nonzero');
          ctx.globalCompositeOperation = 'multiply';
          ctx.globalAlpha = el.opacity * s.opacityTexture * 0.35;
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        }
      }
    }
  }
  if (s.strokeWidth > 0.01) {
    ctx.strokeStyle = s.stroke;
    ctx.lineWidth = s.strokeWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (s.dash) ctx.setLineDash([s.strokeWidth * 2.4, s.strokeWidth * 2]);
    ctx.stroke(p);
  }
  ctx.restore();
}

function drawStickerElement(ctx: CanvasRenderingContext2D, el: BoardElement) {
  const st = el.sticker;
  if (!st) return;
  const def = STICKER_PATHS[st.asset] ?? STICKER_PATHS.star;
  const vb = def.viewBox.split(' ').map(Number);
  const vbW = vb[2], vbH = vb[3];
  const scale = Math.min(el.width / vbW, el.height / vbH);
  const path = new Path2D();
  const frag = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${def.viewBox}">${def.body.replace(/stroke-width="([\d.]+)"/g, (_m, v) => `stroke-width="${Number(v) * 3}"`)}</svg>`;
  void frag;
  // Build the sticker path from its SVG source (safe, local strings only).
  const doc = new Path2D();
  void doc;
  const svgPath = svgToPath(def.body);
  ctx.save();
  ctx.translate(-vbW * scale / 2 * (el.width / (vbW * scale)), -vbH * scale / 2 * (el.height / (vbH * scale)));
  ctx.scale(scale, scale);
  for (const cmd of svgPath) {
    if (cmd.type === 'path') {
      path.addPath(new Path2D(cmd.d));
    }
  }
  if (st.strokeWidth > 0) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = Math.max(0.5, st.strokeWidth / scale);
    ctx.stroke(path);
  }
  ctx.fillStyle = st.color;
  ctx.fill(path);
  ctx.restore();
}

interface SvgPathCmd { type: 'path'; d: string }

function svgToPath(body: string): SvgPathCmd[] {
  const out: SvgPathCmd[] = [];
  const re = /<path\b[^>]*\bd="([^"]+)"[^>]*>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) out.push({ type: 'path', d: m[1] });
  // shapes like circle/ellipse/rect are approximated as paths via their geometry tags
  const reC = /<circle\b[^>]*\bcx="([\d.-]+)"[^>]*\bcy="([\d.-]+)"[^>]*\br="([\d.-]+)"/g;
  while ((m = reC.exec(body))) {
    const [, cx, cy, r] = m.map(Number);
    out.push({ type: 'path', d: `M${cx - r},${cy} a${r},${r} 0 1,0 ${r * 2},0 a${r},${r} 0 1,0 ${-r * 2},0` });
  }
  const reE = /<ellipse\b[^>]*\bcx="([\d.-]+)"[^>]*\bcy="([\d.-]+)"[^>]*\brx="([\d.-]+)"[^>]*\bry="([\d.-]+)"/g;
  while ((m = reE.exec(body))) {
    const [, cx, cy, rx, ry] = m.map(Number);
    out.push({ type: 'path', d: `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0` });
  }
  const reR = /<rect\b[^>]*\bx="([\d.-]+)"[^>]*\by="([\d.-]+)"[^>]*\bwidth="([\d.-]+)"[^>]*\bheight="([\d.-]+)"/g;
  while ((m = reR.exec(body))) {
    const [, x, y, w, h] = m.map(Number);
    out.push({ type: 'path', d: `M${x},${y} h${w} v${h} h${-w} Z` });
  }
  return out;
}

/** Hit path for a sticker (used by eraser/lasso if needed) */
export function stickerHitRadius(el: BoardElement): number {
  return Math.min(el.width, el.height) / 2;
}

/* ---------------- connections ---------------- */

export function connectionPathData(conn: Connection, project: BoardProject): { p0: Point; c1: Point; c2: Point; p1: Point } | null {
  const from = project.elements.find((e) => e.id === conn.from.elementId);
  const to = project.elements.find((e) => e.id === conn.to.elementId);
  if (!from || !to) return null;
  const p0 = portPoint(from, conn.from.port);
  const p1 = portPoint(to, conn.to.port);
  const { c1, c2 } = connectionCurve(p0, conn.from.port, p1, conn.to.port, conn.line, conn.bow);
  return { p0, c1, c2, p1 };
}

export function drawConnection(ctx: CanvasRenderingContext2D, conn: Connection, project: BoardProject, opts: RenderOptions) {
  const path = connectionPathData(conn, project);
  if (!path) return;
  const from = project.elements.find((e) => e.id === conn.from.elementId)!;
  const to = project.elements.find((e) => e.id === conn.to.elementId)!;
  if (from.hidden || to.hidden) return;
  const { p0, c1, c2, p1 } = path;

  ctx.save();
  ctx.globalAlpha = conn.opacity * (1 - Math.min(0.6, (opts.dimConnections ?? 0) * 0.7));
  ctx.strokeStyle = conn.color;
  ctx.lineWidth = conn.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const dash = dashArray(conn);
  if (dash) {
    let offset = 0;
    if (conn.anim === 'flow' || conn.anim === 'dash') offset = -opts.timeSec * 26;
    ctx.setLineDash(dash);
    ctx.lineDashOffset = offset;
  }
  if (conn.anim === 'pulse') {
    ctx.lineWidth = conn.width * (1 + Math.sin(opts.timeSec * 2.4) * 0.35);
  }
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, p1.x, p1.y);
  ctx.stroke();
  ctx.setLineDash([]);

  drawArrowHead(ctx, conn, p0, p1, c2, 'start');
  drawArrowHead(ctx, conn, p0, p1, c1, 'end');

  if (conn.label) {
    const mid = bezierMid(c1, c2, p0, p1);
    const size = Math.max(11, conn.width * 5.2);
    ctx.font = `600 ${size}px 'Manrope', sans-serif`;
    const tw = ctx.measureText(conn.label).width;
    ctx.fillStyle = 'rgba(251,246,234,0.92)';
    roundRectPath(ctx, mid.x - tw / 2 - size * 0.5, mid.y - size * 0.85, tw + size, size * 1.7, size * 0.4);
    ctx.fill();
    ctx.fillStyle = conn.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(conn.label, mid.x, mid.y - size * 0.05);
  }
  ctx.restore();
}

function bezierMid(c1: Point, c2: Point, p0: Point, p1: Point): Point {
  const t = 0.5, mt = 0.5;
  return {
    x: mt ** 3 * p0.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t ** 3 * p1.x,
    y: mt ** 3 * p0.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t ** 3 * p1.y,
  };
}

function dashArray(conn: Connection): number[] | null {
  const w = conn.width;
  switch (conn.dash) {
    case 'dashed': return [w * 4.2, w * 2.6];
    case 'dotted': return [0.1, w * 2.4];
    case 'dashdot': return [w * 5, w * 2, w * 1.1, w * 2];
    default: return null;
  }
}

function drawArrowHead(ctx: CanvasRenderingContext2D, conn: Connection, p0: Point, p1: Point, cp: Point, end: 'start' | 'end') {
  const style = end === 'start' ? conn.arrowStart : conn.arrowEnd;
  if (style === 'none') return;
  const tip = end === 'start' ? p0 : p1;
  const near = end === 'start' ? cp : cp;
  const ang = Math.atan2(tip.y - near.y, tip.x - near.x);
  const size = Math.max(7, conn.width * 3.4);
  ctx.save();
  ctx.fillStyle = conn.color;
  ctx.strokeStyle = conn.color;
  ctx.lineWidth = conn.width;
  ctx.setLineDash([]);
  if (style === 'arrow') {
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x - Math.cos(ang - 0.42) * size, tip.y - Math.sin(ang - 0.42) * size);
    ctx.lineTo(tip.x - Math.cos(ang + 0.42) * size, tip.y - Math.sin(ang + 0.42) * size);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'open') {
    ctx.beginPath();
    ctx.moveTo(tip.x - Math.cos(ang - 0.5) * size, tip.y - Math.sin(ang - 0.5) * size);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineTo(tip.x - Math.cos(ang + 0.5) * size, tip.y - Math.sin(ang + 0.5) * size);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  } else if (style === 'dot') {
    ctx.beginPath();
    ctx.arc(tip.x - Math.cos(ang) * 1.5, tip.y - Math.sin(ang) * 1.5, size * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'bar') {
    ctx.beginPath();
    ctx.moveTo(tip.x - Math.cos(ang + Math.PI / 2) * size * 0.7, tip.y - Math.sin(ang + Math.PI / 2) * size * 0.7);
    ctx.lineTo(tip.x - Math.cos(ang - Math.PI / 2) * size * 0.7, tip.y - Math.sin(ang - Math.PI / 2) * size * 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------------- full scene ---------------- */

export async function preloadSceneImages(project: BoardProject, timeoutMs = 8000): Promise<void> {
  const sources = project.elements
    .filter((e) => e.type === 'image' && e.image?.src)
    .map((e) => e.image!.src);
  if (!sources.length) return;
  // An export must never hang on one stubborn asset: load what we can, and let
  // the renderer fall back to its placeholder for anything still pending.
  let timer: number | undefined;
  const deadline = new Promise<void>((resolve) => {
    timer = window.setTimeout(resolve, timeoutMs);
  });
  await Promise.race([
    Promise.all(sources.map((s) => loadImage(s).catch(() => null))).then(() => undefined),
    deadline,
  ]);
  if (timer !== undefined) window.clearTimeout(timer);
}

export function renderScene(ctx: CanvasRenderingContext2D, project: BoardProject, opts: RenderOptions) {
  const { width, height } = opts.viewport;
  const ratio = drawRatio(opts);
  ctx.save();
  // The backing store is `ratio` times the CSS box. Clear it in device
  // pixels, then establish a CSS-pixel coordinate system so every layer
  // (background cache, grain, elements) keeps drawing in one space.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (opts.withBackground !== false) drawBackground(ctx, project, opts);

  const t = sceneTransform(opts);
  ctx.save();
  applyTransform(ctx, t);

  const back = project.connections.filter((c) => c.z === 'back');
  const front = project.connections.filter((c) => c.z !== 'back');
  back.forEach((c) => drawConnection(ctx, c, project, opts));

  const visible = project.elements.filter((el) => !el.hidden && (!opts.filter || opts.filter(el)));
  const highlighted = opts.highlightId ? visible.find((e) => e.id === opts.highlightId) : null;
  for (const el of visible) {
    if (el === highlighted) continue;
    drawElement(ctx, el, project, opts);
  }
  if (highlighted) drawElement(ctx, highlighted, project, opts);

  // element paper frame / ring highlight
  if (highlighted && opts.highlightStyle && opts.highlightStyle !== 'none' && (opts.highlightAmount ?? 1) > 0.01) {
    const amount = opts.highlightAmount ?? 1;
    ctx.save();
    ctx.translate(highlighted.x + highlighted.width / 2, highlighted.y + highlighted.height / 2);
    ctx.rotate((highlighted.rotation * Math.PI) / 180);
    const w = highlighted.width, h = highlighted.height;
    if (opts.highlightStyle === 'glow') {
      // soft halo that reaches full transparency well inside the painted rect
      const r = Math.max(w, h) * 1.05;
      const g = ctx.createRadialGradient(0, 0, Math.min(w, h) * 0.30, 0, 0, r);
      g.addColorStop(0, `rgba(255,247,224,${0.26 * amount})`);
      g.addColorStop(0.40, `rgba(255,242,212,${0.12 * amount})`);
      g.addColorStop(0.72, `rgba(255,240,205,${0.035 * amount})`);
      g.addColorStop(1, 'rgba(255,240,205,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.strokeStyle = `rgba(255,250,235,${0.5 * amount})`;
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, -w / 2 - 10, -h / 2 - 10, w + 20, h + 20, 14);
      ctx.stroke();
    } else {
      ctx.strokeStyle = `rgba(255,250,235,${0.7 * amount})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 7]);
      ctx.lineDashOffset = -opts.timeSec * 18;
      roundRectPath(ctx, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  front.forEach((c) => drawConnection(ctx, c, project, opts));
  ctx.restore();

  if (opts.withFinish) {
    drawFinish(ctx, opts);
  }
  ctx.restore();
}

export function drawFinish(ctx: CanvasRenderingContext2D, opts: RenderOptions) {
  const { width, height } = opts.viewport;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if ((opts.vignette ?? 0) > 0.001) {
    const g = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.3, width / 2, height / 2, Math.max(width, height) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(20,14,6,${(opts.vignette ?? 0) * 0.55})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }
  if ((opts.grain ?? 0) > 0.001) {
    const tile = getImageOverlay('grain');
    if (tile) {
      // Cache the grain film as a bitmap: creating a CanvasPattern and filling a
      // 4K rect every frame is one of the most expensive operations in an export.
      const gr = drawRatio(opts);
      const gk = `${width}x${height}|${tile.width}|${gr}`;
      if (!grainCache || grainCache.key !== gk) {
        const off = document.createElement('canvas');
        off.width = Math.max(1, Math.round(width * gr));
        off.height = Math.max(1, Math.round(height * gr));
        const octx = off.getContext('2d')!;
        octx.setTransform(gr, 0, 0, gr, 0, 0);
        const pattern = makePattern(octx, tile, { scale: Math.max(width, height) / 700, rotation: 0, repeat: 1 });
        if (pattern) { octx.fillStyle = pattern; octx.fillRect(0, 0, width, height); }
        grainCache = { key: gk, canvas: off };
      }
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = opts.grain ?? 0;
      ctx.drawImage(grainCache.canvas, 0, 0, width, height);
      ctx.restore();
    }
  }
  ctx.restore();
}

export function elementPaperRect(el: BoardElement): Rect {
  const c = elementCenter(el);
  return { x: c.x - el.width / 2, y: c.y - el.height / 2, width: el.width, height: el.height };
}
