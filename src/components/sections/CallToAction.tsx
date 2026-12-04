import { useRef } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { contact, maps, phoneUrl, site } from '../../content/site'
import { useReveal } from '../../lib/hooks'
import { EASE } from '../../lib/motion'
import { Button } from '../ui/Button'
import { Phone, WhatsApp } from '../ui/Icons'
import { Parallax } from '../ui/Parallax'
import { SplitLines } from '../ui/Reveal'
import { SmartImage } from '../ui/SmartImage'

interface CallToActionProps {
  /** Abre a simulação de reserva. */
  onReserve: () => void
}

/** Chamada final: fotografia com paralaxe, título em linhas e três caminhos. */
export function CallToAction({ onReserve }: CallToActionProps) {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const inView = useInView(ref, { once: true, amount: 0.3 })
  const [actionsRef, actionsInView] = useReveal<HTMLDivElement>(0.4)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-10%', '10%'])

  return (
    <section ref={ref} className="relative isolate flex min-h-[78svh] items-center overflow-hidden bg-coal py-28 sm:py-36">
      <motion.div className="absolute inset-0 -z-10 will-change-transform" style={reduce ? undefined : { y, scale: 1.18 }}>
        <SmartImage id={site.cta.image} sizes="100vw" />
      </motion.div>

      <div aria-hidden="true" className="absolute inset-0 bg-coal/65" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-coal via-transparent to-coal/70" />

      <div className="container-x relative text-center">
        <Parallax speed={0.6}>
          <h2 className="mx-auto max-w-4xl font-display text-display-lg font-semibold text-white">
            <SplitLines lines={site.cta.titleLines} />
          </h2>

          <motion.div
            ref={actionsRef}
            className="mx-auto mt-10 flex max-w-md flex-col justify-center gap-4 sm:max-w-none sm:flex-row"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: actionsInView ? 1 : 0, y: actionsInView ? 0 : 24 }}
            transition={{ duration: 1, ease: EASE.expo, delay: 0.5 }}
          >
            <Button href={maps.directions} external size="lg" icon="external" block className="sm:w-auto">
              {site.location.routeLabel}
            </Button>
            <Button
              href={phoneUrl()}
              variant="outline"
              size="lg"
              icon={<Phone className="h-4 w-4" />}
              ariaLabel={`Ligar para ${contact.phone}`}
              block
              className="sm:w-auto"
            >
              {contact.phone}
            </Button>
          </motion.div>

          <motion.div
            className="mt-7 flex flex-col items-center gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: actionsInView ? 1 : 0 }}
            transition={{ duration: 1, ease: EASE.cubic, delay: 0.7 }}
          >
            <button
              type="button"
              onClick={onReserve}
              className="group inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-sand/80 transition-colors duration-300 hover:text-gold"
            >
              <WhatsApp className="h-4 w-4 text-gold" />
              {site.booking.buttonLabel}
            </button>
            <p className="text-[11px] text-sand/55">{site.booking.note}</p>
          </motion.div>

          <motion.p
            className="mt-10 text-[10px] font-medium uppercase tracking-[0.26em] text-sand/65"
            initial={{ opacity: 0 }}
            animate={{ opacity: inView ? 1 : 0 }}
            transition={{ duration: 1.2, ease: EASE.cubic, delay: 0.8 }}
          >
            {site.cta.imageCaption}
          </motion.p>
        </Parallax>
      </div>
    </section>
  )
}
