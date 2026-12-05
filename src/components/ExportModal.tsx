import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download, X, Film, AlertTriangle, CheckCircle2, Play, Square, Camera,
  MonitorPlay, Sparkles, RotateCcw,
} from 'lucide-react';
import { useBoard } from '../store/boardStore';
import { exportVideo, estimateExport, formatBytes, formatDuration, RESOLUTIONS, webCodecsSupported, type ExportProgress, type ExportResult } from '../lib/exporter';
import { buildPlan, sampleFrame } from '../lib/camera';
import { renderScene, preloadSceneImages } from '../lib/renderer';
import { prepareAllStickers } from '../lib/stickerRender';
import { Segmented } from './ui/Controls';
import { Slider } from './ui/Slider';
import type { ResolutionKey } from '../types';
import { putBlob } from '../lib/storage';

export function ExportModal() {
  const project = useBoard((s) => s.project);
  const setModal = useBoard((s) => s.setModal);
  const setMode = useBoard((s) => s.setMode);
  const patchExport = useBoard((s) => s.patchExport);
  const pushToast = useBoard((s) => s.pushToast);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<(ExportResult & { url: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cropRef = useRef<HTMLCanvasElement>(null);
  const signalRef = useRef({ cancelled: false });
  const [previewTime, setPreviewTime] = useState(0);
  const planRef = useRef(buildPlan(project, { width: 512, height: 288 }));
  const busy = !!progress && ['preparing', 'rendering', 'encoding', 'muxing'].includes(progress.phase);

  // Escape closes the panel unless an export is running
  const busyRef = useRef(false);
  busyRef.current = busy;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); if (!busyRef.current) setModal(null); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [setModal]);


  const est = useMemo(() => estimateExport(project), [project.export, project.elements, project.connections, project.preview]);
  const supported = webCodecsSupported();
  const plan = useMemo(() => buildPlan(project, { width: 480, height: 270 }), [project.elements, project.connections, project.preview]);
  planRef.current = plan;

  /* animated thumbnail using the real camera plan */
  useEffect(() => {
    const c = cropRef.current;
    if (!c || result) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = 480 * dpr; c.height = 270 * dpr;
    const ctx = c.getContext('2d')!;
    let raf = 0, t0 = performance.now(), alive = true, lastUi = -1;
    void preloadSceneImages(project).then(() => prepareAllStickers(project.elements));
    const loop = () => {
      if (!alive) return;
      const t = ((performance.now() - t0) / 1000) % Math.max(1, plan.duration);
      // the canvas animates at 60fps, but React state only needs a coarse tick —
      // re-rendering the modal every frame starves the encoder during export
      if (t - lastUi > 0.12 || t < lastUi) { lastUi = t; setPreviewTime(t); }
      const cam = sampleFrame(plan, project, t);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderScene(ctx, project, {
        viewport: { width: 480, height: 270 },
        camera: { cx: cam.cx, cy: cam.cy, zoom: cam.zoom, rotation: cam.rotation },
        timeSec: t, withBackground: true,
        dim: cam.dimOther, highlightId: cam.activeId, highlightStyle: project.preview.highlight,
        highlightAmount: cam.highlight, withFinish: true,
        vignette: project.preview.vignette, grain: project.preview.grain,
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [project, plan, result]);

  const start = async () => {
    setError(null);
    setResult(null);
    signalRef.current = { cancelled: false };
    setProgress({ phase: 'preparing', frame: 0, totalFrames: 0, percent: 0, message: 'Warming up the render engine…' });
    try {
      const res = await exportVideo(project, {
        onProgress: setProgress,
        signal: signalRef.current,
      });
      const url = URL.createObjectURL(res.blob);
      setResult({ ...res, url });
      const prior = useBoard.getState().project;
      const entry = {
        id: `vid_${Date.now()}`,
        name: `${prior.name} · ${res.width}×${res.height}`,
        url, size: res.blob.size, duration: res.duration, width: res.width, height: res.height,
        fps: res.fps, createdAt: Date.now(), mime: res.mime,
      };
      // hydrate the download in this session and persist the blob for later
      try { await putBlob(entry.id, res.blob); } catch { /* optional */ }
      window.dispatchEvent(new CustomEvent('boardify:exported', { detail: entry }));
      pushToast(res.extension === 'mp4' ? 'MP4 export complete' : 'Video export complete (WebM)', 'success');
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg === 'cancelled') {
        setProgress({ phase: 'cancelled', frame: 0, totalFrames: 0, percent: 0, message: 'Export cancelled' });
        pushToast('Export cancelled', 'warn');
      } else {
        setError(msg);
        setProgress({ phase: 'error', frame: 0, totalFrames: 0, percent: 0, message: 'Export failed' });
      }
    }
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = `${project.name.replace(/[^\w\d-]+/g, '-').toLowerCase()}-${result.width}x${result.height}.${result.extension}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget && !busy) setModal(null); }}>
      <div className="modal wide">
        <div className="modal-head">
          <div className="mt">
            <div className="modal-eyebrow">Render & encode</div>
            <h2 className="modal-title">Export the film</h2>
            <p className="modal-sub">Every frame is rendered by the same engine as Preview Mode, then encoded to a real MP4.</p>
          </div>
          <button className="icon-btn" onClick={() => { if (!busy) setModal(null); }} disabled={busy}><X size={18} /></button>
        </div>

        <div className="modal-body">
          {!result && !busy && (
            <div className="export-layout">
              <div>
                <div className="export-preview">
                  <canvas ref={cropRef} />
                  <span className="ep-badge">{est.width}×{est.height} · {formatDuration(previewTime)}</span>
                </div>
                <div className="export-specs">
                  <div className="spec-row"><span>Duration</span><b>{formatDuration(est.duration)}</b></div>
                  <div className="spec-row"><span>Frames</span><b>{est.frames.toLocaleString()}</b></div>
                  <div className="spec-row"><span>Resolution</span><b>{RESOLUTIONS[project.export.resolution].w}×{RESOLUTIONS[project.export.resolution].h}</b></div>
                  <div className="spec-row"><span>Frame rate</span><b>{project.export.fps} fps</b></div>
                  <div className="spec-row"><span>Est. size</span><b>≈ {formatBytes((project.export.bitrate * 1_000_000 * est.duration) / 8)}</b></div>
                  <div className="spec-row"><span>Codec</span><b>{supported ? 'H.264 / MP4' : 'VP9 / WebM'}</b></div>
                </div>
              </div>

              <div>
                <div className="modal-section">
                  <div className="modal-section-title">Resolution</div>
                  <div className="res-options">
                    {(Object.keys(RESOLUTIONS) as ResolutionKey[]).map((key) => (
                      <button
                        key={key}
                        className={`res-option ${project.export.resolution === key ? 'active' : ''}`}
                        onClick={() => patchExport({ resolution: key })}
                      >
                        <div className="res-name">{key === '2160p' ? '4K' : key.replace('p', 'p')}</div>
                        <div className="res-sub">{RESOLUTIONS[key].w}×{RESOLUTIONS[key].h}</div>
                      </button>
                    ))}
                  </div>
                  <p className="field-hint" style={{ marginTop: 6 }}>4K renders are heavy — export shorter films first.</p>
                </div>

                <div className="modal-section">
                  <div className="modal-section-title">Frame rate</div>
                  <Segmented
                    value={project.export.fps}
                    options={[
                      { value: 24, label: '24 · Film' },
                      { value: 30, label: '30' },
                      { value: 60, label: '60' },
                    ]}
                    onChange={(v) => patchExport({ fps: v as 24 | 30 | 60 })}
                  />
                </div>

                <div className="modal-section">
                  <div className="modal-section-title">Bitrate</div>
                  <Slider label="Quality" value={project.export.bitrate} min={2} max={40} step={1} onChange={(v) => patchExport({ bitrate: v })} display={(v) => `${Math.round(v)} Mbps`} accent />
                  <div style={{ display: 'flex', gap: 5, marginTop: 6 }}>
                    {[6, 10, 18, 28].map((b) => (
                      <button key={b} className={`pattern-chip ${project.export.bitrate === b ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => patchExport({ bitrate: b })}>{b}</button>
                    ))}
                  </div>
                </div>

                <div style={{ borderRadius: 11, padding: '9px 11px', background: supported ? 'rgba(61,122,79,0.08)' : 'rgba(168,106,28,0.1)', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  {supported ? <CheckCircle2 size={15} style={{ color: 'var(--ok)', flex: 'none', marginTop: 1 }} /> : <AlertTriangle size={15} style={{ color: 'var(--warn)', flex: 'none', marginTop: 1 }} />}
                  <span style={{ fontSize: 10.5, lineHeight: 1.5, color: supported ? 'var(--ok)' : 'var(--warn)' }}>
                    {supported
                      ? 'WebCodecs hardware encoding is available — this exports a true H.264 MP4.'
                      : 'This browser lacks WebCodecs. Boardify will fall back to WebM (VP9) recording. For MP4, use Chrome or Edge on desktop.'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {busy && progress && (
            <div className="export-progress">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <span style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--ink)', color: 'var(--card)', display: 'grid', placeItems: 'center' }}>
                  <Film size={17} />
                </span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{progress.message}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                    {progress.totalFrames > 0 ? `Frame ${progress.frame.toLocaleString()} of ${progress.totalFrames.toLocaleString()}` : 'Preparing assets'}
                    {progress.etaSec !== undefined && progress.etaSec > 1 ? ` · ~${Math.ceil(progress.etaSec)}s remaining` : ''}
                  </div>
                </div>
              </div>
              <div className="progress-bar"><div className="progress-fill" style={{ width: `${Math.min(100, progress.percent)}%` }} /></div>
              <div className="progress-meta">
                <span className="mono">{Math.round(progress.percent)}%</span>
                <span className="mono">{progress.phase}</span>
              </div>
              <div style={{ marginTop: 14, padding: '10px 12px', borderRadius: 10, background: 'rgba(33,30,24,0.04)', fontSize: 10.5, color: 'var(--ink-soft)', lineHeight: 1.55 }}>
                Keep this tab in the foreground for the fastest encode. The renderer is drawing stop-motion frames,
                the camera path and handheld motion exactly as configured.
              </div>
            </div>
          )}

          {result && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="export-result">
                <video src={result.url} controls loop autoPlay muted playsInline />
                <div className="export-result-meta">
                  <CheckCircle2 size={15} style={{ color: 'var(--ok)' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700 }}>{result.extension.toUpperCase()} · {result.width}×{result.height} · {result.fps}fps</div>
                    <div className="mono">{formatBytes(result.blob.size)} · {formatDuration(result.duration)} · {result.mime}</div>
                  </div>
                  <button className="btn coral" onClick={download}><Download size={13} /> Download</button>
                </div>
              </div>
              {result.extension !== 'mp4' && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '9px 11px', borderRadius: 10, background: 'rgba(168,106,28,0.1)', color: 'var(--warn)', fontSize: 10.5 }}>
                  <AlertTriangle size={14} /> This browser fell back to WebM. Open Boardify in Chrome/Edge to get MP4.
                </div>
              )}
            </div>
          )}

          {error && (
            <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 11, background: 'rgba(178,58,44,0.08)', color: 'var(--danger)', fontSize: 11.5, lineHeight: 1.55 }}>
              <AlertTriangle size={15} style={{ flex: 'none', marginTop: 1 }} />
              <div>
                <b>Export failed.</b> {error}
                <div style={{ marginTop: 4, opacity: 0.8 }}>Try a lower resolution or fewer frames.</div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-foot">
          {!result ? (
            <>
              <button className="btn ghost" onClick={() => { setModal(null); setMode('preview'); }} disabled={busy}><MonitorPlay size={14} /> Preview first</button>
              <div className="spacer" />
              {busy ? (
                <button className="btn outline" onClick={() => { signalRef.current.cancelled = true; }}><Square size={12} /> Cancel encode</button>
              ) : (
                <>
                  <button className="btn ghost" onClick={() => setModal(null)}>Close</button>
                  <button className="btn coral" onClick={start}><Download size={14} /> Render MP4</button>
                </>
              )}
            </>
          ) : (
            <>
              <button className="btn ghost" onClick={() => { setResult(null); setProgress(null); setError(null); }}>
                <RotateCcw size={13} /> Export again
              </button>
              <div className="spacer" />
              <button className="btn ghost" onClick={() => setModal(null)}>Done</button>
              <button className="btn coral" onClick={download}><Download size={14} /> Download video</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

void Play; void Camera; void Sparkles;
