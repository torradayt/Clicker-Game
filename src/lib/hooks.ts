import { useEffect, useRef, useState, type RefObject } from 'react'
import { useInView } from 'framer-motion'
import { getOpenStatus, type OpenStatus } from '../content/site'
import { documentTop, subscribe } from './scroll'
import { setSmoothScrollLocked } from './smooth'

/** Media query reativa (SSR-safe). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false)

  useEffect(() => {
    const mql = window.matchMedia(query)
    const update = () => setMatches(mql.matches)
    update()
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [query])

  return matches
}

/**
 * Observa um elemento e informa quando ele entra na tela (uma única vez).
 *
 * O elemento observado nunca pode estar oculto por máscara (`clip-path` ou
 * `overflow` de um ancestral): o IntersectionObserver o consideraria
 * invisível e a animação nunca dispararia. Nesses casos, observe o
 * invólucro e anime o filho.
 */
export function useReveal<T extends Element>(amount: number | 'some' | 'all' = 0.05): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const inView = useInView(ref, { once: true, amount })
  return [ref, inView]
}

/** Ponteiro fino com hover (desktop) — habilita efeitos magnéticos e 3D. */
export const useFinePointer = (): boolean => useMediaQuery('(hover: hover) and (pointer: fine)')

/**
 * Seção ativa com base na posição de rolagem.
 * A posição das seções é medida uma única vez (e refeita quando a página
 * muda de tamanho), então rolar não força recálculo de layout. Usa rAF para
 * manter 60 FPS e evita re-renderizações desnecessárias.
 */
export function useActiveSection(ids: readonly string[], anchor = 0.38): string {
  const [active, setActive] = useState<string>(ids[0] ?? '')

  useEffect(() => {
    let raf = 0
    let tops: number[] = []
    let limit = 0

    const measure = () => {
      tops = ids.map((id) => {
        const el = document.getElementById(id)
        return el ? documentTop(el) : Number.POSITIVE_INFINITY
      })
      limit = document.documentElement.scrollHeight
      update()
    }

    const update = () => {
      raf = 0
      const probe = window.scrollY + window.innerHeight * anchor
      let current = ids[0] ?? ''

      for (let index = 0; index < ids.length; index += 1) {
        if (tops[index] <= probe) current = ids[index]
      }

      const atBottom = window.innerHeight + window.scrollY >= limit - 4
      if (atBottom) current = ids[ids.length - 1] ?? current

      setActive((prev) => (prev === current ? prev : current))
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    measure()
    const unsubscribe = subscribe({ measure, update: onScroll })
    return () => {
      cancelAnimationFrame(raf)
      unsubscribe()
    }
  }, [ids, anchor])

  return active
}

/** Bloqueia a rolagem do documento enquanto `locked` for verdadeiro. */
export function useScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return
    const { overflow, paddingRight } = document.body.style
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`
    setSmoothScrollLocked(true)
    return () => {
      document.body.style.overflow = overflow
      document.body.style.paddingRight = paddingRight
      setSmoothScrollLocked(false)
    }
  }, [locked])
}

/** Situação de funcionamento (aberto/fechado), atualizada a cada minuto. */
export function useOpenStatus(): OpenStatus {
  const [status, setStatus] = useState(() => getOpenStatus())

  useEffect(() => {
    const id = window.setInterval(() => setStatus(getOpenStatus()), 60_000)
    return () => window.clearInterval(id)
  }, [])

  return status
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Mantém o foco do teclado dentro de um diálogo (modal, menu, lightbox)
 * e devolve o foco ao elemento anterior quando ele fecha.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean, focusContainer = false): void {
  useEffect(() => {
    if (!active) return
    const root = ref.current
    if (!root) return

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const items = () => Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null)

    // `focusContainer`: o foco inicial vai para o próprio diálogo (que precisa
    // de `tabIndex={-1}`), sem destacar visualmente o primeiro controle.
    if (focusContainer) root.focus({ preventScroll: true })
    else items()[0]?.focus({ preventScroll: true })

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return
      const focusables = items()
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      previous?.focus({ preventScroll: true })
    }
  }, [ref, active, focusContainer])
}
