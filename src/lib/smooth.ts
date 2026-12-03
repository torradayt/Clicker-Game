import Lenis from 'lenis'

/**
 * Rolagem suave com inércia (Lenis).
 *
 * A instância é única e fica fora do React para que qualquer utilitário
 * (links de âncora, botão voltar ao topo) possa usá-la sem contexto.
 * Com "reduzir movimento", o Lenis não é iniciado e a rolagem nativa é usada.
 */

let lenis: Lenis | null = null
let frame = 0
/** Bloqueio da entrada do usuário (menu mobile, preloader, modais). */
let locked = false

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const easing = (t: number): number => Math.min(1, 1.001 - Math.pow(2, -10 * t))

export function startSmoothScroll(): void {
  if (lenis || prefersReducedMotion()) return

  lenis = new Lenis({
    duration: 1.15,
    easing,
    smoothWheel: true,
    syncTouch: false,
    touchMultiplier: 1,
    // Com a rolagem bloqueada, o Lenis ignora roda do mouse e gestos.
    // (Não usamos `stop()`, que cancelaria uma rolagem programática em curso.)
    virtualScroll: () => !locked,
  })

  const tick = (time: number) => {
    lenis?.raf(time)
    frame = requestAnimationFrame(tick)
  }

  frame = requestAnimationFrame(tick)
}

export function stopSmoothScroll(): void {
  cancelAnimationFrame(frame)
  lenis?.destroy()
  lenis = null
}

export function setSmoothScrollLocked(value: boolean): void {
  locked = value
}

/** Rola até uma posição (px) ou elemento, com compensação do cabeçalho. */
export function scrollToTarget(target: number | HTMLElement | string, offset = 0): void {
  if (lenis) {
    // O Lenis já desconta o `scroll-padding-top` do elemento raiz; por isso
    // a compensação do cabeçalho é relativa a esse valor.
    const padding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    lenis.scrollTo(target, { offset: typeof target === 'number' ? 0 : padding - offset, duration: 1.25, easing, force: true })
    return
  }

  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth'

  if (typeof target === 'number') {
    window.scrollTo({ top: Math.max(0, target), behavior })
    return
  }

  const el = typeof target === 'string' ? document.getElementById(target) : target
  const top = el ? el.getBoundingClientRect().top + window.scrollY - offset : 0
  window.scrollTo({ top: Math.max(0, top), behavior })
}
