import React from 'react';
import type { BoardElement, StickerSettings } from '../types';
import { STICKER_LIBRARY, STICKER_PATHS } from '../lib/stickers';
import { Section, ColorField } from '../components/ui/Controls';
import { Slider } from '../components/ui/Slider';
import { useBoard } from '../store/boardStore';
import { StopMotionPanel } from './StopMotionPanel';

export function StickerGlyph({ id, size = 30 }: { id: string; size?: number }) {
  const def = STICKER_PATHS[id] ?? STICKER_PATHS.star;
  return (
    <svg width={size} height={size} viewBox={def.viewBox} style={{ color: 'currentColor', fill: 'currentColor', stroke: 'currentColor', overflow: 'visible' }}>
      <g dangerouslySetInnerHTML={{ __html: def.body }} />
    </svg>
  );
}

export function StickerPanel({ el }: { el: BoardElement }) {
  const update = useBoard((s) => s.updateElement);
  const st = el.sticker!;
  const set = (patch: Partial<StickerSettings>, coalesce?: string) =>
    update(el.id, { sticker: { ...st, ...patch } }, coalesce ?? `st:${el.id}:${Object.keys(patch).join()}`);
  const groups = ['symbols', 'doodles', 'nature', 'objects', 'type'] as const;
  return (
    <>
      <Section title="Sticker" defaultOpen>
        {groups.map((g) => (
          <div key={g} className="field">
            <span className="field-label" style={{ textTransform: 'capitalize' }}>{g}</span>
            <div className="preset-grid c5" style={{ gridTemplateColumns: 'repeat(5,1fr)', gap: 4 }}>
              {STICKER_LIBRARY.filter((s) => s.group === g).map((sk) => (
                <button
                  key={sk.id}
                  className={`preset-card ${st.asset === sk.id ? 'active' : ''}`}
                  onClick={() => set({ asset: sk.id })}
                  title={sk.name}
                  style={{ padding: 0 }}
                >
                  <span className="pc-thumb" style={{ display: 'grid', placeItems: 'center', aspectRatio: '1', background: 'var(--paper-2)', color: 'var(--ink)' }}>
                    <StickerGlyph id={sk.id} size={22} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </Section>
      <Section title="Style" defaultOpen>
        <ColorField label="Ink" value={st.color} onChange={(c) => set({ color: c }, `sc:${el.id}`)} />
        <Slider label="Outline" value={st.strokeWidth} min={0} max={20} step={0.5} onChange={(v) => set({ strokeWidth: v }, `so:${el.id}`)} display={(v) => `${v}px`} />
        {st.strokeWidth > 0 && (
          <ColorField label="Outline color" value={st.stroke} onChange={(c) => set({ stroke: c }, `soc:${el.id}`)} compact />
        )}
      </Section>
      <Section title="Stop Motion" badge={el.stopMotion.enabled ? 'on' : undefined} defaultOpen={false}>
        <StopMotionPanel el={el} />
      </Section>
    </>
  );
}


