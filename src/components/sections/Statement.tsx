import { useRef } from 'react'
import { motion, useReducedMotion, useSpring, useTransform, useVelocity } from 'framer-motion'
import { site } from '../../content/site'
import { usePageScroll, useScrollProgress } from '../../lib/scroll'

const SIZE = 'text-[clamp(3.4rem,12vw,11rem)] font-bold uppercase leading-[0.92] tracking-[-0.045em]'

/**
 * Tipografia cinética: três linhas gigantes que deslizam em sentidos
 * opostos conforme a rolagem, escalam ao atravessar a tela e inclinam
 * com a velocidade do movimento. É um elemento decorativo.
 */
export function Statement() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const scrollYProgress = useScrollProgress(ref)
  const { scrollY } = usePageScroll()
  const velocity = useVelocity(scrollY)
  const smooth = useSpring(velocity, { damping: 50, stiffness: 320 })
  const skew = useTransform(smooth, [-1600, 0, 1600], [5, 0, -5])
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.94, 1, 1.05])
  const left = useTransform(scrollYProgress, [0, 1], ['0%', '-30%'])
  const right = useTransform(scrollYProgress, [0, 1], ['-30%', '0%'])
  const still = reduce === true

  return (
    <section ref={ref} aria-hidden="true" className="relative overflow-hidden bg-coal py-16 sm:py-24 lg:py-28">
      <motion.div className="flex flex-col gap-1 will-change-transform sm:gap-3" style={still ? undefined : { skewX: skew, scale }}>
        <motion.p style={still ? undefined : { x: left }} className={`whitespace-nowrap font-display ${SIZE} text-outline`}>
          {site.statement.top.repeat(2)}
        </motion.p>
        <motion.p style={still ? undefined : { x: right }} className={`whitespace-nowrap font-display ${SIZE} text-gold`}>
          {site.statement.middle.repeat(2)}
        </motion.p>
        <motion.p style={still ? undefined : { x: left }} className={`whitespace-nowrap font-display ${SIZE} text-sand/90`}>
          {site.statement.bottom.repeat(2)}
        </motion.p>
      </motion.div>
    </section>
  )
}
