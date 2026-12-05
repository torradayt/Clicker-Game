# Boardify

**Create it. Connect it. Animate it.**

An interactive whiteboard and motion-graphics studio for building collage stories on an
infinite canvas, wiring the pieces into a narrative, and exporting the result as a real
MP4 film.

![Boardify](docs/hero.png)

---

## What it does

### Infinite canvas
Zoom (5%–600%), pan, snap and align guides, rulers, multi-select, marquee, duplicate,
group / ungroup, lock / hide, layers panel with reordering, and full undo / redo with
coalesced history. Keyboard-first: `V H I T Y S C K E` for tools, `⌘Z / ⇧⌘Z`, `⌘D`,
`⌘G`, `⌘A`, `L` to lock, `0` to reset zoom, `⇧1` to frame the board.

### Canvas surface
Solid fills, two-stop gradients, and a library of procedurally generated paper, fabric,
grain and print textures — each with intensity, scale, rotation, opacity, repeat and an
overlay tint. Corner vignette and film grain finish the stage.

### Collage system
Import from disk (click or drag-and-drop anywhere) or paste an image URL. Every image gets
**Choppy Crop**, a real geometric edge engine that generates hand-cut silhouettes — scissor
lines, torn paper, geometric, organic, magazine and rough — with intensity, irregularity
count, imperfection size, softness, border thickness, seeded randomness and a "randomize
cut" action. On top of that: eight per-image print textures (magazine, newsprint, photo
paper, recycled, photocopy, grain, crumpled, halftone), blend modes, paper frames
(polaroid / tape / film / sticker), captions and tonal adjustments.

### Elements
Images, text, titles, shapes (13 forms), doodle stickers, arrows and decorative marks.
Each one supports position, size, rotation, opacity, shadow, per-element blending and
**Enable Stop Motion**.

### Stop Motion
A real stepped-animation engine: FPS, intensity, position / rotation / scale variance,
irregularity, per-channel toggles, and four presets (Subtle, Handmade, Chaotic, Paper
Cutout). A live preview strip shows the actual motion, and the effect bakes into both
Preview Mode and the MP4.

### Connections
Miro-style edge ports on every element. Drag from one edge to another to link them; links
stay attached as elements move. Each connection has path type (straight, curved, elbow,
loop), line style (solid, dashed, dotted, dash-dot), thickness, opacity, color, start and
end arrowheads, an optional animation (flow, pulse, march) and a depth (behind / in front),
plus a text label.

### Preview Mode
Pick a start element and the camera walks the connected story A → B → C → D: fit framing,
eased transitions along auto / linear / arc paths, per-shot hold time, transition speed,
zoom intensity, opening and closing shots, a subtle spotlight dim, and a highlight
treatment for the active piece. An optional handheld pass adds a very discreet organic
drift — intensity, speed, rotation and movement amounts, or off entirely.

### MP4 export
Frames are rendered by the exact same canvas engine as Preview Mode and encoded with
WebCodecs H.264, muxed to a real `.mp4` with `mp4-muxer`. Resolution (720p → 4K), frame
rate (24 / 30 / 60), bitrate, live progress with ETA, a preview player and a download
button. No simulated or pre-baked output.

### Projects
Boards autosave to IndexedDB with thumbnails, can be renamed, duplicated, deleted and
reopened without data loss, and images are stored as blobs alongside the project.

---

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production bundle into dist/
npm run preview  # serve the production bundle
```

Deploys to Vercel as-is (`vercel.json` sets the framework, build command and SPA
rewrites). `api/img.ts` is a serverless image proxy so third-party collage images can be
fetched CORS-free — required for reading the canvas back during export.

## Architecture

```
src/
  types.ts              domain model (project, elements, connections, preview, export)
  store/boardStore.ts   zustand store: project, selection, view, history, playback
  lib/
    renderer.ts         canvas scene renderer shared by preview + export
    choppy.ts           Choppy Crop edge generation
    textures.ts         procedural paper / fabric / print tiles
    stopmotion.ts       stepped-motion transform sampler
    camera.ts           sequence plan builder + eased camera sampler
    exporter.ts         WebCodecs encode + MP4 mux
    storage.ts          IndexedDB projects (with image blobs)
    images.ts           import, load, proxy fetching
  components/           board, elements, connections, top bar, toolbar, preview stage
  panels/               inspector panels per element type
  modals/               shape / sticker / image / texture / projects / onboarding
  styles/               design system, board, chrome, panels, overlays
```

Rendering is split in two cooperating paths that share one data model: the DOM/SVG editor
(for crisp, interactive editing) and the canvas renderer (for preview and export), so what
you compose is what gets filmed.

## Licence

Fonts: Instrument Serif, Manrope, Space Mono, Caveat (SIL Open Font License).
Textures and collage artwork are generated procedurally at runtime — no third-party assets.
