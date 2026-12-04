import { site } from '../../content/site'
import { Parallax } from '../ui/Parallax'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'
import { SmartImage } from '../ui/SmartImage'
import { TiltCard } from '../ui/TiltCard'

/**
 * O que servimos: cartões 3D com as três frentes reais do restaurante
 * (churrasco, buffet completo e para viagem) e os termos mais citados
 * nas avaliações.
 */
export function Services() {
  return (
    <section id="servicos" className="relative bg-coal py-24 sm:py-32 lg:py-40">
      <div className="container-x">
        <SectionHeading eyebrow={site.services.eyebrow} lines={site.services.titleLines} />

        <div className="mt-12 grid gap-6 md:grid-cols-3 lg:mt-16">
          {site.services.items.map((item, index) => (
            <Reveal key={item.id} delay={index * 0.1} y={48} early>
              <Parallax speed={0.25 + index * 0.35}>
                <TiltCard className="group h-full overflow-hidden rounded-[2rem] border border-line bg-coal-soft">
                <div className="relative aspect-[4/5] overflow-hidden">
                  <div className="h-full w-full transition-transform duration-1000 ease-expo group-hover:scale-105">
                    <SmartImage id={item.image} sizes="(min-width: 768px) 33vw, 100vw" />
                  </div>
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-coal via-coal/35 to-transparent" />
                  <span className="absolute left-6 top-6 text-xs font-semibold tracking-[0.24em] text-gold">
                    {item.number}
                  </span>
                  <div className="absolute inset-x-6 bottom-6">
                    <h3 className="font-display text-display-md text-white">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-sand/85">{item.description}</p>
                  </div>
                </div>
                </TiltCard>
              </Parallax>
            </Reveal>
          ))}
        </div>

        <Reveal
          delay={0.2}
          className="mt-12 flex flex-col gap-4 border-t border-line pt-8 lg:flex-row lg:items-center lg:justify-between"
        >
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-ink-muted">
            {site.services.mentionsLabel}
          </p>
          <ul className="flex flex-wrap gap-2.5">
            {site.services.mentions.map((mention) => (
              <li key={mention} className="chip text-ink">
                {mention}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
