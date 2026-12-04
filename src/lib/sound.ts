/**
 * Efeitos sonoros sintetizados em tempo real com a Web Audio API.
 *
 * Não há arquivos de áudio: os sons são gerados no navegador, sem custo
 * nem licença de uso. O contexto de áudio só é criado após o primeiro
 * gesto do usuário (exigência dos navegadores) e a preferência fica
 * salva em localStorage.
 */

export type SfxName = 'hover' | 'click' | 'open' | 'close' | 'next' | 'prev' | 'success' | 'section' | 'erase'

/** Volume geral (0–1). Os sons individuais já têm ganho baixo. */
const VOLUME = 0.5
const STORAGE_KEY = 'guacu-grill:sound'

/** Intervalo mínimo entre repetições do mesmo som (ms). */
const GAPS: Record<SfxName, number> = {
  hover: 70,
  click: 40,
  open: 120,
  close: 120,
  next: 90,
  prev: 90,
  success: 200,
  section: 380,
  erase: 1500,
}

let ctx: AudioContext | null = null
let master: GainNode | null = null
let enabled = readPreference()
const listeners = new Set<() => void>()
const lastPlayed = new Map<SfxName, number>()

function readPreference(): boolean {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === null ? true : stored === '1'
  } catch {
    return true
  }
}

function syncDataset(): void {
  if (typeof document !== 'undefined') document.documentElement.dataset.sound = enabled ? 'on' : 'off'
}

syncDataset()

export function isSoundEnabled(): boolean {
  return enabled
}

/** Assina mudanças da preferência (para `useSyncExternalStore`). */
export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setSoundEnabled(value: boolean): void {
  if (value === enabled) return
  enabled = value
  try {
    localStorage.setItem(STORAGE_KEY, value ? '1' : '0')
  } catch {
    /* armazenamento indisponível — a preferência vale só para esta sessão */
  }
  syncDataset()
  if (ctx) {
    if (value) void ctx.resume().catch(() => undefined)
    else void ctx.suspend().catch(() => undefined)
  }
  listeners.forEach((listener) => listener())
}

/** Cria ou retoma o contexto de áudio. Chamar dentro de um gesto do usuário. */
export function unlockSound(): void {
  if (!enabled) return

  if (!ctx) {
    const AudioCtx =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    ctx = new AudioCtx()
    // Ganho geral. Cada som foi calibrado com pico entre 0,07 e 0,22, de modo
    // que a soma de vários sons simultâneos não estoure o volume.
    master = ctx.createGain()
    master.gain.value = VOLUME
    master.connect(ctx.destination)
  }

  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
}

/** Toca um efeito sonoro (não faz nada se o som estiver desativado ou bloqueado). */
export function playSfx(name: SfxName): void {
  if (!enabled || !ctx || !master) return

  const now = performance.now()
  if (now - (lastPlayed.get(name) ?? 0) < GAPS[name]) return
  lastPlayed.set(name, now)

  const context = ctx
  const output = master

  if (context.state === 'running') {
    renderSfx(context, output, name)
    return
  }

  // Contexto ainda iniciando (primeiro gesto): toca assim que estiver pronto.
  void context
    .resume()
    .then(() => {
      if (enabled) renderSfx(context, output, name)
    })
    .catch(() => undefined)
}

interface ToneOptions {
  freq: number
  /** Frequência final (deslize exponencial). */
  to?: number
  duration: number
  type?: OscillatorType
  gain: number
  attack?: number
  delay?: number
}

function tone(context: BaseAudioContext, dest: AudioNode, { freq, to, duration, type = 'sine', gain, attack = 0.006, delay = 0 }: ToneOptions): void {
  const start = context.currentTime + delay
  const osc = context.createOscillator()
  const env = context.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, start + duration)

  env.gain.setValueAtTime(0.0001, start)
  env.gain.exponentialRampToValueAtTime(gain, start + attack)
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration)

  osc.connect(env).connect(dest)
  osc.start(start)
  osc.stop(start + duration + 0.03)
}

interface NoiseOptions {
  /** Frequência inicial do filtro (Hz). */
  from: number
  /** Frequência final do filtro (Hz). */
  to: number
  duration: number
  gain: number
  q?: number
  delay?: number
}

/** Ruído branco filtrado com varredura de frequência: "sopro" de movimento. */
function noise(context: BaseAudioContext, dest: AudioNode, { from, to, duration, gain, q = 0.8, delay = 0 }: NoiseOptions): void {
  const start = context.currentTime + delay
  const length = Math.max(1, Math.floor(context.sampleRate * duration))
  const buffer = context.createBuffer(1, length, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1

  const source = context.createBufferSource()
  source.buffer = buffer

  const filter = context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, start)
  filter.frequency.exponentialRampToValueAtTime(to, start + duration)

  const env = context.createGain()
  env.gain.setValueAtTime(0.0001, start)
  env.gain.exponentialRampToValueAtTime(gain, start + duration * 0.35)
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration)

  source.connect(filter).connect(env).connect(dest)
  source.start(start)
  source.stop(start + duration + 0.03)
}

/**
 * Agenda um efeito sonoro em qualquer contexto de áudio.
 * Exportada para permitir a renderização offline (testes de nível).
 */
export function renderSfx(context: BaseAudioContext, dest: AudioNode, name: SfxName): void {
  switch (name) {
    case 'hover':
      // Toque curtíssimo e agudo, com leve variação de altura.
      tone(context, dest, { freq: 1900 + Math.random() * 400, duration: 0.04, gain: 0.14 })
      break
    case 'click':
      tone(context, dest, { freq: 620, to: 300, duration: 0.09, type: 'triangle', gain: 0.42 })
      noise(context, dest, { from: 4200, to: 2200, duration: 0.035, gain: 0.19, q: 0.9 })
      break
    case 'open':
      noise(context, dest, { from: 380, to: 2600, duration: 0.3, gain: 0.49, q: 0.7 })
      tone(context, dest, { freq: 294, to: 587, duration: 0.2, gain: 0.35, delay: 0.02 })
      break
    case 'close':
      noise(context, dest, { from: 2400, to: 420, duration: 0.24, gain: 0.37, q: 0.7 })
      tone(context, dest, { freq: 494, to: 262, duration: 0.16, gain: 0.31 })
      break
    case 'next':
      noise(context, dest, { from: 900, to: 3200, duration: 0.18, gain: 0.54, q: 1.1 })
      break
    case 'prev':
      noise(context, dest, { from: 3200, to: 900, duration: 0.18, gain: 0.54, q: 1.1 })
      break
    case 'success':
      // Duas notas ascendentes (Lá5 → Mi6).
      tone(context, dest, { freq: 880, duration: 0.18, gain: 0.43 })
      tone(context, dest, { freq: 1318.51, duration: 0.3, gain: 0.43, delay: 0.09 })
      break
    case 'section':
      // Grave discreto ao mudar de seção.
      tone(context, dest, { freq: 196, to: 146.83, duration: 0.24, gain: 0.24 })
      break
    case 'erase':
      // Quatro passadas de borracha: ruído abafado, alternando o sentido.
      for (let i = 0; i < 4; i += 1) {
        const forward = i % 2 === 0
        noise(context, dest, {
          from: forward ? 600 : 1300,
          to: forward ? 1300 : 600,
          duration: 0.5,
          gain: 0.36,
          q: 0.8,
          delay: i * 0.7,
        })
      }
      break
  }
}
