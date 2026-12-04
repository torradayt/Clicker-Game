import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import { useInView } from 'framer-motion'
import { getOpenStatus, type OpenStatus } from '../content/site'
import { isSoundEnabled, playSfx, subscribeSound, type SfxName } from './sound'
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
 * Usa rAF para manter 60 FPS e evita re-renderizações desnecessárias.
 */
export function useActiveSection(ids: readonly string[], anchor = 0.38): string {
  const [active, setActive] = useState<string>(ids[0] ?? '')

  useEffect(() => {
    let raf = 0

    const update = () => {
      const probe = window.scrollY + window.innerHeight * anchor
      let current = ids[0] ?? ''

      for (const id of ids) {
        const el = document.getElementById(id)
        if (!el) continue
        const top = el.getBoundingClientRect().top + window.scrollY
        if (top <= probe) current = id
      }

      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      if (atBottom) current = ids[ids.length - 1] ?? current

      setActive((prev) => (prev === current ? prev : current))
    }

    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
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

/** Preferência de sons (persistente), reativa. */
export function useSoundEnabled(): boolean {
  return useSyncExternalStore(subscribeSound, isSoundEnabled, () => true)
}

/** Toca um som quando um estado booleano muda (ignora a montagem inicial). */
export function useToggleSfx(open: boolean, onOpen: SfxName, onClose: SfxName = 'close'): void {
  const previous = useRef(open)

  useEffect(() => {
    if (previous.current === open) return
    previous.current = open
    playSfx(open ? onOpen : onClose)
  }, [open, onOpen, onClose])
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
