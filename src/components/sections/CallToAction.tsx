import { useRef } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { site } from '../../content/site'
import { useReveal } from '../../lib/hooks'
import { EASE } from '../../lib/motion'
import { Button } from '../ui/Button'
import { FlameEmblem } from '../ui/FlameEmblem'
import { WordsReveal } from '../ui/Reveal'
import { SmartImage } from '../ui/SmartImage'

/** Chamada final: fotografia cinematográfica, headline revelada e dois caminhos. */
export function CallToAction() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const inView = useInView(ref, { once: true, amount: 0.35 })
  const [actionsRef, actionsInView] = useReveal<HTMLDivElement>(0.4)
  const [noteRef, noteInView] = useReveal<HTMLParagraphElement>(0.4)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-9%', '9%'])

  return (
    <section
      ref={ref}
      className="relative isolate flex min-h-[82svh] items-center overflow-hidden bg-coal py-28 sm:py-36"
    >
      <motion.div className="absolute inset-0 -z-10 will-change-transform" style={reduce ? undefined : { y, scale: 1.16 }}>
        <SmartImage id={site.cta.image} sizes="100vw" />
      </motion.div>

      <div aria-hidden="true" className="absolute inset-0 bg-coal/65" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-coal via-transparent to-coal/70" />

      <div className="container-x relative text-center">
        <FlameEmblem animated play={inView} className="mx-auto h-14 w-14" />

        <h2 className="mx-auto mt-8 max-w-4xl font-display text-display-xl font-medium text-white">
          <WordsReveal text={site.cta.headline} />
        </h2>

        <motion.div
          ref={actionsRef}
          className="mx-auto mt-10 flex max-w-md flex-col justify-center gap-4 sm:max-w-none sm:flex-row"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: actionsInView ? 1 : 0, y: actionsInView ? 0 : 24 }}
          transition={{ duration: 1, ease: EASE.expo, delay: 0.5 }}
        >
          <Button href={site.cta.primary.href} size="lg" icon="arrow" block className="sm:w-auto">
            {site.cta.primary.label}
          </Button>
          <Button href={site.cta.secondary.href} variant="outline" size="lg" block className="sm:w-auto">
            {site.cta.secondary.label}
          </Button>
        </motion.div>

        <motion.p
          ref={noteRef}
          className="mt-12 text-[10px] font-medium uppercase tracking-[0.26em] text-sand/40"
          initial={{ opacity: 0 }}
          animate={{ opacity: noteInView ? 1 : 0 }}
          transition={{ duration: 1.2, ease: EASE.cubic, delay: 0.8 }}
        >
          {site.cta.disclosure}
        </motion.p>
      </div>
    </section>
  )
}
