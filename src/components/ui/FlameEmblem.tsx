import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '../../lib/utils'
import { EASE } from '../../lib/motion'

const FLAME_PATH =
  'M32 9c0 0-15 13.4-15 26.6C17 44.8 23.7 52 32 52s15-7.2 15-16.4c0-5.6-2.6-10.6-6.2-14.2-.4 4.4-2.8 7.6-5.9 9.2C36.2 23 34.6 15 32 9Zm0 25.5c0 0-6.2 6.3-6.2 10.8 0 3.6 2.8 6.4 6.2 6.4s6.2-2.8 6.2-6.4c0-4.5-6.2-10.8-6.2-10.8Z'

interface EmblemProps {
  className?: string
  /** Desenha o anel e revela a chama (usado na abertura). */
  animated?: boolean
  /** Dispara a animação quando verdadeiro. */
  play?: boolean
}

/**
 * Emblema GUAÇU GRILL — chama com negativo interno dentro de um anel fino.
 * Construção vetorial própria (SVG), não é mídia gerada por IA.
 */
export function FlameEmblem({ className, animated = false, play = true }: EmblemProps) {
  const reduce = useReducedMotion()
  const shouldAnimate = animated && !reduce

  return (
    <svg
      viewBox="0 0 64 64"
      className={cn('h-10 w-10 text-gold', className)}
      role="img"
      aria-label="Emblema Guaçu Grill"
    >
      <motion.circle
        cx="32"
        cy="32"
        r="30.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        initial={shouldAnimate ? { pathLength: 0, opacity: 0 } : false}
        animate={shouldAnimate && play ? { pathLength: 1, opacity: 1 } : undefined}
        transition={{ duration: 1.4, ease: EASE.soft }}
        style={{ rotate: -90, transformOrigin: '32px 32px' }}
      />
      <motion.path
        d={FLAME_PATH}
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        initial={shouldAnimate ? { opacity: 0, scale: 0.6, y: 6 } : false}
        animate={shouldAnimate && play ? { opacity: 1, scale: 1, y: 0 } : undefined}
        transition={{ duration: 1.1, ease: EASE.expo, delay: 0.35 }}
        style={{ transformOrigin: '32px 36px' }}
      />
    </svg>
  )
}
