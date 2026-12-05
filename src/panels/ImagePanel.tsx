import React from 'react';
import { Shuffle, Crop, Dices, Frame, Wand2 } from 'lucide-react';
import type { BoardElement, CropSettings, ImageSettings, StopMotionSettings } from '../types';
import { Section, Segmented, ColorField, Toggle, ToggleRow, NumberField } from '../components/ui/Controls';
import { Slider, formatPct } from '../components/ui/Slider';
import { CROP_PATTERNS, cropSvgPath, getCropShape } from '../lib/choppy';
import { makePatternUrl } from '../lib/previewSwatch';
import { TextureControls, ImageTexturePicker } from './TextureControls';
import { StopMotionPanel } from './StopMotionPanel';
import { useBoard } from '../store/boardStore';
import { PALETTE } from '../lib/color';

export function ImagePanel({ el }: { el: BoardElement }) {
  const update = useBoard((s) => s.updateElement);
  const img = el.image!;
  const setImg = (patch: Partial<ImageSettings>, coalesce?: string) => update(el.id, { image: { ...img, ...patch } }, coalesce);
  const setCrop = (patch: Partial<CropSettings>) => setImg({ crop: { ...img.crop, ...patch } }, `crop:${el.id}:${Object.keys(patch).join()}`);
  const setFx = (patch: Partial<ImageSettings['fx']>) => setImg({ fx: { ...img.fx, ...patch } }, `fx:${el.id}:${Object.keys(patch).join()}`);

  const cropPreview = cropSvgPath(getCropShape(72, 72, img.crop));

  return (
    <>
      <div className="insp-tabs" style={{ padding: '4px 0 0', border: 'none' }}>
      </div>

      <Section title="Choppy Crop" badge={img.crop.pattern === 'none' ? 'off' : undefined} defaultOpen={false}>
        <div style={{ display: 'grid', gridTemplateColumns: '72px 1fr', gap: 10, alignItems: 'center' }}>
          <div style={{ width: 72, height: 72, borderRadius: 8, background: 'var(--paper-2)', display: 'grid', placeItems: 'center', border: '1px solid var(--line)' }}>
            <svg width="60" height="60" viewBox="0 0 72 72">
              <path d={cropPreview} fill="var(--coral)" opacity="0.85" stroke="rgba(252,248,238,0.9)" strokeWidth={0.5 + img.crop.thickness * 3} />
            </svg>
          </div>
          <div className="field">
            <span className="field-label" style={{ lineHeight: 1.35 }}>
              Hand-cut irregular borders — sharp scissor lines, torn fibers and magazine cutouts.
            </span>
            <button className="btn outline sm" onClick={() => setCrop({ seed: Math.floor(Math.random() * 99999) })}>
              <Dices size={12} /> Randomize cut
            </button>
          </div>
        </div>

        <div className="preset-grid c3">
          {CROP_PATTERNS.map((p) => {
            const d = cropSvgPath(getCropShape(48, 36, { ...img.crop, pattern: p.id }));
            return (
              <button
                key={p.id}
                className={`preset-card ${img.crop.pattern === p.id ? 'active' : ''}`}
                onClick={() => setCrop({ pattern: p.id })}
                title={p.hint}
              >
                <span className="pc-thumb" style={{ display: 'grid', placeItems: 'center', background: 'var(--paper-2)' }}>
                  <svg width="46" height="34" viewBox="0 0 48 36">
                    <path d={d} fill={p.id === 'none' ? 'var(--paper-3)' : 'var(--ink)'} opacity={p.id === 'none' ? 1 : 0.82} />
                  </svg>
                </span>
                <span className="pc-label">{p.name}</span>
              </button>
            );
          })}
        </div>

        {img.crop.pattern !== 'none' && (
          <>
            <Slider label="Cut intensity" value={img.crop.intensity} min={0} max={1} step={0.01} onChange={(v) => setCrop({ intensity: v })} display={formatPct} accent />
            <Slider label="Irregularities" value={img.crop.irregularity} min={0} max={1} step={0.01} onChange={(v) => setCrop({ irregularity: v })} display={formatPct} />
            <Slider label="Imperfection size" value={img.crop.imperfection} min={0} max={1} step={0.01} onChange={(v) => setCrop({ imperfection: v })} display={formatPct} />
            <Slider label="Edge softness" value={img.crop.softness} min={0} max={1} step={0.01} onChange={(v) => setCrop({ softness: v })} display={formatPct} />
            <Slider label="Paper edge" value={img.crop.thickness} min={0} max={1} step={0.01} onChange={(v) => setCrop({ thickness: v })} display={formatPct} />
            <ToggleRow label="Random variation">
              <Toggle on small onChange={() => setCrop({ seed: Math.floor(Math.random() * 99999) })} />
            </ToggleRow>
            <span className="field-hint">Seed #{img.crop.seed} — each cut is unique.</span>
          </>
        )}
      </Section>

      <Section title="Photo texture" defaultOpen={false}>
        <ImageTexturePicker value={img.texture} onChange={(t) => setImg({ texture: t })} />
        {img.texture.id && (
          <>
            <Slider label="Texture strength" value={img.texture.intensity} min={0} max={1} step={0.01} onChange={(v) => setImg({ texture: { ...img.texture, intensity: v } }, `imgtex:${el.id}:i`)} display={formatPct} />
            <Slider label="Scale" value={img.texture.scale} min={0.2} max={4} step={0.05} onChange={(v) => setImg({ texture: { ...img.texture, scale: v } }, `imgtex:${el.id}:s`)} display={(v) => `${v.toFixed(2)}×`} />
            <Slider label="Rotation" value={img.texture.rotation} min={-180} max={180} step={1} onChange={(v) => setImg({ texture: { ...img.texture, rotation: v } }, `imgtex:${el.id}:r`)} display={(v) => `${Math.round(v)}°`} />
            <div className="field">
              <span className="field-label">Blend</span>
              <Segmented
                value={img.texture.blend}
                options={[{ value: 'multiply', label: 'Multiply' }, { value: 'overlay', label: 'Overlay' }, { value: 'soft-light', label: 'Soft' }, { value: 'screen', label: 'Screen' }]}
                onChange={(v) => setImg({ texture: { ...img.texture, blend: v } })}
              />
            </div>
          </>
        )}
      </Section>

      <Section title="Stop Motion" badge={el.stopMotion.enabled ? 'on' : undefined} defaultOpen>
        <StopMotionPanel el={el} />
      </Section>

      <Section title="Framing" defaultOpen={false}>
        <div className="field">
          <span className="field-label">Frame style</span>
          <div className="preset-grid c3">
            {(['none', 'polaroid', 'paper', 'tape', 'film', 'sticker'] as const).map((k) => (
              <button
                key={k}
                className={`pattern-chip ${img.frame.kind === k ? 'active' : ''}`}
                onClick={() => setImg({ frame: { ...img.frame, kind: k } })}
                style={{ textTransform: 'capitalize' }}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
        {img.frame.kind !== 'none' && (
          <ColorField label="Frame color" value={img.frame.color} onChange={(c) => setImg({ frame: { ...img.frame, color: c } }, `frame:${el.id}`)} compact />
        )}
        <Slider label="Corner radius" value={img.radius} min={0} max={60} step={1} onChange={(v) => update(el.id, { image: { ...img, radius: v } }, `radius:${el.id}`)} display={(v) => `${Math.round(v)}px`} />
        <ToggleRow label="Caption strip">
          <Toggle on={!!img.caption} small onChange={(v) => setImg({ caption: v ? 'CAPTION' : '' })} />
        </ToggleRow>
        {!!img.caption && (
          <input className="text-input" value={img.caption} onChange={(e) => setImg({ caption: e.target.value })} placeholder="Caption text" />
        )}
      </Section>

      <Section title="Image adjustments" defaultOpen={false}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 4 }}>
          <NumberField label="Zoom" value={img.zoom} step={0.05} min={0.2} max={4} onChange={(v) => setImg({ zoom: v }, `zoom:${el.id}`)} />
          <NumberField label="Rotate crop" value={img.offsetX} step={0.02} min={-1} max={1} onChange={(v) => setImg({ offsetX: v }, `offx:${el.id}`)} />
        </div>
        <Slider label="Grayscale" value={img.fx.grayscale} min={0} max={1} step={0.01} onChange={(v) => setFx({ grayscale: v })} display={formatPct} />
        <Slider label="Contrast" value={img.fx.contrast} min={-0.6} max={0.8} step={0.01} onChange={(v) => setFx({ contrast: v })} display={(v) => `${Math.round(v * 100)}`} />
        <Slider label="Brightness" value={img.fx.brightness} min={-0.5} max={0.5} step={0.01} onChange={(v) => setFx({ brightness: v })} display={(v) => `${Math.round(v * 100)}`} />
        <Slider label="Saturation" value={img.fx.saturation} min={-1} max={0.6} step={0.01} onChange={(v) => setFx({ saturation: v })} display={(v) => `${Math.round(v * 100)}`} />
        <Slider label="Sepia" value={img.fx.sepia} min={0} max={1} step={0.01} onChange={(v) => setFx({ sepia: v })} display={formatPct} />
        <Slider label="Film grain" value={img.fx.grain} min={0} max={1} step={0.01} onChange={(v) => setFx({ grain: v })} display={formatPct} />
        <div className="field">
          <span className="field-label">Blend mode</span>
          <Segmented
            value={img.blend}
            options={[{ value: 'normal', label: 'Normal' }, { value: 'multiply', label: 'Multiply' }, { value: 'screen', label: 'Screen' }, { value: 'overlay', label: 'Overlay' }]}
            onChange={(v) => setImg({ blend: v })}
          />
        </div>
      </Section>
    </>
  );
}

void makePatternUrl;
void Crop;
void Shuffle;
void Frame;
void Wand2;
void PALETTE;
