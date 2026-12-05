import { useLayoutEffect, type RefObject } from 'react'
import { useMotionValue, type MotionValue } from 'framer-motion'

/**
 * Progresso de rolagem sem medir o layout a cada quadro.
 *
 * O `useScroll` do Framer Motion refaz a posição do alvo em todo quadro,
 * percorrendo a cadeia de `offsetParent` (`offsetLeft`/`offsetTop`). Cada
 * leitura força recálculo de estilo e layout — centenas de vezes por quadro
 * enquanto a página rola, o que derruba o FPS em máquinas mais lentas.
 *
 * Aqui a posição é medida uma única vez e refeita só quando a página muda
 * de tamanho (resize, fontes, conteúdo). Durante a rolagem apenas
 * `window.scrollY` é lido, o que não força layout.
 */

type Edge = 'start' | 'end'
/** Par "borda do alvo + borda da tela" que delimita um extremo do progresso. */
export type ScrollEdge = `${Edge} ${Edge}`

/** Progresso enquanto o alvo atravessa a tela: do topo na base ao fim no topo. */
export const THROUGH: readonly [ScrollEdge, ScrollEdge] = ['start end', 'end start']
/** Progresso enquanto o alvo sai da tela pelo topo. */
export const LEAVE: readonly [ScrollEdge, ScrollEdge] = ['start start', 'end start']

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value))

/** Topo do elemento no documento, ignorando transformações (como `offsetTop`). */
export function documentTop(element: HTMLElement): number {
  let top = 0
  let node: HTMLElement | null = element
  while (node) {
    top += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return top
}

const edgeOffset = (edge: ScrollEdge, top: number, height: number, viewport: number): number => {
  const [target, container] = edge.split(' ') as [Edge, Edge]
  const targetPoint = target === 'start' ? top : top + height
  const containerPoint = container === 'start' ? 0 : viewport
  return targetPoint - containerPoint
}

interface Subscriber {
  /** Reexecuta as medições (posição e tamanho dos alvos). */
  measure: () => void
  /** Recebe a posição atual da rolagem. */
  update: (scrollY: number) => void
}

const subscribers = new Set<Subscriber>()
let attached = false
let pending = 0
let observer: ResizeObserver | null = null

const handleScroll = (): void => {
  const scrollY = window.scrollY
  for (const subscriber of subscribers) subscriber.update(scrollY)
}

const handleLayout = (): void => {
  if (pending) return
  pending = requestAnimationFrame(() => {
    pending = 0
    for (const subscriber of subscribers) subscriber.measure()
  })
}

/** Observa a rolagem e as mudanças de tamanho da página para um conjunto de assinantes. */
export function subscribe(subscriber: Subscriber): () => void {
  subscribers.add(subscriber)

  if (!attached) {
    attached = true
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleLayout, { passive: true })
    window.addEventListener('load', handleLayout)
    // A altura do elemento raiz acompanha a do conteúdo: qualquer mudança de
    // layout que altere o tamanho da página agenda uma nova medição.
    observer = new ResizeObserver(handleLayout)
    observer.observe(document.documentElement)
    // Fontes trocadas depois do primeiro quadro deslocam o texto.
    void document.fonts?.ready.then(handleLayout)
  }

  return () => {
    subscribers.delete(subscriber)
    if (subscribers.size > 0) return
    attached = false
    cancelAnimationFrame(pending)
    pending = 0
    observer?.disconnect()
    observer = null
    window.removeEventListener('scroll', handleScroll)
    window.removeEventListener('resize', handleLayout)
    window.removeEventListener('load', handleLayout)
  }
}

/** Posição e progresso da rolagem da página (0→1 do topo ao fim). */
export function usePageScroll(): { scrollY: MotionValue<number>; scrollYProgress: MotionValue<number> } {
  const scrollY = useMotionValue(0)
  const scrollYProgress = useMotionValue(0)

  useLayoutEffect(() => {
    let length = 1

    const update = (y: number): void => {
      scrollY.set(y)
      scrollYProgress.set(clamp01(y / length))
    }

    const measure = (): void => {
      const root = document.documentElement
      length = Math.max(1, root.scrollHeight - root.clientHeight)
      update(window.scrollY)
    }

    measure()
    return subscribe({ measure, update })
  }, [scrollY, scrollYProgress])

  return { scrollY, scrollYProgress }
}

/** Progresso de rolagem de um elemento entre dois pares de bordas. */
export function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  edges: readonly [ScrollEdge, ScrollEdge] = THROUGH,
): MotionValue<number> {
  const progress = useMotionValue(0)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    let start = 0
    let range = 1

    const update = (y: number): void => {
      progress.set(clamp01((y - start) / range))
    }

    const measure = (): void => {
      const top = documentTop(element)
      const height = element.clientHeight
      const viewport = document.documentElement.clientHeight
      start = edgeOffset(edges[0], top, height, viewport)
      range = edgeOffset(edges[1], top, height, viewport) - start || 1
      update(window.scrollY)
    }

    measure()
    return subscribe({ measure, update })
  }, [ref, edges, progress])

  return progress
}
