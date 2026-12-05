/* ============================================================
   Boardify — domain model
   Everything a project needs lives in these types so a board
   can be saved, reopened and re-rendered identically.
   ============================================================ */

export type ElementType = 'image' | 'text' | 'shape' | 'sticker';
export type PortId = 'top' | 'right' | 'bottom' | 'left';
export type Easing = 'easeInOut' | 'smooth' | 'linear' | 'easeOut' | 'easeIn' | 'gentle';
export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'soft-light'
  | 'hard-light'
  | 'color-dodge'
  | 'darken'
  | 'lighten'
  | 'luminosity';

export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; width: number; height: number }

/* ---------------- textures ---------------- */

export type TextureCategory = 'paper' | 'fabric' | 'print' | 'grunge';

export interface TextureSettings {
  id: string | null;
  intensity: number;      // 0..1 strength
  scale: number;          // 0.3..4 tile scale
  rotation: number;       // degrees
  opacity: number;        // 0..1
  repeat: number;         // extra tiling multiplier
  overlayColor: string;   // tint on top of the texture
  overlayAlpha: number;   // 0..0.85
  blend: BlendMode;
  customSrc: string | null;
}

export interface BackgroundSettings {
  mode: 'solid' | 'gradient' | 'texture';
  color: string;
  gradient: { from: string; to: string; angle: number; style: 'linear' | 'radial' };
  texture: TextureSettings;
  vignette: number;
}

/* ---------------- image + crop ---------------- */

export type CropPattern = 'none' | 'scissor' | 'torn' | 'geometric' | 'organic' | 'magazine' | 'rough' | 'imperfect';

export interface CropSettings {
  pattern: CropPattern;
  intensity: number;      // how deep the irregular cuts go (0..1)
  irregularity: number;   // number of wiggles / vertices (0..1)
  imperfection: number;   // tiny extra nicks & teeth (0..1)
  softness: number;       // edge blur 0..1
  thickness: number;      // paper edge highlight thickness 0..1
  seed: number;
}

export interface ImageFx {
  grayscale: number;
  contrast: number;
  brightness: number;
  saturation: number;
  sepia: number;
  grain: number;
}

export type FrameKind = 'none' | 'polaroid' | 'paper' | 'tape' | 'film' | 'sticker';

export interface FrameSettings {
  kind: FrameKind;
  color: string;
}

export interface ImageSettings {
  src: string;
  naturalWidth: number;
  naturalHeight: number;
  crop: CropSettings;
  texture: TextureSettings;
  frame: FrameSettings;
  fx: ImageFx;
  zoom: number;
  offsetX: number;
  offsetY: number;
  radius: number;
  blend: BlendMode;
  caption: string;
}

/* ---------------- stop motion ---------------- */

export type StopMotionPreset = 'subtle' | 'handmade' | 'chaotic' | 'papercut' | 'custom';

export interface StopMotionSettings {
  enabled: boolean;
  preset: StopMotionPreset;
  fps: number;            // 6..30 stepped animation
  intensity: number;      // master 0..1
  position: boolean;
  rotation: boolean;
  scale: boolean;
  positionAmount: number; // px at 100% element scale
  rotationAmount: number; // degrees
  scaleAmount: number;    // fraction
  irregularity: number;   // 0..1 chance of a bigger jump
  seed: number;
}

/* ---------------- text / shape / sticker ---------------- */

export interface TextSettings {
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  align: 'left' | 'center' | 'right';
  lineHeight: number;
  letterSpacing: number;
  italic: boolean;
  uppercase: boolean;
  highlight: boolean;
  highlightColor: string;
  paper: 'none' | 'label' | 'tape' | 'transparent';
  paperColor: string;
}

export type ShapeKind =
  | 'rect' | 'round' | 'ellipse' | 'arch' | 'triangle' | 'hexagon'
  | 'star' | 'blob' | 'burst' | 'arrow' | 'line' | 'frame' | 'underline' | 'heart';

export interface ShapeSettings {
  kind: ShapeKind;
  fill: string;
  fill2: string;
  gradient: boolean;
  stroke: string;
  strokeWidth: number;
  wobble: number;         // hand-drawn imperfection
  dash: boolean;
  opacityTexture: number; // paper tooth
}

export interface StickerSettings {
  asset: string;
  color: string;
  stroke: string;
  strokeWidth: number;
}

/* ---------------- elements ---------------- */

export interface ElementShadow {
  enabled: boolean;
  x: number;
  y: number;
  blur: number;
  color: string;
}

export interface BoardElement {
  id: string;
  type: ElementType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  hidden: boolean;
  groupId: string | null;
  borderRadius: number;
  backgroundColor: string | null;   // paper card behind the element
  shadow: ElementShadow;
  stopMotion: StopMotionSettings;
  image?: ImageSettings;
  text?: TextSettings;
  shape?: ShapeSettings;
  sticker?: StickerSettings;
}

/* ---------------- connections ---------------- */

export type LineStyle = 'straight' | 'curve' | 'elbow' | 'loop';
export type DashStyle = 'solid' | 'dashed' | 'dotted' | 'dashdot';
export type ArrowStyle = 'none' | 'arrow' | 'open' | 'dot' | 'bar';
export type ConnectionAnim = 'none' | 'flow' | 'pulse' | 'dash';

export interface ConnectionEnd {
  elementId: string;
  port: PortId;
}

export interface Connection {
  id: string;
  from: ConnectionEnd;
  to: ConnectionEnd;
  color: string;
  opacity: number;
  width: number;
  line: LineStyle;
  dash: DashStyle;
  arrowStart: ArrowStyle;
  arrowEnd: ArrowStyle;
  label: string;
  anim: ConnectionAnim;
  bow: number;        // curve bend -1..1
  z: 'back' | 'front';
}

/* ---------------- camera / preview ---------------- */

export interface PreviewSettings {
  startElementId: string | null;
  hold: number;             // seconds per element
  transition: number;       // seconds between elements
  zoom: number;             // 0.5..1.4 framing zoom multiplier
  framing: 'fit' | 'close' | 'wide';
  curve: Easing;
  order: 'connections' | 'spatial' | 'reverse';
  direction: 'auto' | 'linear' | 'arcLeft' | 'arcRight' | 'dollyOut';
  intro: boolean;
  outro: boolean;
  dim: number;              // 0..0.8
  highlight: 'ring' | 'glow' | 'none';
  grain: number;            // 0..1 film grain
  vignette: number;         // 0..1
  handheld: HandheldSettings;
  includeAll: boolean;
}

export interface HandheldSettings {
  enabled: boolean;
  intensity: number;   // master 0..1 (kept subtle)
  speed: number;       // 0.2..2
  rotation: number;    // 0..1 → up to 0.35deg
  movement: number;    // 0..1 → up to ~1.5% of frame
}

export type ResolutionKey = '720p' | '1080p' | '1440p' | '2160p';

export interface ExportSettings {
  resolution: ResolutionKey;
  fps: 24 | 30 | 60;
  bitrate: number;      // Mbps
  includeIntroOutro: boolean;
}

export interface ExportedVideo {
  id: string;
  name: string;
  url: string;
  size: number;
  duration: number;
  width: number;
  height: number;
  fps: number;
  createdAt: number;
  mime: string;
}

/* ---------------- project / ui ---------------- */

export interface CameraState { x: number; y: number; zoom: number; rotation: number }

export interface BoardProject {
  id: string;
  name: string;
  subtitle: string;
  createdAt: number;
  updatedAt: number;
  elements: BoardElement[];
  connections: Connection[];
  background: BackgroundSettings;
  preview: PreviewSettings;
  export: ExportSettings;
  camera: CameraState;
  gridSize: number;
  canvasTitle: { text: string; color: string; opacity: number } | null;
}

export type Tool =
  | 'select' | 'hand' | 'image' | 'text' | 'heading' | 'shape' | 'sticker'
  | 'connect' | 'stamp' | 'eraser';

export interface ViewState {
  x: number;
  y: number;
  zoom: number;
  rotation: number;
  showGrid: boolean;
  gridSize: number;
  snap: boolean;
  guides: boolean;
  rulers: boolean;
}

export type SaveStatus = 'saved' | 'saving' | 'dirty';

export interface SelectionState {
  elementIds: string[];
  connectionIds: string[];
}

export interface Toast {
  id: string;
  message: string;
  tone: 'default' | 'success' | 'warn';
}

export interface SaveSummary {
  id: string;
  name: string;
  subtitle: string;
  updatedAt: number;
  thumbnail?: string;
  count: number;
}
