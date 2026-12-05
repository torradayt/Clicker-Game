import React, { useMemo, useState } from 'react';
import { Check, Grid3x3, ImagePlus, Layers3 } from 'lucide-react';
import type { BackgroundSettings } from '../types';
import { BACKGROUND_PRESETS, PALETTE } from '../lib/color';
import { Section, Segmented, ColorField, ToggleRow, Toggle } from '../components/ui/Controls';
import { Slider, formatPct } from '../components/ui/Slider';
import { useBoard } from '../store/boardStore';

import { TextureSwatch as Swatch, TexturePicker, TextureControls } from './TextureControls';

export function CanvasPanel() {
  const bg = useBoard((s) => s.project.background);
  const setBackground = useBoard((s) => s.setBackground);
  const setView = useBoard((s) => s.setView);
  const view = useBoard((s) => s.view);
  const [openPicker, setOpenPicker] = useState(false);
  const set = (patch: Partial<BackgroundSettings>, coalesce?: string) => setBackground({ ...bg, ...patch });

  return (
    <>
      <Section title="Canvas surface" defaultOpen>
        <Segmented
          value={bg.mode}
          options={[
            { value: 'solid', label: 'Solid' },
            { value: 'gradient', label: 'Gradient' },
            { value: 'texture', label: 'Texture' },
          ]}
          onChange={(v) => set({ mode: v as BackgroundSettings['mode'] })}
        />

        {bg.mode !== 'texture' && (
          <div className="field">
            <span className="field-label">Presets</span>
            <div className="preset-grid c4">
              {BACKGROUND_PRESETS.map((p) => (
                <button
                  key={p.name}
                  className={`preset-card ${(bg.mode === p.mode && (p.mode === 'solid' ? bg.color === p.a : bg.gradient.from === p.a)) ? 'active' : ''}`}
                  title={p.name}
                  onClick={() => set(p.mode === 'solid' ? { mode: 'solid', color: p.a } : { mode: 'gradient', gradient: { ...bg.gradient, from: p.a, to: p.b, angle: p.angle } })}
                >
                  <span className="pc-thumb" style={{ background: p.mode === 'solid' ? p.a : `linear-gradient(${p.angle}deg, ${p.a}, ${p.b})` }} />
                  <span className="pc-label">{p.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {bg.mode === 'solid' && (
          <ColorField label="Background color" value={bg.color} onChange={(c) => set({ color: c }, 'bgcolor')} />
        )}

        {bg.mode === 'gradient' && (
          <>
            <div className="grid-2">
              <ColorField label="From" value={bg.gradient.from} onChange={(c) => set({ gradient: { ...bg.gradient, from: c } }, 'gradfrom')} compact />
              <ColorField label="To" value={bg.gradient.to} onChange={(c) => set({ gradient: { ...bg.gradient, to: c } }, 'gradto')} compact />
            </div>
            <Slider label="Angle" value={bg.gradient.angle} min={0} max={360} step={1} onChange={(v) => set({ gradient: { ...bg.gradient, angle: v } }, 'gradangle')} display={(v) => `${Math.round(v)}°`} />
            <Segmented
              value={bg.gradient.style}
              options={[{ value: 'linear', label: 'Linear' }, { value: 'radial', label: 'Radial' }]}
              onChange={(v) => set({ gradient: { ...bg.gradient, style: v } })}
            />
          </>
        )}

        {bg.mode === 'texture' && (
          <>
            <div className="field">
              <div className="field-row">
                <span className="field-label">Paper texture</span>
                <button className="btn ghost sm" onClick={() => setOpenPicker(!openPicker)}>{openPicker ? 'Hide library' : 'Browse library'}</button>
              </div>
              {openPicker ? (
                <TexturePicker value={bg.texture} onChange={(t) => set({ texture: t })} compact />
              ) : (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 0' }}>
                  <span style={{ width: 44, height: 44, borderRadius: 8, overflow: 'hidden', flex: 'none', border: '1px solid var(--line)' }}>
                    <Swatch id={bg.texture.id} size={44} />
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 650 }}>{bg.texture.id ? bg.texture.id.replace(/-/g, ' ') : 'No texture'}</span>
                </div>
              )}
            </div>
            <ColorField label="Base color" value={bg.color} onChange={(c) => set({ color: c }, 'bgcolor2')} compact />
            <TextureControls value={bg.texture} onChange={(t) => set({ texture: t })} />
          </>
        )}
      </Section>

      <Section title="Finish" defaultOpen={false}>
        <Slider label="Vignette" value={bg.vignette} min={0} max={1} step={0.01} onChange={(v) => set({ vignette: v }, 'vig')} display={formatPct} />
        <ToggleRow label="Show grid">
          <Toggle on={view.showGrid} small onChange={(v) => setView({ showGrid: v })} />
        </ToggleRow>
        <ToggleRow label="Snap to grid">
          <Toggle on={view.snap} small onChange={(v) => setView({ snap: v })} />
        </ToggleRow>
        <ToggleRow label="Smart guides">
          <Toggle on={view.guides} small onChange={(v) => setView({ guides: v })} />
        </ToggleRow>
        <Slider label="Grid size" value={view.gridSize} min={8} max={96} step={1} onChange={(v) => setView({ gridSize: v })} display={(v) => `${Math.round(v)}px`} />
      </Section>
    </>
  );
}

void Check; void Grid3x3; void ImagePlus; void Layers3; void PALETTE;
