/* ============================================================
   Boardify image proxy (Vercel serverless function).

   Collage images pasted by URL often live on hosts without CORS
   headers, and a <canvas> cannot be read back once tainted — which
   would also break the MP4 export. This endpoint re-serves them
   same-origin. Mirrors the dev middleware in vite.config.ts.
   ============================================================ */

const MAX_BYTES = 30 * 1024 * 1024;
const BLOCKED = /^(localhost|127\.|0\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[::1\])/i;

type Req = {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  url?: string;
};
type Res = {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string | Uint8Array): void;
};

export default async function handler(req: Req, res: Res): Promise<void> {
  const raw = Array.isArray(req.query?.url) ? req.query?.url[0] : req.query?.url;
  const fallback = new URL(req.url ?? '', 'http://localhost').searchParams.get('url') ?? undefined;
  const target = raw ?? fallback;

  if (!target) {
    res.statusCode = 400;
    res.end('missing url');
    return;
  }

  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    res.statusCode = 400;
    res.end('bad url');
    return;
  }
  if (!/^https?:$/.test(parsed.protocol)) {
    res.statusCode = 400;
    res.end('bad protocol');
    return;
  }
  if (BLOCKED.test(parsed.hostname)) {
    res.statusCode = 403;
    res.end('blocked host');
    return;
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      headers: { 'user-agent': 'Mozilla/5.0 Boardify/1.0', accept: 'image/*,*/*;q=0.8' },
      redirect: 'follow',
    });
    const type = upstream.headers.get('content-type') ?? '';
    if (!upstream.ok || !type.startsWith('image/')) {
      res.statusCode = 502;
      res.end('not an image');
      return;
    }
    const buffer = new Uint8Array(await upstream.arrayBuffer());
    if (buffer.byteLength > MAX_BYTES) {
      res.statusCode = 413;
      res.end('too large');
      return;
    }
    res.setHeader('content-type', type);
    res.setHeader('cache-control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
    res.setHeader('access-control-allow-origin', '*');
    res.end(buffer);
  } catch (error) {
    res.statusCode = 502;
    res.end(`proxy failed: ${String(error)}`);
  }
}
