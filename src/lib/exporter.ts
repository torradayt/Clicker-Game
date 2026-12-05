/* ============================================================
   MP4 exporter
   Renders every frame offscreen with the shared scene renderer
   and encodes with WebCodecs (VideoEncoder) muxed into a real
   H.264/MP4 file via mp4-muxer. Falls back to MediaRecorder
   (WebM) on browsers without WebCodecs.
   ============================================================ */

import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import type { BoardProject, ResolutionKey } from '../types';
import { buildPlan, sampleFrame } from './camera';
import { renderScene, preloadSceneImages } from './renderer';
import { prepareAllStickers } from './stickerRender';

export interface ExportProgress {
  phase: 'preparing' | 'rendering' | 'encoding' | 'muxing' | 'done' | 'error' | 'cancelled';
  frame: number;
  totalFrames: number;
  percent: number;
  message: string;
  etaSec?: number;
}

export interface ExportResult {
  blob: Blob;
  mime: string;
  extension: 'mp4' | 'webm';
  width: number;
  height: number;
  fps: number;
  duration: number;
}

export const RESOLUTIONS: Record<ResolutionKey, { w: number; h: number; label: string }> = {
  '720p': { w: 1280, h: 720, label: 'HD' },
  '1080p': { w: 1920, h: 1080, label: 'Full HD' },
  '1440p': { w: 2560, h: 1440, label: 'QHD' },
  '2160p': { w: 3840, h: 2160, label: '4K' },
};

export function webCodecsSupported(): boolean {
  return typeof window !== 'undefined' && 'VideoEncoder' in window && 'VideoFrame' in window;
}

export function recorderSupported(): boolean {
  return typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
}

function even(n: number) { return Math.round(n / 2) * 2; }

export interface ExportOptions {
  onProgress: (p: ExportProgress) => void;
  signal?: { cancelled: boolean };
}

export async function exportVideo(project: BoardProject, opts: ExportOptions): Promise<ExportResult> {
  const { resolution, fps, bitrate } = project.export;
  const res = RESOLUTIONS[resolution] ?? RESOLUTIONS['1080p'];
  const width = even(res.w), height = even(res.h);

  opts.onProgress({ phase: 'preparing', frame: 0, totalFrames: 0, percent: 0, message: 'Loading images and stickers…' });
  // every preparation step is bounded: a single stubborn asset must never
  // prevent the film from encoding (the renderer falls back to placeholders)
  const guard = async <T,>(work: Promise<T>, ms: number): Promise<void> => {
    await Promise.race([work.then(() => undefined).catch(() => undefined), new Promise<void>((r) => setTimeout(r, ms))]);
  };
  await guard(preloadSceneImages(project), 9000);
  await guard(prepareAllStickers(project.elements), 9000);
  await guard(Promise.resolve(document.fonts?.ready), 4000);

  const plan = buildPlan(project, { width, height });
  const duration = plan.duration;
  const totalFrames = Math.max(1, Math.round(duration * fps));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.imageSmoothingQuality = 'high';

  const renderOne = (frame: number) => {
    const t = frame / fps;
    const cam = sampleFrame(plan, project, t);
    renderScene(ctx, project, {
      viewport: { width, height },
      camera: { cx: cam.cx, cy: cam.cy, zoom: cam.zoom, rotation: cam.rotation },
      timeSec: t,
      withBackground: true,
      dim: cam.dimOther,
      highlightId: cam.activeId,
      highlightStyle: project.preview.highlight,
      highlightAmount: cam.highlight,
      withFinish: true,
      vignette: project.preview.vignette,
      grain: project.preview.grain,
      quality: width / 1920,
    });
  };

  const supportsCodec = async () => {
    if (!webCodecsSupported()) return null;
    const codecs = ['avc1.640034', 'avc1.4d0034', 'avc1.42e034', 'avc1.640028', 'avc1.4d0028', 'avc1.42e028'];
    for (const codec of codecs) {
      try {
        const support = await VideoEncoder.isConfigSupported({
          codec, width, height, bitrate: bitrate * 1_000_000, framerate: fps,
        });
        if (support.supported) return codec;
      } catch { /* keep trying */ }
    }
    return null;
  };

  const codec = await supportsCodec();

  if (codec) {
    const muxer = new Muxer({
      target: new ArrayBufferTarget(),
      video: { codec: 'avc', width, height, frameRate: fps },
      fastStart: 'in-memory',
    });

    const encoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (e) => { throw e; },
    });
    encoder.configure({
      codec, width, height, bitrate: bitrate * 1_000_000, framerate: fps,
      latencyMode: 'quality',
    });

    // Pace the encoder: hardware encoders run far ahead, software ones need
    // the queue kept shallow so `flush()` never has to drain a huge backlog.
    const HARDWARE_PACE = 6;   // max frames queued before yielding
    const started = performance.now();
    let lastYield = performance.now();
    let maxQueue = 0;
    // Software encoders (no hardware H.264) can take hundreds of ms per frame;
    // `encodeQueueSize` is the only signal that work is still happening, so the
    // drain loop reports progress too instead of letting the UI look frozen.
    let framesOut = 0;
    const drainTo = async (limit: number, baseFrame: number) => {
      let guard = 0;
      let lastReport = 0;
      while (encoder.encodeQueueSize > limit && guard++ < 20000) {
        const now = performance.now();
        if (now - lastReport > 250) {
          lastReport = now;
          const doneApprox = Math.max(0, baseFrame - encoder.encodeQueueSize);
          opts.onProgress({
            phase: 'encoding',
            frame: Math.min(totalFrames, doneApprox),
            totalFrames,
            percent: Math.min(98, (doneApprox / totalFrames) * 100),
            message: `Encoding frame ${Math.min(totalFrames, doneApprox)} of ${totalFrames}`,
          });
          if (opts.signal?.cancelled) { encoder.close(); throw new Error('cancelled'); }
        }
        await new Promise((r) => setTimeout(r, 8));
      }
      framesOut++;
    };
    opts.onProgress({ phase: 'rendering', frame: 0, totalFrames, percent: 0, message: `Rendering frame 1 of ${totalFrames}` });
    for (let frame = 0; frame < totalFrames; frame++) {
      if (opts.signal?.cancelled) {
        encoder.close();
        opts.onProgress({ phase: 'cancelled', frame, totalFrames, percent: (frame / totalFrames) * 100, message: 'Export cancelled' });
        throw new Error('cancelled');
      }
      renderOne(frame);
      const videoFrame = new VideoFrame(canvas, {
        timestamp: Math.round((frame * 1_000_000) / fps),
        duration: Math.round(1_000_000 / fps),
      });
      encoder.encode(videoFrame, { keyFrame: frame % (fps * 2) === 0 });
      videoFrame.close();
      maxQueue = Math.max(maxQueue, encoder.encodeQueueSize);

      if (encoder.encodeQueueSize > HARDWARE_PACE) await drainTo(HARDWARE_PACE, frame + 1);

      const pct = ((frame + 1) / totalFrames) * 100;
      if (frame % 2 === 0 || frame === totalFrames - 1) {
        const elapsed = (performance.now() - started) / 1000;
        const eta = frame > 4 ? (elapsed / (frame + 1)) * (totalFrames - frame - 1) : undefined;
        opts.onProgress({
          phase: 'encoding', frame: frame + 1, totalFrames, percent: pct,
          message: `Encoding frame ${frame + 1} of ${totalFrames}`,
          etaSec: eta,
        });
      }
      // let the browser paint, and keep an eye on encoder pressure
      if (performance.now() - lastYield > 60) {
        await new Promise((r) => setTimeout(r, 0));
        lastYield = performance.now();
      }
    }
    await drainTo(0, totalFrames);

    opts.onProgress({ phase: 'muxing', frame: totalFrames, totalFrames, percent: 99, message: 'Finalizing MP4…' });
    // flush only needs to emit the last in-flight frames now
    await encoder.flush();
    encoder.close();
    muxer.finalize();
    const buffer = (muxer.target as ArrayBufferTarget).buffer;
    const blob = new Blob([buffer], { type: 'video/mp4' });
    opts.onProgress({ phase: 'done', frame: totalFrames, totalFrames, percent: 100, message: 'MP4 ready' });
    return { blob, mime: 'video/mp4', extension: 'mp4', width, height, fps, duration };
  }

  // ---------- fallback: WebM via MediaRecorder ----------
  if (!recorderSupported()) {
    throw new Error('This browser cannot encode video. Try Chrome, Edge or Safari 17+.');
  }
  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;
  const mimes = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mime = mimes.find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate * 1_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const finished = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });
  recorder.start();

  const frameDur = 1000 / fps;
  for (let frame = 0; frame < totalFrames; frame++) {
    if (opts.signal?.cancelled) {
      recorder.stop();
      await finished;
      opts.onProgress({ phase: 'cancelled', frame, totalFrames, percent: (frame / totalFrames) * 100, message: 'Export cancelled' });
      throw new Error('cancelled');
    }
    renderOne(frame);
    track.requestFrame();
    opts.onProgress({
      phase: 'encoding', frame: frame + 1, totalFrames,
      percent: ((frame + 1) / totalFrames) * 100,
      message: `Recording frame ${frame + 1} of ${totalFrames}`,
    });
    await new Promise((r) => setTimeout(r, frameDur));
  }
  recorder.stop();
  await finished;
  const blob = new Blob(chunks, { type: mime });
  opts.onProgress({ phase: 'done', frame: totalFrames, totalFrames, percent: 100, message: 'Video ready' });
  return { blob, mime, extension: 'webm', width, height, fps, duration };
}

export function estimateExport(project: BoardProject): { duration: number; frames: number; width: number; height: number } {
  const res = RESOLUTIONS[project.export.resolution] ?? RESOLUTIONS['1080p'];
  const plan = buildPlan(project, { width: res.w, height: res.h });
  return {
    duration: plan.duration,
    frames: Math.round(plan.duration * project.export.fps),
    width: even(res.w),
    height: even(res.h),
  };
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
