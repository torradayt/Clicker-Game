import React, { useMemo, useState } from 'react';
import {
  Image as ImageIcon, Type, Shapes as ShapesIcon, Sticker, Spline, LayoutGrid,
  Lock, Unlock, Eye, EyeOff, Copy, Trash2, Layers, AlignHorizontalSpaceAround,
  Group, Ungroup, ArrowUpToLine, ArrowDownToLine, Magnet, RotateCw,
} from 'lucide-react';
import { useBoard } from '../store/boardStore';
import type { BoardElement } from '../types';
import { ImagePanel } from './ImagePanel';
import { TextPanel } from './TextPanel';
import { ShapePanel } from './ShapePanel';
import { StickerPanel } from './StickerPanel';
import { ConnectionPanel } from './ConnectionPanel';
import { CanvasPanel } from './CanvasPanel';
import { NumberField, Segmented } from '../components/ui/Controls';
import { Slider, formatDeg, formatPct } from '../components/ui/Slider';
import { StopMotionPanel } from './StopMotionPanel';
import { Section } from '../components/ui/Controls';
import * as defaults from '../lib/defaults';

const TYPE_META: Record<string, { icon: React.ReactNode; label: string }> = {
  image: { icon: <ImageIcon size={15} />, label: 'Image' },
  text: { icon: <Type size={15} />, label: 'Text' },
  shape: { icon: <ShapesIcon size={15} />, label: 'Shape' },
  sticker: { icon: <Sticker size={15} />, label: 'Sticker' },
};

export function Inspector({ hidden }: { hidden: boolean }) {
  const project = useBoard((s) => s.project);
  const selection = useBoard((s) => s.selection);
  const update = useBoard((s) => s.updateElement);
  const [lockHover, setLockHover] = useState(false);

  const selectedElements = useMemo(
    () => project.elements.filter((e) => selection.elementIds.includes(e.id)),
    [project.elements, selection.elementIds],
  );
  const selectedConn = useMemo(
    () => project.connections.find((c) => selection.connectionIds.includes(c.id)),
    [project.connections, selection.connectionIds],
  );

  const title = selectedConn ? 'Connection' : selectedElements.length > 1 ? `${selectedElements.length} elements` : selectedElements[0]?.name ?? 'Canvas';
  const kind: 'connection' | 'multi' | 'canvas' | BoardElement['type'] =
    selectedConn ? 'connection' : selectedElements.length > 1 ? 'multi' : (selectedElements[0]?.type as BoardElement['type'] | 'canvas' | undefined) ?? 'canvas';
  const isCanvas = (kind as string) === 'canvas';
  const meta = kind === 'connection'
    ? { icon: <Spline size={15} />, label: 'Connection' }
    : kind === 'multi'
      ? { icon: <Layers size={15} />, label: 'Group' }
      : isCanvas
        ? { icon: <LayoutGrid size={15} />, label: 'Board' }
        : TYPE_META[kind] ?? { icon: <LayoutGrid size={15} />, label: kind };

  const el = selectedElements[0];

  return (
    <aside className={`inspector ${hidden ? 'hidden' : ''}`}>
      <div className="insp-head">
        <div className="insp-ico">{meta.icon}</div>
        <div className="insp-head-text">
          <span className="insp-title">{title}</span>
          <span className="insp-sub">
            {kind === 'multi'
              ? `${selectedElements.length} selected · ${selectedElements.filter((e) => e.locked).length} locked`
              : isCanvas
                ? 'Background & composition'
                : kind === 'connection'
                  ? 'Story link'
                  : `${meta.label} · ${Math.round(el?.width ?? 0)} × ${Math.round(el?.height ?? 0)}`}
          </span>
        </div>
        {selectedElements.length > 0 && (
          <button className="icon-btn sm" title="Lock / unlock selection" onClick={() => useBoard.getState().toggleLock()}>
            {selectedElements.every((e) => e.locked) ? <Lock size={13} /> : <Unlock size={13} />}
          </button>
        )}
      </div>

      <div className="insp-body">
        {isCanvas && <CanvasPanel />}
        {kind === 'connection' && selectedConn && <ConnectionPanel conn={selectedConn} project={project} />}
        {kind === 'multi' && <MultiPanel els={selectedElements} />}
        {selectedElements.length === 1 && !selectedConn && el && (
          <>
            {el.type === 'image' && <ImagePanel el={el} />}
            {el.type === 'text' && <TextPanel el={el} />}
            {el.type === 'shape' && <ShapePanel el={el} />}
            {el.type === 'sticker' && <StickerPanel el={el} />}

            <Section title="Transform" defaultOpen>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <NumberField label="X" value={Math.round(el.x)} onChange={(v) => update(el.id, { x: v }, `tx:${el.id}`)} />
                <NumberField label="Y" value={Math.round(el.y)} onChange={(v) => update(el.id, { y: v }, `ty:${el.id}`)} />
                <NumberField label="Width" value={Math.round(el.width)} min={8} onChange={(v) => update(el.id, { width: v }, `tw:${el.id}`)} />
                <NumberField label="Height" value={Math.round(el.height)} min={8} onChange={(v) => update(el.id, { height: v }, `th:${el.id}`)} />
              </div>
              <Slider label="Rotation" value={el.rotation} min={-180} max={180} step={0.5} onChange={(v) => update(el.id, { rotation: v }, `rot:${el.id}`)} display={formatDeg} />
              <Slider label="Opacity" value={el.opacity} min={0.05} max={1} step={0.01} onChange={(v) => update(el.id, { opacity: v }, `op:${el.id}`)} display={formatPct} />
              <div className="field-row">
                <span className="field-label"><Magnet size={12} /> Layer</span>
                <div style={{ display: 'flex', gap: 3 }}>
                  <button className="icon-btn sm" title="Send to back" onClick={() => { useBoard.getState().select([el.id]); useBoard.getState().sendToBack(); }}><ArrowDownToLine size={12} /></button>
                  <button className="icon-btn sm" title="Bring to front" onClick={() => { useBoard.getState().select([el.id]); useBoard.getState().bringToFront(); }}><ArrowUpToLine size={12} /></button>
                </div>
              </div>
              <div className="field">
                <span className="field-label">Shadow</span>
                <Segmented
                  value={el.shadow.enabled ? 'on' : 'off'}
                  options={[{ value: 'off', label: 'None' }, { value: 'on', label: 'Paper lift' }]}
                  onChange={(v) => update(el.id, { shadow: { ...el.shadow, enabled: v === 'on' } })}
                />
              </div>
              {el.shadow.enabled && (
                <Slider label="Shadow depth" value={el.shadow.blur} min={0} max={60} step={1} onChange={(v) => update(el.id, { shadow: { ...el.shadow, blur: v, x: v * 0.24, y: v * 0.42 } }, `sh:${el.id}`)} display={(v) => `${Math.round(v)}px`} />
              )}
            </Section>
          </>
        )}
      </div>

      <div className="insp-foot">
        {isCanvas ? (
          <>
            <button className="btn outline sm" onClick={() => useBoard.getState().setModal('projects')}>Boards</button>
            <button className="btn outline sm" onClick={() => useBoard.getState().setModal('shortcuts')}>Shortcuts</button>
          </>
        ) : (
          <>
            <button className="btn outline sm" onClick={() => useBoard.getState().duplicateSelection()}><Copy size={12} /> Duplicate</button>
            <button className="btn outline sm" onClick={() => useBoard.getState().removeSelection()} style={{ color: 'var(--danger)' }}><Trash2 size={12} /> Delete</button>
          </>
        )}
      </div>
    </aside>
  );
}

function MultiPanel({ els }: { els: BoardElement[] }) {
  const updateElements = useBoard((s) => s.updateElements);
  const ids = els.map((e) => e.id);
  const [align, setAlign] = useState<'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom' | 'distribute'>('left');

  const minX = Math.min(...els.map((e) => e.x));
  const maxX = Math.max(...els.map((e) => e.x + e.width));
  const minY = Math.min(...els.map((e) => e.y));
  const maxY = Math.max(...els.map((e) => e.y + e.height));
  const cxs = minX + (maxX - minX) / 2;
  const cys = minY + (maxY - minY) / 2;

  const apply = (mode: string) => {
    setAlign(mode as typeof align);
    if (mode === 'left') updateElements(ids, () => ({ x: minX }), 'align-left');
    if (mode === 'right') updateElements(ids, (e) => ({ x: maxX - e.width }), 'align-right');
    if (mode === 'center') updateElements(ids, (e) => ({ x: cxs - e.width / 2 }), 'align-center');
    if (mode === 'top') updateElements(ids, () => ({ y: minY }), 'align-top');
    if (mode === 'bottom') updateElements(ids, (e) => ({ y: maxY - e.height }), 'align-bottom');
    if (mode === 'middle') updateElements(ids, (e) => ({ y: cys - e.height / 2 }), 'align-middle');
    if (mode === 'distribute') {
      const sorted = [...els].sort((a, b) => a.x - b.x);
      const gap = (maxX - minX - sorted.reduce((sum, e) => sum + e.width, 0)) / Math.max(1, sorted.length - 1);
      let cursor = minX;
      const positions = new Map<string, number>();
      sorted.forEach((e) => { positions.set(e.id, cursor); cursor += e.width + gap; });
      updateElements(ids, (e) => ({ x: positions.get(e.id) ?? e.x }), 'distribute');
    }
  };

  return (
    <>
      <div className="multi-summary">
        <div className="big">{els.length}</div>
        <p>elements selected</p>
        <div style={{ display: 'flex', gap: 4, marginTop: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn outline sm" onClick={() => useBoard.getState().groupSelection()}><Group size={12} /> Group</button>
          <button className="btn outline sm" onClick={() => useBoard.getState().ungroupSelection()}><Ungroup size={12} /> Ungroup</button>
        </div>
      </div>
      <Section title="Align" defaultOpen>
        <div className="grid-4">
          {[
            ['left', 'L'], ['center', 'C'], ['right', 'R'], ['top', 'T'], ['middle', 'M'], ['bottom', 'B'],
          ].map(([k, l]) => (
            <button key={k} className={`pattern-chip ${align === k ? 'active' : ''}`} onClick={() => apply(k)} title={`Align ${k}`}>{l}</button>
          ))}
          <button className={`pattern-chip ${align === 'distribute' ? 'active' : ''}`} onClick={() => apply('distribute')} title="Distribute horizontally">
            <AlignHorizontalSpaceAround size={13} />
          </button>
        </div>
      </Section>
      <Section title="Group" defaultOpen>
        <button className="btn outline sm block" onClick={() => { useBoard.getState().select([els[0].id]); }}>
          <RotateCw size={12} /> Focus first element
        </button>
        <div className="field">
          <span className="field-label">Selection visibility</span>
          <div style={{ display: 'flex', gap: 5 }}>
            <button className="btn outline sm" style={{ flex: 1 }} onClick={() => useBoard.getState().toggleHidden()}><Eye size={12} /> Hide</button>
            <button className="btn outline sm" style={{ flex: 1 }} onClick={() => useBoard.getState().toggleLock()}><Lock size={12} /> Lock</button>
          </div>
        </div>
      </Section>
      <Section title="Stop Motion" defaultOpen={false}>
        {els.length === 1 && <StopMotionPanel el={els[0]} />}
        {els.length > 1 && (
          <button
            className="btn outline sm block"
            onClick={() => {
              const { STOP_MOTION_PRESETS } = defaults;
              updateElements(ids, (e) => ({ stopMotion: { ...e.stopMotion, ...STOP_MOTION_PRESETS.handmade, preset: 'handmade' as const, enabled: true } }), 'sm-all');
              useBoard.getState().pushToast('Handmade stop-motion applied', 'success');
            }}
          >
            Apply handmade motion to all
          </button>
        )}
      </Section>
      <div style={{ height: 8 }} />
    </>
  );
}

void EyeOff; void Copy; void Trash2;
