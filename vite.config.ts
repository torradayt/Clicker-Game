import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Dev-time image proxy so remote collage images can be fetched CORS-free (mirrors /api/img on Vercel). */
function imageProxy(): Plugin {
  return {
    name: 'boardify-image-proxy',
    configureServer(server) {
      server.middlewares.use('/api/img', async (req, res) => {
        try {
          const url = new URL(req.url ?? '', 'http://localhost').searchParams.get('url');
          if (!url) { res.statusCode = 400; res.end('missing url'); return; }
          const target = new URL(url);
          if (!/^https?:$/.test(target.protocol)) { res.statusCode = 400; res.end('bad protocol'); return; }
          const host = target.hostname;
          if (/^(localhost|127\.|0\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[::1\])/i.test(host)) { res.statusCode = 403; res.end('blocked host'); return; }
          const upstream = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 Boardify/1.0' }, redirect: 'follow' });
          const type = upstream.headers.get('content-type') ?? '';
          if (!upstream.ok || !type.startsWith('image/')) { res.statusCode = 502; res.end('not an image'); return; }
          const buffer = Buffer.from(await upstream.arrayBuffer());
          if (buffer.byteLength > 30 * 1024 * 1024) { res.statusCode = 413; res.end('too large'); return; }
          res.setHeader('content-type', type);
          res.setHeader('cache-control', 'public, max-age=86400');
          res.setHeader('access-control-allow-origin', '*');
          res.end(buffer);
        } catch (error) {
          res.statusCode = 500;
          res.end(String(error));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), imageProxy()],
  server: { host: true, port: 5173, strictPort: true, allowedHosts: true },
  preview: { host: true, port: 4173, allowedHosts: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 1800 },
});
