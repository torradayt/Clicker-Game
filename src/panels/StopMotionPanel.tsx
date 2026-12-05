import React, { useEffect, useRef } from 'react';
import { Play, Pause, Dices, Film } from 'lucide-react';
import type { BoardElement, StopMotionSettings } from '../types';
import { STOP_MOTION_PRESETS } from '../lib/defaults';
import { stopMotionTransform } from '../lib/stopmotion';
import { Toggle, ToggleRow, Segmented } from '../components/ui/Controls';
import { Slider, formatPct } from '../components/ui/Slider';
import { useBoard } from '../store/boardStore';

/* Live stop-motion preview strip: 5 mini frames of the actual effect. */

export function StopMotionPanel({ el }: { el: BoardElement }) {
  const update = useBoard((s) => s.updateElement);
  const sm = el.stopMotion;
  const setSm = (patch: Partial<StopMotionSettings>, coalesce?: string) =>
    update(el.id, { stopMotion: { ...sm, ...patch } }, coalesce ?? `sm:${el.id}:${Object.keys(patch).join()}`);

  const applyPreset = (preset: Exclude<StopMotionSettings['preset'], 'custom'>) => {
    setSm({ ...STOP_MOTION_PRESETS[preset], preset });
  };

  return (
    <>
      <div className="field">
        <div className="field-row" style={{ padding: '2px 0 4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="field-label" style={{ fontWeight: 700, color: 'var(--ink)' }}>
              <Film size={14} /> Enable Stop Motion
            </span>
          </div>
          <Toggle on={sm.enabled} accent onChange={(v) => setSm({ enabled: v })} />
        </div>
        <StopMotionStrip el={el} />
      </div>

      <div className="preset-grid c4">
        {(['subtle', 'handmade', 'chaotic', 'papercut'] as const).map((p) => (
          <button
            key={p}
            className={`pattern-chip ${sm.preset === p ? 'active' : ''}`}
            onClick={() => applyPreset(p)}
            style={{ textTransform: 'capitalize', fontSize: 9.5 }}
          >
            {p === 'papercut' ? 'Paper Cut' : p}
          </button>
        ))}
      </div>

      <Slider label="FPS" value={sm.fps} min={4} max={30} step={1} onChange={(v) => setSm({ fps: v })} display={(v) => `${Math.round(v)} fps`} accent />
      <Slider label="Intensity" value={sm.intensity} min={0} max={1.6} step={0.01} onChange={(v) => setSm({ intensity: v })} display={formatPct} />
      <Slider label="Movement / irregularity" value={sm.irregularity} min={0} max={1} step={0.01} onChange={(v) => setSm({ irregularity: v })} display={formatPct} />

      <div className="field">
        <span className="field-label">Channels</span>
        <div className="icon-toggle-group">
          <button className={`icon-toggle ${sm.position ? 'on' : ''}`} onClick={() => setSm({ position: !sm.position })}>XY</button>
          <button className={`icon-toggle ${sm.rotation ? 'on' : ''}`} onClick={() => setSm({ rotation: !sm.rotation })}>Rot</button>
          <button className={`icon-toggle ${sm.scale ? 'on' : ''}`} onClick={() => setSm({ scale: !sm.scale })}>Scl</button>
        </div>
      </div>

      <Slider label="Position variation" value={sm.positionAmount} min={0} max={40} step={0.5} onChange={(v) => setSm({ positionAmount: v })} display={(v) => `${v.toFixed(0)}px`} />
      <Slider label="Rotation variation" value={sm.rotationAmount} min={0} max={12} step={0.1} onChange={(v) => setSm({ rotationAmount: v })} display={(v) => `${v.toFixed(1)}°`} />
      <Slider label="Scale variation" value={sm.scaleAmount} min={0} max={0.08} step={0.001} onChange={(v) => setSm({ scaleAmount: v })} display={(v) => `${(v * 100).toFixed(1)}%`} />

      <button className="btn outline sm" onClick={() => setSm({ seed: Math.floor(Math.random() * 99999) })}>
        <Dices size={12} /> New motion seed
      </button>
      <span className="field-hint">Stop motion plays live on the board and is baked into the MP4 export frame by frame.</span>
    </>
  );
}

export function StopMotionStrip({ el }: { el: BoardElement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sm = el.stopMotion;
  const rafRef = useRef(0);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = 272, h = 62;
    c.width = w * dpr; c.height = h * dpr;
    const ctx = c.getContext('2d')!;
    let alive = true;
    let t0 = performance.now();
    const draw = () => {
      if (!alive) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const t = (performance.now() - t0) / 1000;
      const frames = 5;
      const fw = (w - 8 * (frames + 1)) / frames;
      const fh = h - 16;
      const cur = sm.enabled ? Math.floor(t * Math.max(1, sm.fps)) : 0;
      for (let i = 0; i < frames; i++) {
        const x = 8 + i * (fw + 8);
        const y = 8;
        // deterministic sample: current frame + i offsets
        const tr = sm.enabled
          ? stopMotionTransform(sm, Math.max(0, cur - (frames - 1 - i)) / Math.max(1, sm.fps), 200)
          : { x: 0, y: 0, rotation: 0, scale: 1, visible: true };
        ctx.save();
        ctx.translate(x + fw / 2 + tr.x * 0.12, y + fh / 2 + tr.y * 0.12);
        ctx.rotate((tr.rotation * Math.PI) / 180);
        ctx.scale(tr.scale, tr.scale);
        ctx.fillStyle = i === frames - 1 ? '#de5127' : '#d9cfbb';
        const cardW = fw * 0.72, cardH = fh * 0.72;
        ctx.beginPath();
        ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 3);
        ctx.fill();
        // tiny "photo" line
        ctx.fillStyle = i === frames - 1 ? 'rgba(255,255,255,0.75)' : 'rgba(33,30,24,0.25)';
        ctx.fillRect(-cardW / 2 + 4, -cardH / 2 + 5, cardW - 8, 2);
        ctx.restore();
        ctx.fillStyle = 'rgba(33,30,24,0.42)';
        ctx.font = '7px "Space Mono", monospace';
        ctx.fillText(String(Math.max(1, cur - (frames - 1 - i))).padStart(3, '0'), x, h - 2);
      }
      rafRef.current = requestAnimationFrame(draw);
    };
    rafRef.current = requestAnimationFrame(draw);
    return () => { alive = false; cancelAnimationFrame(rafRef.current); };
  }, [sm.enabled, sm.fps, sm.intensity, sm.position, sm.rotation, sm.scale, sm.positionAmount, sm.rotationAmount, sm.scaleAmount, sm.irregularity, sm.seed]);

  return (
    <canvas
      ref={ref}
      style={{ width: '100%', height: 62, borderRadius: 9, background: 'rgba(33,30,24,0.045)', border: '1px solid var(--line)', display: 'block' }}
    />
  );
}

void Play; void Pause; void ToggleRow; void Segmented;
