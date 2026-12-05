import React, { useEffect, useRef } from 'react';
import type { HandheldSettings } from '../types';
import { handheldSample } from '../lib/camera';

/** Tiny oscilloscope showing the handheld rig's actual trajectory. */
export function HandheldViz({ settings }: { settings: HandheldSettings }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = 272, h = 84;
    c.width = w * dpr; c.height = h * dpr;
    const ctx = c.getContext('2d')!;
    let raf = 0;
    let t0 = performance.now();
    const draw = () => {
      const t = (performance.now() - t0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,248,232,0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 22) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 22) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      // camera frame + drift path
      const cx = w / 2, cy = h / 2;
      ctx.strokeStyle = 'rgba(255,248,232,0.32)';
      ctx.strokeRect(cx - 46, cy - 26, 92, 52);
      ctx.fillStyle = settings.enabled ? 'rgba(226,85,44,0.9)' : 'rgba(255,248,232,0.3)';
      ctx.font = '8px "Space Mono", monospace';
      ctx.fillText(settings.enabled ? 'HANDHELD ON' : 'DISABLED', 8, 14);
      ctx.beginPath();
      let first = true;
      for (let i = 0; i < 180; i++) {
        const tt = t + i * 0.05;
        const s = handheldSample(settings, tt, 3);
        const px = cx + s.dx * 2200 + s.rot * 300;
        const py = cy + s.dy * 2600;
        if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(226,85,44,0.85)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      const now = handheldSample(settings, t, 3);
      ctx.beginPath();
      ctx.arc(cx + now.dx * 2200 + now.rot * 300, cy + now.dy * 2600, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#e2552c';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.stroke();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [settings.enabled, settings.intensity, settings.speed, settings.rotation, settings.movement, settings]);
  return <div className="handheld-viz"><canvas ref={ref} style={{ width: '100%', height: 84 }} /></div>;
}
