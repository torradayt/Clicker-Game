import { useRef } from 'react'
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion'
import { site } from '../../content/site'

const wrap = (min: number, max: number, value: number) => {
  const range = max - min
  return ((((value - min) % range) + range) % range) + min
}

const COPIES = 4

/**
 * Faixa tipográfica contínua. A velocidade e o sentido respondem à
 * rolagem; com movimento reduzido, permanece estática.
 */
export function Marquee() {
  const reduce = useReducedMotion()
  const baseX = useMotionValue(0)
  const { scrollY } = useScroll()
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 })
  const factor = useTransform(velocity, [0, 1000], [0, 4], { clamp: false })
  const x = useTransform(baseX, (value) => `${wrap(-25, -50, value)}%`)
  const direction = useRef(1)

  useAnimationFrame((_, delta) => {
    if (reduce) return
    const move = -2.4 * (delta / 1000)
    const current = factor.get()
    if (current < 0) direction.current = -1
    else if (current > 0) direction.current = 1
    baseX.set(baseX.get() + move * direction.current * (1 + Math.abs(current)))
  })

  return (
    <div aria-hidden="true" className="relative overflow-hidden border-y border-sand/10 bg-coal-soft py-7 sm:py-10">
      <motion.div className="flex w-max will-change-transform" style={reduce ? undefined : { x }}>
        {Array.from({ length: COPIES }).map((_, copy) => (
          <div key={copy} className="flex shrink-0 items-center">
            {site.marquee.map((word, index) => (
              <span key={`${word}-${index}`} className="flex items-center">
                <span
                  className={
                    index % 2 === 0
                      ? 'font-display text-[clamp(2.6rem,7vw,7rem)] font-medium uppercase leading-none tracking-[0.02em] text-sand/90'
                      : 'text-outline font-display text-[clamp(2.6rem,7vw,7rem)] font-medium uppercase leading-none tracking-[0.02em]'
                  }
                >
                  {word}
                </span>
                <span className="mx-7 h-2 w-2 rotate-45 bg-gold sm:mx-12" />
              </span>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  )
}
