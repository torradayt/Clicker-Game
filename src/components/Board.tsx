import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Image as ImageIcon, Sparkles, Shapes, MousePointerClick } from 'lucide-react';
import { useBoard, undo, redo, type AlignGuide } from '../store/boardStore';
import type { BoardElement, Point, PortId } from '../types';
import { ElementContent } from './ElementView';
import { ConnectionsLayer } from './Connections';
import { SelectionOverlay } from './SelectionOverlay';
import { stopMotionTransform } from '../lib/stopmotion';
import { buildDemoBoard } from '../demo/demoBoard';
import { createElement, createTextElement, defaultImageSettings } from '../lib/defaults';
import { screenToWorld, autoPorts, nearestPort, elementCenter } from '../lib/geom';
import { useRaf, type RafBus } from '../hooks/useRaf';
import { CanvasBackground } from './CanvasBackground';
import { attachTouchGestures } from '../lib/touch';

type Interaction =
  | { kind: 'none' }
  | { kind: 'pan'; startX: number; startY: number; viewX: number; viewY: number }
  | { kind: 'move'; startWorld: Point; origin: Map<string, { x: number; y: number }> }
  | { kind: 'resize'; handle: string; startWorld: Point; origin: Map<string, BoardElement> }
  | { kind: 'rotate'; center: Point; startAngle: number; origin: Map<string, number> }
  | { kind: 'marquee'; startScreen: Point }
  | { kind: 'connect'; fromId: string; fromPort: PortId }
  | { kind: 'dragElement'; elementId: string };

export function Board() {
  const project = useBoard((s) => s.project);
  const view = useBoard((s) => s.view);
  const tool = useBoard((s) => s.tool);
  const selection = useBoard((s) => s.selection);
  const dragConnection = useBoard((s) => s.dragConnection);
  const guides = useBoard((s) => s.guides);
  const stageRef = useRef<HTMLDivElement>(null);
  const [interaction, setInteraction] = useState<Interaction>({ kind: 'none' });
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [dropping, setDropping] = useState(false);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [hoverPort, setHoverPort] = useState<{ elementId: string; port: PortId } | null>(null);
  const interRef = useRef<Interaction>({ kind: 'none' });
  interRef.current = interaction;
  const raf = useRaf();

  const store = useBoard;
  const selectedSet = useMemo(() => new Set(selection.elementIds), [selection.elementIds]);

  const localPoint = useCallback((clientX: number, clientY: number): Point => {
    const rect = stageRef.current!.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }, []);

  const worldPoint = useCallback((clientX: number, clientY: number): Point => {
    const p = localPoint(clientX, clientY);
    return screenToWorld(p, useBoard.getState().view);
  }, [localPoint]);

  /* ---------------- wheel zoom / pan ---------------- */

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (useBoard.getState().modal) return;
      e.preventDefault();
      const state = useBoard.getState();
      if (e.ctrlKey || e.metaKey || !e.shiftKey) {
        if (e.ctrlKey || e.metaKey) {
          const p = localPoint(e.clientX, e.clientY);
          const factor = Math.exp(-e.deltaY * 0.0022);
          state.zoomTo(state.view.zoom * factor, p);
        } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || (e.shiftKey && !e.ctrlKey)) {
          state.panBy(-e.deltaX - (e.shiftKey ? e.deltaY : 0), -(e.shiftKey ? 0 : 0));
        } else {
          // trackpad two-finger pan when both axes present, otherwise zoom
          if (e.deltaMode === 0 && (Math.abs(e.deltaY) < 42 || e.deltaX !== 0)) {
            const rect = el.getBoundingClientRect();
            const overInspector = e.clientX > rect.right - 8;
            if (overInspector) return;
            state.panBy(-e.deltaX, -e.deltaY);
          } else {
            const p = localPoint(e.clientX, e.clientY);
            const factor = Math.exp(-e.deltaY * 0.0016);
            state.zoomTo(state.view.zoom * factor, p);
          }
        }
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [localPoint]);

  /* ---------------- touch: one-finger pan, two-finger pinch ---------------- */

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    return attachTouchGestures({
      stage: el,
      onPan: (dx, dy) => useBoard.getState().panBy(dx, dy),
      onPinchPan: (scale, dx, dy, cx, cy) => {
        const state = useBoard.getState();
        if (state.modal) return;
        state.pinchTo(scale, dx, dy, { x: cx, y: cy });
      },
      onGestureStart: () => {
        // a second finger landed: abort the drag/marquee the first one began
        interRef.current = { kind: 'none' };
        setInteraction({ kind: 'none' });
        (document.activeElement as HTMLElement | null)?.blur?.();
      },
    });
  }, []);

  /* ---------------- global pointer move/up ---------------- */

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const it = interRef.current;
      const state = useBoard.getState();
      if (it.kind === 'pan') {
        state.setView({ x: it.viewX + (e.clientX - it.startX), y: it.viewY + (e.clientY - it.startY) });
        return;
      }
      if (it.kind === 'move') {
        const w = worldPoint(e.clientX, e.clientY);
        let dx = w.x - it.startWorld.x;
        let dy = w.y - it.startWorld.y;
        if (state.view.snap) {
          dx = Math.round(dx / state.view.gridSize) * state.view.gridSize;
          dy = Math.round(dy / state.view.gridSize) * state.view.gridSize;
        }
        // alignment snapping for single element
        const guides: AlignGuide[] = [];
        if (state.view.guides && it.origin.size === 1) {
          const id = [...it.origin.keys()][0];
          const origin = it.origin.get(id)!;
          const el = state.project.elements.find((x) => x.id === id);
          if (el) {
            const others = state.project.elements.filter((x) => x.id !== id && !x.hidden);
            const px = origin.x + dx, py = origin.y + dy;
            const cx = px + el.width / 2, cy = py + el.height / 2;
            const threshold = 6 / state.view.zoom;
            let bestX: { delta: number; guide: AlignGuide } | null = null;
            let bestY: { delta: number; guide: AlignGuide } | null = null;
            for (const o of others) {
              const ocx = o.x + o.width / 2, ocy = o.y + o.height / 2;
              const candidatesX: [number, number, AlignGuide['kind']][] = [
                [cx, ocx, 'center'], [px, o.x, 'edge'], [px + el.width, o.x + o.width, 'edge'],
              ];
              for (const [a, b, kind] of candidatesX) {
                const d = b - a;
                if (Math.abs(d) < threshold && (!bestX || Math.abs(d) < Math.abs(bestX.delta))) {
                  bestX = { delta: d, guide: { axis: 'x', world: b, from: Math.min(py, o.y), to: Math.max(py + el.height, o.y + o.height), kind } };
                }
              }
              const candidatesY: [number, number, AlignGuide['kind']][] = [
                [cy, ocy, 'center'], [py, o.y, 'edge'], [py + el.height, o.y + o.height, 'edge'],
              ];
              for (const [a, b, kind] of candidatesY) {
                const d = b - a;
                if (Math.abs(d) < threshold && (!bestY || Math.abs(d) < Math.abs(bestY.delta))) {
                  bestY = { delta: d, guide: { axis: 'y', world: b, from: Math.min(px, o.x), to: Math.max(px + el.width, o.x + o.width), kind } };
                }
              }
            }
            if (bestX) { dx += bestX.delta; guides.push(bestX.guide); }
            if (bestY) { dy += bestY.delta; guides.push(bestY.guide); }
          }
        }
        state.setGuides(guides);
        state.updateElements([...it.origin.keys()], (el) => {
          const o = it.origin.get(el.id)!;
          return { x: o.x + dx, y: o.y + dy };
        }, `move:${[...it.origin.keys()].join(',')}`);
        return;
      }
      if (it.kind === 'resize') {
        const w = worldPoint(e.clientX, e.clientY);
        state.updateElements([...it.origin.keys()], (el) => {
          const o = it.origin.get(el.id)!;
          let { x, y, width, height } = o;
          const right = x + width, bottom = y + height;
          const h = it.handle;
          if (h.includes('e')) width = Math.max(16, w.x - x);
          if (h.includes('s')) height = Math.max(16, w.y - y);
          if (h.includes('w')) { const nx = Math.min(w.x, right - 16); width = right - nx; x = nx; }
          if (h.includes('n')) { const ny = Math.min(w.y, bottom - 16); height = bottom - ny; y = ny; }
          if (e.shiftKey) {
            const ar = o.width / Math.max(1, o.height);
            if (width / Math.max(1, height) > ar) width = height * ar; else height = width / ar;
          }
          return { x, y, width: Math.max(16, width), height: Math.max(16, height) };
        }, `resize:${[...it.origin.keys()].join(',')}`);
        return;
      }
      if (it.kind === 'rotate') {
        const el = state.project.elements.find((x) => x.id === [...it.origin.keys()][0]);
        if (!el) return;
        const center = elementCenter(el);
        const rect = stageRef.current!.getBoundingClientRect();
        const p = screenToWorld({ x: e.clientX - rect.left, y: e.clientY - rect.top }, state.view);
        let angle = (Math.atan2(p.y - center.y, p.x - center.x) * 180) / Math.PI;
        if (e.shiftKey) angle = Math.round(angle / 15) * 15;
        const base = it.origin.get(el.id) ?? 0;
        state.updateElement(el.id, { rotation: Math.round((angle - it.startAngle + base) * 10) / 10 }, `rotate:${el.id}`);
        return;
      }
      if (it.kind === 'marquee') {
        const p = localPoint(e.clientX, e.clientY);
        const x = Math.min(p.x, it.startScreen.x), y = Math.min(p.y, it.startScreen.y);
        const w = Math.abs(p.x - it.startScreen.x), h = Math.abs(p.y - it.startScreen.y);
        setMarquee({ x, y, w, h });
        const tl = screenToWorld({ x, y }, state.view);
        const br = screenToWorld({ x: x + w, y: y + h }, state.view);
        const hit = state.project.elements.filter((el) => {
          if (el.hidden || el.locked) return false;
          const cx = el.x + el.width / 2, cy = el.y + el.height / 2;
          return cx >= tl.x && cx <= br.x && cy >= tl.y && cy <= br.y;
        }).map((el) => el.id);
        state.select(hit);
        return;
      }
      if (it.kind === 'connect') {
        const w = worldPoint(e.clientX, e.clientY);
        const hoverEl = state.hitTest(w, { ignoreLocked: true });
        const hover = hoverEl && hoverEl.id !== it.fromId ? { elementId: hoverEl.id, port: nearestPort(hoverEl, w) } : null;
        setHoverPort(hover);
        state.setDragConnection({ from: { elementId: it.fromId, port: it.fromPort }, cursor: w, hover });
        return;
      }
    };
    const onUp = (e: PointerEvent) => {
      const it = interRef.current;
      const state = useBoard.getState();
      if (it.kind === 'marquee') setMarquee(null);
      if (it.kind === 'connect') {
        const w = worldPoint(e.clientX, e.clientY);
        const target = state.hitTest(w, { ignoreLocked: true });
        if (target && target.id !== it.fromId) {
          const fromEl = state.project.elements.find((x) => x.id === it.fromId);
          const port = nearestPort(target, w);
          const auto = autoPorts(fromEl!, target);
          state.connectElements(it.fromId, target.id, [it.fromPort, port]);
          void auto;
        }
        state.setDragConnection(null);
        setHoverPort(null);
        if (!target) state.setTool('select');
      }
      if (it.kind !== 'none') {
        state.setGuides([]);
        setInteraction({ kind: 'none' });
        document.body.style.cursor = '';
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [worldPoint, localPoint]);

  /* ---------------- keyboard space pan ---------------- */

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space') useBoard.getState().setSpacePan(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') useBoard.getState().setSpacePan(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  /* ---------------- pointer down on stage ---------------- */

  const startPan = (e: React.PointerEvent) => {
    const state = useBoard.getState();
    setInteraction({ kind: 'pan', startX: e.clientX, startY: e.clientY, viewX: state.view.x, viewY: state.view.y });
  };

  const onStagePointerDown = (e: React.PointerEvent) => {
    if (e.button === 1 || (e.button === 0 && (useBoard.getState().spacePan || tool === 'hand'))) {
      e.preventDefault();
      startPan(e);
      return;
    }
    if (e.button !== 0) return;
    // On touch, a finger dragged on empty canvas pans the board — marquee
    // selection is a mouse idiom and competes with natural scrolling.
    if (e.pointerType === 'touch' && (tool === 'select' || tool === 'eraser') && !(e.target as HTMLElement).closest('.el')) {
      startPan(e);
      return;
    }
    const target = e.target as HTMLElement;
    if (target.closest('.el') || target.closest('.conn-hit') || target.closest('.sel-handle') || target.closest('.port')) return;
    const state = useBoard.getState();
    if (state.tool === 'text' || state.tool === 'heading') {
      const w = worldPoint(e.clientX, e.clientY);
      createTextAt(w, state.tool === 'heading');
      return;
    }
    if (state.tool === 'shape') {
      const w = worldPoint(e.clientX, e.clientY);
      state.setModal('shape');
      state.setContextMenu(null);
      void w;
      return;
    }
    if (state.tool === 'sticker') {
      state.setModal('sticker');
      return;
    }
    if (state.tool === 'image') {
      state.setModal('image-url');
      return;
    }
    if (state.tool === 'stamp') {
      state.setModal('sticker');
      return;
    }
    state.clearSelection();
    state.setContextMenu(null);
    setEditingTextId(null);
    const p = localPoint(e.clientX, e.clientY);
    setInteraction({ kind: 'marquee', startScreen: p });
  };

  const createTextAt = (w: Point, heading: boolean) => {
    const state = useBoard.getState();
    const el = buildTextElement(w.x, w.y, heading);
    state.addElement(el);
    state.setTool('select');
    requestAnimationFrame(() => setEditingTextId(el.id));
  };

  /* When editing starts on a phone, pull the text into the top half of the
     viewport so the on-screen keyboard cannot cover it. Runs after mount. */
  useEffect(() => {
    if (!editingTextId) return;
    const compact = window.innerWidth <= 820 || window.matchMedia('(pointer: coarse)').matches;
    if (!compact) return;
    const el = useBoard.getState().project.elements.find((x) => x.id === editingTextId);
    if (!el) return;
    const fontPx = el.type === 'text' ? el.text?.fontSize ?? 34 : 34;
    const t = window.setTimeout(() => {
      revealWorldPoint(el.x + Math.min(el.width / 2, 160), el.y + Math.min(el.height / 2, 60), 0.42, fontPx);
    }, 90);
    return () => window.clearTimeout(t);
  }, [editingTextId]);

  /* ---------------- element pointer down ---------------- */

  const onElementPointerDown = (e: React.PointerEvent, el: BoardElement) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const state = useBoard.getState();
    if (e.pointerType === 'touch') {
      touchTap(el);
      clearLongPress();
      longPressRef.current = {
        timer: window.setTimeout(() => {
          longPressRef.current = null;
          const s2 = useBoard.getState();
          if (!s2.selection.elementIds.includes(el.id)) s2.select([el.id]);
          s2.setContextMenu({ x: e.clientX, y: e.clientY, kind: 'element' });
        }, 520),
        x: e.clientX,
        y: e.clientY,
      };
    }
    if (state.spacePan || tool === 'hand') { startPan(e); return; }

    if (state.tool === 'connect') {
      const w = worldPoint(e.clientX, e.clientY);
      const port = nearestPort(el, w);
      beginConnect(el.id, port, e);
      return;
    }
    if (state.tool === 'eraser') {
      state.select([el.id]);
      state.removeSelection();
      return;
    }

    if (el.locked) {
      state.select([el.id]);
      return;
    }

    // Touch has no modifier keys: the selection bar exposes an explicit
    // "add to selection" toggle that mirrors shift-click.
    const addToSelection = e.shiftKey || e.metaKey || e.ctrlKey || (e.pointerType === 'touch' && state.additiveSelect);
    if (addToSelection) {
      // The tap fired touchTap() above, which can already have toggled this
      // element — always decide from the live selection, never the snapshot.
      const live = useBoard.getState();
      const liveSel = live.selection;
      const wasSelected = liveSel.elementIds.includes(el.id);
      if (wasSelected && (selectedSet.has(el.id) || e.pointerType === 'touch')) {
        live.select(liveSel.elementIds.filter((id) => id !== el.id));
        return;
      }
      live.select([...liveSel.elementIds, el.id]);
    } else if (!selectedSet.has(el.id)) {
      state.select([el.id]);
    } else if (state.selection.elementIds.length > 1) {
      state.select([el.id]);
    }

    const ids = addToSelection ? [...selection.elementIds, el.id] : (selectedSet.has(el.id) && state.selection.elementIds.length > 1 ? state.selection.elementIds : [el.id]);
    const origin = new Map<string, { x: number; y: number }>();
    state.project.elements.filter((x) => ids.includes(x.id)).forEach((x) => origin.set(x.id, { x: x.x, y: x.y }));
    setInteraction({ kind: 'move', startWorld: worldPoint(e.clientX, e.clientY), origin });
    setEditingTextId(null);
  };

  const beginConnect = (fromId: string, port: PortId, e: React.PointerEvent) => {
    e.stopPropagation();
    const w = worldPoint(e.clientX, e.clientY);
    setInteraction({ kind: 'connect', fromId, fromPort: port });
    useBoard.getState().setDragConnection({ from: { elementId: fromId, port }, cursor: w, hover: null });
  };

  const onPortPointerDown = (e: React.PointerEvent, el: BoardElement, port: PortId) => {
    if (e.button !== 0) return;
    beginConnect(el.id, port, e);
  };

  /* ---------------- touch: long-press for the context menu ---------------- */

  const longPressRef = useRef<{ timer: number; x: number; y: number } | null>(null);
  const clearLongPress = () => {
    if (longPressRef.current) {
      window.clearTimeout(longPressRef.current.timer);
      longPressRef.current = null;
    }
  };
  useEffect(() => {
    const cancel = () => clearLongPress();
    window.addEventListener('pointerup', cancel);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('pointermove', (e) => {
      const lp = longPressRef.current;
      if (!lp) return;
      // a drag means the finger is moving the board, not summoning a menu
      if (Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 12) clearLongPress();
    });
    return () => {
      window.removeEventListener('pointerup', cancel);
      window.removeEventListener('pointercancel', cancel);
    };
  }, []);

  /* ---------------- touch: double-tap to edit text ---------------- */

  const lastTapRef = useRef<{ id: string; at: number } | null>(null);
  const touchTap = (el: BoardElement) => {
    // only text needs an explicit edit gesture; everything else is direct
    if (el.type !== 'text' || useBoard.getState().tool !== 'select') return;
    const now = performance.now();
    const prev = lastTapRef.current;
    if (prev && prev.id === el.id && now - prev.at < 340) {
      lastTapRef.current = null;
      useBoard.getState().select([el.id]);
      setEditingTextId(el.id);
      return;
    }
    lastTapRef.current = { id: el.id, at: now };
  };

  /** Bring a world point into the comfortable top half of the viewport, with
      an optional minimum zoom. Used when a phone keyboard covers the board.
      `readableFont` raises the zoom until the text is legible on screen —
      the world transform would otherwise shrink a 34px font to ~6px. */
  const revealWorldPoint = (wx: number, wy: number, minZoom = 0.42, readableFont?: number) => {
    const state = useBoard.getState();
    const vw = window.innerWidth, vh = window.innerHeight;
    const forReading = readableFont ? 17 / Math.max(8, readableFont) : 0;
    const zoom = Math.min(1.1, Math.max(state.view.zoom, minZoom, forReading));
    // aim for the point to sit at 32% of the (shrunk) viewport height
    const targetX = vw / 2;
    const targetY = Math.round(vh * 0.32);
    state.setView({ zoom, x: targetX - wx * zoom, y: targetY - wy * zoom });
  };

  const onElementDoubleClick = (e: React.PointerEvent | React.MouseEvent, el: BoardElement) => {
    e.stopPropagation();
    if (el.type === 'text') {
      useBoard.getState().select([el.id]);
      setEditingTextId(el.id);
    }
  };

  /* ---------------- render ---------------- */

  const commitText = (id: string, text: string) => {
    const state = useBoard.getState();
    state.updateElement(id, { text: { ...state.project.elements.find((x) => x.id === id)!.text!, content: text } });
    setEditingTextId(null);
  };

  const viewTransform = `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`;

  return (
    <div
      ref={stageRef}
      className={`stage tool-${tool} ${useBoard.getState().spacePan ? 'space-pan' : ''}`}
      onPointerDown={onStagePointerDown}
      onContextMenu={(e) => {
        e.preventDefault();
        const state = useBoard.getState();
        const target = (e.target as HTMLElement).closest('.el');
        if (target) {
          const id = (target as HTMLElement).dataset.elId;
          if (id && !state.selection.elementIds.includes(id)) state.select([id]);
          state.setContextMenu({ x: e.clientX, y: e.clientY, kind: 'element' });
        } else {
          state.setContextMenu({ x: e.clientX, y: e.clientY, kind: 'canvas' });
        }
      }}
      onDragOver={(e) => { e.preventDefault(); setDropping(true); }}
      onDragLeave={() => setDropping(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDropping(false);
        const files = e.dataTransfer.files;
        if (files?.length) {
          const w = worldPoint(e.clientX, e.clientY);
          import('../lib/images').then(async ({ importFiles }) => {
            const imported = await importFiles(files);
            const state = useBoard.getState();
            imported.forEach((img, i) => {
              state.addElement(buildImageElement(img.src, img.width, img.height, w.x + i * 24, w.y + i * 24));
            });
            if (imported.length) state.pushToast(`Added ${imported.length} image${imported.length > 1 ? 's' : ''}`, 'success');
          });
        }
      }}
    >
      <CanvasBackground />
      {view.showGrid && <div className="grid-layer on" style={gridStyle(view)} />}

      <div className="board-layers">
        <div className="world" style={{ transform: viewTransform }}>
          <ConnectionsLayer layer="back" />

          {project.elements.map((el) => {
            if (el.hidden) return null;
            return (
              <div
                key={el.id}
                className={`el ${selectedSet.has(el.id) ? 'selected' : ''} ${el.locked ? 'locked' : ''} ${el.stopMotion?.enabled ? 'sm-animated' : ''} hoverable`}
                data-el-id={el.id}
                style={{
                  width: el.width,
                  height: el.height,
                  transform: `translate3d(${el.x}px, ${el.y}px, 0) rotate(${el.rotation}deg)`,
                  zIndex: selectedSet.has(el.id) ? 900 : undefined,
                }}
                onPointerDown={(e) => onElementPointerDown(e, el)}
                onDoubleClick={(e) => onElementDoubleClick(e, el)}
                onPointerEnter={() => setHoverId(el.id)}
                onPointerLeave={() => setHoverId((h) => (h === el.id ? null : h))}
              >
                <StopMotionWrap el={el} raf={raf}>
                  <div
                    className="el-inner"
                    style={{
                      opacity: el.opacity,
                      filter: el.shadow?.enabled ? `drop-shadow(${el.shadow.x * 0.4}px ${el.shadow.y * 0.4}px ${el.shadow.blur * 0.5}px ${el.shadow.color})` : undefined,
                    }}
                  >
                    <ElementContent
                      el={el}
                      selected={selectedSet.has(el.id)}
                      editing={editingTextId === el.id}
                      onEditCommit={(text) => commitText(el.id, text)}
                      onEditCancel={() => setEditingTextId(null)}
                    />
                  </div>
                  {(hoverId === el.id || selectedSet.has(el.id)) && !el.locked && (
                    <Ports el={el} onPortDown={onPortPointerDown} hoverPort={hoverPort} />
                  )}
                </StopMotionWrap>
                {project.preview.startElementId === el.id && tool === 'connect' && (
                  <span className="start-badge"><Sparkles size={10} /> start</span>
                )}
              </div>
            );
          })}

          <ConnectionsLayer layer="front" />

          <SelectionOverlay
            interaction={interaction as any}
            setInteraction={setInteraction as any}
            selectedElementIds={selection.elementIds}
        onStartResize={(handle, e) => {
          const state = useBoard.getState();
          const origin = new Map<string, BoardElement>();
          state.project.elements.filter((x) => selection.elementIds.includes(x.id)).forEach((x) => origin.set(x.id, { ...x }));
          setInteraction({ kind: 'resize', handle, startWorld: worldPoint(e.clientX, e.clientY), origin });
        }}
            onStartRotate={(e) => {
              const state = useBoard.getState();
              const els = state.project.elements.filter((x) => selection.elementIds.includes(x.id));
              if (!els.length) return;
              const center = elementCenter(els[0]);
              const rect = stageRef.current!.getBoundingClientRect();
              const p = screenToWorld({ x: e.clientX - rect.left, y: e.clientY - rect.top }, state.view);
              const startAngle = (Math.atan2(p.y - center.y, p.x - center.x) * 180) / Math.PI;
              const origin = new Map<string, number>();
              els.forEach((x) => origin.set(x.id, x.rotation));
              setInteraction({ kind: 'rotate', center, startAngle, origin });
            }}
          />

          {guides.map((g, i) => (
            <div
              key={i}
              className={`guide-line ${g.axis === 'x' ? 'x' : 'y'}`}
              style={g.axis === 'x'
                ? { left: g.world, top: g.from - 40, height: (g.to - g.from) + 80 }
                : { top: g.world, left: g.from - 40, width: (g.to - g.from) + 80 }}
            />
          ))}
          {dragConnection && <ConnectPreview />}
        </div>
      </div>

      {marquee && <div className="marquee" style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }} />}
      {dropping && (
        <div className="drop-overlay">
          <div className="drop-card">
            <ImageIcon size={28} style={{ color: 'var(--coral)', marginBottom: 8 }} />
            <h3>Drop it on the board</h3>
            <p>Images are added as cutout-ready collage pieces</p>
          </div>
        </div>
      )}
      {project.elements.length === 0 && (
        <div className="empty-board">
          <div className="eyebrow">Boardify · a blank sheet</div>
          <h1>Start with a <em>story.</em></h1>
          <p>Drop images, write something, connect the pieces — then play it back as a film.</p>
          <div className="empty-actions">
            <button className="btn coral lg" onClick={() => loadDemo()}>
              <Sparkles size={15} /> Open the demo board
            </button>
            <button className="btn outline lg" onClick={() => useBoard.getState().setModal('image-url')}>
              <Plus size={15} /> Add image
            </button>
          </div>
          <div className="empty-hint">
            <span><MousePointerClick size={12} /> Double-click the canvas for text</span>
            <span><Shapes size={12} /> Drag from a port to connect</span>
            <span><span className="kbd">⌘</span> + scroll to zoom</span>
          </div>
        </div>
      )}
      <Rulers />
    </div>
  );
}

/* ---------------- helpers ---------------- */

function loadDemo() {
  const state = useBoard.getState();
  state.setProject(buildDemoBoard());
  state.pushToast('Demo board loaded', 'success');
  state.setOnboardingStep(-1);
  setTimeout(() => {
    useBoard.getState().setView({ x: 0, y: 0, zoom: 0.72 });
  }, 50);
}

export function buildTextElement(x: number, y: number, heading: boolean): BoardElement {
  const el = createTextElement(
    heading
      ? { content: 'A new chapter', fontSize: 92, fontFamily: 'Instrument Serif', lineHeight: 0.98 }
      : { content: 'Write something…', fontSize: 34, fontFamily: 'Manrope', fontWeight: 500, lineHeight: 1.25 },
    { width: heading ? 560 : 360, height: heading ? 120 : 66 },
  );
  el.x = x - el.width / 2;
  el.y = y - el.height / 2;
  el.name = heading ? 'Heading' : 'Text';
  return el;
}

function gridStyle(view: ReturnType<typeof useBoard.getState>['view']): React.CSSProperties {
  const size = view.gridSize * view.zoom;
  return {
    backgroundImage: `linear-gradient(rgba(33,30,24,${view.zoom > 1.4 ? 0.1 : 0.07}) 1px, transparent 1px), linear-gradient(90deg, rgba(33,30,24,${view.zoom > 1.4 ? 0.1 : 0.07}) 1px, transparent 1px)`,
    backgroundSize: `${size}px ${size}px`,
    backgroundPosition: `${view.x}px ${view.y}px`,
    opacity: size < 6 ? 0 : 1,
  };
}

/* ---------------- stop-motion wrapper ---------------- */

function StopMotionWrap({ el, raf, children }: { el: BoardElement; raf: RafBus; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const sm = el.stopMotion;
  useEffect(() => {
    if (!sm?.enabled) {
      if (ref.current) ref.current.style.transform = '';
      return;
    }
    let lastFrame = -1;
    const t0 = performance.now();
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      const tr = stopMotionTransform(sm, t, Math.max(el.width, el.height, 120));
      if (ref.current && tr) {
        const frame = Math.floor(t * sm.fps);
        if (frame !== lastFrame) {
          lastFrame = frame;
          ref.current.style.transform = `translate(${tr.x}px, ${tr.y}px) rotate(${tr.rotation}deg) scale(${tr.scale})`;
        }
      }
    };
    const unsubscribe = raf.subscribe(loop);
    return () => { unsubscribe(); if (ref.current) ref.current.style.transform = ''; };
  }, [sm?.enabled, sm?.fps, sm?.intensity, sm?.seed, el.width, el.height, raf, sm]);
  return <div ref={ref} style={{ position: 'absolute', inset: 0, transformOrigin: 'center' }}>{children}</div>;
}

/* ---------------- ports ---------------- */

function Ports({ el, onPortDown, hoverPort }: {
  el: BoardElement; onPortDown: (e: React.PointerEvent, el: BoardElement, port: PortId) => void;
  hoverPort: { elementId: string; port: PortId } | null;
}) {
  const ports: { id: PortId; x: number; y: number }[] = [
    { id: 'top', x: el.width / 2, y: 0 },
    { id: 'right', x: el.width, y: el.height / 2 },
    { id: 'bottom', x: el.width / 2, y: el.height },
    { id: 'left', x: 0, y: el.height / 2 },
  ];
  return (
    <>
      {ports.map((p) => {
        const isHoverTarget = hoverPort?.elementId === el.id && hoverPort.port === p.id;
        return (
          <div key={p.id} className="port" style={{ left: p.x, top: p.y }} onPointerDown={(e) => onPortDown(e, el, p.id)} data-tip={`Connect · ${p.id}`}>
            {isHoverTarget && <span className="port-halo" style={{ left: 6.5, top: 6.5 }} />}
          </div>
        );
      })}
    </>
  );
}

function ConnectPreview() {
  const drag = useBoard((s) => s.dragConnection)!;
  const project = useBoard((s) => s.project);
  const fromEl = project.elements.find((e) => e.id === drag.from.elementId);
  const pts = fromEl ? portWorld(fromEl, drag.from.port) : { x: 0, y: 0 };
  const to = drag.hover ? (() => {
    const el = project.elements.find((e) => e.id === drag.hover!.elementId);
    return el ? portWorld(el, drag.hover!.port) : drag.cursor;
  })() : drag.cursor;
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 950, overflow: 'visible' }}>
      <g transform={`translate(${useBoard.getState().view.x}, ${useBoard.getState().view.y}) scale(${useBoard.getState().view.zoom})`}>
        <line x1={pts.x} y1={pts.y} x2={to.x} y2={to.y} stroke="var(--coral)" strokeWidth={2.5 / useBoard.getState().view.zoom} strokeDasharray={`${6 / useBoard.getState().view.zoom} ${5 / useBoard.getState().view.zoom}`} className="conn-temp" />
        <circle cx={to.x} cy={to.y} r={5 / useBoard.getState().view.zoom} fill="var(--coral)" />
      </g>
    </svg>
  );
}

function portWorld(el: BoardElement, port: PortId): Point {
  const cx = el.x + el.width / 2, cy = el.y + el.height / 2;
  const base = port === 'top' ? { x: cx, y: el.y } : port === 'bottom' ? { x: cx, y: el.y + el.height } : port === 'left' ? { x: el.x, y: cy } : { x: el.x + el.width, y: cy };
  const rad = (el.rotation * Math.PI) / 180;
  const dx = base.x - cx, dy = base.y - cy;
  return { x: cx + dx * Math.cos(rad) - dy * Math.sin(rad), y: cy + dx * Math.sin(rad) + dy * Math.cos(rad) };
}

/* ---------------- rulers ---------------- */

function Rulers() {
  const view = useBoard((s) => s.view);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth || 1200;
    c.width = w * dpr; c.height = 18 * dpr;
    const ctx = c.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, 18);
    ctx.fillStyle = 'rgba(140,131,115,0.9)';
    ctx.font = '8px "Space Mono", monospace';
    const step = view.zoom < 0.4 ? 400 : view.zoom < 0.8 ? 200 : view.zoom < 1.6 ? 100 : 50;
    const startWorld = Math.floor(-view.x / view.zoom / step) * step;
    const endWorld = startWorld + (w / view.zoom) + step;
    ctx.strokeStyle = 'rgba(140,131,115,0.35)';
    for (let wx = startWorld; wx < endWorld; wx += step) {
      const sx = wx * view.zoom + view.x;
      ctx.beginPath(); ctx.moveTo(sx, 12); ctx.lineTo(sx, 18); ctx.stroke();
      ctx.fillText(String(wx), sx + 3, 9);
    }
  }, [view.x, view.zoom]);
  if (!view.rulers) return null;
  return <div className="ruler h" style={{ top: 76 }}><canvas ref={canvasRef} style={{ width: '100%', height: 18 }} /></div>;
}

/* ---------------- element builders used by drop/click ---------------- */

export function buildImageElement(src: string, w: number, h: number, x: number, y: number): BoardElement {
  const scale = Math.min(360 / Math.max(w, 1), 300 / Math.max(h, 1), 1.4);
  return createElement('image', {
    name: 'Collage',
    x: x - (w * scale) / 2, y: y - (h * scale) / 2,
    width: Math.max(40, w * scale), height: Math.max(40, h * scale),
    image: defaultImageSettings(src, w, h),
  });
}

void ImageIcon;
