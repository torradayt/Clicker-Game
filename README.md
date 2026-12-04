# Poster Lab

Estúdio de pôster que roda 100% no navegador — nenhuma imagem sai do seu computador.
Sobe como site estático (Vercel, Netlify, GitHub Pages, `python3 -m http.server`).

## O que ele faz

**1. Posterizar**
- Reduz a imagem a poucas cores: automático (quantiza a luminosidade e mantém o matiz), paleta fixa (Bauhaus, Ácido, Sunset, Pastel, Riso, Papel) ou duotone.
- Controle de níveis (2–10), contraste, grão, contorno (sobel) e "deslocamento" de blocos (estética de impressão/VHS).
- Fundo branco, cor sólida ou transparente.

**2. Cortes poligonais (low poly)**
- Malha de Delaunay própria (Bowyer–Watson) + relaxamento de Lloyd: densidade, irregularidade e pontos de borda.
- Cor por face: média, dominante ou posterizada; desvio de tom e saturação por face.
- Traço das arestas com espessura/opacidade, textura (mescla a imagem posterizada dentro de cada polígono) e "só dentro da figura" (recorte pelo alpha).

**3. Stop motion**
- Gera 4–48 frames com deslocamento, giro, escala, "salto" de registro (jitter) e rastro.
- Textura de filme: flicker, grão animado e frames repetidos (hold).
- Prévia tocando em tempo real (espaço) e exportação em **GIF** (encoder próprio, LZW + median cut), **WebM** (MediaRecorder) ou **ZIP de PNGs**.

**4. Retículas**
- Terceiros (regra dos terços + diagonais + margens), quadriculado, pontos, isométrica e halftone (pontos crescem onde a imagem é escura).
- Cor: fixa, amostrada da imagem (dessaturar/escurecer) ou paleta; recorte das linhas pela figura; opção de aplicar também no pôster final.

**Recorte de fundo**: usa o alpha do PNG; para JPG/WEBP há remoção por fundo claro, escuro ou chroma key, com tolerância, limpeza de borda e margem.

## Atalhos

| Tecla | Ação |
| --- | --- |
| `Ctrl+V` | colar imagem do clipboard |
| `Espaço` | tocar/pausar o stop motion |
| `R` | variação aleatória da aba atual |

## Rodar localmente

```bash
npm run dev          # http://localhost:4173
# ou
python3 -m http.server 4173
```

## Deploy

```bash
npx vercel --prod
```

O projeto é estático: `index.html`, `styles.css` e `js/*.js` (ES modules, sem build e sem dependências).
`vercel.json` já define cache dos módulos e headers básicos.

## Estrutura

```
index.html        UI (abas, sliders, paletas)
styles.css        tema
js/app.js         estado, bindings, playback e exportações
js/compose.js     composição da cena (prévia e export usam o mesmo código)
js/pipeline.js    análise da imagem, recorte, posterize, low poly, retículas
js/delaunay.js    triangulação de Delaunay + relaxamento de Lloyd
js/gif.js         encoder GIF89a (quantização + LZW)
js/video.js       gravação WebM
js/util.js        cores, canvas, ZIP, download
```
