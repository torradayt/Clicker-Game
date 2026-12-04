import { useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { site, type DishItem } from '../../content/site'
import { useFinePointer } from '../../lib/hooks'
import { cn } from '../../lib/utils'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'
import { RevealImage } from '../ui/SmartImage'

const twoDigits = (value: number) => String(value).padStart(2, '0')
const DIRECTIONS = ['up', 'diag', 'iris'] as const

interface DishCardProps {
  dish: DishItem
  index: number
  expanded: boolean
  hoverable: boolean
  onActivate: () => void
}

/**
 * Cartão de prato: a foto se expande (no desktop, o cartão cresce na linha)
 * e revela descrição, ingredientes e detalhes. No toque, o toque expande.
 */
function DishCard({ dish, index, expanded, hoverable, onActivate }: DishCardProps) {
  return (
    <li
      className={cn(
        'relative overflow-hidden rounded-[1.75rem] bg-coal-raised transition-[flex-grow] duration-700 ease-expo',
        'lg:basis-0',
        expanded ? 'lg:grow-[3.6]' : 'lg:grow',
      )}
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onActivate}
        onPointerEnter={(event) => {
          if (hoverable && event.pointerType === 'mouse') onActivate()
        }}
        onFocus={onActivate}
        className="group relative flex h-full w-full flex-col text-left lg:block"
      >
        <div className="relative aspect-square w-full overflow-hidden sm:aspect-[4/5] lg:absolute lg:inset-0 lg:aspect-auto">
          <RevealImage
            id={dish.image}
            sizes="(min-width: 1024px) 42vw, (min-width: 640px) 33vw, 50vw"
            className="h-full w-full"
            direction={DIRECTIONS[index % DIRECTIONS.length]}
            delay={index * 0.08}
            parallax={7}
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-coal via-coal/55 to-transparent" />
        </div>

        <div className="relative flex flex-1 flex-col justify-start p-4 sm:p-6 lg:absolute lg:inset-0 lg:justify-end lg:p-7">
          {/* Nome vertical: aparece quando o cartão está recolhido (desktop). */}
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-display text-display-md font-medium text-white transition-opacity duration-500 [writing-mode:vertical-rl] lg:block',
              expanded ? 'lg:opacity-0' : 'lg:opacity-100',
            )}
          >
            {dish.name}
          </span>

          <div className={cn('transition-opacity duration-500 lg:opacity-0', expanded && 'lg:opacity-100')}>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-semibold tracking-[0.24em] text-gold">{twoDigits(index + 1)}</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sand/70">{dish.tag}</span>
            </div>
            <h3 className="mt-2 font-display text-lg font-medium text-white sm:text-xl lg:text-display-lg">{dish.name}</h3>
          </div>

          <div
            className={cn(
              'grid transition-[grid-template-rows] duration-700 ease-expo',
              expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
            )}
          >
            <div className="overflow-hidden">
              <div className={cn('pt-3 transition-opacity duration-500', expanded ? 'opacity-100' : 'opacity-0')}>
                <p className="max-w-md text-[13px] leading-relaxed text-sand/90 sm:text-sm">{dish.description}</p>

                <ul className="mt-3 flex flex-wrap gap-1.5 sm:mt-4" aria-label={`Ingredientes de ${dish.name}`}>
                  {dish.ingredients.map((ingredient) => (
                    <li
                      key={ingredient}
                      className="rounded-full border border-sand/20 px-2 py-0.5 text-[10px] text-sand/85 sm:px-2.5 sm:py-1 sm:text-[11px]"
                    >
                      {ingredient}
                    </li>
                  ))}
                </ul>

                <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-sand/15 pt-3 sm:mt-4 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2">
                  {dish.details.map((detail) => (
                    <div key={detail.label}>
                      <dt className="text-[8px] font-semibold uppercase tracking-[0.16em] text-sand/60 sm:text-[9px] sm:tracking-[0.2em]">
                        {detail.label}
                      </dt>
                      <dd className="mt-0.5 text-[11px] text-white sm:text-xs">{detail.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </div>
      </button>
    </li>
  )
}

/**
 * Pratos: exemplos ilustrativos em cartões interativos. Não é o cardápio
 * oficial — o aviso fica visível ao lado do título.
 */
export function Dishes() {
  const [active, setActive] = useState(0)
  const reduce = useReducedMotion()
  const fine = useFinePointer()
  const hoverable = fine && !reduce

  return (
    <section id="pratos" className="relative bg-coal-soft py-24 sm:py-32 lg:py-40">
      <div className="container-x">
        <SectionHeading
          eyebrow={site.dishes.eyebrow}
          lines={site.dishes.titleLines}
          tag={<span className="chip border-gold/50 text-gold">{site.dishes.badge}</span>}
        />

        <Reveal delay={0.3} y={20}>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-ink-muted">{site.dishes.note}</p>
        </Reveal>

        <ul className="mt-10 grid grid-cols-2 items-start gap-3 sm:grid-cols-3 sm:gap-4 lg:mt-14 lg:flex lg:h-[34rem] lg:items-stretch lg:gap-4">
          {site.dishes.items.map((dish, index) => (
            <DishCard
              key={dish.id}
              dish={dish}
              index={index}
              expanded={active === index}
              hoverable={hoverable}
              onActivate={() => setActive(index)}
            />
          ))}
        </ul>

        <p className="mt-6 text-[11px] font-medium uppercase tracking-[0.2em] text-ink-muted">
          <span className="hidden lg:inline">{site.dishes.hint}</span>
          <span className="lg:hidden">{site.dishes.touchHint}</span>
        </p>
      </div>
    </section>
  )
}
