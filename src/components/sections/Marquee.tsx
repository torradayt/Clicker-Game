import { useEffect, useRef } from 'react'
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion'
import { site } from '../../content/site'
import { usePageScroll } from '../../lib/scroll'
import { cn } from '../../lib/utils'

const COPIES = 3

/**
 * Faixa de termos em rolagem infinita que acelera com a velocidade da
 * rolagem, inclina conforme a direção e repete o ciclo sem emenda.
 */
export function Marquee() {
  const trackRef = useRef<HTMLDivElement>(null)
  const third = useRef(1)
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const { scrollY, scrollYProgress } = usePageScroll()
  const velocity = useVelocity(scrollY)
  const smoothVelocity = useSpring(velocity, { damping: 55, stiffness: 380 })
  const direction = useRef(1)
  const skew = useTransform(smoothVelocity, [-1400, 0, 1400], [5, 0, -5])
  const opacity = useTransform(scrollYProgress, [0, 0.08, 0.92, 1], [0.6, 1, 1, 0.6])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const measure = () => {
      third.current = track.scrollWidth / COPIES
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    return () => observer.disconnect()
  }, [])

  useAnimationFrame((_, delta) => {
    if (reduce) return
    const current = smoothVelocity.get()
    if (current < -30) direction.current = -1
    else if (current > 30) direction.current = 1

    const step = delta * 0.035 * (1 + Math.min(Math.abs(current) / 500, 6))
    let next = x.get() - direction.current * step

    // Mantém o deslocamento dentro de um ciclo (as cópias são idênticas).
    if (next <= -third.current) next += third.current
    else if (next > 0) next -= third.current
    x.set(next)
  })

  return (
    <section aria-label="Destaques" className="relative overflow-hidden border-y border-line bg-coal py-5">
      <motion.div
        ref={trackRef}
        style={{ x, skewX: reduce ? 0 : skew, opacity: reduce ? 1 : opacity }}
        className="flex w-max items-center will-change-transform"
      >
        {Array.from({ length: COPIES }).flatMap((_, copy) =>
          site.marquee.map((item, index) => (
            <span key={`${copy}-${item}`} className="flex items-center">
              <span
                className={cn(
                  'px-6 font-display text-2xl font-semibold uppercase tracking-[0.04em] sm:text-3xl',
                  index % 2 === 0 ? 'text-sand/90' : 'text-outline',
                )}
              >
                {item}
              </span>
              <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-gold" />
            </span>
          )),
        )}
      </motion.div>
    </section>
  )
}
