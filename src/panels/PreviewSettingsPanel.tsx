import React from 'react';
import { Dices, Play } from 'lucide-react';
import { useBoard } from '../store/boardStore';
import { Section, Segmented, Toggle, ToggleRow, SelectField } from '../components/ui/Controls';
import { Slider, formatPct } from '../components/ui/Slider';
import { HandheldViz } from './HandheldViz';
import { previewPresets } from '../lib/presets';

export function PreviewSettingsPanel() {
  const preview = useBoard((s) => s.project.preview);
  const project = useBoard((s) => s.project);
  const patch = useBoard((s) => s.patchPreview);
  const setModal = useBoard((s) => s.setModal);

  return (
    <>
      <Section title="Story order" defaultOpen>
        <SelectField
          label="Start element"
          value={preview.startElementId ?? ''}
          options={[{ value: '', label: 'Spatial order (all)' }, ...project.elements.map((e) => ({ value: e.id, label: e.name }))]}
          onChange={(v) => patch({ startElementId: v || null })}
        />
        <div className="field">
          <span className="field-label">Sequence</span>
          <Segmented
            value={preview.order}
            options={[
              { value: 'connections', label: 'Connections' },
              { value: 'spatial', label: 'Spatial' },
              { value: 'reverse', label: 'Reversed' },
            ]}
            onChange={(v) => patch({ order: v })}
          />
        </div>
        <ToggleRow label="Include unconnected" hint="Append elements that have no connections.">
          <Toggle on={preview.includeAll} small onChange={(v) => patch({ includeAll: v })} />
        </ToggleRow>
      </Section>

      <Section title="Timing" defaultOpen>
        <Slider label="Hold per shot" value={preview.hold} min={0.6} max={8} step={0.1} onChange={(v) => patch({ hold: v })} display={(v) => `${v.toFixed(1)}s`} />
        <Slider label="Transition" value={preview.transition} min={0.3} max={5} step={0.1} onChange={(v) => patch({ transition: v })} display={(v) => `${v.toFixed(1)}s`} />
        <div className="field">
          <span className="field-label">Easing curve</span>
          <Segmented
            value={preview.curve}
            options={[
              { value: 'easeInOut', label: 'Cinematic' },
              { value: 'smooth', label: 'Smooth' },
              { value: 'gentle', label: 'Gentle' },
              { value: 'linear', label: 'Linear' },
            ]}
            onChange={(v) => patch({ curve: v })}
          />
        </div>
        <div className="field">
          <span className="field-label">Transition path</span>
          <div className="grid-4">
            {([['auto', 'Auto'], ['linear', 'Linear'], ['arcLeft', 'Arc L'], ['arcRight', 'Arc R']] as const).map(([v, l]) => (
              <button key={v} className={`pattern-chip ${preview.direction === v ? 'active' : ''}`} onClick={() => patch({ direction: v })}>{l}</button>
            ))}
          </div>
        </div>
        <ToggleRow label="Opening shot">
          <Toggle on={preview.intro} small onChange={(v) => patch({ intro: v })} />
        </ToggleRow>
        <ToggleRow label="Closing shot">
          <Toggle on={preview.outro} small onChange={(v) => patch({ outro: v })} />
        </ToggleRow>
      </Section>

      <Section title="Framing" defaultOpen>
        <div className="field">
          <span className="field-label">Composition</span>
          <Segmented
            value={preview.framing}
            options={[
              { value: 'wide', label: 'Wide' },
              { value: 'fit', label: 'Fit' },
              { value: 'close', label: 'Close' },
            ]}
            onChange={(v) => patch({ framing: v })}
          />
        </div>
        <Slider label="Zoom intensity" value={preview.zoom} min={0.55} max={1.6} step={0.01} onChange={(v) => patch({ zoom: v })} display={(v) => `${v.toFixed(2)}×`} accent />
        <Slider label="Spotlight dim" value={preview.dim} min={0} max={0.8} step={0.01} onChange={(v) => patch({ dim: v })} display={formatPct} />
        <div className="field">
          <span className="field-label">Highlight</span>
          <Segmented
            value={preview.highlight}
            options={[{ value: 'glow', label: 'Glow' }, { value: 'ring', label: 'Ring' }, { value: 'none', label: 'None' }]}
            onChange={(v) => patch({ highlight: v })}
          />
        </div>
      </Section>

      <Section title="Handheld camera" badge={preview.handheld.enabled ? 'on' : undefined} defaultOpen>
        <ToggleRow label="Enable handheld" hint="A very subtle organic drift, like a camera in hands.">
          <Toggle on={preview.handheld.enabled} small accent onChange={(v) => patch({ handheld: { ...preview.handheld, enabled: v } })} />
        </ToggleRow>
        <HandheldViz settings={preview.handheld} />
        <Slider label="Handheld intensity" value={preview.handheld.intensity} min={0} max={1} step={0.01} onChange={(v) => patch({ handheld: { ...preview.handheld, intensity: v } })} display={formatPct} accent disabled={!preview.handheld.enabled} />
        <Slider label="Handheld speed" value={preview.handheld.speed} min={0.1} max={2} step={0.01} onChange={(v) => patch({ handheld: { ...preview.handheld, speed: v } })} display={(v) => `${v.toFixed(2)}×`} disabled={!preview.handheld.enabled} />
        <Slider label="Rotation amount" value={preview.handheld.rotation} min={0} max={1} step={0.01} onChange={(v) => patch({ handheld: { ...preview.handheld, rotation: v } })} display={formatPct} disabled={!preview.handheld.enabled} />
        <Slider label="Movement amount" value={preview.handheld.movement} min={0} max={1} step={0.01} onChange={(v) => patch({ handheld: { ...preview.handheld, movement: v } })} display={formatPct} disabled={!preview.handheld.enabled} />
      </Section>

      <Section title="Film finish" defaultOpen={false}>
        <Slider label="Film grain" value={preview.grain} min={0} max={1} step={0.01} onChange={(v) => patch({ grain: v })} display={formatPct} />
        <Slider label="Vignette" value={preview.vignette} min={0} max={1} step={0.01} onChange={(v) => patch({ vignette: v })} display={formatPct} />
      </Section>

      <Section title="Look presets" defaultOpen>
        <div className="preset-grid c2">
          {previewPresets.map((p) => (
            <button
              key={p.id}
              className="preset-card"
              onClick={() => patch(p.patch)}
              title={p.hint}
              style={{ borderColor: 'rgba(255,248,232,0.16)' }}
            >
              <span className="pc-thumb" style={{ background: p.swatch, aspectRatio: '2', display: 'flex', alignItems: 'flex-end', padding: 5 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: '.1em', textTransform: 'uppercase', color: 'rgba(20,16,12,.62)', background: 'rgba(255,250,240,.55)', padding: '2px 5px', borderRadius: 3 }}>{p.hint}</span>
              </span>
              <span className="pc-label">{p.name}</span>
            </button>
          ))}
        </div>
      </Section>

      <div style={{ padding: '0 14px 16px' }}>
        <button className="btn coral block" onClick={() => setModal('export')}>
          <Play size={13} /> Export this film
        </button>
      </div>
    </>
  );
}

void Dices;
