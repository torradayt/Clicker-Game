import React, { useEffect, useMemo, useRef } from 'react';
import { useBoard } from '../store/boardStore';
import { getTextureTile } from '../lib/textures';

/* The infinite paper background, drawn with the same procedural tiles as export. */

export function CanvasBackground() {
  const bg = useBoard((s) => s.project.background);
  const view = useBoard((s) => s.view);
  const ref = useRef<HTMLCanvasElement>(null);

  const style = useMemo<React.CSSProperties>(() => {
    if (bg.mode === 'solid') return { background: bg.color };
    if (bg.mode === 'gradient') {
      const g = bg.gradient;
      if (g.style === 'radial') return { background: `radial-gradient(ellipse at center, ${g.from}, ${g.to})` };
      return { background: `linear-gradient(${g.angle + 90}deg, ${g.from}, ${g.to})` };
    }
    return { background: bg.color };
  }, [bg.mode, bg.color, bg.gradient.from, bg.gradient.to, bg.gradient.angle, bg.gradient.style]);

  const texture = bg.mode === 'texture' ? bg.texture : { ...bg.texture, id: bg.texture.id ?? 'grain-fine', intensity: 0.16, opacity: 0.5 };

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const tile = texture.id ? getTextureTile(texture.id) : null;
    if (!tile) { c.style.backgroundImage = 'none'; return; }
    const url = tile.toDataURL('image/png');
    const size = Math.max(24, 512 * texture.scale * Math.max(1, texture.repeat)) * view.zoom;
    c.style.backgroundImage = `url(${url})`;
    c.style.backgroundSize = `${size}px ${size}px`;
    c.style.backgroundPosition = `${view.x}px ${view.y}px`;
    c.style.backgroundRepeat = 'repeat';
  }, [texture.id, texture.scale, texture.repeat, texture.rotation, view.x, view.y, view.zoom, texture.opacity, texture.intensity]);

  const overlay = texture.overlayAlpha * texture.intensity;

  return (
    <div className="canvas-paper" aria-hidden>
      <div style={{ position: 'absolute', inset: 0, ...style }} />
      <canvas
        ref={ref}
        style={{
          position: 'absolute', inset: 0, width: '100%', height: '100%',
          opacity: Math.min(1, texture.opacity * texture.intensity * 1.35),
          mixBlendMode: (texture.blend === 'normal' ? 'multiply' : texture.blend) as React.CSSProperties['mixBlendMode'],
          transform: texture.rotation ? `rotate(${texture.rotation}deg)` : undefined,
        }}
      />
      {overlay > 0.001 && <div style={{ position: 'absolute', inset: 0, background: texture.overlayColor, opacity: overlay, mixBlendMode: 'multiply' }} />}
      {bg.vignette > 0.001 && (
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, transparent 40%, rgba(30,22,12,0.22) 100%)', opacity: bg.vignette * 1.5 }} />
      )}
    </div>
  );
}
