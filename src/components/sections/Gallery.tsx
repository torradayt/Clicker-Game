import type { CSSProperties } from 'react'
import { motion } from 'framer-motion'
import { site, type GalleryItem } from '../../content/site'
import { useReveal } from '../../lib/hooks'
import { T } from '../../lib/motion'
import { cn } from '../../lib/utils'
import { Expand } from '../ui/Icons'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'
import { RevealImage } from '../ui/SmartImage'

interface GalleryProps {
  onOpen: (index: number) => void
}

interface CardProps {
  item: GalleryItem
  index: number
  onOpen: () => void
}

/** Cartão da galeria: máscara de revelação, zoom suave e legenda. */
function GalleryCard({ item, index, onOpen }: CardProps) {
  const [ref, inView] = useReveal<HTMLElement>(0.05)
  const full = item.col >= 6
  const sizes = `(min-width: 1024px) ${Math.round((item.col / 12) * 100)}vw, (min-width: 640px) 50vw, ${full ? '100vw' : '50vw'}`

  return (
    <motion.figure
      ref={ref}
      className={cn('gallery-item group relative', full ? 'col-span-full sm:col-span-6' : 'col-span-2 sm:col-span-3')}
      style={{ '--c': item.col, '--r': item.row, '--aspect': item.mobileAspect } as CSSProperties}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: inView ? 1 : 0, y: inView ? 0 : 30 }}
      transition={{ ...T.base, delay: (index % 3) * 0.06 }}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Ampliar fotografia: ${item.title}`}
        className="relative block h-full w-full text-left"
      >
        <RevealImage
          id={item.image}
          direction={item.reveal}
          delay={(index % 3) * 0.08}
          sizes={sizes}
          className="aspect-[var(--aspect)] h-full w-full lg:aspect-auto"
          imgClassName="transition-transform duration-1000 ease-expo group-hover:scale-105"
        />

        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-coal/90 via-coal/20 to-transparent opacity-70 transition-opacity duration-700 group-hover:opacity-95"
        />

        <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-6">
          <span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.28em] text-gold">
              {item.category}
            </span>
            <span className="mt-1 block font-display text-lg font-medium text-white sm:text-[26px]">
              {item.title}
            </span>
          </span>
          <span
            aria-hidden="true"
            className="hidden h-10 w-10 shrink-0 items-center justify-center border border-sand/30 text-sand transition-all duration-500 group-hover:border-gold group-hover:bg-gold group-hover:text-coal sm:flex"
          >
            <Expand className="h-4 w-4" />
          </span>
        </span>
      </button>
    </motion.figure>
  )
}

/** Galeria: grid assimétrico com proporções variadas e lightbox. */
export function Gallery({ onOpen }: GalleryProps) {
  return (
    <section id="galeria" className="relative bg-coal py-24 sm:py-32 lg:py-40">
      <div className="container-x">
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeading eyebrow={site.gallery.eyebrow} lines={site.gallery.titleLines} />
          </div>
          <Reveal delay={0.2} className="lg:col-span-5 lg:pb-2">
            <p className="max-w-md text-sm leading-relaxed text-sand/70 sm:text-base">{site.gallery.text}</p>
          </Reveal>
        </div>

        <div className="gallery-grid mt-14 lg:mt-20">
          {site.gallery.items.map((item, index) => (
            <GalleryCard key={item.id} item={item} index={index} onOpen={() => onOpen(index)} />
          ))}
        </div>
      </div>
    </section>
  )
}
