import { hours, maps, price, rating, site } from '../../content/site'
import { CountUp } from '../ui/CountUp'
import { ArrowUpRight, Star } from '../ui/Icons'
import { Parallax } from '../ui/Parallax'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'
import { RevealImage } from '../ui/SmartImage'
import { TiltCard } from '../ui/TiltCard'

interface FactProps {
  value: string
  label: string
  hint: string
}

function Fact({ value, label, hint }: FactProps) {
  return (
    <div className="rounded-2xl border border-line p-5 transition-colors duration-500 hover:border-[var(--accent)]">
      <p className="font-display text-2xl font-semibold text-ink sm:text-3xl">{value}</p>
      <p className="mt-2 text-sm font-medium text-ink">{label}</p>
      <p className="mt-1 text-xs text-ink-muted">{hint}</p>
    </div>
  )
}

/**
 * Sobre: seção clara com fotografia fixa (sticky), nota do Google em
 * destaque e os fatos verificados do estabelecimento.
 */
export function About() {
  return (
    <section id="sobre" className="surface-light relative bg-surface py-24 text-ink sm:py-32 lg:py-40">
      <div className="container-x grid gap-14 lg:grid-cols-12 lg:items-start lg:gap-16">
        <div className="lg:col-span-5 lg:sticky lg:top-28">
          <div className="relative">
            <RevealImage
              id={site.about.image}
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="aspect-[4/5] rounded-[2rem]"
              parallax={8}
            />

            <Reveal delay={0.4} y={24} scale={0.86} className="absolute -bottom-5 right-3 sm:-right-6 sm:bottom-6">
              <TiltCard intensity={9} className="rounded-2xl bg-coal px-5 py-4 text-sand shadow-2xl">
                <div className="flex items-center gap-4">
                  <span className="font-display text-4xl font-bold leading-none text-white">
                    <CountUp to={rating.value} decimals={1} />
                  </span>
                  <div>
                    <div className="flex gap-0.5 text-gold" role="img" aria-label="Nota 5 de 5">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star key={index} className="h-3.5 w-3.5" />
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] text-sand/70">
                      Google · {rating.count} avaliações
                    </p>
                  </div>
                </div>
              </TiltCard>
            </Reveal>
          </div>

          <Reveal delay={0.25} y={12} className="mt-8 sm:mt-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-ink-muted">
              {site.about.imageCaption}
            </p>
          </Reveal>
        </div>

        <div className="lg:col-span-7">
          <Parallax speed={0.3}>
            <SectionHeading eyebrow={site.about.eyebrow} lines={site.about.titleLines} />

            <Reveal delay={0.15}>
              <p className="mt-7 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">{site.about.text}</p>
            </Reveal>
          </Parallax>

          <Reveal delay={0.25}>
            <ul className="mt-8 flex flex-wrap gap-2.5">
              {site.about.features.map((feature) => (
                <li key={feature} className="chip text-ink">
                  {feature}
                </li>
              ))}
            </ul>
          </Reveal>

          <Parallax speed={0.75} className="mt-12">
            <div className="grid gap-4 sm:grid-cols-3">
              <Reveal delay={0.1} y={26}>
                <Fact value={price.label} label="Por pessoa" hint="média estimada no Google" />
              </Reveal>
              <Reveal delay={0.18} y={26}>
                <Fact value={hours.label} label={hours.days} hint="almoço" />
              </Reveal>
              <Reveal delay={0.26} y={26}>
                <Fact value={`${rating.rank}º`} label={`de ${rating.total} restaurantes`} hint={`Mogi Guaçu · ${site.rating.rankSource}`} />
              </Reveal>
            </div>
          </Parallax>

          <Reveal delay={0.3}>
            <a
              href={maps.reviews}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline mt-10 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent"
            >
              {site.rating.ctaLabel}
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
