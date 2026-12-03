# Clicker-Game

## Guaçu Grill — site institucional

Site de uma página para a churrascaria Guaçu Grill (Mogi Guaçu — SP), feito com React, TypeScript, Vite, Tailwind CSS, Framer Motion e Lenis.

### Como rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # gera dist/
npm run typecheck
npm run lint
```

### Conteúdo e dados

- Textos e dados: `src/content/site.ts` (fonte única).
- Fotos: `src/content/images.ts` e `scripts/images.manifest.json`. São referências gastronômicas do Unsplash (Unsplash License) e não retratam o estabelecimento. Para usar fotos reais, substitua os arquivos em `public/images` e rode `npm run images:optimize`.
- Telefone, horário, faixa de preço e avaliações vêm de dados públicos do Google Maps (via Restaurant Guru) e precisam ser confirmados antes de publicar.
- SEO: `SITE_URL=https://seudominio.com.br npm run build` gera canonical, `og:url`, sitemap e robots.txt.
