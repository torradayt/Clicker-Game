import { useEffect, useRef } from 'react'
import { cubicBezier, useInView, useReducedMotion } from 'framer-motion'
import { EASE } from '../../lib/motion'
import { subscribe } from '../../lib/scroll'

interface CountUpProps {
  to: number
  decimals?: number
  duration?: number
  className?: string
}

/** Formata no padrão brasileiro (vírgula decimal). */
const format = (value: number, decimals: number) => value.toFixed(decimals).replace('.', ',')

/** Tempo sem eventos de rolagem para considerar a página parada. */
const IDLE = 140

/**
 * Número que conta de zero até o valor quando entra na tela.
 * O valor final fica em texto acessível (leitores de tela) e o número
 * animado é apenas visual.
 *
 * A contagem fica congelada enquanto a página rola. Trocar o texto a cada
 * quadro força layout e repinta camadas grandes da página justamente
 * durante a rolagem; com a página parada, o custo é invisível.
 */
export function CountUp({ to, decimals = 0, duration = 1.9, className }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.5 })
  const reduce = useReducedMotion()
  const final = format(to, decimals)

  useEffect(() => {
    const node = ref.current
    if (!node || reduce) return

    if (!inView) {
      node.textContent = format(0, decimals)
      return
    }

    const ease = cubicBezier(...EASE.expo)
    const total = duration * 1000
    let elapsed = 0
    let last = 0
    let raf = 0
    let scrolledAt = performance.now()
    let current = node.textContent ?? ''

    // `subscribe` já ouve a rolagem da página; só marcamos o instante.
    const unsubscribe = subscribe({
      measure: () => {},
      update: () => {
        scrolledAt = performance.now()
      },
    })

    const tick = (now: number): void => {
      raf = requestAnimationFrame(tick)
      if (now - scrolledAt < IDLE) {
        last = 0
        return
      }
      if (!last) last = now
      elapsed += now - last
      last = now

      const next = format(to * ease(Math.min(elapsed / total, 1)), decimals)
      if (next === current) return
      current = next
      node.textContent = next

      // O número já chegou ao valor final: nada mais muda na tela.
      if (next === final) {
        cancelAnimationFrame(raf)
        unsubscribe()
      }
    }

    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      unsubscribe()
    }
  }, [inView, to, decimals, duration, reduce, final])

  return (
    <span className={className}>
      <span className="sr-only">{final}</span>
      <span ref={ref} aria-hidden="true">
        {reduce ? final : format(0, decimals)}
      </span>
    </span>
  )
}
