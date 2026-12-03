import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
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
const twoDigits = (value: number) => String(value).padStart(2, '0')

interface TileProps {
  item: GalleryItem
  index: number
  active: boolean
  onOpen: (index: number) => void
}

function Tile({ item, index, active, onOpen }: TileProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const reduce = useReducedMotion()
  // A margem extra evita que o último cartão (fora da tela) só apareça ao ser arrastado.
  const inView = useInView(ref, { once: true, amount: 0.12, margin: '0px 160px 0px 160px' })
  const shown = inView || reduce === true

  return (
    <button
      ref={ref}
      type="button"
      data-cursor="view"
      aria-label={`Ampliar imagem ${index + 1} de ${site.gallery.items.length}: ${item.title}`}
      onClick={() => onOpen(index)}
      className={cn(
        'group relative w-[74vw] shrink-0 snap-center overflow-hidden rounded-[1.75rem] bg-coal-soft text-left select-none sm:w-[46vw] lg:w-[30vw] 2xl:w-[24vw]',
        'transition-transform duration-700 ease-expo',
        active ? 'lg:scale-100' : 'lg:scale-[0.9] hover:scale-95',
      )}
    >
      <motion.span
        className="block aspect-[4/5] w-full overflow-hidden"
        initial={reduce ? false : { clipPath: 'inset(12% 12% 12% 12% round 1.75rem)' }}
        animate={{ clipPath: shown ? 'inset(0% 0% 0% 0% round 1.75rem)' : 'inset(12% 12% 12% 12% round 1.75rem)' }}
        transition={{ duration: 1.3, ease: EASE.expo }}
      >
        <span className="block h-full w-full transition-transform duration-1000 ease-expo group-hover:scale-105">
          <SmartImage id={item.image} sizes="(min-width: 1536px) 24vw, (min-width: 1024px) 30vw, 74vw" />
        </span>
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
    </button>
  )
}

/**
 * Galeria: carrossel horizontal centralizado, com arraste (mouse) e
 * rolagem nativa (toque), botões magnéticos, navegação por teclado,
 * contador do item ativo e barra de progresso. As fotos são referências
 * gastronômicas (ver créditos).
 */
export function Gallery({ onOpen }: GalleryProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const [active, setActive] = useState(0)
  const [progress, setProgress] = useState(0)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)

  const drag = useRef({ down: false, startX: 0, startScroll: 0, moved: 0, lastX: 0, lastT: 0, velocity: 0 })
  const suppressClick = useRef(false)

  const sync = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const max = track.scrollWidth - track.clientWidth
    setProgress(max > 0 ? track.scrollLeft / max : 0)
    setCanPrev(track.scrollLeft > 8)
    setCanNext(track.scrollLeft < max - 8)

    // Item ativo: o cartão cujo centro está mais próximo do centro da faixa.
    const center = track.scrollLeft + track.clientWidth / 2
    const tiles = Array.from(track.children) as HTMLElement[]
    let index = 0
    let best = Number.POSITIVE_INFINITY
    for (let i = 0; i < tiles.length; i += 1) {
      const distance = Math.abs(tiles[i].offsetLeft + tiles[i].offsetWidth / 2 - center)
      if (distance < best) {
        best = distance
        index = i
      }
    }
    setActive(index)
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    sync()
    track.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', sync)
    const observer = new ResizeObserver(sync)
    observer.observe(track)
    for (const tile of Array.from(track.children)) observer.observe(tile)
    return () => {
      track.removeEventListener('scroll', sync)
      window.removeEventListener('resize', sync)
      observer.disconnect()
    }
  }, [sync])

  // Arraste com o mouse: os eventos são ouvidos na janela (sem captura de
  // ponteiro, que impediria o clique nos cartões).
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (!drag.current.down) return
      const track = trackRef.current
      if (!track) return
      const delta = event.clientX - drag.current.startX
      drag.current.moved = Math.max(drag.current.moved, Math.abs(delta))
      if (drag.current.moved > TAP_SLOP) suppressClick.current = true

      const now = performance.now()
      const elapsed = now - drag.current.lastT
      if (elapsed > 0) drag.current.velocity = (event.clientX - drag.current.lastX) / elapsed
      drag.current.lastX = event.clientX
      drag.current.lastT = now

      track.scrollLeft = drag.current.startScroll - delta
    }

    const onUp = () => {
      if (!drag.current.down) return
      const track = trackRef.current
      drag.current.down = false
      if (track && drag.current.moved > TAP_SLOP) {
        // Solta com inércia: continua na direção do movimento.
        track.scrollBy({ left: -drag.current.velocity * 260, behavior: 'smooth' })
      }
      // O clique do arraste (se existir) já foi tratado; libera o próximo.
      window.setTimeout(() => {
        suppressClick.current = false
      }, 0)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('blur', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('blur', onUp)
    }
  }, [])

  const step = (direction: -1 | 1) => {
    const track = trackRef.current
    if (!track) return
    playSfx(direction === 1 ? 'next' : 'prev')
    const tiles = Array.from(track.children) as HTMLElement[]
    const target = tiles[Math.min(Math.max(active + direction, 0), tiles.length - 1)]
    if (!target) return
    const left = target.offsetLeft - (track.clientWidth - target.offsetWidth) / 2
    track.scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' })
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    // O toque usa a rolagem nativa (inércia do navegador); só o mouse é arrastado aqui.
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    const track = trackRef.current
    if (!track) return
    drag.current = {
      down: true,
      startX: event.clientX,
      startScroll: track.scrollLeft,
      moved: 0,
      lastX: event.clientX,
      lastT: performance.now(),
      velocity: 0,
    }
  }

  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressClick.current) return
    event.preventDefault()
    event.stopPropagation()
    suppressClick.current = false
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
              <button type="button" onClick={() => step(-1)} disabled={!canPrev} aria-label="Imagem anterior" data-sfx="none" className={navButton}>
                <ArrowLeft className="h-5 w-5" />
              </button>
            </Magnetic>
            <Magnetic>
              <button type="button" onClick={() => step(1)} disabled={!canNext} aria-label="Próxima imagem" data-sfx="none" className={navButton}>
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
        ref={trackRef}
        role="region"
        aria-label="Galeria de fotos"
        tabIndex={0}
        data-cursor="drag"
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={onClickCapture}
        className="no-scrollbar relative mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-[calc(50%-37vw)] pb-2 select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] sm:px-[calc(50%-23vw)] lg:mt-14 lg:px-[calc(50%-15vw)] 2xl:px-[calc(50%-12vw)]"
      >
        {site.gallery.items.map((item, index) => (
          <Tile key={item.id} item={item} index={index} active={index === active} onOpen={onOpen} />
        ))}
      </div>

      <div className="container-x mt-8 flex items-center gap-6">
        <span className="font-display text-sm font-semibold tabular-nums text-ink">
          {twoDigits(active + 1)}
          <span className="text-ink-muted"> / {twoDigits(site.gallery.items.length)}</span>
        </span>
        <div className="relative h-px flex-1 bg-line">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-full origin-left bg-[var(--accent)] transition-transform duration-500 ease-expo"
            style={{ transform: `scaleX(${Math.max(progress, 0.02)})` }}
          />
        </div>
        <p className="hidden text-[11px] font-medium uppercase tracking-[0.2em] text-ink-muted md:block">
          {site.footer.photosNote}
        </p>
      </div>
    </section>
  )
}
