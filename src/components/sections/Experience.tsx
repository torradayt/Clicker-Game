
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { site } from '../../content/site'
import { useFinePointer, useReveal } from '../../lib/hooks'
import { T } from '../../lib/motion'
import { cn } from '../../lib/utils'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'
import { RevealImage } from '../ui/SmartImage'
import { DemoTag } from '../ui/DemoTag'

type ExperienceItem = (typeof site.experience.items)[number]

interface CardProps {
  item: ExperienceItem
  index: number
}

/**
 * Cartão com inclinação 3D (apenas ponteiro fino), brilho que acompanha
 * o cursor, zoom progressivo da foto e detalhes dourados no hover.
 */
function ExperienceCard({ item, index }: CardProps) {
  const finePointer = useFinePointer()
  const reduce = useReducedMotion()
  const interactive = finePointer && !reduce
  const [ref, inView] = useReveal<HTMLElement>(0.05)

  const pointerX = useMotionValue(0.5)
  const pointerY = useMotionValue(0.5)
  const rotateX = useSpring(useTransform(pointerY, [0, 1], [5, -5]), { stiffness: 160, damping: 20 })
  const rotateY = useSpring(useTransform(pointerX, [0, 1], [-5, 5]), { stiffness: 160, damping: 20 })
  const glareX = useTransform(pointerX, [0, 1], ['0%', '100%'])
  const glareY = useTransform(pointerY, [0, 1], ['0%', '100%'])
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(233, 221, 201, 0.2), transparent 58%)`

  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (!interactive) return
    const rect = event.currentTarget.getBoundingClientRect()
    pointerX.set((event.clientX - rect.left) / rect.width)
    pointerY.set((event.clientY - rect.top) / rect.height)
  }

  const onPointerLeave = () => {
    pointerX.set(0.5)
    pointerY.set(0.5)
  }

  return (
    <motion.article
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={interactive ? { rotateX, rotateY, transformPerspective: 1200 } : undefined}
      initial={{ opacity: 0, y: 64 }}
      animate={{ opacity: inView ? 1 : 0, y: inView ? 0 : 64 }}
      transition={{ ...T.slow, delay: index * 0.12 }}
      className={cn(
        'group relative overflow-hidden rounded-[2px] border border-sand/10 bg-coal-soft transition-colors duration-700 hover:border-gold/45',
        index % 2 === 1 && 'xl:mt-16',
      )}
    >
      <div className="relative aspect-[4/5] overflow-hidden">
        <RevealImage
          id={item.image}
          direction={index % 2 === 0 ? 'up' : 'down'}
          delay={index * 0.12}
          drift
          sizes="(min-width: 1280px) 24vw, (min-width: 640px) 50vw, 100vw"
          className="h-full w-full"
          imgClassName="transition-transform duration-1000 ease-expo group-hover:scale-105"
        />

        {/* Escurecimento para leitura + brilho do cursor */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-coal via-coal/35 to-transparent opacity-90 transition-opacity duration-700 group-hover:opacity-100"
        />
        {interactive && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            style={{ background: glare }}
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-coal/70 to-transparent"
        />

        <span className="pointer-events-none absolute left-5 top-5 flex items-center gap-3 text-[11px] font-semibold tracking-[0.3em] text-gold">
          {item.number}
          <span className="h-px w-8 bg-gold/70 transition-all duration-700 ease-expo group-hover:w-14" />
        </span>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-6 sm:p-7">
          <h3 className="font-display text-[clamp(1.5rem,1.9vw,2.1rem)] font-medium leading-[1.12] text-white transition-transform duration-700 ease-expo group-hover:-translate-y-1">
            {item.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-sand/80">{item.description}</p>
          <span
            aria-hidden="true"
            className="mt-5 block h-px w-10 bg-gold transition-all duration-700 ease-expo group-hover:w-20"
          />
        </div>
      </div>
    </motion.article>
  )
}

/** Experiência gastronômica: quatro cartões grandes com fotografias reais. */
export function Experience() {
  return (
    <section id="experiencia" className="relative bg-coal py-24 sm:py-32 lg:py-40">
      <div className="container-x">
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeading eyebrow={site.experience.eyebrow} lines={site.experience.titleLines} />
          </div>
          <Reveal delay={0.2} className="lg:col-span-5 lg:pb-2">
            <DemoTag>{site.experience.demoLabel}</DemoTag>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-sand/60">{site.experience.note}</p>
          </Reveal>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:mt-20 xl:grid-cols-4">
          {site.experience.items.map((item, index) => (
            <ExperienceCard key={item.id} item={item} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}
