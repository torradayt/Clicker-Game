export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Rolagem suave até uma seção, compensando a altura do cabeçalho fixo.
 * Atualiza a URL sem disparar nova rolagem do navegador.
 */
export function scrollToSection(id: string): void {
  const el = document.getElementById(id)
  if (!el) return

  const header = document.querySelector<HTMLElement>('[data-header]')
  const isTop = id === 'inicio'
  const offset = isTop ? 0 : (header?.offsetHeight ?? 80)

  const top = el.getBoundingClientRect().top + window.scrollY - offset
  window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  window.history.replaceState(null, '', `#${id}`)
}

/** Navega para âncoras internas (#secao) com rolagem suave. */
export function handleAnchorClick(
  event: React.MouseEvent<HTMLAnchorElement>,
  href: string,
  after?: () => void,
): void {
  if (!href.startsWith('#')) return
  event.preventDefault()
  after?.()
  scrollToSection(href.slice(1))
}
