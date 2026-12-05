import React from 'react';
import { AlignLeft, AlignCenter, AlignRight, Type } from 'lucide-react';
import type { BoardElement, TextSettings } from '../types';
import { FONTS } from '../lib/defaults';
import { Section, Segmented, ColorField, ToggleRow, Toggle, NumberField } from '../components/ui/Controls';
import { Slider, formatPct } from '../components/ui/Slider';
import { useBoard } from '../store/boardStore';
import { SWATCHES } from '../lib/color';
import { StopMotionPanel } from './StopMotionPanel';

export function TextPanel({ el }: { el: BoardElement }) {
  const update = useBoard((s) => s.updateElement);
  const t = el.text!;
  const set = (patch: Partial<TextSettings>, coalesce?: string) =>
    update(el.id, { text: { ...t, ...patch } }, coalesce ?? `text:${el.id}:${Object.keys(patch).join()}`);

  return (
    <>
      <Section title="Content" defaultOpen>
        <textarea
          className="text-input"
          value={t.content}
          rows={3}
          placeholder="Write something…"
          onChange={(e) => set({ content: e.target.value })}
        />
      </Section>

      <Section title="Typography" defaultOpen>
        <div className="field">
          <span className="field-label">Typeface</span>
          <div className="preset-grid c2">
            {FONTS.map((f) => (
              <button
                key={f.id}
                className={`preset-card ${t.fontFamily === f.id ? 'active' : ''}`}
                onClick={() => set({ fontFamily: f.id })}
                style={{ padding: '8px 7px', textAlign: 'left' }}
              >
                <span style={{ fontFamily: f.css, fontSize: f.kind === 'hand' ? 22 : 17, lineHeight: 1.1, display: 'block' }}>Aa</span>
                <span style={{ fontSize: 9, color: 'var(--muted)', display: 'block', marginTop: 2 }}>{f.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <NumberField label="Size" value={t.fontSize} step={1} min={6} max={400} onChange={(v) => set({ fontSize: v }, `fontsize:${el.id}`)} />
          <NumberField label="Weight" value={t.fontWeight} step={100} min={100} max={800} onChange={(v) => set({ fontWeight: v })} />
        </div>
        <Slider label="Line height" value={t.lineHeight} min={0.7} max={2.2} step={0.01} onChange={(v) => set({ lineHeight: v }, `lh:${el.id}`)} display={(v) => v.toFixed(2)} />
        <Slider label="Letter spacing" value={t.letterSpacing} min={-4} max={24} step={0.1} onChange={(v) => set({ letterSpacing: v }, `ls:${el.id}`)} display={(v) => `${v.toFixed(1)}px`} />
        <Segmented
          value={t.align}
          options={[
            { value: 'left', icon: <AlignLeft size={13} />, tip: 'Left' },
            { value: 'center', icon: <AlignCenter size={13} />, tip: 'Center' },
            { value: 'right', icon: <AlignRight size={13} />, tip: 'Right' },
          ]}
          onChange={(v) => set({ align: v })}
        />
        <div className="icon-toggle-group">
          <button className={`icon-toggle ${t.italic ? 'on' : ''}`} onClick={() => set({ italic: !t.italic })} style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 13 }}>Italic</button>
          <button className={`icon-toggle ${t.uppercase ? 'on' : ''}`} onClick={() => set({ uppercase: !t.uppercase })} style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.08em' }}>CAPS</button>
          <button className={`icon-toggle ${t.highlight ? 'on' : ''}`} onClick={() => set({ highlight: !t.highlight })} style={{ fontSize: 11 }}>Mark</button>
        </div>
        <ColorField label="Ink color" value={t.color} onChange={(c) => set({ color: c }, `color:${el.id}`)} />
        {t.highlight && <ColorField label="Marker color" value={t.highlightColor} onChange={(c) => set({ highlightColor: c }, `hlc:${el.id}`)} compact />}
      </Section>

      <Section title="Paper & effects" defaultOpen={false}>
        <div className="field">
          <span className="field-label">Backing</span>
          <Segmented
            value={t.paper}
            options={[
              { value: 'none', label: 'None' },
              { value: 'label', label: 'Label' },
              { value: 'tape', label: 'Tape' },
            ]}
            onChange={(v) => set({ paper: v })}
          />
        </div>
        {t.paper !== 'none' && (
          <ColorField label="Paper color" value={t.paperColor} onChange={(c) => set({ paperColor: c }, `paper:${el.id}`)} compact />
        )}
        <ToggleRow label="Shadow">
          <Toggle on={el.shadow.enabled} small onChange={(v) => update(el.id, { shadow: { ...el.shadow, enabled: v } })} />
        </ToggleRow>
      </Section>

      <Section title="Stop Motion" badge={el.stopMotion.enabled ? 'on' : undefined} defaultOpen={false}>
        <StopMotionPanel el={el} />
      </Section>
    </>
  );
}
