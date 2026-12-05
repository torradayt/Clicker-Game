import React, { useMemo, useState } from 'react';
import type { BoardElement } from '../types';
import { getCropShape, cropSvgPath } from '../lib/choppy';
import { getTextureTile, getImageOverlay } from '../lib/textures';
import { getLoadedImage } from '../lib/images';
import { shapePath } from '../lib/shapes';
import { STICKER_PATHS } from '../lib/stickers';
import { fontCss } from '../lib/defaults';
import { rgba, contrastRatio, surfaceColor, readableInk } from '../lib/color';
import { useBoard } from '../store/boardStore';
import { useImageReady } from '../hooks/useImageReady';

/* ============================================================
   DOM element rendering (editor board).
   The image path uses an SVG <pattern> that places the photo at
   its pan/zoom rect and a <clipPath> from the Choppy Crop engine,
   so the live board matches the canvas renderer pixel for pixel.
   ============================================================ */

interface Props {
  el: BoardElement;
  selected: boolean;
  editing: boolean;
  onEditCommit: (text: string) => void;
  onEditCancel: () => void;
}

export function ElementContent({ el, editing, onEditCommit, onEditCancel, selected }: Props) {
  switch (el.type) {
    case 'image': return <ImageContent el={el} />;
    case 'text': return <TextContent el={el} editing={editing} onCommit={onEditCommit} onCancel={onEditCancel} selected={selected} />;
    case 'shape': return <ShapeContent el={el} />;
    case 'sticker': return <StickerContent el={el} />;
  }
}

/* ---------------- image ---------------- */

function ImageContent({ el }: { el: BoardElement }) {
  const img = el.image!;
  const w = el.width, h = el.height;
  const ready = useImageReady(img.src);
  const loaded = getLoadedImage(img.src);

  const cropPath = useMemo(
    () => cropSvgPath(getCropShape(w, h, img.crop)),
    [w, h, img.crop.pattern, img.crop.intensity, img.crop.irregularity, img.crop.imperfection, img.crop.seed],
  );

  const texTile = useMemo(() => (img.texture.id ? getTextureTile(img.texture.id) : null), [img.texture.id]);
  const texUrl = useMemo(() => {
    if (!texTile) return null;
    try { return texTile.toDataURL('image/png'); } catch { return null; }
  }, [texTile]);

  const frame = img.frame;
  const bw = Math.max(8, Math.min(w, h) * 0.055);
  const bottomPad = bw * 3.2;

  const fxFilter = [
    img.fx.grayscale > 0.001 ? `grayscale(${img.fx.grayscale})` : '',
    Math.abs(img.fx.contrast) > 0.001 ? `contrast(${1 + img.fx.contrast})` : '',
    Math.abs(img.fx.brightness) > 0.001 ? `brightness(${1 + img.fx.brightness})` : '',
    Math.abs(img.fx.saturation) > 0.001 ? `saturate(${1 + img.fx.saturation})` : '',
    img.fx.sepia > 0.001 ? `sepia(${img.fx.sepia})` : '',
  ].filter(Boolean).join(' ') || 'none';

  const innerW = loaded?.width || img.naturalWidth || 4;
  const innerH = loaded?.height || img.naturalHeight || 3;
  const base = Math.max(w / innerW, h / innerH);
  const scale = base * Math.max(0.2, img.zoom);
  const dw = innerW * scale, dh = innerH * scale;
  const ox = (w - dw) / 2 + (img.offsetX * w) / 2;
  const oy = (h - dh) / 2 + (img.offsetY * h) / 2;

  const uid = el.id.replace(/[^\w-]/g, '');
  const clipId = `clip-${uid}`;
  const photoPatternId = `photo-${uid}`;
  const texPatternId = `tex-${uid}`;
  const grainPatternId = `grain-${uid}`;

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {frame.kind === 'polaroid' && (
        <div className="frame-polaroid" style={{
          left: -bw, top: -bw, width: w + bw * 2, height: h + bw + bottomPad,
          ['--frame-color' as string]: frame.color, borderRadius: 2,
        }} />
      )}
      {frame.kind === 'paper' && (
        <div className="frame-paper" style={{ left: -bw, top: -bw, width: w + bw * 2, height: h + bw * 2, ['--frame-color' as string]: frame.color, borderRadius: 2 }} />
      )}
      {frame.kind === 'film' && (
        <div style={{ position: 'absolute', left: -bw, top: -bw, width: w + bw * 2, height: h + bw * 2, background: '#15130f', borderRadius: 3, overflow: 'hidden' }}>
          <svg width="100%" height="100%" viewBox={`0 0 ${w + bw * 2} ${h + bw * 2}`}>
            <defs>
              <pattern id={`${clipId}-sprocket`} patternUnits="userSpaceOnUse" width={bw * 1.1} height={h + bw * 2}>
                <rect x="2" y={-bw * 0.3} width={bw * 0.5} height={bw * 0.32} rx="1.5" fill={frame.color} />
                <rect x="2" y={h + bw * 1.98} width={bw * 0.5} height={bw * 0.32} rx="1.5" fill={frame.color} />
              </pattern>
            </defs>
            <rect x="0" y="0" width={w + bw * 2} height={h + bw * 2} fill={`url(#${clipId}-sprocket)`} />
          </svg>
        </div>
      )}

      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        style={{ position: 'absolute', inset: 0, overflow: 'visible', borderRadius: frame.kind === 'none' ? img.radius : 0 }}
        aria-hidden
      >
        <defs>
          <clipPath id={clipId}>
            <path d={cropPath} />
          </clipPath>
          {ready && loaded && (
            <pattern id={photoPatternId} patternUnits="userSpaceOnUse" x={ox} y={oy} width={Math.max(1, dw)} height={Math.max(1, dh)}>
              <image href={img.src} x={0} y={0} width={Math.max(1, dw)} height={Math.max(1, dh)} preserveAspectRatio="none" style={{ filter: fxFilter }} />
            </pattern>
          )}
          {texUrl && (
            <pattern
              id={texPatternId}
              patternUnits="userSpaceOnUse"
              width={Math.max(24, 512 * img.texture.scale)}
              height={Math.max(24, 512 * img.texture.scale)}
              patternTransform={`rotate(${img.texture.rotation})`}
            >
              <image href={texUrl} width={Math.max(24, 512 * img.texture.scale)} height={Math.max(24, 512 * img.texture.scale)} />
            </pattern>
          )}
          {img.fx.grain > 0.001 && grainUrl && (
            <pattern id={grainPatternId} patternUnits="userSpaceOnUse" width={Math.max(180, Math.max(w, h) * 0.8)} height={Math.max(180, Math.max(w, h) * 0.8)}>
              <image href={grainUrl} width={Math.max(180, Math.max(w, h) * 0.8)} height={Math.max(180, Math.max(w, h) * 0.8)} />
            </pattern>
          )}
          <filter id={`${clipId}-blur`} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation={Math.max(0.4, img.crop.softness * 1.6)} />
          </filter>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          {!ready && <rect x={0} y={0} width={w} height={h} fill="#ded4bf" />}
          {ready && <rect x={0} y={0} width={w} height={h} fill={`url(#${photoPatternId})`} />}
          {img.texture.id && texUrl && (
            <rect
              x={0} y={0} width={w} height={h}
              fill={`url(#${texPatternId})`}
              opacity={img.texture.opacity * img.texture.intensity}
              style={{ mixBlendMode: img.texture.blend as React.CSSProperties['mixBlendMode'] }}
            />
          )}
          {img.texture.overlayAlpha > 0.001 && (
            <rect x={0} y={0} width={w} height={h} fill={img.texture.overlayColor}
              opacity={img.texture.overlayAlpha * img.texture.intensity} style={{ mixBlendMode: 'multiply' }} />
          )}
          {img.fx.grain > 0.001 && grainUrl && (
            <rect x={0} y={0} width={w} height={h} fill={`url(#${grainPatternId})`} opacity={img.fx.grain * 0.55} style={{ mixBlendMode: 'overlay' }} />
          )}
        </g>

        {img.crop.pattern !== 'none' && img.crop.thickness > 0.001 && (
          <path d={cropPath} fill="none" stroke="rgba(252,248,238,0.92)"
            strokeWidth={0.5 + img.crop.thickness * 4.5} strokeLinejoin="round" />
        )}
        {img.crop.pattern !== 'none' && img.crop.softness > 0.001 && (
          <path d={cropPath} fill="none" stroke="rgba(70,56,38,0.32)"
            strokeWidth={2 + img.crop.softness * 5} strokeLinejoin="round" filter={`url(#${clipId}-blur)`} />
        )}
      </svg>

      {frame.kind === 'tape' && (
        <>
          <div className="tape" style={{ left: -w * 0.08, top: -14, width: Math.min(w * 0.34, 110), height: Math.max(18, Math.min(w * 0.34, 110) * 0.26), transform: 'rotate(-32deg)', ['--frame-color' as string]: frame.color }} />
          <div className="tape" style={{ right: -w * 0.08, bottom: -14, width: Math.min(w * 0.34, 110), height: Math.max(18, Math.min(w * 0.34, 110) * 0.26), transform: 'rotate(26deg)', ['--frame-color' as string]: frame.color }} />
        </>
      )}

      {img.caption?.trim() && (
        <div className="caption-strip" style={{ height: Math.max(18, h * 0.12), fontSize: Math.max(9, h * 0.042) }}>
          {img.caption}
        </div>
      )}
    </div>
  );
}

let grainUrl: string | null = null;
function ensureGrain(): void {
  if (grainUrl) return;
  try {
    const tile = getImageOverlay('grain');
    if (tile) grainUrl = tile.toDataURL('image/png');
  } catch { /* textures not ready yet */ }
}
ensureGrain();

/* ---------------- text ---------------- */

function TextContent({ el, editing, onCommit, onCancel, selected }: {
  el: BoardElement; editing: boolean; onCommit: (t: string) => void; onCancel: () => void; selected: boolean;
}) {
  const t = el.text!;
  const background = useBoard((s) => s.project.background);
  // keep type legible when the canvas surface is swapped to light paper stock;
  // 'none' means no backing, so the board surface is what sits behind the type
  const ink = React.useMemo(() => {
    if (t.paper === 'label' || t.paper === 'tape') return t.color;
    const surface = surfaceColor(background);
    return contrastRatio(t.color, surface) < 1.9 ? readableInk(surface) : t.color;
  }, [t.color, t.paper, background]);
  const ref = React.useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState(t.content);

  React.useEffect(() => {
    if (editing && ref.current) {
      ref.current.focus();
      const len = ref.current.value.length;
      ref.current.setSelectionRange(len, len);
    }
  }, [editing]);
  React.useEffect(() => { setDraft(t.content); }, [t.content]);

  const style: React.CSSProperties = {
    fontFamily: fontCss(t.fontFamily),
    fontSize: t.fontSize,
    fontWeight: t.fontWeight,
    fontStyle: t.italic ? 'italic' : 'normal',
    color: ink,
    textAlign: t.align,
    lineHeight: t.lineHeight,
    letterSpacing: t.letterSpacing,
    textTransform: t.uppercase ? 'uppercase' : 'none',
    padding: 0,
    margin: 0,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    overflow: 'visible',
    pointerEvents: editing ? 'auto' : 'none',
  };

  const highlightBg = t.highlight
    ? { backgroundImage: `linear-gradient(transparent 62%, ${rgba(t.highlightColor, 0.85)} 62%, ${rgba(t.highlightColor, 0.85)} 96%, transparent 96%)`, backgroundSize: '100% 100%' }
    : {};

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {t.paper === 'label' && (
        <div style={{ position: 'absolute', inset: 0, background: t.paperColor, borderRadius: 10, boxShadow: '0 2px 8px rgba(33,30,24,.14)', border: '1px solid rgba(33,30,24,.06)' }} />
      )}
      {t.paper === 'tape' && (
        <div style={{ position: 'absolute', left: -10, right: -10, top: el.height * 0.06, bottom: el.height * 0.06, background: t.paperColor, opacity: 0.88, boxShadow: '0 2px 6px rgba(33,30,24,.1)' }} />
      )}
      {editing ? (
        <textarea
          ref={ref}
          className="text-editor"
          value={draft}
          spellCheck={false}
          style={{ ...style, pointerEvents: 'auto' }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => onCommit(draft)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Escape') onCancel();
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) onCommit(draft);
          }}
        />
      ) : (
        <div className="el-text" style={style}>
          <div className="text-content" style={highlightBg}>{t.content || ' '}</div>
        </div>
      )}
      {selected && !editing && <span style={{ display: 'none' }} />}
    </div>
  );
}

/* ---------------- shape ---------------- */

function ShapeContent({ el }: { el: BoardElement }) {
  const s = el.shape!;
  const w = el.width, h = el.height;
  const path = useMemo(() => shapePath(s.kind, w, h, s, 7), [s.kind, s.wobble, w, h]);
  const gradId = `grad-${el.id}`;
  const texId = `tex-${el.id}`;
  const tile = s.opacityTexture > 0.01 ? getTextureTile('paper-cardstock') : null;
  const tileUrl = useMemo(() => { try { return tile ? tile.toDataURL('image/png') : null; } catch { return null; } }, [tile]);

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} aria-hidden>
      <defs>
        {s.gradient && (
          <linearGradient id={gradId} x1="0" y1="0" x2={w} y2={h} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={s.fill} />
            <stop offset="1" stopColor={s.fill2} />
          </linearGradient>
        )}
        {tileUrl && (
          <pattern id={texId} patternUnits="userSpaceOnUse" width={256} height={256}>
            <image href={tileUrl} width={256} height={256} />
          </pattern>
        )}
      </defs>
      <path
        d={path.d}
        fill={path.isLine ? 'none' : s.gradient ? `url(#${gradId})` : s.fill}
        fillRule={path.fillRule}
        stroke={s.strokeWidth > 0.01 || path.isLine ? s.stroke : 'none'}
        strokeWidth={path.isLine ? Math.max(3, s.strokeWidth || 8) : s.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={s.dash ? `${(s.strokeWidth || 8) * 2.4} ${(s.strokeWidth || 8) * 2}` : undefined}
      />
      {!path.isLine && tileUrl && (
        <path d={path.d} fill={`url(#${texId})`} fillRule={path.fillRule} opacity={s.opacityTexture * 0.35} style={{ mixBlendMode: 'multiply' }} />
      )}
    </svg>
  );
}

/* ---------------- sticker ---------------- */

function StickerContent({ el }: { el: BoardElement }) {
  const st = el.sticker!;
  const def = STICKER_PATHS[st.asset] ?? STICKER_PATHS.star;
  const outline = st.strokeWidth;
  const strokeW = outline > 0 ? (outline / Math.min(el.width, el.height)) * 100 : 0;
  return (
    <svg className="sticker-svg" viewBox={def.viewBox} preserveAspectRatio="xMidYMid meet" aria-hidden>
      <g
        style={{
          color: st.color,
          fill: st.color,
          stroke: st.color,
          paintOrder: 'stroke',
          strokeWidth: strokeW,
          strokeLinejoin: 'round',
          strokeLinecap: 'round',
          filter: 'drop-shadow(0 2px 3px rgba(33,30,24,.25))',
        }}
      >
        <g style={{ stroke: outline > 0 ? st.stroke : 'none', strokeWidth: strokeW }}>
          <g dangerouslySetInnerHTML={{ __html: def.body }} style={{ stroke: 'inherit', fill: 'inherit', strokeWidth: 'inherit', strokeLinejoin: 'round' }} />
        </g>
      </g>
    </svg>
  );
}
