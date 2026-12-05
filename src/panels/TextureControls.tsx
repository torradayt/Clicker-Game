import React, { useMemo, useState } from 'react';
import { Shuffle, Upload, X } from 'lucide-react';
import type { TextureSettings } from '../types';
import { TEXTURE_LIBRARY, IMAGE_TEXTURES, IMAGE_TEXTURE_META } from '../lib/defaults';
import { getTextureTile } from '../lib/textures';
import { Slider, formatPct } from '../components/ui/Slider';

import { ColorField, Segmented } from '../components/ui/Controls';
import { toneColor } from '../lib/textures';

const CATEGORY_LABELS: Record<string, string> = { paper: 'Paper', fabric: 'Fabric', grunge: 'Grain', print: 'Print' };

export function TextureSwatch({ id, size = 100 }: { id: string | null; size?: number }) {
  const url = useMemo(() => {
    if (!id) return null;
    try {
      const tile = getTextureTile(id);
      return tile ? tile.toDataURL('image/png') : null;
    } catch { return null; }
  }, [id]);
  const bg = url ? { backgroundImage: `url(${url})` } : { background: 'repeating-linear-gradient(45deg,#e8e0cf 0 6px,#ded4bf 6px 12px)' };
  if (size === 0) return <div style={{ width: '100%', height: '100%', ...bg, backgroundSize: '140px' }} />;
  return <div style={{ width: size, height: size, ...bg, backgroundSize: size > 60 ? 'cover' : '120px' }} />;
}

export function TexturePicker({
  value, onChange, compact,
}: { value: TextureSettings; onChange: (t: TextureSettings) => void; compact?: boolean }) {
  const [category, setCategory] = useState<'all' | 'paper' | 'fabric' | 'print' | 'grunge'>('all');
  const list = category === 'all' ? TEXTURE_LIBRARY : TEXTURE_LIBRARY.filter((t) => t.category === category);
  return (
    <div className="field">
      <div className="segmented" style={{ marginBottom: 2 }}>
        {(['all', 'paper', 'fabric', 'print', 'grunge'] as const).map((c) => (
          <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)} style={{ fontSize: 9.5 }}>
            {c === 'all' ? 'All' : CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <div className="preset-grid c4" style={compact ? { gap: 4 } : undefined}>
        <button
          className={`preset-card ${!value.id ? 'active' : ''}`}
          onClick={() => onChange({ ...value, id: null })}
          title="No texture"
        >
          <span className="pc-thumb" style={{ background: 'repeating-linear-gradient(45deg,#efe8d9 0 7px,#e5dcc9 7px 14px)', display: 'grid', placeItems: 'center' }}>
            <X size={16} style={{ color: 'var(--muted)' }} />
          </span>
          <span className="pc-label">None</span>
        </button>
        {list.map((t) => (
          <button
            key={t.id}
            className={`preset-card ${value.id === t.id ? 'active' : ''}`}
            onClick={() => onChange({ ...value, id: t.id })}
            title={t.name}
          >
            <TextureSwatchInline id={t.id} />
            <span className="pc-label">{t.name}</span>
          </button>
        ))}
      </div>
      <label className="btn outline sm" style={{ marginTop: 2 }}>
        <Upload size={12} /> Import texture image
        <input
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const { fileToDataUrl } = await import('../lib/images');
            const res = await fileToDataUrl(file, 900, 0.9);
            if (!res) return;
            const img = new Image();
            img.onload = async () => {
              const { registerCustomTexture } = await import('../lib/textures');
              const key = `custom-${Date.now()}`;
              registerCustomTexture(key, img);
              onChange({ ...value, id: key, customSrc: res.src });
            };
            img.src = res.src;
          }}
        />
      </label>
    </div>
  );
}

function TextureSwatchInline({ id }: { id: string }) {
  const url = useMemo(() => {
    try {
      const tile = getTextureTile(id);
      return tile ? tile.toDataURL('image/png') : null;
    } catch { return null; }
  }, [id]);
  return <span className="pc-thumb" style={url ? { backgroundImage: `url(${url})` } : { background: '#e2d8c4' }} />;
}

export function TextureControls({ value, onChange }: { value: TextureSettings; onChange: (t: TextureSettings) => void }) {
  const set = (patch: Partial<TextureSettings>) => onChange({ ...value, ...patch });
  return (
    <>
      <Slider label="Intensity" value={value.intensity} min={0} max={1} step={0.01} onChange={(v) => set({ intensity: v })} display={formatPct} />
      <Slider label="Scale" value={value.scale} min={0.2} max={4} step={0.01} onChange={(v) => set({ scale: v })} display={(v) => `${v.toFixed(2)}×`} />
      <Slider label="Opacity" value={value.opacity} min={0} max={1} step={0.01} onChange={(v) => set({ opacity: v })} display={formatPct} />
      <Slider label="Rotation" value={value.rotation} min={-180} max={180} step={1} onChange={(v) => set({ rotation: v })} display={(v) => `${Math.round(v)}°`} />
      <Slider label="Repeat" value={value.repeat} min={1} max={6} step={0.1} onChange={(v) => set({ repeat: v })} display={(v) => `${v.toFixed(1)}×`} />
      <div className="field">
        <span className="field-label">Blend</span>
        <Segmented
          value={value.blend}
          options={[
            { value: 'multiply', label: 'Multiply' },
            { value: 'overlay', label: 'Overlay' },
            { value: 'soft-light', label: 'Soft' },
            { value: 'screen', label: 'Screen' },
          ]}
          onChange={(v) => set({ blend: v })}
        />
      </div>
      <Slider label="Color overlay" value={value.overlayAlpha} min={0} max={0.85} step={0.01} onChange={(v) => set({ overlayAlpha: v })} display={formatPct} />
      {value.overlayAlpha > 0 && (
        <ColorField value={value.overlayColor} onChange={(c) => set({ overlayColor: c })} compact />
      )}
    </>
  );
}

export function ImageTexturePicker({ value, onChange }: { value: TextureSettings; onChange: (t: TextureSettings) => void }) {
  return (
    <div className="preset-grid c3">
      {IMAGE_TEXTURES.map((id) => (
        <button
          key={id}
          className={`pattern-chip ${(value.id ?? 'none') === id ? 'active' : ''}`}
          title={IMAGE_TEXTURE_META[id].hint}
          onClick={() => onChange({ ...value, id: id === 'none' ? null : id, intensity: id === 'none' ? 0 : Math.max(0.25, value.intensity) })}
        >
          {IMAGE_TEXTURE_META[id].name}
        </button>
      ))}
    </div>
  );
}

void Shuffle;
