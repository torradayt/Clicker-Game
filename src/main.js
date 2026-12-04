import { GIFEncoder } from 'gifenc';
import { createImagePalette, indexImageFrame } from './image-palette.js';
import './style.css';
import { languages, loadLanguage } from './i18n.js';

let currentLanguage = 'pt';
let languageDialog;
function t(text) { const index = languages.pt.ui.indexOf(text); return index < 0 ? text : languages[currentLanguage].ui[index]; }

document.querySelector('#app').innerHTML = `
<div class="app-shell">
  <header class="topbar"><a class="brand" href="#">stopography</a><button id="changeLanguage" class="language-change" type="button" aria-label="Escolher idioma">🇧🇷 Português</button></header>
  <main class="workspace">
    <div class="intro"><h1>Texto em movimento</h1></div>
    <div class="editor">
      <section class="controls" aria-label="Configurações da animação">
        <div class="panel-heading"><h2>Editor</h2><button type="button" id="resetSettings" class="reset-settings">Restaurar ajustes</button></div>
        <div class="divider"></div>
        <div class="content-tabs" role="tablist" aria-label="Tipo de conteúdo"><button type="button" id="textTab" role="tab" aria-selected="true" aria-controls="textControls">Texto</button><button type="button" id="imageTab" role="tab" aria-selected="false" aria-controls="imageControls">Imagem</button></div>
        <div id="textControls" role="tabpanel" aria-labelledby="textTab">
        <label class="field-label" for="text">TEXTO</label><textarea id="text" maxlength="180" spellcheck="false">Ideias em movimento.</textarea><div class="field-helper"><span></span><span id="count">21 / 180</span></div>
        <div class="control-group"><label class="field-label" for="font">FONTE</label><div class="select-wrap"><select id="font"><option>Arial</option><option selected>Archivo Black</option><option>Poppins</option><option>Comic Relief</option><option>Roboto</option><option>Bebas Neue</option><option>DM Serif Display</option><option>Inter</option><option>Lato</option><option>Libre Baskerville</option><option>Lobster</option><option>Montserrat</option><option>Nunito</option><option>Oswald</option><option>Playfair Display</option><option>Raleway</option><option>Rubik</option><option>Space Grotesk</option><option>Space Mono</option><option>Ubuntu</option><option>Georgia</option><option>Courier New</option><option>Verdana</option></select></div><details class="custom-font"><summary id="customFontSummary">Usar fonte personalizada</summary><label class="custom-label" for="fontUrl">OU COLE O LINK DO GOOGLE FONTS</label><input id="fontUrl" class="font-url" type="url" placeholder="https://fonts.googleapis.com/css2?family=..." autocomplete="off"><p class="font-help" id="fontHelp" aria-live="polite">A fonte será aplicada automaticamente.</p></details></div>
        <div class="control-group"><div class="field-label"><label for="color">COR DO TEXTO</label></div><div class="color-row"><label class="color-picker" aria-label="Escolher cor"><input id="color" type="color" value="#ee6b50"></label><input id="hex" class="hex" value="#EE6B50" maxlength="7" aria-label="Cor em hexadecimal"><div class="swatches" aria-label="Cores sugeridas"><button data-color="#ee6b50" style="--swatch:#ee6b50" aria-label="Cor coral"></button><button data-color="#253028" style="--swatch:#253028" aria-label="Cor grafite"></button><button data-color="#6c8462" style="--swatch:#6c8462" aria-label="Cor verde"></button><button data-color="#8e82bd" style="--swatch:#8e82bd" aria-label="Cor lilás"></button></div></div></div>
        </div><div id="imageControls" role="tabpanel" aria-labelledby="imageTab" hidden><label class="image-upload" for="imageFile"><span class="image-upload-title" id="uploadTitle">Escolha uma imagem</span><span id="uploadTypes">PNG, JPG ou WebP · até 10 MB</span><input id="imageFile" type="file" accept="image/png,image/jpeg,image/webp"></label><p id="imageHint" class="image-hint">A imagem fica no seu navegador.</p><p id="imageStatus" class="image-hint" role="status"></p></div>
        <div class="control-group fps-group"><div class="field-label"><label for="fps">QUADROS POR SEGUNDO</label><span id="fpsValue" class="fps-value">8 FPS</span></div><input id="fps" type="range" min="2" max="20" value="8" step="1"><div class="range-labels"><span>MENOS QUADROS</span><span>MAIS QUADROS</span></div></div>
        <div class="control-group"><div class="field-label"><label for="duration">DURAÇÃO DO LOOP</label><span id="durationValue" class="fps-value">2 s</span></div><input id="duration" type="range" min="1" max="5" value="2" step="0.5"><div class="range-labels"><span>1 S</span><span>5 S</span></div></div>
        <div class="control-group"><div class="field-label"><label for="intensity">INTENSIDADE</label><span id="intensityValue" class="fps-value">100%</span></div><input id="intensity" type="range" min="0" max="300" value="100" step="10"><div class="range-labels"><span>PARADO</span><span>MAIS MOVIMENTO</span></div></div>
        <button class="export" id="export">Exportar GIF transparente</button><div class="export-shortcut" id="exportShortcut">Atalho: Ctrl ou ⌘ + Enter</div><p class="export-note" id="exportNote" aria-live="polite"></p><progress id="exportProgress" class="export-progress" max="100" value="0" aria-label="Progresso da exportação" hidden></progress><div id="exportResult" class="export-result" hidden><img id="gifPreview" alt="Prévia do GIF gerado"><a id="downloadGif" class="download-link" download="stopography.gif">Baixar GIF</a><a id="openGif" class="open-link" target="_blank" rel="noopener">Abrir em outra aba</a><p>Se o download for bloqueado, abra o GIF e salve a imagem.</p></div>
      </section>
      <section class="preview-panel" aria-label="Prévia da animação"><div class="preview-heading"><div><h2>Prévia</h2><span class="selected-effect">Efeito: <strong id="currentEffect">Stop motion</strong></span></div><div class="preview-actions"><button type="button" id="previousEffect" class="nav-effect" aria-label="Efeito anterior" title="Efeito anterior">‹</button><button type="button" id="nextEffect" class="nav-effect" aria-label="Próximo efeito" title="Próximo efeito">›</button><button type="button" id="pausePreview" class="preview-action" aria-pressed="false">Pausar</button></div></div><section class="effects-section" aria-label="Escolha um efeito"><div class="effects-title"><div><h2>Efeitos</h2><span id="effectCount">70 efeitos</span></div><div class="effect-actions"><button type="button" id="favoriteEffect" class="favorite-effect" aria-pressed="false">☆ Favoritar</button><button type="button" id="randomEffect" class="random-effect">Surpreenda-me</button></div></div><div class="effect-filters"><label class="sr-only" for="effectSearch">Buscar efeito</label><input id="effectSearch" type="search" placeholder="Buscar efeito..." autocomplete="off"><label class="sr-only" for="effectCategory">Categoria</label><select id="effectCategory"><option value="all">Todas as categorias</option><option>Orgânicos</option><option>Movimento</option><option>Transformação</option><option>Revelação</option><option>Digital</option></select></div><button type="button" id="favoritesFilter" class="favorites-filter" aria-pressed="false">☆ Favoritos</button><div class="effects" role="tablist" aria-label="Efeitos de texto">
      <button type="button" role="tab" aria-selected="true" tabindex="0" data-effect="stop" data-category="Orgânicos">Stop motion</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="wave" data-category="Movimento">Onda</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="bounce" data-category="Movimento">Pulo</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="pulse" data-category="Transformação">Pulsar</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="swing" data-category="Movimento">Balanço</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="typewriter" data-category="Revelação">Máquina de escrever</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="reverse" data-category="Revelação">Revelar ao contrário</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="blink" data-category="Revelação">Piscar</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="spotlight" data-category="Revelação">Holofote</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="pop" data-category="Transformação">Pop</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="flip" data-category="Transformação">Giro 3D</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="flipvertical" data-category="Transformação">Virada vertical</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="stretch" data-category="Transformação">Esticar</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="squeeze" data-category="Transformação">Espremer</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="heartbeat" data-category="Transformação">Batimento</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="breath" data-category="Transformação">Respiração</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="tremor" data-category="Digital">Tremor</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="glitch" data-category="Digital">Glitch</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="vibrate" data-category="Digital">Vibração</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="seismic" data-category="Digital">Terremoto</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="orbit" data-category="Movimento">Órbita</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="pendulum" data-category="Movimento">Pêndulo</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="zigzag" data-category="Movimento">Zigue-zague</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="diagonal" data-category="Movimento">Diagonal</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="float" data-category="Movimento">Flutuar</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="drift" data-category="Movimento">Deriva</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="ripple" data-category="Movimento">Ondulação</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="cascade" data-category="Movimento">Cascata</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="spin" data-category="Transformação">Rodopio</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="screw" data-category="Transformação">Parafuso</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="scatter" data-category="Digital">Dispersar</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="accordion" data-category="Transformação">Sanfona</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="rain" data-category="Movimento">Chuva</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="dance" data-category="Movimento">Dança</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="shuffle" data-category="Movimento">Embaralhar</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="strobe" data-category="Revelação">Estroboscópio</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="wiggle" data-category="Orgânicos">Wiggle</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="liquid" data-category="Orgânicos">Liquid</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="melt" data-category="Orgânicos">Derreter</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="jelly" data-category="Orgânicos">Gelatina</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="mercury" data-category="Orgânicos">Mercúrio</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="bubble" data-category="Orgânicos">Bolhas</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="waterflow" data-category="Orgânicos">Fluxo líquido</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="slime" data-category="Orgânicos">Gosma</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="elastic" data-category="Orgânicos">Elástico</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="organic" data-category="Orgânicos">Orgânico</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="flutter" data-category="Orgânicos">Borboleta</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="swell" data-category="Orgânicos">Maré</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="tornado" data-category="Movimento">Tornado</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="vortex" data-category="Movimento">Vórtice</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="spring" data-category="Movimento">Mola</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="pendulumwave" data-category="Movimento">Pêndulos</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="conveyor" data-category="Movimento">Esteira</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="squash" data-category="Transformação">Amassar</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="perspective" data-category="Transformação">Perspectiva</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="wobble" data-category="Transformação">Wobble</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="zoom" data-category="Transformação">Zoom</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="twist" data-category="Transformação">Torção</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="tracking" data-category="Transformação">Espaçamento</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="rubber" data-category="Transformação">Borracha</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="curtain" data-category="Revelação">Cortina</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="centerreveal" data-category="Revelação">Centro para fora</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="typingdrop" data-category="Revelação">Digitação com queda</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="cascadein" data-category="Revelação">Entrada em cascata</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="blinds" data-category="Revelação">Persianas</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="pixelglitch" data-category="Digital">Falha digital</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="scanline" data-category="Digital">Linhas de varredura</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="scramble" data-category="Digital">Código</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="digitalnoise" data-category="Digital">Ruído digital</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" data-effect="echo" data-category="Digital">Eco</button>
    </div><p id="noEffects" class="no-effects" hidden>Nenhum efeito encontrado. <button type="button" id="clearFilters">Limpar filtros</button></p></section><div class="stage"><canvas id="preview" width="800" height="500" aria-label="Prévia do texto animado"></canvas><span class="empty-preview" id="emptyPreview" hidden>Digite um texto para começar.</span></div><div class="preview-footer"><div class="background-controls" role="group" aria-label="Fundo da prévia"><span>Fundo da prévia</span><button type="button" data-bg="checker" aria-pressed="true">Quadriculado</button><button type="button" data-bg="dark" aria-pressed="false">Escuro</button><button type="button" data-bg="light" aria-pressed="false">Claro</button></div><strong id="frameFps">8 FPS</strong></div></section>
    </div>
  </main>
</div>`;

// Animate UI labels independently of the editable text and the GIF settings.
// The accessible name remains intact; decorative letter spans are hidden from readers.
function animateLabel(element, text) {
  element.setAttribute('aria-label', text.trim());
  const wrapper = document.createElement('span');
  wrapper.className = 'ui-motion';
  wrapper.setAttribute('aria-hidden', 'true');
  [...text].forEach((character, index) => {
    if (/\s/.test(character)) { wrapper.append(document.createTextNode(character)); return; }
    const letter = document.createElement('span');
    letter.className = 'ui-letter';
    letter.textContent = character;
    letter.style.animationDelay = `${-(index % 9) * 0.13}s`;
    wrapper.append(letter);
  });
  element.replaceChildren(wrapper);
}
document.querySelectorAll('.brand, .intro h1, .panel-heading h2, .preview-heading h2, label.field-label, .field-label > label, .custom-label, #export').forEach(element => animateLabel(element, element.textContent));

const $ = (id) => document.getElementById(id);
const graphemeSegmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const graphemes = text => graphemeSegmenter ? [...graphemeSegmenter.segment(text)].map(part => part.segment) : Array.from(text);
const canvas = $('preview');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const fontNames = ['Arial', 'Archivo Black', 'Poppins', 'Comic Relief', 'Roboto', 'Bebas Neue', 'DM Serif Display', 'Inter', 'Lato', 'Libre Baskerville', 'Lobster', 'Montserrat', 'Nunito', 'Oswald', 'Playfair Display', 'Raleway', 'Rubik', 'Space Grotesk', 'Space Mono', 'Ubuntu', 'Georgia', 'Courier New', 'Verdana'];
const fontMap = Object.fromEntries(fontNames.map(name => [name, `${JSON.stringify(name)}, sans-serif`]));
const state = { text: $('text').value, color: $('color').value, font: $('font').value, fps: 8, intensity: 1, effect: 'stop', duration: 2, mode: 'text', image: null };
let start = performance.now();
let paused = false, pausedFrame = 0, revision = 0;

// Image animation uses the same timeline, FPS and intensity as text, but moves
// the whole image rather than treating it as letters.
const imageEffects = new Set(['stop', 'wiggle', 'wave', 'bounce', 'pulse', 'swing', 'liquid', 'glitch', 'orbit', 'float', 'spin', 'jelly', 'zoom']);
function renderImage(context, settings, frame, totalFrames) {
  const image = settings.image;
  if (!image) return;
  const width = context.canvas.width, height = context.canvas.height;
  const factor = Math.min(540 / image.naturalWidth, 300 / image.naturalHeight, 1);
  const w = image.naturalWidth * factor, h = image.naturalHeight * factor;
  const phase = frame / totalFrames * Math.PI * 2, intensity = settings.intensity;
  let dx = 0, dy = 0, angle = 0, sx = 1, sy = 1;
  switch (settings.effect) {
    case 'wiggle': dx = (Math.sin(phase * 3) + Math.sin(phase * 5)) * 3 * intensity; dy = Math.cos(phase * 4) * 4 * intensity; angle = Math.sin(phase * 3) * .045 * intensity; break;
    case 'wave': dy = Math.sin(phase) * 10 * intensity; break;
    case 'bounce': dy = -Math.max(0, Math.sin(phase)) * 14 * intensity; break;
    case 'pulse': sx = sy = 1 + Math.sin(phase) * .07 * intensity; break;
    case 'swing': angle = Math.sin(phase) * .09 * intensity; break;
    case 'glitch': dx = Math.sin(phase * 5) > .6 ? Math.sin(phase * 7) * 10 * intensity : 0; break;
    case 'orbit': dx = Math.cos(phase) * 8 * intensity; dy = Math.sin(phase) * 8 * intensity; break;
    case 'float': dx = Math.cos(phase) * 3 * intensity; dy = Math.sin(phase) * 8 * intensity; break;
    case 'spin': angle = Math.sin(phase) * .24 * intensity; break;
    case 'jelly': sx = 1 + Math.sin(phase) * .08 * intensity; sy = 1 - Math.sin(phase + .4) * .08 * intensity; break;
    case 'zoom': sx = sy = 1 + (1 - Math.cos(phase)) * .06 * intensity; break;
    case 'liquid': break;
    default: dx = Math.round(Math.sin(phase * 2) * 3 * intensity); dy = Math.round(Math.sin(phase) * 4 * intensity); angle = Math.sin(phase) * .025 * intensity;
  }
  context.save(); context.translate(width / 2 + dx, height / 2 + dy); context.rotate(angle); context.scale(sx, sy);
  if (settings.effect === 'liquid' && intensity > 0) {
    const slices = 32;
    for (let i = 0; i < slices; i++) {
      const sourceTop = image.naturalHeight * i / slices;
      const sourceHeight = image.naturalHeight * (i + 1) / slices - sourceTop;
      const destinationTop = -h / 2 + h * i / slices;
      const offset = Math.sin(phase + i / slices * 7) * 6 * intensity;
      context.drawImage(image, 0, sourceTop, image.naturalWidth, sourceHeight, -w / 2 + offset, destinationTop, w, h / slices + .5);
    }
  } else context.drawImage(image, -w / 2, -h / 2, w, h);
  context.restore();
}

// Each character follows its own stepped, periodic path, so the loop closes cleanly.
function render(context, settings, frame, totalFrames) {
  const { width, height } = context.canvas;
  context.clearRect(0, 0, width, height);
  if (settings.mode === 'image') { renderImage(context, settings, frame, totalFrames); return; }
  if (!settings.text) return;
  const family = fontMap[settings.font];
  const lines = settings.text.split('\n');
  let size = 83;
  let layout;
  const calculate = () => {
    context.font = `700 ${size}px ${family}`;
    const result = [];
    for (const paragraph of lines) {
      let line = '';
      for (const word of paragraph.split(/(\s+)/)) {
        if (line && context.measureText(line + word).width > width - 110) {
          result.push(line.trimEnd()); line = word.trimStart();
        } else line += word;
        while (context.measureText(line).width > width - 110 && [...line].length > 1) {
          const chars = [...line]; let part = '';
          while (chars.length && context.measureText(part + chars[0]).width <= width - 110) part += chars.shift();
          result.push(part); line = chars.join('');
        }
      }
      result.push(line);
    }
    return result;
  };
  do { layout = calculate(); if (layout.length * size * 1.25 <= height - 100 || size <= 18) break; size -= 2; } while (true);
  context.fillStyle = settings.color;
  context.direction = 'ltr';
  context.textBaseline = 'middle';
  const lineHeight = size * 1.25;
  const top = height / 2 - (layout.length - 1) * lineHeight / 2;
  let letterIndex = 0;
  const totalLetters = Math.max(1, layout.reduce((sum, line) => sum + [...line].length, 0));
  const time = frame / totalFrames;
  const cycle = time * Math.PI * 2;
  for (let row = 0; row < layout.length; row++) {
    // Keep Arabic-derived scripts in a shaped run instead of drawing isolated letters.
    const chars = /[\u0600-\u08ff]/u.test(layout[row]) ? [layout[row]] : graphemes(layout[row]);
    const widths = chars.map(c => context.measureText(c).width);
    let x = (width - widths.reduce ( (a, b) => a + b, 0)) / 2;
    for (let i = 0; i < chars.length; i++) {
      const phase = frame / totalFrames * Math.PI * 2 + letterIndex * 1.7;
      const intensity = settings.intensity;
      let dx = 0, dy = 0, angle = 0, scaleX = 1, scaleY = 1, visible = true;
      const progress = letterIndex / totalLetters;
      const reveal = time < 0.55 ? time / 0.55 : time < 0.8 ? 1 : (1 - time) / 0.2;
      const random = Math.sin((letterIndex + 1) * 127.1) * 43758.5453 % 1;
      switch (settings.effect) {
        case 'wave':
          dy = Math.sin(phase) * 11 * intensity;
          break;
        case 'bounce':
          dy = -Math.max(0, Math.sin(phase)) * 12 * intensity;
          break;
        case 'pulse':
          scaleX = scaleY = 1 + Math.sin(phase) * 0.1 * intensity;
          break;
        case 'swing':
          angle = Math.sin(phase) * 0.13 * intensity;
          dx = Math.cos(phase) * 2 * intensity;
          break;
        case 'typewriter': visible = intensity === 0 || progress < reveal; break;
        case 'reverse': visible = intensity === 0 || (1 - (letterIndex + 1) / totalLetters) < reveal; break;
        case 'blink': visible = intensity === 0 || Math.sin(cycle) > -0.25; break;
        case 'spotlight': visible = intensity === 0 || Math.abs(progress - (0.5 - 0.5 * Math.cos(cycle))) < 0.22; break;
        case 'pop': scaleX = scaleY = 1 + Math.pow(Math.max(0, Math.sin(phase)), 5) * 0.22 * intensity; break;
        case 'flip': scaleX = 1 - intensity / 3 * (1 - Math.abs(Math.cos(phase))); break;
        case 'flipvertical': scaleY = 1 - intensity / 3 * (1 - Math.abs(Math.cos(phase))); break;
        case 'stretch': scaleY = 1 + Math.sin(phase) * 0.16 * intensity; break;
        case 'squeeze': scaleX = 1 + Math.sin(phase) * 0.12 * intensity; scaleY = 1 - Math.sin(phase) * 0.12 * intensity; break;
        case 'heartbeat': { const beat = Math.pow(Math.max(0, Math.sin(cycle * 2)), 8); scaleX = scaleY = 1 + beat * 0.12 * intensity; break; }
        case 'breath': scaleX = scaleY = 1 + Math.sin(cycle) * 0.08 * intensity; break;
        case 'tremor': dx = Math.round(Math.sin(cycle * 7 + letterIndex * 2) * 3 * intensity); dy = Math.round(Math.cos(cycle * 9 + letterIndex) * 2 * intensity); break;
        case 'glitch': { const glitch = Math.sin(cycle * 5 + letterIndex * 7) > 0.65; dx = glitch ? random * 12 * intensity : 0; scaleX = glitch ? 1 + random * 0.13 * intensity : 1; break; }
        case 'vibrate': dx = Math.sin(cycle * 8 + letterIndex) * 3 * intensity; break;
        case 'seismic': dx = Math.sin(cycle * 7) * 3 * intensity; dy = Math.cos(cycle * 5) * 2 * intensity; angle = Math.sin(cycle * 6) * 0.02 * intensity; break;
        case 'orbit': dx = Math.cos(phase) * 6 * intensity; dy = Math.sin(phase) * 6 * intensity; break;
        case 'pendulum': angle = Math.sin(cycle) * 0.12 * intensity; dy = Math.abs(Math.sin(cycle)) * 3 * intensity; break;
        case 'zigzag': dx = Math.sin(phase) * 7 * intensity; dy = Math.sin(phase * 2) * 5 * intensity; break;
        case 'diagonal': dx = Math.sin(phase) * 7 * intensity; dy = Math.sin(phase) * 7 * intensity; break;
        case 'float': dy = Math.sin(cycle + letterIndex * 0.35) * 8 * intensity; dx = Math.cos(cycle + letterIndex * 0.35) * 2 * intensity; break;
        case 'drift': dx = Math.sin(cycle + letterIndex * 0.35) * 9 * intensity; break;
        case 'ripple': dy = Math.sin(cycle - Math.abs(progress - 0.5) * 12) * 10 * intensity; break;
        case 'cascade': dy = Math.sin(cycle - letterIndex * 0.45) * 10 * intensity; angle = Math.sin(cycle - letterIndex * 0.45) * 0.04 * intensity; break;
        case 'spin': angle = Math.sin(phase) * 0.4 * intensity; break;
        case 'screw': angle = Math.sin(phase) * 0.22 * intensity; scaleX = 1 - Math.abs(Math.sin(phase)) * 0.18 * intensity; break;
        case 'scatter': dx = random * 12 * Math.sin(cycle) * intensity; dy = Math.cos(letterIndex * 31) * 12 * Math.sin(cycle) * intensity; angle = random * 0.15 * Math.sin(cycle) * intensity; break;
        case 'accordion': dx = (progress - 0.5) * Math.sin(cycle) * 24 * intensity; break;
        case 'rain': dy = (Math.sin(phase) + 1) * 7 * intensity; break;
        case 'dance': dy = Math.sin(phase) * 7 * intensity; angle = Math.cos(phase) * 0.12 * intensity; break;
        case 'shuffle': dx = Math.sin(phase + letterIndex * 2) * 6 * intensity; dy = Math.cos(phase * 2) * 4 * intensity; break;
        case 'strobe': visible = intensity === 0 || Math.sin(cycle * 4 + letterIndex * 0.25) > -0.35; break;
        case 'wiggle': dx = (Math.sin(cycle * 3 + letterIndex * 2.1) + Math.sin(cycle * 5 + letterIndex)) * 2 * intensity; dy = Math.cos(cycle * 4 + letterIndex * 1.8) * 3 * intensity; angle = Math.sin(cycle * 3 + letterIndex * 2) * 0.08 * intensity; break;
        case 'liquid': case 'mercury': case 'waterflow': case 'melt': case 'slime': break; // Drawn in horizontal displaced slices below.
        case 'jelly': scaleX = 1 + Math.sin(phase) * 0.13 * intensity; scaleY = 1 - Math.sin(phase + 0.4) * 0.13 * intensity; angle = Math.sin(phase * 2) * 0.04 * intensity; break;
        case 'bubble': scaleX = scaleY = 1 + Math.sin(phase) * 0.08 * intensity; dy = -Math.max(0, Math.sin(phase)) * 9 * intensity; break;
        case 'elastic': scaleX = 1 + (Math.sin(phase) + Math.sin(phase * 3) * 0.3) * 0.1 * intensity; scaleY = 1 - (Math.sin(phase) + Math.sin(phase * 3) * 0.3) * 0.1 * intensity; break;
        case 'organic': dx = (Math.sin(phase) + Math.sin(phase * 2)) * 2 * intensity; dy = (Math.cos(phase) + Math.cos(phase * 3)) * 3 * intensity; angle = Math.sin(phase) * 0.06 * intensity; break;
        case 'flutter': angle = Math.sin(cycle * 4 + letterIndex * 2) * 0.1 * intensity; dy = Math.sin(phase) * 4 * intensity; break;
        case 'swell': dy = Math.sin(cycle - progress * 5) * 9 * intensity; scaleY = 1 + Math.sin(cycle - progress * 5) * 0.08 * intensity; break;
        case 'tornado': dx = Math.sin(phase * 2) * 8 * intensity; dy = Math.cos(phase) * 8 * intensity; angle = Math.sin(phase) * 0.16 * intensity; break;
        case 'vortex': { const amount = Math.sin(cycle) * intensity; dx = (progress - 0.5) * amount * 26; dy = Math.sin(progress * 5 + cycle) * amount * 8; angle = amount * (progress - 0.5) * 0.4; break; }
        case 'spring': dy = -Math.pow(Math.max(0, Math.sin(phase)), 2) * 12 * intensity; scaleY = 1 + Math.sin(phase * 2) * 0.07 * intensity; break;
        case 'pendulumwave': angle = Math.sin(cycle - progress * 7) * 0.18 * intensity; dy = Math.abs(angle) * 12; break;
        case 'conveyor': dx = Math.sin(cycle - progress * 6) * 9 * intensity; angle = Math.sin(cycle - progress * 6) * 0.03 * intensity; break;
        case 'squash': scaleY = 1 - Math.max(0, Math.sin(phase)) * 0.18 * intensity; scaleX = 1 + Math.max(0, Math.sin(phase)) * 0.12 * intensity; break;
        case 'perspective': scaleX = 1 - Math.abs(Math.sin(cycle - progress * 5)) * 0.25 * intensity; dx = Math.sin(cycle - progress * 5) * 4 * intensity; break;
        case 'wobble': angle = (Math.sin(phase) + 0.35 * Math.sin(phase * 3)) * 0.14 * intensity; scaleX = 1 + Math.sin(phase * 2) * 0.04 * intensity; break;
        case 'zoom': scaleX = scaleY = 1 + (0.5 - 0.5 * Math.cos(cycle)) * 0.18 * intensity; break;
        case 'twist': angle = Math.sin(cycle + progress * 7) * 0.22 * intensity; scaleX = 1 - Math.abs(Math.sin(cycle + progress * 7)) * 0.15 * intensity; break;
        case 'tracking': dx = (progress - 0.5) * (1 - Math.cos(cycle)) * 14 * intensity; break;
        case 'rubber': scaleX = 1 + Math.sin(cycle - progress * 4) * 0.14 * intensity; scaleY = 1 - Math.sin(cycle - progress * 4) * 0.14 * intensity; dy = Math.sin(cycle - progress * 4) * 3 * intensity; break;
        case 'curtain': visible = intensity === 0 || Math.abs(progress - 0.5) < reveal / 2; break;
        case 'centerreveal': visible = intensity === 0 || Math.abs(progress - 0.5) < reveal / 2; scaleX = scaleY = 1 + Math.sin(phase) * 0.04 * intensity; break;
        case 'typingdrop': visible = intensity === 0 || progress < reveal; dy = visible ? -Math.max(0, 1 - (reveal - progress) * 8) * 12 * intensity : 0; break;
        case 'cascadein': dy = Math.sin(cycle - progress * 6) * 12 * intensity; scaleY = 1 + Math.sin(cycle - progress * 6) * 0.08 * intensity; break;
        case 'blinds': scaleY = Math.max(0.05, 1 - (1 - Math.abs(Math.cos(phase))) * intensity / 3); break;
        case 'pixelglitch': dx = Math.round(Math.sin(cycle * 5 + letterIndex * 7)) * 4 * intensity; dy = Math.round(Math.cos(cycle * 3 + letterIndex * 5)) * 2 * intensity; break;
        case 'scanline': visible = intensity === 0 || Math.abs(progress - time) > 0.08; dx = Math.abs(progress - time) < 0.16 ? 6 * intensity : 0; break;
        case 'scramble': angle = Math.sin(cycle * 3 + letterIndex * 4) > 0.7 ? random * 0.35 * intensity : 0; dx = angle * 12; break;
        case 'digitalnoise': dx = Math.round(Math.sin(cycle * 9 + letterIndex * 11)) * 2 * intensity; dy = Math.round(Math.sin(cycle * 7 + letterIndex * 3)) * 2 * intensity; break;
        case 'echo': dx = Math.sin(phase) * 5 * intensity; break;
        default:
          dx = Math.round(Math.sin(phase * 2 + letterIndex) * 2 * intensity);
          dy = Math.round(Math.sin(phase) * 3 * intensity);
          angle = Math.sin(phase + letterIndex) * 0.035 * intensity;
      }
      context.save(); context.translate(x + widths[i] / 2 + dx, top + row * lineHeight + dy); context.rotate(angle); context.scale(scaleX, scaleY);
      if (visible) {
        if (['liquid', 'mercury', 'waterflow', 'melt', 'slime'].includes(settings.effect) && intensity > 0 && chars[i].trim()) {
          // Displace narrow horizontal slices of each glyph; both preview and GIF
          // use the same deterministic loop, with no dependency on frame history.
          const band = Math.max(2, size / 14);
          for (let y = -size; y < size; y += band) {
            const wave = Math.sin(cycle + y / size * 5 + letterIndex * 0.7);
            const detail = Math.sin(cycle * 2 - y / size * 8 + letterIndex);
            let offset = (wave * 3 + detail * 1.5) * intensity;
            if (settings.effect === 'mercury') offset = (wave * 2 + detail * 2.5) * intensity;
            if (settings.effect === 'waterflow') offset = Math.sin(cycle - y / size * 8 - letterIndex * 0.35) * 5 * intensity;
            if (settings.effect === 'melt') offset = wave * Math.max(0, y / size + 0.5) * 7 * intensity;
            if (settings.effect === 'slime') offset = (wave * 5 + detail * 2) * intensity;
            context.save(); context.beginPath(); context.rect(-size * 2, y, size * 4, band + 0.5); context.clip(); context.fillText(chars[i], -widths[i] / 2 + offset, 0); context.restore();
          }
        } else {
          if (settings.effect === 'echo' && intensity > 0) { context.save(); context.globalAlpha = 0.7; context.fillText(chars[i], -widths[i] / 2 - 7 * intensity, 0); context.restore(); }
          context.fillText(chars[i], -widths[i] / 2, 0);
        }
      }
      context.restore();
      x += widths[i]; letterIndex++;
    }
  }
}
function tick(now) {
  const total = Math.round(state.fps * state.duration);
  const frame = paused ? Math.min(pausedFrame, total - 1) : Math.floor((now - start) / 1000 * state.fps) % total;
  if (!paused) pausedFrame = frame;
  render(ctx, state, frame, total);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
const effectTabs = [...document.querySelectorAll('[data-effect]')];
let favoritesOnly = false;
let favoriteEffects = new Set();
try {
  const saved = JSON.parse(localStorage.getItem('stopography-favorites') || '[]');
  if (Array.isArray(saved)) favoriteEffects = new Set(saved.filter(id => effectTabs.some(tab => tab.dataset.effect === id)));
} catch { /* Favorites still work in memory if storage is unavailable. */ }
function updateFavoriteButton() {
  const favorite = favoriteEffects.has(state.effect);
  $('favoriteEffect').setAttribute('aria-pressed', String(favorite));
  $('favoriteEffect').textContent = `${favorite ? '★' : '☆'} ${t(favorite ? 'Favoritado' : 'Favoritar')}`;
  $('favoritesFilter').textContent = `☆ ${t('Favoritos')} (${favoriteEffects.size})`;
  $('favoritesFilter').setAttribute('aria-pressed', String(favoritesOnly));
}

function selectEffect(tab, focus = false) {
  state.effect = tab.dataset.effect;
  start = performance.now();
  effectTabs.forEach(item => {
    const active = item === tab;
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
  });
  $('currentEffect').textContent = tab.textContent;
  updateFavoriteButton();
  const effectName = tab.dataset.effect === 'stop' ? 'stopography' : `${tab.dataset.effect}graphy`;
  animateLabel(document.querySelector('.brand'), effectName);
  document.title = effectName;
  const stage = document.querySelector('.stage');
  stage.classList.remove('effect-changed');
  void stage.offsetWidth;
  stage.classList.add('effect-changed');
  if (focus) tab.focus();
  // An older export no longer represents the currently selected effect.
  markDirty();
}
effectTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectEffect(tab));
  tab.addEventListener('keydown', event => {
    const visibleTabs = effectTabs.filter(item => !item.hidden);
    const visibleIndex = visibleTabs.indexOf(tab);
    let next;
    if (event.key === 'ArrowRight') next = (visibleIndex + 1) % visibleTabs.length;
    else if (event.key === 'ArrowLeft') next = (visibleIndex + visibleTabs.length - 1) % visibleTabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = visibleTabs.length - 1;
    else return;
    event.preventDefault();
    selectEffect(visibleTabs[next], true);
  });
});
function normalizeSearch(text) { return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function filterEffects() {
  const query = normalizeSearch($('effectSearch').value.trim());
  const category = $('effectCategory').value;
  let count = 0;
  effectTabs.forEach(tab => {
    const show = (state.mode === 'text' || imageEffects.has(tab.dataset.effect)) && (!favoritesOnly || favoriteEffects.has(tab.dataset.effect)) && (category === 'all' || tab.dataset.category === category) && normalizeSearch(tab.textContent).includes(query);
    tab.hidden = !show;
    if (show) count++;
  });
  // Keep the active effect even when filtered out; the heading makes it clear.
  const visibleTabs = effectTabs.filter(tab => !tab.hidden);
  const selectedVisible = visibleTabs.find(tab => tab.dataset.effect === state.effect);
  visibleTabs.forEach(tab => { tab.tabIndex = tab === (selectedVisible || visibleTabs[0]) ? 0 : -1; });
  $('effectCount').textContent = `${count} ${t('de')} ${state.mode === 'image' ? imageEffects.size : effectTabs.length} ${t('efeitos')}`;
  $('noEffects').hidden = count > 0;
  $('noEffects').firstChild.nodeValue = `${t(favoritesOnly && favoriteEffects.size === 0 ? 'Nenhum favorito por aqui ainda.' : 'Nenhum efeito encontrado.')} `;
}
$('clearFilters').addEventListener('click', () => { $('effectSearch').value = ''; $('effectCategory').value = 'all'; favoritesOnly = false; updateFavoriteButton(); filterEffects(); $('effectSearch').focus(); });
$('effectSearch').addEventListener('input', filterEffects);
$('effectCategory').addEventListener('change', filterEffects);
$('favoriteEffect').addEventListener('click', () => {
  if (favoriteEffects.has(state.effect)) favoriteEffects.delete(state.effect);
  else favoriteEffects.add(state.effect);
  try { localStorage.setItem('stopography-favorites', JSON.stringify([...favoriteEffects])); } catch { /* Private mode: keep the choice for this session. */ }
  updateFavoriteButton(); filterEffects();
});
$('favoritesFilter').addEventListener('click', () => { favoritesOnly = !favoritesOnly; updateFavoriteButton(); filterEffects(); });
function stepEffect(direction) {
  const visible = effectTabs.filter(tab => !tab.hidden);
  if (!visible.length) return;
  const index = visible.findIndex(tab => tab.dataset.effect === state.effect);
  const next = index < 0 ? (direction > 0 ? 0 : visible.length - 1) : (index + direction + visible.length) % visible.length;
  selectEffect(visible[next]);
  visible[next].scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
$('previousEffect').addEventListener('click', () => stepEffect(-1));
$('nextEffect').addEventListener('click', () => stepEffect(1));
updateFavoriteButton();
$('randomEffect').addEventListener('click', () => {
  const candidates = effectTabs.filter(tab => !tab.hidden && tab.dataset.effect !== state.effect);
  if (candidates.length) selectEffect(candidates[Math.floor(Math.random() * candidates.length)]);
});
filterEffects();
$('text').addEventListener('input', e => { state.text = e.target.value; $('count').textContent = `${e.target.value.length} / 180`; if (state.mode === 'text') $('emptyPreview').hidden = Boolean(e.target.value.trim()); });
// Secrets respond only to the whole text, without changing the exported renderer.
const secretLayer = document.createElement('div');
secretLayer.className = 'secret-layer';
secretLayer.setAttribute('aria-live', 'polite');
document.body.append(secretLayer);
let internalTextChange = false;
let lastSecret = '';
let userEditVersion = 0;
let secretTimer;
function setSecretText(value) {
  internalTextChange = true;
  $('text').value = value;
  $('text').dispatchEvent(new Event('input', { bubbles: true }));
  internalTextChange = false;
}
function showSecret(kind, message = '') {
  clearTimeout(secretTimer);
  secretLayer.replaceChildren();
  secretLayer.className = `secret-layer secret-${kind}`;
  if (kind === 'dark') {
    secretLayer.setAttribute('aria-label', 'A tela escureceu temporariamente');
  } else {
    secretLayer.removeAttribute('aria-label');
    const content = document.createElement('div');
    if (kind === 'egg') {
      content.className = 'egg-scene';
      content.setAttribute('aria-label', 'Um ovo choca, revela outro ovo e depois quebra.');
      content.innerHTML = '<span class="egg-first" aria-hidden="true">🥚</span><svg class="egg-crack first-crack" aria-hidden="true" viewBox="0 0 60 30"><path d="M1 13 L12 16 L19 6 L26 21 L34 10 L40 17 L59 11"/></svg><span class="eggshell first-shell shell-left" aria-hidden="true"></span><span class="eggshell first-shell shell-right" aria-hidden="true"></span><span class="egg-second" aria-hidden="true">🥚</span><svg class="egg-crack second-crack" aria-hidden="true" viewBox="0 0 60 30"><path d="M1 13 L12 16 L19 6 L26 21 L34 10 L40 17 L59 11"/></svg><span class="eggshell second-shell shell-left" aria-hidden="true"></span><span class="eggshell second-shell shell-right" aria-hidden="true"></span>';
    } else if (kind === 'verity') {
      content.className = 'verity-scene';
      content.setAttribute('aria-label', "Hey, It's Me!");
      content.innerHTML = '<span class="verity-face" aria-hidden="true"><span class="mouth-closed">🙂</span><span class="mouth-open">😀</span></span><span class="verity-words" aria-hidden="true"><span class="verity-word word-hey">Hey,</span><span class="verity-word word-its">It&#39;s</span><span class="verity-word word-me">Me!</span></span>';
    } else {
      content.className = 'secret-message';
      content.textContent = message;
    }
    secretLayer.append(content);
  }
  secretTimer = setTimeout(() => { secretLayer.replaceChildren(); secretLayer.className = 'secret-layer'; secretLayer.removeAttribute('aria-label'); }, kind === 'egg' ? 4300 : kind === 'verity' ? 2800 : 2000);
}
$('text').addEventListener('input', event => {
  if (internalTextChange || event.isComposing) return;
  userEditVersion++;
  const value = event.target.value;
  if (value === ' ') { lastSecret = ''; setSecretText('space'); return; }
  const key = value.toLocaleLowerCase('en-US');
  if (key === lastSecret) return;
  lastSecret = key;
  if (key === 'easter egg') showSecret('egg');
  else if (key === 'dark') showSecret('dark');
  else if (key === 'text') showSecret('message', "dude, be creative '–'.");
  else if (key === 'stopography') showSecret('message', "yeah, it's me");
  else if (key === 'verity') showSecret('verity');
  else if (key === 'pneumonoultramicroscopicsilicovolcanoconiosis') {
    window.location.assign('https://en.wikipedia.org/wiki/Pneumonoultramicroscopicsilicovolcanoconiosis');
  } else if (key === 'shit') {
    const version = userEditVersion;
    const masked = value.replace(/i/i, '*');
    setSecretText(masked);
    setTimeout(() => {
      // Never overwrite new input if the user continued editing during the joke.
      if (userEditVersion === version && $('text').value === masked) setSecretText(value);
    }, 1400);
  }
});
$('font').addEventListener('change', e => { clearTimeout(fontTimer); fontRequest++; state.font = e.target.value; document.fonts.load(`700 30px ${fontMap[state.font]}`).catch(() => {}); });
$('duration').addEventListener('input', e => { state.duration = Number(e.target.value); start = performance.now(); $('durationValue').textContent = `${e.target.value} s`; });
$('intensity').addEventListener('input', e => { state.intensity = Number(e.target.value) / 100; $('intensityValue').textContent = `${e.target.value}%`; });
let fontTimer, fontRequest = 0;
$('fontUrl').addEventListener('input', () => {
  clearTimeout(fontTimer);
  const request = ++fontRequest;
  const value = $('fontUrl').value.trim();
  if (!value) { $('fontHelp').textContent = t('A fonte será aplicada automaticamente.'); return; }
  $('fontHelp').textContent = t('Verificando o link...');
  fontTimer = setTimeout(async () => {
    try {
      const url = new URL(value);
      let stylesheet, family;
      if (url.protocol !== 'https:') throw new Error(t('Use um link HTTPS do Google Fonts.'));
      if (url.hostname === 'fonts.googleapis.com' && (url.pathname === '/css2' || url.pathname === '/css')) {
        family = url.searchParams.get('family')?.split(':')[0];
        stylesheet = url.href;
      } else if (url.hostname === 'fonts.google.com' && url.pathname.startsWith('/specimen/')) {
        family = decodeURIComponent(url.pathname.slice('/specimen/'.length)).replace(/\+/g, ' ');
        const googleUrl = new URL('https://fonts.googleapis.com/css2');
        googleUrl.searchParams.set('family', family);
        googleUrl.searchParams.set('display', 'swap');
        stylesheet = googleUrl.href;
      } else throw new Error(t('Cole um link de fonts.google.com ou fonts.googleapis.com.'));
      if (!family || family.length > 100 || /[\x00-\x1f]/.test(family)) throw new Error(t('Não foi possível encontrar a família da fonte no link.'));
      const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = stylesheet;
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error(t('Não foi possível carregar a fonte.'))), 10000);
        link.onload = () => { clearTimeout(timeout); resolve(); };
        link.onerror = () => { clearTimeout(timeout); reject(new Error(t('Não foi possível carregar a fonte.'))); };
        document.head.appendChild(link);
      });
      if (request !== fontRequest) { link.remove(); return; }
      const cssFamily = `${JSON.stringify(family)}, sans-serif`;
      const loaded = await document.fonts.load(`700 30px ${cssFamily}`);
      if (request !== fontRequest) { link.remove(); return; }
      if (!loaded.length) { link.remove(); throw new Error(t('Essa fonte não foi encontrada no link.')); }
      fontMap[family] = cssFamily;
      let option = [...$('font').options].find(item => item.value === family);
      if (!option) { option = document.createElement('option'); option.value = family; option.textContent = family; $('font').appendChild(option); }
      $('font').value = family; state.font = family; markDirty();
      $('fontHelp').textContent = `${t('Fonte aplicada:')} ${family}`;
    } catch (error) { if (request === fontRequest) $('fontHelp').textContent = error.message || t('Link inválido.'); }
  }, 600);
});
$('fps').addEventListener('input', e => { state.fps = Number(e.target.value); start = performance.now(); $('fpsValue').textContent = `${state.fps} FPS`; $('frameFps').textContent = `${state.fps} FPS`; });
function setColor(value) { state.color = value; $('color').value = value; $('hex').value = value.toUpperCase(); document.querySelectorAll('[data-color]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.color.toLowerCase() === value.toLowerCase()))); }
$('color').addEventListener('input', e => setColor(e.target.value));
$('hex').addEventListener('input', e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setColor(e.target.value); });
$('hex').addEventListener('blur', () => { $('hex').value = state.color.toUpperCase(); });
document.querySelectorAll('[data-color]').forEach(button => button.addEventListener('click', () => setColor(button.dataset.color)));
function markDirty() {
  revision++;
  if (!$('export').disabled) {
    $('exportResult').hidden = true;
    $('exportNote').textContent = '';
  }
}
for (const id of ['text', 'font', 'color', 'hex', 'fps', 'duration', 'intensity', 'fontUrl']) {
  $(id).addEventListener(id === 'font' ? 'change' : 'input', markDirty);
}
document.querySelectorAll('[data-color]').forEach(button => button.addEventListener('click', markDirty));
let imageLoadRequest = 0;
function setContentMode(mode) {
  if (state.mode === mode) return;
  state.mode = mode;
  $('textControls').hidden = mode !== 'text'; $('imageControls').hidden = mode !== 'image';
  $('textTab').setAttribute('aria-selected', String(mode === 'text'));
  $('imageTab').setAttribute('aria-selected', String(mode === 'image'));
  $('textTab').tabIndex = mode === 'text' ? 0 : -1; $('imageTab').tabIndex = mode === 'image' ? 0 : -1;
  $('emptyPreview').textContent = t(mode === 'image' ? 'Escolha uma imagem para começar.' : 'Digite um texto para começar.');
  $('emptyPreview').hidden = mode === 'image' ? Boolean(state.image) : Boolean(state.text.trim());
  $('effectSearch').value = ''; $('effectCategory').value = 'all'; favoritesOnly = false; updateFavoriteButton();
  if (mode === 'image' && !imageEffects.has(state.effect)) selectEffect(effectTabs.find(tab => tab.dataset.effect === 'stop'));
  filterEffects(); markDirty();
}
$('textTab').addEventListener('click', () => setContentMode('text'));
$('imageTab').addEventListener('click', () => setContentMode('image'));
for (const tab of [$('textTab'), $('imageTab')]) tab.addEventListener('keydown', event => {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  event.preventDefault(); const next = state.mode === 'text' ? $('imageTab') : $('textTab'); next.click(); next.focus();
});
$('imageFile').addEventListener('change', event => {
  const file = event.target.files?.[0];
  const request = ++imageLoadRequest;
  if (!file) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    $('imageStatus').textContent = t('Selecione uma imagem PNG, JPG ou WebP de até 10 MB.'); event.target.value = ''; return;
  }
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    URL.revokeObjectURL(url);
    if (request !== imageLoadRequest) return;
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 40000000) { $('imageStatus').textContent = t('Não foi possível abrir a imagem.'); event.target.value = ''; return; }
    state.image = image;
    $('imageStatus').textContent = `${t('Imagem carregada:')} ${file.name}`;
    if (state.mode === 'image') $('emptyPreview').hidden = true;
    markDirty();
  };
  image.onerror = () => { URL.revokeObjectURL(url); if (request === imageLoadRequest) { $('imageStatus').textContent = t('Não foi possível abrir a imagem.'); event.target.value = ''; } };
  image.src = url;
});
$('pausePreview').addEventListener('click', () => {
  paused = !paused;
  if (!paused) start = performance.now() - pausedFrame / state.fps * 1000;
  $('pausePreview').setAttribute('aria-pressed', String(paused));
  $('pausePreview').textContent = paused ? t('Continuar') : t('Pausar');
});
$('resetSettings').addEventListener('click', () => {
  for (const [id, value] of Object.entries({font: 'Archivo Black', color: '#ee6b50', fps: '8', duration: '2', intensity: '100'})) {
    $(id).value = value;
    $(id).dispatchEvent(new Event(id === 'font' ? 'change' : 'input'));
  }
  $('fontUrl').value = ''; $('fontUrl').dispatchEvent(new Event('input'));
  $('effectSearch').value = ''; $('effectCategory').value = 'all'; favoritesOnly = false; updateFavoriteButton(); filterEffects();
  selectEffect(effectTabs.find(tab => tab.dataset.effect === 'stop'));
});
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !$('export').disabled) {
    event.preventDefault(); $('export').click();
  }
});
// Decorative interactions stay separate from the canvas and exported GIF.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const cursor = document.createElement('div');
cursor.className = 'custom-pointer';
cursor.setAttribute('aria-hidden', 'true');
document.body.append(cursor);
function updateCursorAvailability() {
  const enabled = finePointer.matches && !reducedMotion.matches;
  document.documentElement.classList.toggle('has-custom-pointer', enabled);
  if (!enabled) cursor.classList.remove('is-visible');
}
updateCursorAvailability();
finePointer.addEventListener('change', updateCursorAvailability);
reducedMotion.addEventListener('change', updateCursorAvailability);
document.addEventListener('pointermove', event => {
  if (!finePointer.matches || reducedMotion.matches || event.pointerType !== 'mouse') return;
  cursor.style.left = `${event.clientX}px`;
  cursor.style.top = `${event.clientY}px`;
  cursor.classList.add('is-visible');
  const target = event.target;
  cursor.classList.toggle('is-interactive', Boolean(target.closest('button, a, select, input[type="range"], input[type="color"]')));
  cursor.classList.toggle('is-text', Boolean(target.closest('textarea, input:not([type="range"]):not([type="color"])')));
});
document.addEventListener('pointerout', event => { if (!event.relatedTarget) cursor.classList.remove('is-visible'); });
window.addEventListener('blur', () => cursor.classList.remove('is-visible'));

// Magnetic movement is bounded and only enabled for mouse users.
document.querySelectorAll('.export, .random-effect, .preview-action, .reset-settings, .effects button, .background-controls button, .nav-effect, .favorite-effect, .favorites-filter').forEach(button => {
  button.classList.add('magnetic');
  button.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !finePointer.matches || reducedMotion.matches || button.disabled) return;
    const rect = button.getBoundingClientRect();
    const dx = Math.max(-6, Math.min(6, (event.clientX - rect.left - rect.width / 2) * 0.13));
    const dy = Math.max(-5, Math.min(5, (event.clientY - rect.top - rect.height / 2) * 0.13));
    button.style.setProperty('--magnetic-x', `${dx}px`);
    button.style.setProperty('--magnetic-y', `${dy}px`);
  });
  const reset = () => { button.style.removeProperty('--magnetic-x'); button.style.removeProperty('--magnetic-y'); };
  button.addEventListener('pointerleave', reset);
  button.addEventListener('pointercancel', reset);
  button.addEventListener('blur', reset);
});

const particleLayer = document.createElement('div');
particleLayer.className = 'particle-layer';
particleLayer.setAttribute('aria-hidden', 'true');
document.body.append(particleLayer);
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled || reducedMotion.matches) return;
  const rect = button.getBoundingClientRect();
  const x = event.detail && event.clientX ? event.clientX : rect.left + rect.width / 2;
  const y = event.detail && event.clientY ? event.clientY : rect.top + rect.height / 2;
  const colors = ['#d8f291', '#c7b7f5', '#f49482', '#f6e4a7'];
  for (let i = 0; i < 7; i++) {
    const particle = document.createElement('span');
    const angle = Math.PI * 2 * i / 7;
    const distance = 24 + Math.random() * 22;
    particle.className = 'particle';
    particle.style.left = `${x}px`; particle.style.top = `${y}px`;
    particle.style.backgroundColor = colors[i % colors.length];
    particle.style.setProperty('--particle-x', `${Math.cos(angle) * distance}px`);
    particle.style.setProperty('--particle-y', `${Math.sin(angle) * distance}px`);
    particleLayer.append(particle);
    particle.addEventListener('animationend', () => particle.remove(), { once: true });
    setTimeout(() => particle.remove(), 900);
  }
});

// Preview backgrounds never affect the transparent GIF.
document.querySelectorAll('[data-bg]').forEach(button => button.addEventListener('click', () => {
  document.querySelector('.stage').dataset.bg = button.dataset.bg;
  document.querySelectorAll('[data-bg]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
}));
setColor(state.color);
for (const range of document.querySelectorAll('input[type="range"]')) {
  const updateTrack = () => range.style.setProperty('--range-progress', `${(Number(range.value) - Number(range.min)) / (Number(range.max) - Number(range.min)) * 100}%`);
  range.addEventListener('input', updateTrack);
  updateTrack();
}
let downloadUrl = null;
$('export').addEventListener('click', async () => {
  const button = $('export');
  if (state.mode === 'text' && !state.text.trim()) { $('exportNote').textContent = t('Escreva um texto antes de exportar.'); return; }
  if (state.mode === 'image' && !state.image) { $('exportNote').textContent = t('Escolha uma imagem antes de exportar.'); return; }
  button.disabled = true; $('exportNote').textContent = t('Preparando seu GIF...');
  const settings = { ...state };
  const exportRevision = revision;
  const progress = $('exportProgress'); progress.value = 0; progress.hidden = false;
  $('exportResult').hidden = true;
  try {
    // Do not let an unavailable font server block export indefinitely.
    if (settings.mode === 'text' && document.fonts?.load) await Promise.race([document.fonts.load(`700 30px ${fontMap[settings.font]}`).catch(() => {}), new Promise(resolve => setTimeout(resolve, 2000))]);
    const offscreen = document.createElement('canvas'); offscreen.width = 800; offscreen.height = 500;
    const output = offscreen.getContext('2d', { willReadFrequently: true });
    const gif = GIFEncoder();
    const hex = settings.color.slice(1); const rgb = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
    // GIF transparency is binary. Reserve palette index 0 for transparent pixels.
    let colors;
    let palette = [[0, 0, 0], rgb];
    if (settings.mode === 'image') {
      // Sample the image itself rather than each moving frame: transformations
      // change transparent margins and interpolated pixels, not the source colors.
      const sample = document.createElement('canvas');
      const scale = Math.min(540 / settings.image.naturalWidth, 300 / settings.image.naturalHeight, 1);
      sample.width = Math.max(1, Math.round(settings.image.naturalWidth * scale));
      sample.height = Math.max(1, Math.round(settings.image.naturalHeight * scale));
      const sampleContext = sample.getContext('2d', { willReadFrequently: true });
      sampleContext.drawImage(settings.image, 0, 0, sample.width, sample.height);
      colors = createImagePalette(sampleContext.getImageData(0, 0, sample.width, sample.height).data);
      palette = [[0, 0, 0], ...colors];
    }
    const frames = Math.round(settings.fps * settings.duration);
    // Measure all frames, not just the first one, so no moving letter is cut off.
    let left = offscreen.width, top = offscreen.height, right = -1, bottom = -1;
    for (let frame = 0; frame < frames; frame++) {
      render(output, settings, frame, frames);
      const pixels = output.getImageData(0, 0, offscreen.width, offscreen.height).data;
      for (let y = 0; y < offscreen.height; y++) {
        for (let x = 0; x < offscreen.width; x++) {
          if (pixels[(y * offscreen.width + x) * 4 + 3] >= 128) {
            left = Math.min(left, x); right = Math.max(right, x);
            top = Math.min(top, y); bottom = Math.max(bottom, y);
          }
        }
      }
      if (frame % 4 === 0) { progress.value = Math.round((frame + 1) / frames * 50); $('exportNote').textContent = `${t('Calculando área...')} ${progress.value}%`; await new Promise(resolve => setTimeout(resolve, 0)); }
    }
    if (right < left) throw new Error(t('O texto não contém caracteres visíveis'));
    // Equal padding centers the complete animation on a tightly cropped canvas.
    const padding = 12;
    const gifWidth = right - left + 1 + padding * 2;
    const gifHeight = bottom - top + 1 + padding * 2;
    const cropped = document.createElement('canvas'); cropped.width = gifWidth; cropped.height = gifHeight;
    const cropContext = cropped.getContext('2d', { willReadFrequently: true });
    for (let frame = 0; frame < frames; frame++) {
      render(output, settings, frame, frames);
      cropContext.clearRect(0, 0, gifWidth, gifHeight);
      cropContext.drawImage(offscreen, padding - left, padding - top);
      const pixels = cropContext.getImageData(0, 0, gifWidth, gifHeight).data;
      let indexed;
      if (settings.mode === 'image') {
        indexed = indexImageFrame(pixels, colors);
      } else {
        indexed = new Uint8Array(gifWidth * gifHeight);
        for (let p = 0; p < indexed.length; p++) indexed[p] = pixels[p * 4 + 3] >= 128 ? 1 : 0;
      }
      gif.writeFrame(indexed, gifWidth, gifHeight, { palette: frame === 0 ? palette : null, transparent: true, transparentIndex: 0, delay: settings.duration * 1000 / frames, repeat: 0, dispose: 2 });
      if (frame % 4 === 0) { progress.value = 50 + Math.round((frame + 1) / frames * 50); $('exportNote').textContent = `${t('Gerando GIF...')} ${progress.value}%`; await new Promise(resolve => setTimeout(resolve, 0)); }
    }
    gif.finish();
    const url = URL.createObjectURL(new Blob([gif.bytes()], { type: 'image/gif' }));
    const link = $('downloadGif');
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = url;
    link.href = url;
    $('openGif').href = url;
    $('gifPreview').src = url;
    $('exportResult').hidden = false;
    // The link remains available for a direct user click if the browser blocks
    // a download triggered after asynchronous encoding (common in previews).
    link.click();
    $('exportNote').textContent = exportRevision === revision ? t('Seu GIF está pronto!') : t('GIF gerado com os ajustes anteriores. Exporte novamente para atualizar.');
  } catch (error) { console.error('Erro ao exportar GIF:', error); $('exportNote').textContent = `${t('Não foi possível gerar o GIF:')} ${t(error.message || t('Link inválido.'))}`; }
  finally { button.disabled = false; progress.hidden = true; }
});

// Surprise the user only after a full minute without page activity. Videos are loaded
// on demand, autoplay muted for browser compatibility, and removed on close.
const pingPongVideos = [
  { id: 'Xp2QbJrbzMw', title: 'Longest Table Tennis Rally Ever!' },
  { id: '_27NCs_NheI', title: 'World’s Longest Table Tennis Rally' },
  { id: 'I4hdZyD5GM8', title: 'The Longest Table Tennis Rally of All Time' },
  { id: 'kAvNZ8zBQLE', title: 'Best Table Tennis Rallies Ever' },
  { id: '2-xhbayugiY', title: 'Table Tennis Top 13 Impossible Rallies' }
];
const idleDialog = document.createElement('dialog');
idleDialog.className = 'idle-dialog';
idleDialog.setAttribute('aria-labelledby', 'idleTitle');
idleDialog.innerHTML = `<h2 id="idleTitle" class="sr-only">Vídeo de pingue-pongue</h2><button type="button" class="idle-close" aria-label="Fechar vídeo">×</button><div class="idle-video"></div>`;
document.body.append(idleDialog);
const idleVideo = idleDialog.querySelector('.idle-video');
let idleTimer;
let lastVideoId = null;
function scheduleIdleSurprise() {
  clearTimeout(idleTimer);
  if (document.hidden || idleDialog.open || languageDialog?.open) return;
  idleTimer = setTimeout(() => {
    if (document.hidden || idleDialog.open || languageDialog?.open || $('export').disabled) { scheduleIdleSurprise(); return; }
    const candidates = pingPongVideos.filter(video => video.id !== lastVideoId);
    const video = candidates[Math.floor(Math.random() * candidates.length)];
    lastVideoId = video.id;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&mute=1&playsinline=1`;
    iframe.title = video.title;
    iframe.allow = 'autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    idleVideo.replaceChildren(iframe);
    idleDialog.showModal();
    idleDialog.querySelector('.idle-close').focus();
  }, 60000);
}
// Any interaction starts a fresh one-minute countdown, not just typing.
for (const eventName of ['keydown', 'input', 'pointermove', 'pointerdown', 'touchstart', 'wheel']) {
  document.addEventListener(eventName, scheduleIdleSurprise, { passive: true });
}
// Capture scrolls in both the document and scrollable effect/language lists.
document.addEventListener('scroll', scheduleIdleSurprise, { capture: true, passive: true });
document.addEventListener('visibilitychange', scheduleIdleSurprise);
idleDialog.querySelector('.idle-close').addEventListener('click', () => idleDialog.close());
idleDialog.addEventListener('close', () => { idleVideo.replaceChildren(); scheduleIdleSurprise(); });
// Keep category values stable when their visible labels change.
const categoryOptions = [...$('effectCategory').options];
categoryOptions.forEach(option => { if (!option.hasAttribute('value')) option.value = option.textContent; });
const defaultEffectNames = effectTabs.map(tab => tab.textContent);
const sampleTexts = new Set(Object.values(languages).map(language => language.sample));
function applyLanguage(code) {
  const previous = currentLanguage;
  currentLanguage = code;
  document.documentElement.lang = code === 'pt' ? 'pt-BR' : code === 'pirate' ? 'en' : code;
  document.documentElement.dir = ['ar', 'he', 'fa', 'ur'].includes(code) ? 'rtl' : 'ltr';
  const label = (selector, source) => { const element = document.querySelector(selector); if (element) animateLabel(element, t(source)); };
  const text = (selector, source) => { const element = document.querySelector(selector); if (element) element.textContent = t(source); };
  label('.intro h1', 'Texto em movimento'); label('.panel-heading h2', 'Editor');
  label('label[for="text"]', 'TEXTO'); label('label[for="font"]', 'FONTE');
  label('label[for="fontUrl"]', 'OU COLE O LINK DO GOOGLE FONTS');
  label('label[for="color"]', 'COR DO TEXTO'); label('label[for="fps"]', 'QUADROS POR SEGUNDO');
  label('label[for="duration"]', 'DURAÇÃO DO LOOP'); label('label[for="intensity"]', 'INTENSIDADE');
  label('#export', 'Exportar GIF transparente'); label('.preview-heading h2', 'Prévia');
  text('#resetSettings', 'Restaurar ajustes'); text('#fontHelp', 'A fonte será aplicada automaticamente.');
  text('#downloadGif', 'Baixar GIF'); text('#openGif', 'Abrir em outra aba'); text('.export-result p', 'Se o download for bloqueado, abra o GIF e salve a imagem.');
  text('#pausePreview', paused ? 'Continuar' : 'Pausar'); text('.effects-title h2', 'Efeitos'); text('#randomEffect', 'Surpreenda-me');
  text('#textTab', 'Texto'); text('#imageTab', 'Imagem'); text('#uploadTitle', 'Escolha uma imagem'); text('#uploadTypes', 'PNG, JPG ou WebP · até 10 MB'); text('#imageHint', 'A imagem fica no seu navegador.');
  document.querySelector('.content-tabs').setAttribute('aria-label', t('Tipo de conteúdo'));
  $('emptyPreview').textContent = t(state.mode === 'image' ? 'Escolha uma imagem para começar.' : 'Digite um texto para começar.');
  text('#customFontSummary', 'Usar fonte personalizada'); text('#exportShortcut', 'Atalho: Ctrl ou ⌘ + Enter'); updateFavoriteButton();
  for (const [id, phrase] of [['previousEffect', 'Efeito anterior'], ['nextEffect', 'Próximo efeito']]) { $(id).setAttribute('aria-label', t(phrase)); $(id).title = t(phrase); }
  text('#clearFilters', 'Limpar filtros');
  text('.background-controls > span', 'Fundo da prévia');
  ['Quadriculado', 'Escuro', 'Claro'].forEach((value, index) => { document.querySelectorAll('[data-bg]')[index].textContent = t(value); });
  const rangeTexts = document.querySelectorAll('.range-labels');
  ['MENOS QUADROS','MAIS QUADROS'].forEach((value, index) => { rangeTexts[0].children[index].textContent = t(value); });
  ['PARADO','MAIS MOVIMENTO'].forEach((value, index) => { rangeTexts[2].children[index].textContent = t(value); });
  $('effectSearch').placeholder = t('Buscar efeito...');
  const categories = ['Todas as categorias','Orgânicos','Movimento','Transformação','Revelação','Digital'];
  categoryOptions.forEach((option, index) => { option.textContent = t(categories[index]); });
  effectTabs.forEach((tab, index) => { tab.textContent = languages[code].effects?.[index] || defaultEffectNames[index]; });
  const selected = effectTabs.find(tab => tab.dataset.effect === state.effect);
  $('currentEffect').textContent = selected.textContent;
  document.querySelector('.selected-effect').firstChild.nodeValue = `${t('Efeito:')} `;
  document.querySelector('#noEffects').firstChild.nodeValue = `${t('Nenhum efeito encontrado.')} `;
  const attributes = [
    ['.controls','aria-label','Configurações da animação'], ['.preview-panel','aria-label','Prévia da animação'],
    ['.effects-section','aria-label','Escolha um efeito'], ['.effects','aria-label','Efeitos de texto'],
    ['label[for="effectSearch"]','aria-label','Buscar efeito'], ['label[for="effectCategory"]','aria-label','Categoria'],
    ['.color-picker','aria-label','Escolher cor'], ['#hex','aria-label','Cor em hexadecimal'], ['.swatches','aria-label','Cores sugeridas'],
    ['#exportProgress','aria-label','Progresso da exportação'], ['#idleTitle', 'textContent','Vídeo de pingue-pongue'],
    ['.idle-close','aria-label','Fechar vídeo'], ['#preview','aria-label','Prévia do texto animado'], ['#gifPreview','alt','Prévia do GIF gerado'],
    ['.background-controls','aria-label','Fundo da prévia'], ['#changeLanguage','aria-label','Escolher idioma']
  ];
  attributes.forEach(([selector, attribute, source]) => { const element = document.querySelector(selector); if (element) { if (attribute === 'textContent') element.textContent = t(source); else element.setAttribute(attribute, t(source)); } });
  document.querySelectorAll('[data-color]').forEach((button, index) => button.setAttribute('aria-label', t(['Cor coral','Cor grafite','Cor verde','Cor lilás'][index])));
  $('changeLanguage').textContent = `${languages[code].flag} ${languages[code].name}`.trim();
  if (sampleTexts.has($('text').value)) setSecretText(languages[code].sample);
  if (previous !== code) { $('exportResult').hidden = true; $('exportNote').textContent = ''; }
  filterEffects();
}
languageDialog = document.createElement('dialog');
languageDialog.className = 'language-dialog';
languageDialog.setAttribute('aria-labelledby', 'languageTitle');
languageDialog.innerHTML = `<div class="language-logo">stopography</div><h1 id="languageTitle">Escolha seu idioma<br><span>Choose your language</span></h1><label class="sr-only" for="languageSearch">Search languages</label><input id="languageSearch" class="language-search" type="search" placeholder="Buscar idioma / Search languages" autocomplete="off"><p class="language-notice">Alguns idiomas precisam de internet / Some languages require internet</p><p id="languageStatus" class="language-status" aria-live="polite"></p><div class="language-grid">${Object.entries(languages).map(([code, language]) => `<button type="button" data-language="${code}">${language.flag ? `<span class="language-flag" aria-hidden="true">${language.flag}</span>` : ''}<span>${language.name}</span></button>`).join('')}</div><p id="noLanguage" class="language-notice" hidden>No languages found / Nenhum idioma encontrado</p>`;
document.body.append(languageDialog);
languageDialog.addEventListener('cancel', event => event.preventDefault());
const languageButtons = [...languageDialog.querySelectorAll('[data-language]')];
$('languageSearch').addEventListener('input', event => {
  const query = normalizeSearch(event.target.value.trim());
  let found = 0;
  languageButtons.forEach(button => {
    const language = languages[button.dataset.language];
    const show = normalizeSearch(`${language.name} ${button.dataset.language}`).includes(query);
    button.hidden = !show;
    if (show) found++;
  });
  $('noLanguage').hidden = found > 0;
});
languageButtons.forEach(button => button.addEventListener('click', async () => {
  const code = button.dataset.language;
  const status = $('languageStatus');
  languageButtons.forEach(item => { item.disabled = true; });
  status.textContent = languages[code].needsTranslation ? 'Carregando tradução... / Loading translation...' : '';
  try {
    // Only the built-in interface strings go to the translation service.
    await loadLanguage(code);
    sampleTexts.add(languages[code].sample);
    applyLanguage(code);
    languageDialog.close();
    scheduleIdleSurprise();
    $('text').focus({ preventScroll: true });
  } catch (error) {
    console.error('Could not load language:', error);
    status.textContent = 'Não foi possível carregar. Verifique sua conexão e tente novamente. / Could not load. Check your connection and try again.';
  } finally {
    languageButtons.forEach(item => { item.disabled = false; });
  }
}));
$('changeLanguage').addEventListener('click', () => { clearTimeout(idleTimer); $('languageStatus').textContent = ''; languageDialog.showModal(); });
languageDialog.showModal();
