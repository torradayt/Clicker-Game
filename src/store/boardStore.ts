/* ============================================================
   Boardify store — single source of truth for the board,
   selection, viewport, history and playback.
   ============================================================ */

import { create } from 'zustand';
import type {
  BackgroundSettings, BoardElement, BoardProject, Connection, ExportSettings, Point,
  PreviewSettings, SelectionState, Tool, ViewState,
} from '../types';
import {
  autoPorts, boundsOfElements, cameraFit, clamp, elementCenter, nearestPort, rectsIntersect, pointInElement,
} from '../lib/geom';
import { createDefaultProject, defaultConnection } from '../lib/defaults';
import { uid } from '../lib/rng';

export type ModalKind =
  | null | 'export' | 'shortcuts' | 'projects' | 'onboarding' | 'texture'
  | 'sticker' | 'shape' | 'newText' | 'previewSetup' | 'image-url' | 'confirmDelete' | 'cinema';

export interface DragConnection {
  from: { elementId: string; port: 'top' | 'right' | 'bottom' | 'left' };
  cursor: Point;                 // world coords
  hover: { elementId: string; port: 'top' | 'right' | 'bottom' | 'left' } | null;
}

export interface AlignGuide { axis: 'x' | 'y'; world: number; from: number; to: number; kind: 'center' | 'edge' | 'equal' }

interface BoardState {
  project: BoardProject;
  selection: SelectionState;
  tool: Tool;
  /** touch multi-select: taps add to the selection instead of replacing it */
  additiveSelect: boolean;
  view: ViewState;
  saveStatus: 'saved' | 'saving' | 'dirty';
  dirty: boolean;
  modal: ModalKind;
  canvasMode: 'editor' | 'preview';
  previewPlaying: boolean;
  previewTime: number;
  previewStart: number;
  dragConnection: DragConnection | null;
  guides: AlignGuide[];
  hoverElementId: string | null;
  layersOpen: boolean;
  contextMenu: { x: number; y: number; kind: 'canvas' | 'element' | 'connection'; id?: string } | null;
  toasts: { id: string; message: string; tone: 'default' | 'success' | 'warn' }[];
  propertiesTab: string | null;
  onboardingStep: number;
  spacePan: boolean;
  focusRenameId: string | null;

  /* actions */
  setTool: (t: Tool) => void;
  setView: (patch: Partial<ViewState>) => void;
  panBy: (dx: number, dy: number) => void;
  zoomTo: (zoom: number, anchor?: Point) => void;
  /** atomic pinch: zoom by `scale` around a point while also translating by (dx,dy) */
  pinchTo: (scale: number, dx: number, dy: number, anchor: Point) => void;
  setModal: (m: ModalKind) => void;
  setMode: (m: 'editor' | 'preview') => void;
  setPlaying: (p: boolean) => void;
  setPreviewTime: (t: number) => void;
  setPreviewStartAt: (t: number) => void;
  select: (elementIds: string[], connectionIds?: string[]) => void;
  setAdditiveSelect: (on: boolean) => void;
  toggleSelect: (id: string, type: 'element' | 'connection') => void;
  clearSelection: () => void;
  setProject: (p: BoardProject) => void;
  /** frame the whole composition in the visible stage area */
  frameBoard: (opts?: { insetLeft?: number; insetRight?: number; insetTop?: number; insetBottom?: number }) => void;
  patchProject: (patch: Partial<BoardProject>) => void;
  renameProject: (name: string) => void;
  addElement: (el: BoardElement) => void;
  updateElement: (id: string, patch: Partial<BoardElement>, coalesce?: string) => void;
  updateElements: (ids: string[], patch: (el: BoardElement) => Partial<BoardElement>, coalesce?: string) => void;
  removeSelection: () => void;
  duplicateSelection: () => void;
  groupSelection: () => void;
  ungroupSelection: () => void;
  bringToFront: () => void;
  sendToBack: () => void;
  moveLayer: (id: string, dir: 'up' | 'down') => void;
  toggleLock: (ids?: string[]) => void;
  toggleHidden: (ids?: string[]) => void;
  addConnection: (c: Connection) => void;
  updateConnection: (id: string, patch: Partial<Connection>, coalesce?: string) => void;
  connectElements: (a: string, b: string, ports?: [any, any]) => void;
  setDragConnection: (d: DragConnection | null) => void;
  setGuides: (g: AlignGuide[]) => void;
  setHover: (id: string | null) => void;
  setBackground: (b: BackgroundSettings) => void;
  patchPreview: (p: Partial<PreviewSettings>) => void;
  patchExport: (e: Partial<ExportSettings>) => void;
  setSaveStatus: (s: 'saved' | 'saving' | 'dirty') => void;
  pushToast: (message: string, tone?: 'default' | 'success' | 'warn') => void;
  dismissToast: (id: string) => void;
  setLayersOpen: (open: boolean) => void;
  setContextMenu: (m: BoardState['contextMenu']) => void;
  setPropertiesTab: (t: string | null) => void;
  setOnboardingStep: (s: number) => void;
  setSpacePan: (v: boolean) => void;
  setFocusRename: (id: string | null) => void;
  hitTest: (world: Point, opts?: { ignoreLocked?: boolean }) => BoardElement | null;
  elementsInRect: (rect: { x: number; y: number; width: number; height: number }) => BoardElement[];
  selectedElements: () => BoardElement[];
  selectedConnections: () => Connection[];
  undoStack: string[];
  redoStack: string[];
}

const HISTORY_LIMIT = 60;

function snapshot(p: BoardProject): string {
  return JSON.stringify({ elements: p.elements, connections: p.connections, background: p.background, preview: p.preview, export: p.export, name: p.name, subtitle: p.subtitle });
}

export const useBoard = create<BoardState>((set, get) => {
  const initial = createDefaultProject();

  let lastCoalesce: { key: string; at: number } | null = null;

  const mutateProject = (fn: (p: BoardProject) => BoardProject, opts: { history?: boolean; selection?: SelectionState; coalesce?: string } = {}) => {
    const state = get();
    const next = fn(state.project);
    const nextWithTime = { ...next, updatedAt: Date.now() };
    const after = snapshot(nextWithTime);
    const before = snapshot(state.project);
    if (after === before) return;
    const now = Date.now();
    const coalesced = opts.coalesce && lastCoalesce && lastCoalesce.key === opts.coalesce && now - lastCoalesce.at < 750;
    const useHistory = opts.history !== false;
    let undoStack = state.undoStack;
    let redoStack = state.redoStack;
    if (useHistory) {
      if (!coalesced) {
        undoStack = [...state.undoStack, before].slice(-HISTORY_LIMIT);
        redoStack = [];
      }
      if (opts.coalesce) lastCoalesce = { key: opts.coalesce, at: now };
      else lastCoalesce = null;
    }
    set({
      project: nextWithTime,
      dirty: true,
      saveStatus: 'dirty',
      undoStack,
      redoStack,
      ...(opts.selection ? { selection: opts.selection } : {}),
    });
  };

  return {
    project: initial,
    selection: { elementIds: [], connectionIds: [] },
    tool: 'select',
    view: { x: 0, y: 0, zoom: 0.72, rotation: 0, showGrid: false, gridSize: 24, snap: false, guides: true, rulers: true },
    saveStatus: 'saved',
    dirty: false,
    modal: null,
    canvasMode: 'editor',
    previewPlaying: false,
    previewTime: 0,
    previewStart: 0,
    dragConnection: null,
    guides: [],
    hoverElementId: null,
    layersOpen: true,
    contextMenu: null,
    toasts: [],
    propertiesTab: null,
    onboardingStep: -1,
    spacePan: false,
    additiveSelect: false,
    focusRenameId: null,
    undoStack: [],
    redoStack: [],

    setAdditiveSelect: (on) => set({ additiveSelect: on }),
    setTool: (t) => set({ tool: t, contextMenu: null }),
    setView: (patch) => set((s) => ({ view: { ...s.view, ...patch } })),
    panBy: (dx, dy) => set((s) => ({ view: { ...s.view, x: s.view.x + dx, y: s.view.y + dy } })),
    zoomTo: (zoom, anchor) => set((s) => {
      const z = clamp(zoom, 0.05, 6);
      const a = anchor ?? { x: (typeof window !== 'undefined' ? window.innerWidth : 1200) / 2, y: (typeof window !== 'undefined' ? window.innerHeight : 800) / 2 };
      const wx = (a.x - s.view.x) / s.view.zoom;
      const wy = (a.y - s.view.y) / s.view.zoom;
      return { view: { ...s.view, zoom: z, x: a.x - wx * z, y: a.y - wy * z } };
    }),
    pinchTo: (scale, dx, dy, anchor) => set((s) => {
      const z = clamp(s.view.zoom * scale, 0.05, 6);
      const wx = (anchor.x - s.view.x) / s.view.zoom;
      const wy = (anchor.y - s.view.y) / s.view.zoom;
      return { view: { ...s.view, zoom: z, x: anchor.x - wx * z + dx, y: anchor.y - wy * z + dy } };
    }),
    setModal: (m) => set({ modal: m, contextMenu: null }),
    setMode: (m) => set((s) => ({ canvasMode: m, previewPlaying: m === 'preview', previewTime: 0, contextMenu: null, selection: m === 'preview' ? { elementIds: [], connectionIds: [] } : s.selection, tool: m === 'preview' ? 'select' : s.tool })),
    setPlaying: (p) => set({ previewPlaying: p }),
    setPreviewTime: (t) => set({ previewTime: t }),
    setPreviewStartAt: (t) => set({ previewStart: t }),
    select: (elementIds, connectionIds = []) => set({ selection: { elementIds, connectionIds } }),
    toggleSelect: (id, type) => set((s) => {
      if (type === 'element') {
        const has = s.selection.elementIds.includes(id);
        return { selection: { elementIds: has ? s.selection.elementIds.filter((x) => x !== id) : [...s.selection.elementIds, id], connectionIds: [] } };
      }
      const has = s.selection.connectionIds.includes(id);
      return { selection: { elementIds: [], connectionIds: has ? s.selection.connectionIds.filter((x) => x !== id) : [...s.selection.connectionIds, id] } };
    }),
    clearSelection: () => set({ selection: { elementIds: [], connectionIds: [] } }),
    setProject: (p) => {
      set({
        project: p, selection: { elementIds: [], connectionIds: [] }, undoStack: [], redoStack: [],
        dirty: false, saveStatus: 'saved', previewTime: 0, previewPlaying: false,
        contextMenu: null, tool: 'select', modal: null, dragConnection: null,
      });
      // always re-frame: a saved board must never open off-screen
      get().frameBoard();
    },
    frameBoard: (opts) => {
      const els = get().project.elements.filter((e) => !e.hidden);
      const bounds = boundsOfElements(els);
      if (!bounds) return;
      const vw = typeof window === 'undefined' ? 1440 : window.innerWidth;
      const vh = typeof window === 'undefined' ? 900 : window.innerHeight;
      // compact screens have no side panels: the usable area is nearly the whole stage
      const compact = vw <= 820 || (vh <= 520 && vw <= vh * 2.3 && vw < 1000);
      const left = (compact ? 14 : 132) + (opts?.insetLeft ?? 0);
      const right = (compact ? 14 : 356) + (opts?.insetRight ?? 0);
      const top = (compact ? 74 : 96) + (opts?.insetTop ?? 0);
      const bottom = (compact ? 108 : 96) + (opts?.insetBottom ?? 0);
      const w = Math.max(220, vw - left - right);
      const h = Math.max(200, vh - top - bottom);
      const cam = cameraFit(bounds, { width: w, height: h }, 0.08, 1.15);
      const cx = bounds.x + bounds.width / 2;
      const cy = bounds.y + bounds.height / 2;
      // place the composition centre at the centre of the usable stage
      const sx = left + w / 2;
      const sy = top + h / 2;
      set({ view: { ...get().view, x: sx - cx * cam.zoom, y: sy - cy * cam.zoom, zoom: cam.zoom } });
    },
    patchProject: (patch) => mutateProject((p) => ({ ...p, ...patch })),
    renameProject: (name) => mutateProject((p) => ({ ...p, name }), { history: false }),
    addElement: (el) => mutateProject(
      (p) => ({ ...p, elements: [...p.elements, el] }),
      { selection: { elementIds: [el.id], connectionIds: [] } },
    ),
    updateElement: (id, patch, coalesce) => mutateProject((p) => ({
      ...p,
      elements: p.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }), { coalesce }),
    updateElements: (ids, patch, coalesce) => mutateProject((p) => {
      const idSet = new Set(ids);
      return { ...p, elements: p.elements.map((e) => (idSet.has(e.id) ? { ...e, ...patch(e) } : e)) };
    }, { coalesce }),
    removeSelection: () => {
      const { selection } = get();
      if (!selection.elementIds.length && !selection.connectionIds.length) return;
      const elIds = new Set(selection.elementIds);
      const cnIds = new Set(selection.connectionIds);
      mutateProject((p) => ({
        ...p,
        elements: p.elements.filter((e) => !elIds.has(e.id)),
        connections: p.connections.filter((c) => !cnIds.has(c.id) && !elIds.has(c.from.elementId) && !elIds.has(c.to.elementId)),
      }), { selection: { elementIds: [], connectionIds: [] } });
      get().pushToast('Deleted', 'default');
    },
    duplicateSelection: () => {
      const { selection, project } = get();
      const els = project.elements.filter((e) => selection.elementIds.includes(e.id));
      if (!els.length) return;
      const groupMap = new Map<string, string>();
      const copies = els.map((e) => {
        let gid = null;
        if (e.groupId) {
          if (!groupMap.has(e.groupId)) groupMap.set(e.groupId, uid('grp'));
          gid = groupMap.get(e.groupId)!;
        }
        return { ...structuredClone(e), id: uid(e.type.slice(0, 3)), x: e.x + 28, y: e.y + 28, groupId: gid };
      });
      mutateProject(
        (p) => ({ ...p, elements: [...p.elements, ...copies] }),
        { selection: { elementIds: copies.map((c) => c.id), connectionIds: [] } },
      );
      get().pushToast(`Duplicated ${copies.length} item${copies.length > 1 ? 's' : ''}`, 'success');
    },
    groupSelection: () => {
      const { selection } = get();
      if (selection.elementIds.length < 2) return;
      const gid = uid('grp');
      mutateProject((p) => ({
        ...p,
        elements: p.elements.map((e) => (selection.elementIds.includes(e.id) ? { ...e, groupId: gid } : e)),
      }));
      get().pushToast('Grouped', 'success');
    },
    ungroupSelection: () => {
      const { selection } = get();
      mutateProject((p) => ({
        ...p,
        elements: p.elements.map((e) => (selection.elementIds.includes(e.id) ? { ...e, groupId: null } : e)),
      }));
      get().pushToast('Ungrouped');
    },
    bringToFront: () => {
      const { selection } = get();
      mutateProject((p) => {
        const picked = p.elements.filter((e) => selection.elementIds.includes(e.id));
        const rest = p.elements.filter((e) => !selection.elementIds.includes(e.id));
        return { ...p, elements: [...rest, ...picked] };
      });
    },
    sendToBack: () => {
      const { selection } = get();
      mutateProject((p) => {
        const picked = p.elements.filter((e) => selection.elementIds.includes(e.id));
        const rest = p.elements.filter((e) => !selection.elementIds.includes(e.id));
        return { ...p, elements: [...picked, ...rest] };
      });
    },
    moveLayer: (id, dir) => mutateProject((p) => {
      const idx = p.elements.findIndex((e) => e.id === id);
      if (idx < 0) return p;
      const next = [...p.elements];
      const target = dir === 'up' ? idx + 1 : idx - 1;
      if (target < 0 || target >= next.length) return p;
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...p, elements: next };
    }),
    toggleLock: (ids) => {
      const target = ids ?? get().selection.elementIds;
      if (!target.length) return;
      const allLocked = get().project.elements.filter((e) => target.includes(e.id)).every((e) => e.locked);
      mutateProject((p) => ({ ...p, elements: p.elements.map((e) => (target.includes(e.id) ? { ...e, locked: !allLocked } : e)) }));
      get().pushToast(allLocked ? 'Unlocked' : 'Locked');
    },
    toggleHidden: (ids) => {
      const target = ids ?? get().selection.elementIds;
      if (!target.length) return;
      const allHidden = get().project.elements.filter((e) => target.includes(e.id)).every((e) => e.hidden);
      mutateProject((p) => ({ ...p, elements: p.elements.map((e) => (target.includes(e.id) ? { ...e, hidden: !allHidden } : e)) }));
    },
    addConnection: (c) => mutateProject(
      (p) => ({ ...p, connections: [...p.connections, c] }),
      { selection: { elementIds: [], connectionIds: [c.id] } },
    ),
    updateConnection: (id, patch, coalesce) => mutateProject((p) => ({
      ...p,
      connections: p.connections.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }), { coalesce }),
    connectElements: (a, b, ports) => {
      if (a === b) return;
      const { project } = get();
      if (project.connections.some((c) => c.from.elementId === a && c.to.elementId === b)) {
        get().pushToast('These elements are already linked', 'warn');
        return;
      }
      const elA = project.elements.find((e) => e.id === a);
      const elB = project.elements.find((e) => e.id === b);
      if (!elA || !elB) return;
      const [pA, pB] = ports ?? autoPorts(elA, elB);
      const conn = defaultConnection({ elementId: a, port: pA }, { elementId: b, port: pB });
      mutateProject(
        (p) => ({ ...p, connections: [...p.connections, conn] }),
        { selection: { elementIds: [], connectionIds: [conn.id] } },
      );
      if (!project.preview.startElementId) {
        mutateProject((p) => ({ ...p, preview: { ...p.preview, startElementId: a } }), { history: false });
      }
      get().pushToast('Connected — the story continues', 'success');
    },
    setDragConnection: (d) => set({ dragConnection: d }),
    setGuides: (g) => set({ guides: g }),
    setHover: (id) => set({ hoverElementId: id }),
    setBackground: (b) => mutateProject((p) => ({ ...p, background: b })),
    patchPreview: (patch) => mutateProject((p) => ({ ...p, preview: { ...p.preview, ...patch } })),
    patchExport: (patch) => mutateProject((p) => ({ ...p, export: { ...p.export, ...patch } })),
    setSaveStatus: (s) => set({ saveStatus: s, dirty: s === 'dirty' || (s === 'saved' ? false : get().dirty) }),
    pushToast: (message, tone = 'default') => {
      const id = uid('toast');
      set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, tone }] }));
      window.setTimeout(() => get().dismissToast(id), 2600);
    },
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    setLayersOpen: (open) => set({ layersOpen: open }),
    setContextMenu: (m) => set({ contextMenu: m }),
    setPropertiesTab: (t) => set({ propertiesTab: t }),
    setOnboardingStep: (s) => set({ onboardingStep: s }),
    setSpacePan: (v) => set({ spacePan: v }),
    setFocusRename: (id) => set({ focusRenameId: id }),

    hitTest: (world, opts = {}) => {
      const { project } = get();
      for (let i = project.elements.length - 1; i >= 0; i--) {
        const el = project.elements[i];
        if (el.hidden) continue;
        if (opts.ignoreLocked && el.locked) continue;
        if (pointInElement(el, world)) return el;
      }
      return null;
    },
    elementsInRect: (rect) => get().project.elements.filter((e) => {
      if (e.hidden || e.locked) return false;
      const c = elementCenter(e);
      return c.x >= rect.x && c.x <= rect.x + rect.width && c.y >= rect.y && c.y <= rect.y + rect.height;
    }),
    selectedElements: () => {
      const { selection, project } = get();
      return project.elements.filter((e) => selection.elementIds.includes(e.id));
    },
    selectedConnections: () => {
      const { selection, project } = get();
      return project.connections.filter((c) => selection.connectionIds.includes(c.id));
    },
  };
});

/* ---------------- history ---------------- */

export function undo() {
  const s = useBoard.getState();
  const prev = s.undoStack[s.undoStack.length - 1];
  if (!prev) return;
  const current = snapshot(s.project);
  const data = JSON.parse(prev);
  useBoard.setState({
    project: { ...s.project, ...data, updatedAt: Date.now() },
    undoStack: s.undoStack.slice(0, -1),
    redoStack: [...s.redoStack, current].slice(-HISTORY_LIMIT),
    dirty: true,
    saveStatus: 'dirty',
    selection: { elementIds: [], connectionIds: [] },
  });
}

export function redo() {
  const s = useBoard.getState();
  const next = s.redoStack[s.redoStack.length - 1];
  if (!next) return;
  const current = snapshot(s.project);
  const data = JSON.parse(next);
  useBoard.setState({
    project: { ...s.project, ...data, updatedAt: Date.now() },
    redoStack: s.redoStack.slice(0, -1),
    undoStack: [...s.undoStack, current].slice(-HISTORY_LIMIT),
    dirty: true,
    saveStatus: 'dirty',
    selection: { elementIds: [], connectionIds: [] },
  });
}

/* ---------------- helpers used by pointer interactions ---------------- */

export function worldPointFromEvent(e: { clientX: number; clientY: number }, bounds: DOMRect, view: ViewState): Point {
  const sx = e.clientX - bounds.left;
  const sy = e.clientY - bounds.top;
  return { x: (sx - view.x) / view.zoom, y: (sy - view.y) / view.zoom };
}

export function snapValue(v: number, grid: number, enabled: boolean): number {
  return enabled ? Math.round(v / grid) * grid : v;
}

export function findPortConnection(project: BoardProject, id: string): Connection[] {
  return project.connections.filter((c) => c.from.elementId === id || c.to.elementId === id);
}

export function portForPointer(el: BoardElement, world: Point) {
  return nearestPort(el, world);
}

export function selectionBounds(els: BoardElement[]) {
  if (!els.length) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const e of els) {
    minX = Math.min(minX, e.x); minY = Math.min(minY, e.y);
    maxX = Math.max(maxX, e.x + e.width); maxY = Math.max(maxY, e.y + e.height);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function marqueeElements(project: BoardProject, rect: { x: number; y: number; width: number; height: number }): BoardElement[] {
  return project.elements.filter((e) => {
    if (e.hidden || e.locked) return false;
    return rectsIntersect({ x: e.x, y: e.y, width: e.width, height: e.height }, rect);
  });
}

/* Dev-only bridge: lets the screenshot/e2e harness drive the live singleton
   (a page-side dynamic import would otherwise instantiate a second copy). */
if (import.meta.env.DEV && typeof window !== 'undefined') {
  (window as unknown as { boardifyStore?: typeof useBoard }).boardifyStore = useBoard;
}
