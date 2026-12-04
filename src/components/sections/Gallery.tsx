import { useCallback, useEffect, useRef, useState } from 'react'
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from 'framer-motion'
import { site, type GalleryItem } from '../../content/site'
import { EASE } from '../../lib/motion'
import { playSfx } from '../../lib/sound'
import { cn } from '../../lib/utils'
import { ArrowLeft, ArrowRight } from '../ui/Icons'
import { Magnetic } from '../ui/Magnetic'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'
import { SmartImage } from '../ui/SmartImage'

interface GalleryProps {
  onOpen: (index: number) => void
}

/** Movimento máximo (px) para que um toque ainda seja considerado clique. */
const TAP_SLOP = 8
/** Resistência ao ultrapassar os limites (0 = trava, 1 = livre). */
const OVERSCROLL = 0.3
/** Tempo (s) usado para projetar onde o movimento termina. */
const PROJECTION = 0.22
/** Velocidade máxima (px/s) entregue à mola. */
const MAX_VELOCITY = 3200
const WHEEL_SETTLE = 160

const twoDigits = (value: number) => String(value).padStart(2, '0')

interface Metrics {
  /** Posição de `x` que centraliza cada cartão. */
  centers: number[]
  /** Deslocamento máximo (positivo) da faixa. */
  max: number
  cardWidth: number
}

const EMPTY_METRICS: Metrics = { centers: [], max: 0, cardWidth: 1 }

interface Sample {
  t: number
  x: number
}

interface DragState {
  down: boolean
  dragging: boolean
  pointerId: number
  startX: number
  startOffset: number
  moved: number
  samples: Sample[]
}

/** Velocidade do ponteiro (px/ms) ao soltar; 0 se ele parou antes. */
function releaseVelocity(samples: Sample[]): number {
  const last = samples[samples.length - 1]
  if (!last || performance.now() - last.t > 90) return 0
  let first = samples[0]
  for (const sample of samples) {
    if (last.t - sample.t <= 100) {
      first = sample
      break
    }
  }
  const elapsed = last.t - first.t
  return elapsed > 0 ? (last.x - first.x) / elapsed : 0
}

interface CardProps {
  item: GalleryItem
  index: number
  total: number
  x: MotionValue<number>
  center: number
  cardWidth: number
  active: boolean
  onOpen: (index: number) => void
  onFocus: (index: number) => void
}

function Card({ item, index, total, x, center, cardWidth, active, onOpen, onFocus }: CardProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const reduce = useReducedMotion()
  // A margem extra evita que o último cartão (fora da tela) só apareça ao ser arrastado.
  const inView = useInView(ref, { once: true, amount: 0.12, margin: '0px 160px 0px 160px' })
  const shown = inView || reduce === true

  const span = Math.max(cardWidth, 1)
  // O cartão mais próximo do centro cresce; a foto desliza no sentido contrário ao da faixa.
  const scale = useTransform(x, [-(center + span), -center, -(center - span)], [0.88, 1, 0.88])
  const imageX = useTransform(x, [-(center + span), -(center - span)], ['-8%', '8%'])

  return (
    <motion.button
      ref={ref}
      type="button"
      data-cursor="view"
      aria-label={`Ampliar imagem ${index + 1} de ${total}: ${item.title}`}
      onClick={() => onOpen(index)}
      onFocus={() => onFocus(index)}
      style={reduce ? undefined : { scale }}
      className={cn(
        'group relative w-[74vw] shrink-0 overflow-hidden rounded-[1.75rem] bg-coal-soft text-left select-none sm:w-[46vw] lg:w-[30vw] 2xl:w-[24vw]',
        reduce && (active ? 'scale-100' : 'scale-[0.9]'),
      )}
    >
      <motion.span
        className="block aspect-[4/5] w-full overflow-hidden"
        initial={reduce ? false : { clipPath: 'inset(12% 12% 12% 12% round 1.75rem)' }}
        animate={{ clipPath: shown ? 'inset(0% 0% 0% 0% round 1.75rem)' : 'inset(12% 12% 12% 12% round 1.75rem)' }}
        transition={{ duration: 1.3, ease: EASE.expo }}
      >
        <motion.span className="block h-full w-full will-change-transform" style={reduce ? undefined : { x: imageX }}>
          <span className="block h-full w-full transition-transform duration-1000 ease-expo group-hover:scale-105">
            <SmartImage
              id={item.image}
              sizes="(min-width: 1536px) 24vw, (min-width: 1024px) 30vw, 74vw"
              imgClassName="scale-[1.2]"
            />
          </span>
        </motion.span>
      </motion.span>

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-t from-coal/80 via-coal/10 to-transparent"
      />

      <span className="pointer-events-none absolute inset-x-6 bottom-5 flex items-end justify-between gap-4">
        <span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">{item.category}</span>
          <span className="mt-1 block font-display text-lg font-medium text-white">{item.title}</span>
        </span>
        <span className="font-display text-xs font-semibold text-sand/70">{twoDigits(index + 1)}</span>
      </span>
    </motion.button>
  )
}

/**
 * Galeria: faixa horizontal arrastável (mouse e toque) com inércia — ao
 * soltar, o movimento continua na direção do gesto e assenta no cartão
 * mais próximo. Os cartões crescem no centro, as fotos deslizam em
 * paralaxe e a entrada é revelada por máscara. Botões, teclado e
 * barra de progresso acompanham o deslocamento.
 */
export function Gallery({ onOpen }: GalleryProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const animation = useRef<AnimationPlaybackControls | null>(null)
  const metrics = useRef<Metrics>(EMPTY_METRICS)
  const [layout, setLayout] = useState<Metrics>(EMPTY_METRICS)
  const [active, setActive] = useState(0)
  const [dragging, setDragging] = useState(false)
  const activeRef = useRef(0)
  const suppressClick = useRef(false)
  const drag = useRef<DragState>({
    down: false,
    dragging: false,
    pointerId: -1,
    startX: 0,
    startOffset: 0,
    moved: 0,
    samples: [],
  })

  const total = site.gallery.items.length
  const progress = useTransform(x, [-Math.max(layout.max, 1), 0], [1, 0])

  /** Índice do cartão cujo centro está mais próximo da posição `value`. */
  const nearest = useCallback((value: number) => {
    const { centers } = metrics.current
    let index = 0
    let best = Number.POSITIVE_INFINITY
    for (let i = 0; i < centers.length; i += 1) {
      const distance = Math.abs(-centers[i] - value)
      if (distance < best) {
        best = distance
        index = i
      }
    }
    return index
  }, [])

  const goTo = useCallback(
    (index: number, velocity = 0) => {
      const { centers, max } = metrics.current
      if (centers.length === 0) return
      const clamped = Math.min(Math.max(index, 0), centers.length - 1)
      const target = Math.min(Math.max(-centers[clamped], -max), 0)
      animation.current?.stop()
      if (reduce) {
        animation.current = animate(x, target, { duration: 0.3, ease: EASE.expo })
      } else {
        // A mola recebe a velocidade do gesto: é ela que prolonga o movimento.
        const limited = Math.min(Math.max(velocity, -MAX_VELOCITY), MAX_VELOCITY)
        animation.current = animate(x, target, { type: 'spring', stiffness: 150, damping: 26, mass: 0.8, velocity: limited })
      }
      activeRef.current = clamped
      setActive(clamped)
    },
    [reduce, x],
  )

  useMotionValueEvent(x, 'change', (value) => {
    const index = nearest(value)
    if (index === activeRef.current) return
    activeRef.current = index
    setActive(index)
  })

  // Medição: centros dos cartões e limites da faixa.
  useEffect(() => {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track) return

    const measure = () => {
      const width = viewport.clientWidth
      const cards = Array.from(track.children) as HTMLElement[]
      const centers = cards.map((card) => card.offsetLeft + card.offsetWidth / 2 - width / 2)
      const max = Math.max(0, track.offsetWidth - width)
      const next: Metrics = { centers, max, cardWidth: cards[0]?.offsetWidth ?? 1 }
      const previous = metrics.current
      const same =
        previous.max === next.max &&
        previous.cardWidth === next.cardWidth &&
        previous.centers.length === next.centers.length &&
        previous.centers.every((center, index) => Math.abs(center - next.centers[index]) < 0.5)
      if (same) return
      metrics.current = next
      setLayout(next)
      // Ao redimensionar, mantém o cartão ativo centralizado.
      animation.current?.stop()
      if (centers.length > 0) {
        const index = Math.min(activeRef.current, centers.length - 1)
        x.set(Math.min(Math.max(-centers[index], -max), 0))
      }
    }

    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    observer.observe(track)
    for (const card of Array.from(track.children)) observer.observe(card)
    measure()
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [x])

  // Arraste: os eventos são ouvidos na janela (sem captura de ponteiro,
  // que impediria o clique nos cartões).
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const state = drag.current
      if (!state.down || event.pointerId !== state.pointerId) return
      const delta = event.clientX - state.startX
      state.moved = Math.max(state.moved, Math.abs(delta))
      if (!state.dragging && state.moved > TAP_SLOP) {
        state.dragging = true
        suppressClick.current = true
        setDragging(true)
      }

      const now = performance.now()
      state.samples.push({ t: now, x: event.clientX })
      if (state.samples.length > 10) state.samples.shift()

      const max = metrics.current.max
      const raw = state.startOffset + delta
      // Fora dos limites, o movimento oferece resistência.
      const next = raw > 0 ? raw * OVERSCROLL : raw < -max ? -max + (raw + max) * OVERSCROLL : raw
      x.set(next)
    }

    const onEnd = (event: Event) => {
      const state = drag.current
      if (!state.down) return
      if (event instanceof PointerEvent && event.pointerId !== state.pointerId) return
      state.down = false
      const wasDragging = state.dragging
      state.dragging = false
      if (wasDragging) setDragging(false)
      // Solta com inércia: projeta o repouso e assenta no cartão mais próximo.
      // `x` acompanha o ponteiro (x = início + delta), então a velocidade tem o mesmo sinal.
      const velocity = reduce ? 0 : releaseVelocity(state.samples) * 1000
      goTo(nearest(x.get() + velocity * PROJECTION), velocity)
      // O clique do arraste (se existir) já foi tratado; libera o próximo.
      window.setTimeout(() => {
        suppressClick.current = false
      }, 0)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
    window.addEventListener('blur', onEnd)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
      window.removeEventListener('blur', onEnd)
    }
  }, [goTo, nearest, reduce, x])

  // Gestos horizontais do trackpad movem a faixa; os verticais continuam rolando a página.
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    let timer = 0

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      event.preventDefault()
      event.stopPropagation()
      animation.current?.stop()
      const max = metrics.current.max
      const next = Math.min(Math.max(x.get() - event.deltaX, -max), 0)
      x.set(next)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => goTo(nearest(next)), WHEEL_SETTLE)
    }

    viewport.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      viewport.removeEventListener('wheel', onWheel)
      window.clearTimeout(timer)
    }
  }, [goTo, nearest, x])

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    animation.current?.stop()
    drag.current = {
      down: true,
      dragging: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startOffset: x.get(),
      moved: 0,
      samples: [{ t: performance.now(), x: event.clientX }],
    }
  }

  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressClick.current) return
    event.preventDefault()
    event.stopPropagation()
    suppressClick.current = false
  }

  /** Pelo teclado, o foco centraliza o cartão — mas não durante um arraste. */
  const focusCard = (index: number) => {
    if (!drag.current.down) goTo(index)
  }

  const step = (direction: -1 | 1) => {
    playSfx(direction === 1 ? 'next' : 'prev')
    goTo(activeRef.current + direction)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      step(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      step(-1)
    }
  }

  const canPrev = active > 0
  const canNext = active < total - 1

  const navButton =
    'flex h-13 w-13 items-center justify-center rounded-full border border-line text-ink transition-colors duration-300 hover:border-[var(--accent)] hover:bg-coal hover:text-sand disabled:pointer-events-none disabled:opacity-30'

  return (
    <section id="galeria" className="surface-light relative bg-surface py-24 text-ink sm:py-32 lg:py-40">
      <div className="container-x">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading eyebrow={site.gallery.eyebrow} lines={site.gallery.titleLines} />

          <Reveal delay={0.2} className="flex items-center gap-3">
            <p className="mr-2 hidden text-[11px] font-medium uppercase tracking-[0.2em] text-ink-muted sm:block">
              {site.gallery.hint}
            </p>
            <Magnetic>
              <button
                type="button"
                onClick={() => step(-1)}
                disabled={!canPrev}
                aria-label="Imagem anterior"
                data-sfx="none"
                className={navButton}
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            </Magnetic>
            <Magnetic>
              <button
                type="button"
                onClick={() => step(1)}
                disabled={!canNext}
                aria-label="Próxima imagem"
                data-sfx="none"
                className={navButton}
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </Magnetic>
          </Reveal>
        </div>

        <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.2em] text-ink-muted sm:hidden">
          {site.gallery.hint}
        </p>
      </div>

      {/* O recuo lateral (metade da tela menos metade do cartão) centraliza o primeiro e o último item. */}
      <div
        ref={viewportRef}
        role="region"
        aria-label="Galeria de fotos"
        tabIndex={0}
        data-cursor="drag"
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={onClickCapture}
        className="no-scrollbar relative mt-10 overflow-hidden py-4 select-none touch-pan-y focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] lg:mt-14"
      >
        <motion.div
          ref={trackRef}
          className="flex w-max gap-5 px-[calc(50%-37vw)] will-change-transform sm:px-[calc(50%-23vw)] lg:px-[calc(50%-15vw)] 2xl:px-[calc(50%-12vw)]"
          style={{ x }}
        >
          {site.gallery.items.map((item, index) => (
            <Card
              key={item.id}
              item={item}
              index={index}
              total={total}
              x={x}
              center={layout.centers[index] ?? 0}
              cardWidth={layout.cardWidth}
              active={index === active}
              onOpen={onOpen}
              onFocus={focusCard}
            />
          ))}
        </motion.div>
      </div>

      <div className="container-x mt-8 flex items-center gap-6">
        <span className="font-display text-sm font-semibold tabular-nums text-ink">
          {twoDigits(active + 1)}
          <span className="text-ink-muted"> / {twoDigits(total)}</span>
        </span>
        <div className={cn('relative h-px flex-1 transition-colors duration-300', dragging ? 'bg-gold/60' : 'bg-line')}>
          <motion.span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-full origin-left bg-[var(--accent)]"
            style={{ scaleX: progress }}
          />
        </div>
        <p className="hidden text-[11px] font-medium uppercase tracking-[0.2em] text-ink-muted md:block">
          {site.footer.photosNote}
        </p>
      </div>
    </section>
  )
}
