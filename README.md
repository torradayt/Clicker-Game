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

### Movimento e interação

- **Pratos** (`src/components/sections/Dishes.tsx`): seis cartões ilustrativos. A foto se expande (hover, foco ou toque) e revela descrição, ingredientes e detalhes. Há um aviso visível de que são exemplos, não o cardápio oficial.
- **Máscaras** (`RevealImage` em `src/components/ui/SmartImage.tsx`): as fotografias são reveladas por `clip-path` ao entrar na tela, em seis direções (`up`, `down`, `left`, `right`, `diag`, `iris`), com uma linha dourada que acompanha a borda.
- **Tipografia cinética** (`src/components/sections/Statement.tsx`): três linhas gigantes que deslizam em sentidos opostos, escalam e inclinam conforme a velocidade da rolagem. É decorativa (`aria-hidden`).
- **Galeria** (`src/components/sections/Gallery.tsx`): faixa horizontal arrastável (mouse e toque) com inércia — ao soltar, o movimento continua e assenta no cartão mais próximo. Também responde a setas do teclado e a gestos horizontais do trackpad; o cartão central cresce e as fotos deslizam em paralaxe.
- **Menu fullscreen** (`src/components/layout/FullscreenMenu.tsx`): botão "Menu" no cabeçalho (a navegação em linha continua lá). Abre por máscara, com links escalonados e fotografia de destaque que troca ao passar o cursor. Esc fecha.
- **Paralaxe** (`src/components/ui/Parallax.tsx`): camadas em profundidades diferentes no hero, no sobre, nos serviços e na chamada final.
- **Reserva simulada** (`src/components/layout/Booking.tsx`): conversa em etapas, estilo WhatsApp, com resumo preenchido ao vivo. A conversa avisa que as reservas estão em desenvolvimento e é apagada por uma borracha (máscara em camadas). Nada é enviado a nenhum servidor. Com "reduzir movimento" a borracha não é animada.

### Cursor e sons

- Cursor: em dispositivos com mouse, o cursor nativo fica oculto e dá lugar a um cursor próprio (`src/components/ui/Cursor.tsx`): ponto que acompanha o ponteiro exatamente e anel que cresce sobre links, exibe rótulos ("Ver", "Arraste") e comprime ao clicar. Em telas de toque e com "reduzir movimento" o cursor nativo permanece.
- Sons: os efeitos são sintetizados no navegador com a Web Audio API (`src/lib/sound.ts`) — não há arquivos de áudio, portanto não há custo nem licença. Há um botão de ligar/desligar no cabeçalho e no menu; a preferência fica salva em `localStorage` (`guacu-grill:sound`). O áudio só começa após o primeiro clique ou tecla.
- Barra de ações do mobile (`src/components/layout/MobileActions.tsx`): atalhos para ligar e traçar a rota, exibidos depois do hero e ocultos no rodapé.

### Deploy na Vercel

`scripts/deploy-vercel.mjs` publica o site pela API REST, sem CLI nem conector:

```bash
VERCEL_TOKEN=... node scripts/deploy-vercel.mjs
```

- Cria (ou reutiliza) o projeto `guacu-grill` como Vite — `npm ci`, `npm run build`, saída `dist`, as mesmas definições de `vercel.json`.
- Envia os arquivos do repositório por SHA (`POST /v2/files`). `node_modules`, `dist`, `.git`, `.vercel`, `.env*` e `*.log` ficam de fora; `package-lock.json` entra.
- Grava `SITE_URL` como variável de ambiente do projeto e refaz o build, para que canonical, `og:url` e sitemap apontem para a URL de produção. Para um domínio próprio: `SITE_URL=https://seudominio.com.br VERCEL_TOKEN=... node scripts/deploy-vercel.mjs`.
- Opções: `--dry-run` (lista arquivos e configurações, sem chamar a API) e `--single` (um único deployment). `VERCEL_PROJECT` e `VERCEL_TEAM_ID` sobrescrevem o nome do projeto e o time.

O token é lido só da variável de ambiente, nunca de um arquivo. Revogue-o depois do deploy.
