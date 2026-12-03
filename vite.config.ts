import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * SEO técnico: canonical, og:url, sitemap.xml e robots.txt.
 * Defina SITE_URL com o domínio oficial antes do deploy:
 *   SITE_URL=https://seudominio.com.br npm run build
 * Sem SITE_URL, nenhum domínio é inventado — apenas o robots.txt básico é gerado.
 */
function seo(): Plugin {
  const siteUrl = process.env.SITE_URL?.replace(/\/$/, '')
  return {
    name: 'guacu-seo',
    transformIndexHtml(html) {
      if (!siteUrl) return html
      return html
        .replace('<!--seo:canonical-->', `<link rel="canonical" href="${siteUrl}/" />`)
        .replace('<!--seo:og-url-->', `<meta property="og:url" content="${siteUrl}/" />`)
        .replace('content="/og-image.jpg"', `content="${siteUrl}/og-image.jpg"`)
        .replace('"image": "/og-image.jpg"', `"image": "${siteUrl}/og-image.jpg"`)
        // Vírgula incluída aqui para que o JSON-LD continue válido sem SITE_URL.
        .replace('<!--seo:jsonld-url-->', `,\n        "url": "${siteUrl}/"`)
    },
    closeBundle() {
      const robots = siteUrl
        ? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
        : 'User-agent: *\nAllow: /\n'
      writeFileSync(resolve(import.meta.dirname, 'dist/robots.txt'), robots)
      if (!siteUrl) return
      const today = new Date().toISOString().slice(0, 10)
      writeFileSync(
        resolve(import.meta.dirname, 'dist/sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${siteUrl}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`,
      )
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seo()],
  server: { host: true, port: 5173, allowedHosts: true },
  preview: { host: true, port: 4173, allowedHosts: true },
  build: {
    target: 'es2022',
    cssTarget: 'chrome111',
    assetsInlineLimit: 4096,
    rolldownOptions: {
      output: {
        // Bibliotecas em pacotes separados: melhor cache entre deploys.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'motion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils|lenis)[\\/]/ },
          ],
        },
      },
    },
  },
})
