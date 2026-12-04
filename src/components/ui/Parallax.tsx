import { useRef, type ReactNode } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { cn } from '../../lib/utils'

interface ParallaxProps {
  children: ReactNode
  /** Velocidade relativa à rolagem: 1 = ~96px de deslocamento no total. */
  speed?: number
  className?: string
}

/**
 * Camada com paralaxe de profundidade: o conteúdo desliza em velocidade
 * diferente da rolagem. O elemento observado é o invólucro (sem
 * transformação) para que a medição não sofra realimentação.
 */
export function Parallax({ children, speed = 1, className }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [speed * 48, -speed * 48])

  return (
    <div ref={ref} className={cn(className)}>
      <motion.div style={reduce ? undefined : { y }} className="will-change-transform">
        {children}
      </motion.div>
    </div>
  )
}
