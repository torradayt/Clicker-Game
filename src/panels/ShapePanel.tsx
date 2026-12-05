import React from 'react';
import type { BoardElement, ShapeKind, ShapeSettings } from '../types';
import { SHAPE_LIBRARY, shapePath } from '../lib/shapes';
import { Section, Segmented, ColorField, ToggleRow, Toggle } from '../components/ui/Controls';
import { Slider, formatPct } from '../components/ui/Slider';
import { useBoard } from '../store/boardStore';
import { StopMotionPanel } from './StopMotionPanel';

export function ShapePanel({ el }: { el: BoardElement }) {
  const update = useBoard((s) => s.updateElement);
  const s = el.shape!;
  const set = (patch: Partial<ShapeSettings>, coalesce?: string) =>
    update(el.id, { shape: { ...s, ...patch } }, coalesce ?? `shape:${el.id}:${Object.keys(patch).join()}`);

  return (
    <>
      <Section title="Shape" defaultOpen>
        <div className="preset-grid c4">
          {SHAPE_LIBRARY.map((sh) => {
            const d = shapePath(sh.kind, 40, 34, { wobble: 0 }, 5);
            return (
              <button
                key={sh.kind}
                className={`preset-card ${s.kind === sh.kind ? 'active' : ''}`}
                onClick={() => set({ kind: sh.kind })}
                title={sh.name}
              >
                <span className="pc-thumb" style={{ display: 'grid', placeItems: 'center', background: 'var(--paper-2)' }}>
                  <svg width="40" height="34" viewBox="0 0 40 34">
                    <path d={d.d} fill={d.isLine ? 'none' : 'var(--ink)'} stroke={d.isLine ? 'var(--ink)' : 'none'} strokeWidth={d.isLine ? 3 : 0} strokeLinecap="round" fillRule={d.fillRule} />
                  </svg>
                </span>
                <span className="pc-label">{sh.name}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Color" defaultOpen>
        <ToggleRow label="Gradient fill">
          <Toggle on={s.gradient} small onChange={(v) => set({ gradient: v })} />
        </ToggleRow>
        <ColorField label={s.gradient ? 'Gradient from' : 'Fill'} value={s.fill} onChange={(c) => set({ fill: c }, `fill:${el.id}`)} />
        {s.gradient && <ColorField label="Gradient to" value={s.fill2} onChange={(c) => set({ fill2: c }, `fill2:${el.id}`)} compact />}
        <Slider label="Stroke width" value={s.strokeWidth} min={0} max={24} step={0.5} onChange={(v) => set({ strokeWidth: v }, `sw:${el.id}`)} display={(v) => `${v}px`} />
        {s.strokeWidth > 0 && (
          <>
            <ColorField label="Stroke" value={s.stroke} onChange={(c) => set({ stroke: c }, `stroke:${el.id}`)} compact />
            <ToggleRow label="Dashed stroke">
              <Toggle on={s.dash} small onChange={(v) => set({ dash: v })} />
            </ToggleRow>
          </>
        )}
      </Section>

      <Section title="Hand-drawn" defaultOpen={false}>
        <Slider label="Wobble" value={s.wobble} min={0} max={1} step={0.01} onChange={(v) => set({ wobble: v })} display={formatPct} />
        <Slider label="Paper tooth" value={s.opacityTexture} min={0} max={1} step={0.01} onChange={(v) => set({ opacityTexture: v })} display={formatPct} />
      </Section>

      <Section title="Stop Motion" badge={el.stopMotion.enabled ? 'on' : undefined} defaultOpen={false}>
        <StopMotionPanel el={el} />
      </Section>
    </>
  );
}


void Segmented;
