#!/usr/bin/env node
/**
 * Otimização de mídia — Guaçu Grill
 *
 * Lê os originais (fotografias reais do Unsplash, ver scripts/images.manifest.json),
 * gera variantes AVIF e WebP em múltiplas larguras, um placeholder desfocado (LQIP)
 * e a imagem de compartilhamento (Open Graph).
 *
 * Uso: npm run images:optimize
 */
import { mkdir, readFile, writeFile, access } from 'node:fs/promises'
import { constants } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const outDir = path.join(root, 'public', 'images')
const lqipFile = path.join(root, 'src', 'assets', 'lqip.json')

const AVIF = { quality: 54, effort: 4, chromaSubsampling: '4:2:0' }
const WEBP = { quality: 74, effort: 4, smartSubsample: true }

const exists = (p) => access(p, constants.F_OK).then(() => true, () => false)
const kb = (n) => `${(n / 1024).toFixed(0)} kB`

// IDs opcionais: `node scripts/optimize-images.mjs hero cta` regenera apenas essas imagens.
const only = process.argv.slice(2).filter((a) => !a.startsWith('-'))

async function main() {
  const manifest = JSON.parse(await readFile(path.join(__dirname, 'images.manifest.json'), 'utf8'))
  if (only.length) manifest.images = manifest.images.filter((i) => only.includes(i.id))
  await mkdir(outDir, { recursive: true })
  await mkdir(path.dirname(lqipFile), { recursive: true })

  const lqip = {}
  let total = 0

  for (const img of manifest.images) {
    const src = path.join(root, img.source)
    if (!(await exists(src))) {
      console.warn(`[skip] original ausente: ${img.source}`)
      continue
    }

    const meta = await sharp(src).metadata()
    const ratio = (meta.height ?? 1) / (meta.width ?? 1)
    const widths = img.widths.filter((w) => w <= (meta.width ?? w))

    for (const w of widths) {
      const h = Math.round(w * ratio)
      const base = sharp(src).resize({ width: w, height: h, fit: 'cover', withoutEnlargement: true })
      const avif = await base.clone().avif(AVIF).toBuffer()
      const webp = await base.clone().webp(WEBP).toBuffer()
      await writeFile(path.join(outDir, `${img.id}-${w}.avif`), avif)
      await writeFile(path.join(outDir, `${img.id}-${w}.webp`), webp)
      total += avif.length + webp.length
      console.log(`  ${img.id}-${w}  avif ${kb(avif.length)}  webp ${kb(webp.length)}`)
    }

    // Placeholder desfocado (LQIP) — usado como fundo até a imagem carregar.
    const blur = await sharp(src)
      .resize({ width: 28 })
      .blur(1.2)
      .webp({ quality: 45 })
      .toBuffer()
    lqip[img.id] = {
      src: `data:image/webp;base64,${blur.toString('base64')}`,
      width: meta.width,
      height: meta.height,
    }
  }

  // Imagem de compartilhamento (Open Graph) a partir do hero.
  const hero = manifest.images.find((i) => i.id === 'hero')
  if (hero && (await exists(path.join(root, hero.source)))) {
    await sharp(path.join(root, hero.source))
      .resize({ width: 1200, height: 630, fit: 'cover', position: 'centre' })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(path.join(root, 'public', 'og-image.jpg'))
    console.log('  og-image.jpg (1200x630)')
  }

  if (only.length && (await exists(lqipFile))) {
    const prev = JSON.parse(await readFile(lqipFile, 'utf8'))
    await writeFile(lqipFile, `${JSON.stringify({ ...prev, ...lqip }, null, 2)}\n`)
  } else {
    await writeFile(lqipFile, `${JSON.stringify(lqip, null, 2)}\n`)
  }
  console.log(`\nOK — ${manifest.images.length} imagens, ${kb(total)} gerados em public/images`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
