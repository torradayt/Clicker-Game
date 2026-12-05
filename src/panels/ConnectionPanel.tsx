import React from 'react';
import { ArrowRight, Trash2, Waypoints } from 'lucide-react';
import type { Connection, BoardElement } from '../types';
import { Section, Segmented, ColorField, ToggleRow } from '../components/ui/Controls';
import { Slider, formatPct } from '../components/ui/Slider';
import { useBoard } from '../store/boardStore';
import { PALETTE } from '../lib/color';

export function ConnectionPanel({ conn, project }: { conn: Connection; project: { elements: BoardElement[] } }) {
  const update = useBoard((s) => s.updateConnection);
  const remove = useBoard((s) => s.removeSelection);
  const set = (patch: Partial<Connection>, coalesce?: string) => update(conn.id, patch, coalesce);
  const from = project.elements.find((e) => e.id === conn.from.elementId);
  const to = project.elements.find((e) => e.id === conn.to.elementId);

  return (
    <>
      <div style={{ padding: '10px 14px 4px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="chip" style={{ maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis' }}>{from?.name ?? '?'}</span>
        <ArrowRight size={14} style={{ color: 'var(--muted)', flex: 'none' }} />
        <span className="chip accent" style={{ maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis' }}>{to?.name ?? '?'}</span>
      </div>

      <Section title="Line" defaultOpen>
        <div className="field">
          <span className="field-label">Path</span>
          <Segmented
            value={conn.line}
            options={[
              { value: 'straight', label: 'Straight' },
              { value: 'curve', label: 'Curved' },
              { value: 'elbow', label: 'Elbow' },
              { value: 'loop', label: 'Loop' },
            ]}
            onChange={(v) => set({ line: v })}
          />
        </div>
        <div className="field">
          <span className="field-label">Line style</span>
          <Segmented
            value={conn.dash}
            options={[
              { value: 'solid', label: 'Solid' },
              { value: 'dashed', label: 'Dashed' },
              { value: 'dotted', label: 'Dotted' },
              { value: 'dashdot', label: 'Dash-dot' },
            ]}
            onChange={(v) => set({ dash: v })}
          />
        </div>
        <Slider label="Thickness" value={conn.width} min={0.5} max={16} step={0.5} onChange={(v) => set({ width: v }, `cw:${conn.id}`)} display={(v) => `${v}px`} />
        <Slider label="Opacity" value={conn.opacity} min={0.1} max={1} step={0.01} onChange={(v) => set({ opacity: v }, `co:${conn.id}`)} display={formatPct} />
        {conn.line === 'curve' && (
          <Slider label="Curve bend" value={conn.bow} min={-0.6} max={1.4} step={0.01} onChange={(v) => set({ bow: v }, `cb:${conn.id}`)} display={(v) => v.toFixed(2)} />
        )}
      </Section>

      <Section title="Style" defaultOpen>
        <ColorField label="Color" value={conn.color} onChange={(c) => set({ color: c })} />
        <div className="field">
          <span className="field-label">Arrowheads</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <select className="select-input" value={conn.arrowStart} onChange={(e) => set({ arrowStart: e.target.value as Connection['arrowStart'] })}>
              <option value="none">Start: none</option>
              <option value="arrow">Start: arrow</option>
              <option value="open">Start: open</option>
              <option value="dot">Start: dot</option>
              <option value="bar">Start: bar</option>
            </select>
            <select className="select-input" value={conn.arrowEnd} onChange={(e) => set({ arrowEnd: e.target.value as Connection['arrowEnd'] })}>
              <option value="none">End: none</option>
              <option value="arrow">End: arrow</option>
              <option value="open">End: open</option>
              <option value="dot">End: dot</option>
              <option value="bar">End: bar</option>
            </select>
          </div>
        </div>
        <div className="field">
          <span className="field-label">Animation</span>
          <Segmented
            value={conn.anim}
            options={[
              { value: 'none', label: 'Still' },
              { value: 'flow', label: 'Flow' },
              { value: 'pulse', label: 'Pulse' },
              { value: 'dash', label: 'March' },
            ]}
            onChange={(v) => set({ anim: v })}
          />
        </div>
        <div className="field">
          <span className="field-label">Depth</span>
          <Segmented
            value={conn.z}
            options={[{ value: 'back', label: 'Behind' }, { value: 'front', label: 'In front' }]}
            onChange={(v) => set({ z: v })}
          />
        </div>
      </Section>

      <Section title="Label" defaultOpen={false}>
        <input className="text-input" value={conn.label} placeholder="Optional caption on the line" onChange={(e) => set({ label: e.target.value }, `cl:${conn.id}`)} />
      </Section>

      <div style={{ padding: '6px 14px 14px' }}>
        <button className="btn outline sm block" onClick={remove} style={{ color: 'var(--danger)' }}>
          <Trash2 size={12} /> Delete connection
        </button>
      </div>
    </>
  );
}

void Waypoints; void PALETTE; void ToggleRow;
