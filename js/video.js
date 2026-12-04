// video.js — exportação WebM (MediaRecorder) e PNG de frames
export async function recordWebM(canvases, fps, { onProgress } = {}) {
  if (typeof MediaRecorder === 'undefined') throw new Error('MediaRecorder indisponível neste navegador');
  const canvas = document.createElement('canvas');
  canvas.width = canvases[0].width;
  canvas.height = canvases[0].height;

  // garante dimensões pares (compatibilidade de codec)
  if (canvas.width % 2) canvas.width -= 1;
  if (canvas.height % 2) canvas.height -= 1;

  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0];

  const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    .find((m) => MediaRecorder.isTypeSupported(m));
  if (!mime) throw new Error('Este navegador não suporta gravação WebM');

  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((res) => (recorder.onstop = res));
  recorder.start();

  const frameDur = 1000 / fps;
  for (let i = 0; i < canvases.length; i++) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(canvases[i], 0, 0, canvas.width, canvas.height);
    if (track.requestFrame) track.requestFrame();
    if (onProgress) onProgress(i / canvases.length);
    await new Promise((r) => setTimeout(r, frameDur));
  }
  recorder.stop();
  await done;
  if (onProgress) onProgress(1);
  return new Blob(chunks, { type: 'video/webm' });
}
