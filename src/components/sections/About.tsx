import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { site } from '../../content/site'
import { useReveal } from '../../lib/hooks'
import { T } from '../../lib/motion'
import { Orbit } from '../ui/Decor'
import { DemoTag } from '../ui/DemoTag'
import { DrawLine, Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'
import { RevealImage } from '../ui/SmartImage'

/**
 * Sobre: composição editorial assimétrica — fotografia grande à esquerda,
 * texto institucional à direita, detalhe sobreposto e linha que acompanha
 * a rolagem.
 */
export function About() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const [watermarkRef, watermarkInView] = useReveal<HTMLParagraphElement>(0.05)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const progress = useTransform(scrollYProgress, [0.15, 0.75], [0, 1])
  const detailY = useTransform(scrollYProgress, [0, 1], ['10%', '-10%'])

  return (
    <section id="sobre" ref={ref} className="relative overflow-hidden bg-coal py-24 sm:py-32 lg:py-40">
      {/* Linha de progresso que acompanha a rolagem (telas amplas) */}
      <div aria-hidden="true" className="absolute inset-y-0 left-8 hidden w-px bg-sand/10 xl:block">
        <motion.span className="block h-full origin-top bg-gold" style={{ scaleY: progress }} />
      </div>

      <Orbit className="-left-40 top-16 h-[30rem] w-[30rem] sm:h-[38rem] sm:w-[38rem]" />

      <div className="container-x relative">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Coluna de imagem */}
          <div className="lg:col-span-6 xl:col-span-7">
            <div className="relative">
              <div className="corner-frame">
                <RevealImage
                  id={site.about.image}
                  sizes="(min-width: 1024px) 56vw, 100vw"
                  className="aspect-[4/5] sm:aspect-[5/6]"
                  parallax={8}
                />
              </div>

              {/* Detalhe sobreposto com movimento próprio */}
              <motion.div
                className="absolute -bottom-10 right-0 hidden w-40 shadow-2xl sm:block lg:-right-6 lg:w-52"
                style={reduce ? undefined : { y: detailY }}
              >
                <RevealImage
                  id={site.about.detailImage}
                  direction="left"
                  delay={0.35}
                  sizes="(min-width: 1024px) 220px, 160px"
                  className="aspect-[3/4] border border-coal"
                />
              </motion.div>
            </div>

            <Reveal delay={0.3} y={16} className="mt-5 flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-8 bg-gold/60" />
              <span className="text-[10px] font-medium uppercase tracking-[0.26em] text-sand/45">
                {site.about.disclosure}
              </span>
            </Reveal>
          </div>

          {/* Coluna de texto */}
          <div className="lg:col-span-6 lg:pl-8 lg:pt-8 xl:col-span-5 xl:pl-12">
            <SectionHeading eyebrow={site.about.eyebrow} lines={site.about.titleLines} />

            <Reveal delay={0.15} y={18} className="mt-6">
              <DemoTag>{site.about.demoLabel}</DemoTag>
            </Reveal>

            <div className="mt-8 space-y-5">
              {site.about.paragraphs.map((paragraph, index) => (
                <Reveal key={index} delay={0.2 + index * 0.08} y={22}>
                  <p className="text-base leading-relaxed text-sand/80">{paragraph}</p>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.35} className="mt-10 border-l border-gold/60 pl-6">
              <p className="font-display text-display-sm italic text-sand">{site.about.quote}</p>
            </Reveal>

            <div className="mt-12">
              {site.about.pillars.map((pillar, index) => (
                <div key={pillar.title} className="relative py-5">
                  <DrawLine className="absolute inset-x-0 top-0 w-full" tone="muted" delay={0.1 + index * 0.1} />
                  <Reveal delay={0.15 + index * 0.1} y={20} className="flex gap-5">
                    <span className="pt-1 text-[11px] font-semibold tracking-[0.3em] text-gold">0{index + 1}</span>
                    <div>
                      <h3 className="font-display text-display-sm font-medium text-white">{pillar.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-sand/70">{pillar.text}</p>
                    </div>
                  </Reveal>
                </div>
              ))}
              <DrawLine className="w-full" tone="muted" delay={0.4} />
            </div>
          </div>
        </div>
      </div>

      {/* Marca d'água tipográfica (detalhe editorial) */}
      <motion.p
        ref={watermarkRef}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 right-0 select-none font-display text-[clamp(8rem,24vw,26rem)] font-medium uppercase leading-none tracking-[0.04em] text-sand/[0.03]"
        initial={{ opacity: 0, x: 80 }}
        animate={{ opacity: watermarkInView ? 1 : 0, x: watermarkInView ? 0 : 80 }}
        transition={T.slow}
      >
        {site.brand.city.split(' ')[0]}
      </motion.p>
    </section>
  )
}
