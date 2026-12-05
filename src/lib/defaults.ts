import type {
  BackgroundSettings, BoardElement, BoardProject, Connection, CropSettings, ElementShadow,
  ExportSettings, ImageFx, ImageSettings, PreviewSettings, ShapeSettings, StopMotionSettings,
  TextSettings, TextureSettings, TextureCategory,
} from '../types';
import { uid } from './rng';

/* ---------------- textures ---------------- */

export interface TextureDef {
  id: string;
  name: string;
  category: TextureCategory;
  /** base paper/fabric tone used while generating */
  tone: string;
  ink: string;
}

export const TEXTURE_LIBRARY: TextureDef[] = [
  { id: 'paper-smooth', name: 'Smooth Paper', category: 'paper', tone: '#f4efe4', ink: '#b7a98d' },
  { id: 'paper-recycled', name: 'Recycled Paper', category: 'paper', tone: '#e8e2d2', ink: '#8e8472' },
  { id: 'paper-crumpled', name: 'Crumpled Paper', category: 'paper', tone: '#f1ebde', ink: '#a89a80' },
  { id: 'paper-newsprint', name: 'Newsprint', category: 'paper', tone: '#e9e4d6', ink: '#5f5a4f' },
  { id: 'paper-notebook', name: 'Notebook Page', category: 'paper', tone: '#f7f3e6', ink: '#7d8fb0' },
  { id: 'paper-vintage', name: 'Vintage Paper', category: 'paper', tone: '#e6d3ae', ink: '#93704a' },
  { id: 'paper-cardstock', name: 'Cardstock', category: 'paper', tone: '#f2e8d8', ink: '#c0ad8e' },
  { id: 'fabric-linen', name: 'Linen', category: 'fabric', tone: '#ece4d4', ink: '#9e937e' },
  { id: 'fabric-canvas', name: 'Canvas Weave', category: 'fabric', tone: '#e7dcc6', ink: '#9c8866' },
  { id: 'fabric-knit', name: 'Knit', category: 'fabric', tone: '#eadfd0', ink: '#a08f7b' },
  { id: 'fabric-burlap', name: 'Burlap', category: 'fabric', tone: '#dcc9a8', ink: '#8a7351' },
  { id: 'grain-fine', name: 'Fine Grain', category: 'grunge', tone: '#efe9dc', ink: '#6e6758' },
  { id: 'grain-gritty', name: 'Gritty Grain', category: 'grunge', tone: '#e9e2d1', ink: '#5b5446' },
  { id: 'grain-fiber', name: 'Paper Fiber', category: 'grunge', tone: '#f2ecdf', ink: '#948971' },
  { id: 'print-halftone', name: 'Halftone Print', category: 'print', tone: '#f2ead8', ink: '#b7563d' },
  { id: 'print-riso', name: 'Risograph', category: 'print', tone: '#f4ead6', ink: '#2c7a74' },
  { id: 'print-xerox', name: 'Xerox Grain', category: 'print', tone: '#f1efe8', ink: '#4d4a42' },
  { id: 'print-letters', name: 'Printed Type', category: 'print', tone: '#ece6d6', ink: '#514c42' },
  { id: 'stamp-ink', name: 'Stamp Ink', category: 'grunge', tone: '#f1ead8', ink: '#8f3b2a' },
];

export const IMAGE_TEXTURES = [
  'none', 'magazine', 'newsprint', 'photo', 'recycled', 'xerox', 'grain', 'crumpled', 'halftone', 'vhs',
] as const;
export type ImageTextureId = (typeof IMAGE_TEXTURES)[number];

export const IMAGE_TEXTURE_META: Record<string, { name: string; hint: string }> = {
  none: { name: 'None', hint: 'Clean image' },
  magazine: { name: 'Magazine', hint: 'Coated print, halftone dots' },
  newsprint: { name: 'Old Newsprint', hint: 'Yellowed ink and fibers' },
  photo: { name: 'Photo Paper', hint: 'Glossy sheen' },
  recycled: { name: 'Recycled', hint: 'Soft flecks' },
  xerox: { name: 'Photocopy', hint: 'Toner speckle' },
  grain: { name: 'Grainy Print', hint: 'Heavy film grain' },
  crumpled: { name: 'Crumpled', hint: 'Folds and shadows' },
  halftone: { name: 'Halftone', hint: 'Comic dots' },
  vhs: { name: 'VHS Scan', hint: 'Warm scanlines' },
};

export function defaultTextures(): TextureSettings {
  return {
    id: null, intensity: 0.5, scale: 1, rotation: 0, opacity: 1, repeat: 1,
    overlayColor: '#f4efe4', overlayAlpha: 0, blend: 'multiply', customSrc: null,
  };
}

export function defaultBackground(): BackgroundSettings {
  return {
    mode: 'texture',
    color: '#efe7d7',
    gradient: { from: '#f6efe2', to: '#e3d5bd', angle: 120, style: 'linear' },
    texture: { ...defaultTextures(), id: 'paper-cardstock', intensity: 0.55, scale: 1.6 },
    vignette: 0.22,
  };
}

/* ---------------- crop ---------------- */

export function defaultCrop(): CropSettings {
  return { pattern: 'scissor', intensity: 0.42, irregularity: 0.5, imperfection: 0.3, softness: 0.25, thickness: 0.4, seed: Math.floor(Math.random() * 9999) };
}

export function defaultImageFx(): ImageFx {
  return { grayscale: 0, contrast: 0, brightness: 0, saturation: 0, sepia: 0, grain: 0.08 };
}

export function defaultStopMotion(): StopMotionSettings {
  return {
    enabled: false, preset: 'handmade', fps: 10, intensity: 0.6,
    position: true, rotation: true, scale: true,
    positionAmount: 6, rotationAmount: 1.2, scaleAmount: 0.012,
    irregularity: 0.35, seed: Math.floor(Math.random() * 9999),
  };
}

export const STOP_MOTION_PRESETS: Record<Exclude<StopMotionSettings['preset'], 'custom'>, Partial<StopMotionSettings>> = {
  subtle: {
    fps: 8, intensity: 0.35, position: true, rotation: true, scale: false,
    positionAmount: 2, rotationAmount: 0.4, scaleAmount: 0.004, irregularity: 0.12,
  },
  handmade: {
    fps: 10, intensity: 0.6, position: true, rotation: true, scale: true,
    positionAmount: 6, rotationAmount: 1.3, scaleAmount: 0.014, irregularity: 0.35,
  },
  chaotic: {
    fps: 14, intensity: 0.95, position: true, rotation: true, scale: true,
    positionAmount: 14, rotationAmount: 3.4, scaleAmount: 0.035, irregularity: 0.8,
  },
  papercut: {
    fps: 8, intensity: 0.7, position: true, rotation: true, scale: false,
    positionAmount: 8, rotationAmount: 2, scaleAmount: 0.006, irregularity: 0.25,
  },
};

/* ---------------- image defaults ---------------- */

export function defaultImageSettings(src: string, w: number, h: number): ImageSettings {
  return {
    src, naturalWidth: w, naturalHeight: h, crop: defaultCrop(), texture: { ...defaultTextures(), id: 'magazine', intensity: 0.3 },
    frame: { kind: 'none', color: '#fbf6ea' }, fx: defaultImageFx(),
    zoom: 1, offsetX: 0, offsetY: 0, radius: 2, blend: 'normal', caption: '',
  };
}

export function defaultTextSettings(overrides: Partial<TextSettings> = {}): TextSettings {
  return {
    content: 'Double-click to edit', fontFamily: 'Instrument Serif', fontSize: 64, fontWeight: 400,
    color: '#201d18', align: 'left', lineHeight: 1.05, letterSpacing: 0, italic: false,
    uppercase: false, highlight: false, highlightColor: '#f2d16b', paper: 'none', paperColor: '#fbf6ea',
    ...overrides,
  };
}

export function defaultShapeSettings(kind: ShapeSettings['kind'] = 'round'): ShapeSettings {
  return {
    kind, fill: '#e2a72e', fill2: '#e2552c', gradient: false, stroke: '#201d18',
    strokeWidth: 0, wobble: 0.35, dash: false, opacityTexture: 0.5,
  };
}

export function defaultShadow(): ElementShadow {
  return { enabled: true, x: 6, y: 10, blur: 18, color: 'rgba(32,29,24,0.28)' };
}

/* ---------------- project ---------------- */

export function defaultPreview(): PreviewSettings {
  return {
    startElementId: null, hold: 2.6, transition: 1.5, zoom: 1, framing: 'fit', curve: 'easeInOut',
    order: 'connections', direction: 'auto', intro: true, outro: true, dim: 0.22, highlight: 'glow',
    grain: 0.16, vignette: 0.3,
    handheld: { enabled: true, intensity: 0.35, speed: 0.55, rotation: 0.35, movement: 0.3 },
    includeAll: false,
  };
}

export function defaultExport(): ExportSettings {
  return { resolution: '1080p', fps: 30, bitrate: 10, includeIntroOutro: true };
}

export function createElement(type: BoardElement['type'], patch: Partial<BoardElement> = {}): BoardElement {
  const base: BoardElement = {
    id: uid(type.slice(0, 3)), type, name: type,
    x: 0, y: 0, width: 320, height: 240, rotation: 0, opacity: 1,
    locked: false, hidden: false, groupId: null, borderRadius: 0,
    backgroundColor: null, shadow: defaultShadow(), stopMotion: defaultStopMotion(),
  };
  return { ...base, ...patch, id: patch.id ?? base.id };
}

export function createTextElement(patch: Partial<TextSettings> = {}, box: Partial<BoardElement> = {}): BoardElement {
  return createElement('text', {
    name: 'Text', width: 460, height: 96,
    text: defaultTextSettings(patch), ...box,
  });
}

export function createShapeElement(kind: ShapeSettings['kind'], box: Partial<BoardElement> = {}): BoardElement {
  const sizes: Partial<Record<ShapeSettings['kind'], [number, number]>> = {
    rect: [280, 180], round: [240, 240], ellipse: [260, 200], arch: [220, 320], triangle: [240, 220],
    hexagon: [240, 220], star: [220, 220], blob: [260, 240], burst: [260, 260], arrow: [260, 120],
    line: [300, 40], frame: [320, 260], underline: [280, 40], heart: [220, 200],
  };
  const [w, h] = sizes[kind] ?? [240, 240];
  return createElement('shape', {
    name: kind, width: w, height: h, shadow: defaultShadow(),
    shape: defaultShapeSettings(kind), ...box,
  });
}

export function createStickerElement(asset: string, box: Partial<BoardElement> = {}): BoardElement {
  return createElement('sticker', {
    name: 'Sticker', width: 160, height: 160,
    sticker: { asset, color: '#201d18', stroke: '#fbf6ea', strokeWidth: 6 },
    ...box,
  });
}

export function createDefaultProject(): BoardProject {
  const now = Date.now();
  return {
    id: uid('board'), name: 'Untitled board', subtitle: 'A new visual story',
    createdAt: now, updatedAt: now, elements: [], connections: [],
    background: defaultBackground(), preview: defaultPreview(), export: defaultExport(),
    camera: { x: 0, y: 0, zoom: 0.7, rotation: 0 },
    gridSize: 24, canvasTitle: null,
  };
}

export function defaultConnection(from: Connection['from'], to: Connection['to']): Connection {
  return {
    id: uid('cn'), from, to, color: '#201d18', opacity: 0.8, width: 2.5,
    line: 'curve', dash: 'solid', arrowStart: 'none', arrowEnd: 'arrow',
    label: '', anim: 'none', bow: 0.18, z: 'front',
  };
}

/* ---------------- fonts & assets ---------------- */

export const FONTS = [
  { id: 'Instrument Serif', label: 'Instrument Serif', css: "'Instrument Serif', Georgia, serif", kind: 'editorial' },
  { id: 'Manrope', label: 'Manrope', css: "'Manrope', system-ui, sans-serif", kind: 'sans' },
  { id: 'Space Mono', label: 'Space Mono', css: "'Space Mono', ui-monospace, monospace", kind: 'mono' },
  { id: 'Caveat', label: 'Caveat', css: "'Caveat', 'Segoe Script', cursive", kind: 'hand' },
  { id: 'Georgia', label: 'Georgia', css: "Georgia, 'Times New Roman', serif", kind: 'classic' },
  { id: 'Helvetica', label: 'Helvetica', css: "Helvetica, Arial, sans-serif", kind: 'classic' },
];

export function fontCss(family: string): string {
  return FONTS.find((f) => f.id === family)?.css ?? "'Instrument Serif', Georgia, serif";
}
