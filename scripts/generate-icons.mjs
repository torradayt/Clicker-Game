/**
 * Gera os ícones PNG (apple-touch-icon e PWA) a partir do favicon.svg.
 * Uso: node scripts/generate-icons.mjs
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const favicon = readFileSync(resolve(root, 'public/favicon.svg'), 'utf8')

// Ícones de sistema recebem máscara própria: fundo inteiro, sem cantos arredondados.
const maskable = Buffer.from(favicon.replace('rx="10"', ''))

const targets = [
  ['public/apple-touch-icon.png', 180],
  ['public/icon-192.png', 192],
  ['public/icon-512.png', 512],
]

for (const [file, size] of targets) {
  await sharp(maskable, { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toFile(resolve(root, file))
  console.log(`OK ${file} (${size}x${size})`)
}
