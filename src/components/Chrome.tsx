import React, { useEffect, useRef, useState } from 'react';
import {
  Image as ImageIcon, Type, Shapes as ShapesIcon, Sticker, Layers as LayersIcon,
  ChevronDown, ChevronUp, Eye, EyeOff, Lock, Unlock, Trash2, Copy, Group,
  Ungroup, ArrowUpToLine, ArrowDownToLine, Magnet, Sparkles, Film, Spline,
  Palette, Keyboard, Download, Eraser, ClipboardPaste, MousePointerClick,
} from 'lucide-react';
import { useBoard } from '../store/boardStore';
import { ToastHost } from './Toasts';

/* ---------------- layers ---------------- */

const LAYER_ICONS: Record<string, React.ReactNode> = {
  image: <ImageIcon size={12} />,
  text: <Type size={12} />,
  shape: <ShapesIcon size={12} />,
  sticker: <Sticker size={12} />,
};

export function LayersPanel() {
  const project = useBoard((s) => s.project);
  const selection = useBoard((s) => s.selection);
  const select = useBoard((s) => s.select);
  const toggleHidden = useBoard((s) => s.toggleHidden);
  const toggleLock = useBoard((s) => s.toggleLock);
  const moveLayer = useBoard((s) => s.moveLayer);
  const [open, setOpen] = useState(true);

  const list = [...project.elements].reverse();

  return (
    <div className="layers-panel" style={{ height: undefined }}>
      <div className="layers-head" onClick={() => setOpen(!open)}>
        <LayersIcon size={13} style={{ color: 'var(--muted)' }} />
        <span className="layers-title">Layers</span>
        <span className="layers-count">{project.elements.length}</span>
        <div style={{ flex: 1 }} />
        {open ? <ChevronDown size={13} style={{ color: 'var(--muted)' }} /> : <ChevronUp size={13} style={{ color: 'var(--muted)' }} />}
      </div>
      {open && (
        <div className="layers-list">
          {list.length === 0 && <div style={{ padding: '8px 8px 12px', fontSize: 10.5, color: 'var(--muted)' }}>No layers yet</div>}
          {list.map((el) => (
            <div
              key={el.id}
              className={`layer-row ${selection.elementIds.includes(el.id) ? 'selected' : ''} ${el.hidden ? 'hidden-el' : ''}`}
              onClick={(e) => { if (e.shiftKey) useBoard.getState().toggleSelect(el.id, 'element'); else select([el.id]); }}
              title={el.name}
            >
              <span className="layer-type">{LAYER_ICONS[el.type]}</span>
              <span className="layer-name">{el.name}</span>
              {el.stopMotion?.enabled && <Film size={10} style={{ color: 'var(--coral)', flex: 'none' }} />}
              <button className="layer-vis" title={el.locked ? 'Unlock' : 'Lock'} onClick={(e) => { e.stopPropagation(); toggleLock([el.id]); }}>
                {el.locked ? <Lock size={10} /> : <Unlock size={10} style={{ opacity: 0.5 }} />}
              </button>
              <button className="layer-vis" title={el.hidden ? 'Show' : 'Hide'} onClick={(e) => { e.stopPropagation(); toggleHidden([el.id]); }}>
                {el.hidden ? <EyeOff size={11} /> : <Eye size={11} />}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- context menu ---------------- */

export function ContextMenu() {
  const menu = useBoard((s) => s.contextMenu);
  const project = useBoard((s) => s.project);
  const selection = useBoard((s) => s.selection);
  const setContextMenu = useBoard((s) => s.setContextMenu);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!menu) return;
    const el = document.getElementById('bfy-context');
    const w = el?.offsetWidth ?? 220, h = el?.offsetHeight ?? 260;
    setPos({ x: Math.min(menu.x, window.innerWidth - w - 12), y: Math.min(menu.y, window.innerHeight - h - 12) });
    const close = () => setContextMenu(null);
    window.addEventListener('pointerdown', close, { capture: true, once: true });
    return () => window.removeEventListener('pointerdown', close, { capture: true } as never);
  }, [menu, setContextMenu]);

  useEffect(() => {
    if (!menu) return;
    const el = document.getElementById('bfy-context');
    const w = el?.offsetWidth ?? 220, h = el?.offsetHeight ?? 260;
    setPos({ x: Math.min(menu.x, window.innerWidth - w - 12), y: Math.min(menu.y, window.innerHeight - h - 12) });
  }, [menu]);

  if (!menu) return null;
  const state = useBoard.getState();
  const hasElements = selection.elementIds.length > 0;
  const isConnection = selection.connectionIds.length > 0;
  const el = project.elements.find((e) => selection.elementIds.includes(e.id));

  const item = (icon: React.ReactNode, label: string, action: () => void, kbd?: string, danger?: boolean) => (
    <button className={`menu-item ${danger ? 'danger' : ''}`} onClick={() => { action(); setContextMenu(null); }}>
      {icon}
      <span>{label}</span>
      {kbd && <span className="menu-kbd">{kbd}</span>}
    </button>
  );

  return (
    <div className="context-menu" id="bfy-context" style={{ left: pos?.x ?? menu.x, top: pos?.y ?? menu.y }} onPointerDown={(e) => e.stopPropagation()}>
      {hasElements && el ? (
        <>
          <div className="menu-label">{el.name}</div>
          {item(<Film size={13} />, el.stopMotion.enabled ? 'Disable stop motion' : 'Enable stop motion', () => {
            const { STOP_MOTION_PRESETS } = defaults;
            state.updateElement(el.id, { stopMotion: { ...el.stopMotion, ...(el.stopMotion.enabled ? {} : STOP_MOTION_PRESETS.handmade), enabled: !el.stopMotion.enabled, preset: el.stopMotion.enabled ? el.stopMotion.preset : 'handmade' } });
          })}
          {item(<Sparkles size={13} />, 'Set as story start', () => state.patchPreview({ startElementId: el.id }))}
          {item(<Duplicate size={13} />, 'Duplicate', () => state.duplicateSelection(), '⌘D')}
          <div className="menu-sep" />
          {item(<ArrowUpToLine size={13} />, 'Bring to front', () => state.bringToFront(), '⌘]')}
          {item(<ArrowDownToLine size={13} />, 'Send to back', () => state.sendToBack(), '⌘[')}
          {item(el.locked ? <Unlock size={13} /> : <Lock size={13} />, el.locked ? 'Unlock' : 'Lock', () => state.toggleLock(), '⌘L')}
          {item(<Group size={13} />, 'Group', () => state.groupSelection(), '⌘G')}
          {item(<Ungroup size={13} />, 'Ungroup', () => state.ungroupSelection(), '⇧⌘G')}
          <div className="menu-sep" />
          {item(<Trash2 size={13} />, 'Delete', () => state.removeSelection(), '⌫', true)}
        </>
      ) : isConnection ? (
        <>
          <div className="menu-label">Connection</div>
          {item(<Spline size={13} />, 'Straighten', () => state.updateConnection(selection.connectionIds[0], { line: 'straight' }))}
          {item(<Spline size={13} />, 'Curve it', () => state.updateConnection(selection.connectionIds[0], { line: 'curve' }))}
          {item(<Palette size={13} />, 'Make it coral', () => state.updateConnection(selection.connectionIds[0], { color: '#e2552c' }))}
          {item(<Trash2 size={13} />, 'Delete', () => state.removeSelection(), '⌫', true)}
        </>
      ) : (
        <>
          <div className="menu-label">Canvas</div>
          {item(<Type size={13} />, 'Add text', () => {
            const view = state.view;
            const { createTextElement } = defaults;
            const e = createTextElement({}, {});
            e.x = (window.innerWidth / 2 - view.x) / view.zoom - e.width / 2;
            e.y = (window.innerHeight / 2 - view.y) / view.zoom - e.height / 2;
            state.addElement(e);
          }, 'T')}
          {item(<ImageIcon size={13} />, 'Add image', () => state.setModal('image-url'), 'I')}
          {item(<ShapesIcon size={13} />, 'Shapes', () => state.setModal('shape'), 'S')}
          {item(<Sticker size={13} />, 'Stickers', () => state.setModal('sticker'), 'K')}
          {item(<Palette size={13} />, 'Board texture', () => state.setModal('texture'))}
          <div className="menu-sep" />
          {item(<MousePointerClick size={13} />, 'Select all', () => state.select(project.elements.map((e) => e.id)), '⌘A')}
          {item(<Magnet size={13} />, state.view.showGrid ? 'Hide grid' : 'Show grid', () => state.setView({ showGrid: !state.view.showGrid }), 'G')}
          {item(<Film size={13} />, 'Preview story', () => state.setMode('preview'), 'P')}
          {item(<Download size={13} />, 'Export MP4', () => state.setModal('export'), '⌘E')}
          <div className="menu-sep" />
          {item(<Keyboard size={13} />, 'Shortcuts', () => state.setModal('shortcuts'), '⌘/')}
        </>
      )}
    </div>
  );
}

import * as defaults from '../lib/defaults';
import { Copy as Duplicate } from 'lucide-react';

void Copy; void ClipboardPaste; void Eraser; void ToastHost;
