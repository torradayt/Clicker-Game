import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { site, type HeadlineWord } from '../../content/site'
import { drawLine, EASE, fadeIn, fadeUp, stagger, word } from '../../lib/motion'
import { cn, handleAnchorClick } from '../../lib/utils'
import { Button } from '../ui/Button'
import { CircularText } from '../ui/Decor'
import { EmberCanvas } from '../ui/EmberCanvas'
import { FlameEmblem } from '../ui/FlameEmblem'
import { SmartImage } from '../ui/SmartImage'

interface HeroProps {
  /** Cena liberada pelo preloader — dispara as animações de entrada. */
  ready: boolean
  /** Imagem principal carregada. */
  onReady: () => void
}

const emphasis: Record<NonNullable<HeadlineWord['emphasis']>, string> = {
  italic: 'italic font-normal',
  gold: 'text-gold',
}

/**
 * Hero: fotografia em tela cheia com camadas de profundidade, headline
 * revelada palavra a palavra, parallax e brasas sutis.
 */
export function Hero({ ready, onReady }: HeroProps) {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '20%'])
  const imageScale = useTransform(scrollYProgress, [0, 1], [1, 1.1])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0])
  const state = ready ? 'visible' : 'hidden'

  return (
    <section
      id="inicio"
      ref={ref}
      className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-coal pb-12 pt-28 sm:pb-16 lg:pb-20"
    >
      {/* Fotografia principal: zoom de entrada + parallax na rolagem */}
      <motion.div
        className="absolute inset-0 -z-10 will-change-transform"
        style={reduce ? undefined : { y: imageY, scale: imageScale }}
      >
        <motion.div
          className="h-full w-full"
          initial={{ scale: 1.22 }}
          animate={{ scale: ready ? 1 : 1.22 }}
          transition={{ duration: 2.8, ease: EASE.expo }}
        >
          <SmartImage id="hero" priority sizes="100vw" onLoad={onReady} />
        </motion.div>
      </motion.div>

      {/* Camadas de luz: legibilidade do texto e profundidade cinematográfica */}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-coal via-coal/60 to-transparent" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-coal/85 via-coal/40 to-transparent" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-coal/75 to-transparent" />

      <EmberCanvas className="z-[1]" />

      <motion.div className="container-x relative z-10" style={reduce ? undefined : { opacity: contentOpacity }}>
        <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-9 xl:col-span-8">
            <motion.div className="flex items-center gap-4" variants={stagger(0.1, 0.1)} initial="hidden" animate={state}>
              <motion.span variants={drawLine} className="h-px w-12 bg-gold" />
              <motion.span variants={fadeIn} className="eyebrow text-gold">
                {site.hero.eyebrow}
              </motion.span>
            </motion.div>

            <h1 className="mt-7 font-display text-display-xl font-medium text-white">
              {site.hero.headlineLines.map((line, lineIndex) => (
                <span key={lineIndex} className="block overflow-hidden pb-[0.16em] -mb-[0.16em]">
                  <motion.span
                    className="block"
                    variants={stagger(0.075, 0.28 + lineIndex * 0.24)}
                    initial="hidden"
                    animate={state}
                  >
                    {line.map((item) => (
                      <span
                        key={item.text}
                        className="mr-[0.22em] inline-block overflow-hidden pb-[0.16em] -mb-[0.16em] align-bottom last:mr-0"
                      >
                        <motion.span
                          variants={word}
                          className={cn('inline-block', item.emphasis && emphasis[item.emphasis])}
                        >
                          {item.text}
                        </motion.span>
                      </span>
                    ))}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.div className="mt-8 max-w-xl" variants={stagger(0.14, 0.95)} initial="hidden" animate={state}>
              <motion.p variants={fadeUp} className="text-base leading-relaxed text-sand/85 sm:text-lg">
                {site.hero.subtitle}
              </motion.p>

              <motion.div variants={fadeUp} className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
                <Button href={site.hero.primaryCta.href} size="lg" icon="arrow" block className="sm:w-auto">
                  {site.hero.primaryCta.label}
                </Button>
                <Button href={site.hero.secondaryCta.href} variant="outline" size="lg" block className="sm:w-auto">
                  {site.hero.secondaryCta.label}
                </Button>
              </motion.div>
            </motion.div>
          </div>

          {/* Selo circular giratório (elemento decorativo independente) */}
          <div className="hidden lg:col-span-3 lg:flex lg:justify-end xl:col-span-4">
            <motion.div
              className="relative h-40 w-40"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={ready ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
              transition={{ duration: 1.6, ease: EASE.expo, delay: 1 }}
            >
              <CircularText
                text="Guaçu Grill · Churrascaria · Mogi Guaçu · "
                className="h-full w-full animate-spin-slow text-sand/70"
              />
              <FlameEmblem className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2" />
            </motion.div>
          </div>
        </div>
      </motion.div>

      <motion.div
        className="container-x relative z-10 mt-10 flex items-end justify-between gap-6"
        variants={stagger(0, 1.5)}
        initial="hidden"
        animate={state}
      >
        <motion.p variants={fadeIn} className="text-[10px] font-medium uppercase tracking-[0.26em] text-sand/45">
          {site.hero.disclosure}
        </motion.p>

        <motion.a
          variants={fadeIn}
          href="#sobre"
          onClick={(event) => handleAnchorClick(event, '#sobre')}
          className="group hidden items-center gap-4 sm:flex"
        >
          <span className="eyebrow text-sand/60 transition-colors duration-300 group-hover:text-gold">
            {site.hero.scrollLabel}
          </span>
          <span aria-hidden="true" className="relative h-14 w-px overflow-hidden bg-sand/15">
            <span className="absolute inset-x-0 top-0 h-1/2 bg-gold animate-cue-down" />
          </span>
        </motion.a>
      </motion.div>
    </section>
  )
}
