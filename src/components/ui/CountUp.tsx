import { useEffect, useRef } from 'react'
import { animate, useInView, useReducedMotion } from 'framer-motion'
import { EASE } from '../../lib/motion'

interface CountUpProps {
  to: number
  decimals?: number
  duration?: number
  className?: string
}

/** Formata no padrão brasileiro (vírgula decimal). */
const format = (value: number, decimals: number) => value.toFixed(decimals).replace('.', ',')

/**
 * Número que conta de zero até o valor quando entra na tela.
 * O valor final fica em texto acessível (leitores de tela) e o número
 * animado é apenas visual.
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

    const controls = animate(0, to, {
      duration,
      ease: EASE.expo,
      onUpdate: (value) => {
        node.textContent = format(value, decimals)
      },
    })

    return () => controls.stop()
  }, [inView, to, decimals, duration, reduce])

  return (
    <span className={className}>
      <span className="sr-only">{final}</span>
      <span ref={ref} aria-hidden="true">
        {reduce ? final : format(0, decimals)}
      </span>
    </span>
  )
}
