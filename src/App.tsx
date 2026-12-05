import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { Toolbar } from './components/Toolbar';
import { ZoomDock } from './components/ZoomDock';
import { Board, buildImageElement, buildTextElement } from './components/Board';
import { Inspector } from './panels/Inspector';
import { PreviewStage } from './components/PreviewStage';
import { LayersPanel, ContextMenu } from './components/Chrome';
import { ToastHost } from './components/Toasts';
import { BottomToolDock, InspectorSheet, SelectionBar } from './components/MobileChrome';
import { useViewport, isTouchLike } from './hooks/useViewport';
import { CoachMarks } from './components/CoachMarks';
import { ExportModal } from './components/ExportModal';
import { OnboardingModal } from './modals/OnboardingModal';
import { ProjectsModal } from './modals/ProjectsModal';
import { ShortcutsModal } from './modals/ShortcutsModal';
import { ShapeModal, StickerModal, ImageModal, TextureModal } from './modals/LibraryModals';
import { useBoard, undo, redo } from './store/boardStore';
import { saveProject, lastProjectId, loadProject, storageAvailable } from './lib/storage';
import { buildDemoBoard } from './demo/demoBoard';
import { makeThumbnail } from './lib/images';
import { createElement, defaultImageSettings } from './lib/defaults';
import { boundsOfElements, cameraFit } from './lib/geom';
import { setProxyBases } from './lib/images';
import { warmTextureCache } from './lib/textures';

export default function App() {
  const canvasMode = useBoard((s) => s.canvasMode);
  const modal = useBoard((s) => s.modal);
  const saveStatus = useBoard((s) => s.saveStatus);
  const project = useBoard((s) => s.project);
  const tool = useBoard((s) => s.tool);

  const [booted, setBooted] = useState(false);
  const [showCoach, setShowCoach] = useState(false);
  const vp = useViewport();
  const [sheetOpen, setSheetOpen] = useState(false);
  const pendingSave = useRef<number | null>(null);
  const firstRunRef = useRef(false);

  /* ---------------- boot: restore last project or demo ---------------- */

  useEffect(() => {
    setProxyBases([`${window.location.origin}/api/img`]);
    warmTextureCache(['paper-cardstock', 'paper-crumpled', 'paper-vintage', 'fabric-linen', 'print-xerox']);
    (async () => {
      let restored = false;
      try {
        const id = await lastProjectId();
        if (id) {
          const p = await loadProject(id);
          if (p && p.elements) {
            useBoard.getState().setProject(p);
            restored = true;
          }
        }
      } catch { /* first run */ }
      if (!restored) {
        useBoard.getState().setProject(buildDemoBoard());
        try {
          const seen = localStorage.getItem('boardify:onboarded');
          if (!seen) {
            firstRunRef.current = true;
            window.setTimeout(() => useBoard.getState().setModal('onboarding'), 900);
          }
        } catch { /* private mode */ }
      }
      setBooted(true);
      window.setTimeout(() => {
        try { if (!localStorage.getItem('boardify:coached')) setShowCoach(true); } catch { /* noop */ }
      }, 2400);
      // frame the composition after the board mounts
      window.setTimeout(fitBoard, 260);
    })();
  }, []);

  const fitBoard = useCallback(() => {
    useBoard.getState().frameBoard();
  }, []);

  /* ---------------- autosave ---------------- */

  const doSave = useCallback(async (notify?: boolean) => {
    const state = useBoard.getState();
    state.setSaveStatus('saving');
    try {
      let thumb: string | undefined;
      try { thumb = await renderThumbnail() ?? undefined; } catch { /* optional */ }
      await saveProject({ ...state.project, updatedAt: Date.now() }, thumb);
      state.setSaveStatus('saved');
      if (notify) state.pushToast('Board saved locally', 'success');
    } catch (e) {
      console.warn(e);
      state.setSaveStatus('dirty');
      state.pushToast('Could not save — storage may be full', 'warn');
    }
  }, []);

  useEffect(() => {
    if (!booted) return;
    if (saveStatus !== 'dirty') return;
    if (pendingSave.current) window.clearTimeout(pendingSave.current);
    pendingSave.current = window.setTimeout(() => { void doSave(); }, 1200);
    return () => { if (pendingSave.current) window.clearTimeout(pendingSave.current); };
  }, [saveStatus, project, booted, doSave]);

  // save on tab hide / unload
  useEffect(() => {
    const onHide = () => { if (useBoard.getState().saveStatus === 'dirty') void saveProject(useBoard.getState().project); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onHide);
    };
  }, []);

  /* ---------------- global keyboard ---------------- */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const state = useBoard.getState();
      const target = e.target as HTMLElement;
      const typing = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (state.modal) return;
      if (state.canvasMode === 'preview') return;
      const mod = e.metaKey || e.ctrlKey;

      if (typing) return;

      if (mod) {
        switch (e.key.toLowerCase()) {
          case 'z':
            e.preventDefault();
            if (e.shiftKey) redo(); else undo();
            return;
          case 'y':
            e.preventDefault(); redo(); return;
          case 'd':
            e.preventDefault(); state.duplicateSelection(); return;
          case 'a':
            e.preventDefault(); state.select(state.project.elements.map((el) => el.id)); return;
          case 's':
            e.preventDefault(); void doSave(true); return;
          case 'g':
            e.preventDefault();
            if (e.shiftKey) state.ungroupSelection(); else state.groupSelection();
            return;
          case 'l':
            e.preventDefault(); state.toggleLock(); return;
          case 'e':
            e.preventDefault(); state.setModal('export'); return;
          case '/':
            e.preventDefault(); state.setModal('shortcuts'); return;
          case ']':
            e.preventDefault(); state.bringToFront(); return;
          case '[':
            e.preventDefault(); state.sendToBack(); return;
          case '0':
            e.preventDefault(); state.zoomTo(1); return;
          default:
            break;
        }
      }

      switch (e.key) {
        case 'v': case 'V': state.setTool('select'); break;
        case 'h': case 'H': state.setTool('hand'); break;
        case 'i': case 'I': state.setModal('image-url'); break;
        case 't': case 'T': state.setTool('text'); break;
        case 'y': case 'Y': state.setTool('heading'); break;
        case 's': case 'S': state.setModal('shape'); break;
        case 'c': case 'C': state.setTool('connect'); break;
        case 'k': case 'K': state.setModal('sticker'); break;
        case 'e': case 'E': state.setTool('eraser'); break;
        case 'g': case 'G': state.setView({ showGrid: !state.view.showGrid }); break;
        case 'p': case 'P': state.setMode('preview'); break;
        case 'Escape':
          if (state.dragConnection) state.setDragConnection(null);
          else state.clearSelection();
          state.setTool('select');
          break;
        case 'Delete': case 'Backspace':
          e.preventDefault();
          state.removeSelection();
          break;
        case 'ArrowUp': case 'ArrowDown': case 'ArrowLeft': case 'ArrowRight': {
          if (!state.selection.elementIds.length) break;
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
          const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
          state.updateElements(state.selection.elementIds, (el) => ({ x: el.x + dx, y: el.y + dy }), 'nudge');
          break;
        }
        default: break;
      }
      if (e.shiftKey && e.key === '1') fitBoard();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doSave, fitBoard]);

  /* ---------------- double click empty canvas → text ---------------- */

  useEffect(() => {
    const onDbl = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.stage') || target.closest('.el') || target.closest('.sel-frame')) return;
      const state = useBoard.getState();
      if (state.canvasMode !== 'editor') return;
      const view = state.view;
      const stage = document.querySelector('.stage') as HTMLElement;
      const rect = stage.getBoundingClientRect();
      const wx = (e.clientX - rect.left - view.x) / view.zoom;
      const wy = (e.clientY - rect.top - view.y) / view.zoom;
      const el = buildTextElement(wx, wy, false);
      state.addElement(el);
    };
    window.addEventListener('dblclick', onDbl);
    return () => window.removeEventListener('dblclick', onDbl);
  }, []);

  /* ---------------- paste image support ---------------- */

  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;
          const { importFiles } = await import('./lib/images');
          const imported = await importFiles([file]);
          const state = useBoard.getState();
          const view = state.view;
          const cx = (window.innerWidth / 2 - view.x) / view.zoom;
          const cy = (window.innerHeight / 2 - view.y) / view.zoom;
          imported.forEach((img) => state.addElement(buildImageElement(img.src, img.width, img.height, cx, cy)));
          state.pushToast('Pasted image', 'success');
          e.preventDefault();
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  /* ---------------- coach ---------------- */

  useEffect(() => {
    if (!showCoach) return;
    useBoard.getState().setOnboardingStep(0);
    const timer = window.setTimeout(() => {
      if (useBoard.getState().onboardingStep >= 0) {
        useBoard.getState().setOnboardingStep(-1);
      }
    }, 26000);
    return () => window.clearTimeout(timer);
  }, [showCoach]);

  const dismissCoach = () => {
    setShowCoach(false);
    useBoard.getState().setOnboardingStep(-1);
    try { localStorage.setItem('boardify:coached', '1'); } catch { /* noop */ }
  };

  const inPreview = canvasMode === 'preview';
  const selection = useBoard((s) => s.selection);
  const hasSelection = selection.elementIds.length > 0 || selection.connectionIds.length > 0;

  // Mobile: the properties sheet is opt-in from the selection bar, and it
  // closes itself the moment nothing is selected any more.
  useEffect(() => {
    if (!vp.compact || !hasSelection) setSheetOpen(false);
  }, [vp.compact, hasSelection]);

  // Touch devices should start from a framed board, not a desktop-scale viewport.
  useEffect(() => {
    if (!isTouchLike()) return;
    const t = window.setTimeout(() => useBoard.getState().frameBoard(), 420);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="app">
      <div style={{ opacity: booted ? 1 : 0, transition: 'opacity .4s' }}>
        {!inPreview && <Board />}
        {inPreview && <PreviewStage />}
        <TopBar
          onSaveNow={() => { void doSave(true); }}
          onOpenProjects={() => useBoard.getState().setModal('projects')}
          onOpenShortcuts={() => useBoard.getState().setModal('shortcuts')}
        />
        <Toolbar hidden={inPreview || vp.compact} />
        <ZoomDock hidden={inPreview} />
        {!inPreview && !vp.compact && <LayersPanel />}
        <Inspector hidden={inPreview || vp.compact} />
        {vp.compact && !inPreview && <BottomToolDock hidden={sheetOpen} />}
        {vp.compact && !inPreview && hasSelection && !sheetOpen && (
          <SelectionBar onEdit={() => setSheetOpen(true)} />
        )}
        {vp.compact && !inPreview && hasSelection && (
          <InspectorSheet hidden={!sheetOpen} onClose={() => setSheetOpen(false)} />
        )}
        <ToastHost />
        <ContextMenu />
        {showCoach && !modal && <CoachMarks onDone={dismissCoach} />}
        {tool === 'connect' && !inPreview && (
          <div className="mode-hint">
            Drag from any edge port to another element to connect the story
          </div>
        )}
      </div>

      {modal === 'export' && <ExportModal />}
      {modal === 'projects' && <ProjectsModal />}
      {modal === 'shortcuts' && <ShortcutsModal />}
      {modal === 'onboarding' && <OnboardingModal />}
      {modal === 'shape' && <ShapeModal />}
      {modal === 'sticker' && <StickerModal />}
      {modal === 'image-url' && <ImageModal />}
      {modal === 'texture' && <TextureModal />}

    </div>
  );
}

async function renderThumbnail(): Promise<string | null> {
  const { renderScene } = await import('./lib/renderer');
  const { boundsOfElements, cameraFit } = await import('./lib/geom');
  const state = useBoard.getState();
  const w = 320, h = 200;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  const bounds = boundsOfElements(state.project.elements.filter((e) => !e.hidden));
  if (!bounds) return null;
  const cam = cameraFit(bounds, { width: w, height: h }, 0.08, 2);
  renderScene(ctx, state.project, {
    viewport: { width: w, height: h },
    camera: { cx: bounds.x + bounds.width / 2, cy: bounds.y + bounds.height / 2, zoom: cam.zoom, rotation: 0 },
    timeSec: 0, withBackground: true, withFinish: true,
    vignette: state.project.background.vignette, grain: 0.08,
  });
  return c.toDataURL('image/jpeg', 0.72);
}

void createElement; void defaultImageSettings; void makeThumbnail; void storageAvailable;
