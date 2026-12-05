import { useEffect, useState } from 'react'
import { motion, useSpring } from 'framer-motion'
import { contact, phoneUrl, sectionIds, site } from '../../content/site'
import { useActiveSection } from '../../lib/hooks'
import { EASE } from '../../lib/motion'
import { usePageScroll } from '../../lib/scroll'
import { cn, handleAnchorClick } from '../../lib/utils'
import { Button } from '../ui/Button'
import { FlameEmblem } from '../ui/FlameEmblem'
import { Phone } from '../ui/Icons'

interface NavbarProps {
  /** Cena liberada pelo preloader. */
  ready: boolean
}

export function Navbar({ ready }: NavbarProps) {
  // A seção ativa é estado só do cabeçalho: mudar de seção durante a rolagem
  // não pode re-renderizar o resto da página.
  const active = useActiveSection(sectionIds)
  const [scrolled, setScrolled] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)
  const { scrollYProgress } = usePageScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 32, restDelta: 0.001 })

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // O indicador segue o item sob o cursor e, ao sair, volta para a seção ativa.
  const current = hovered ?? (active === 'inicio' ? null : active)

  return (
    <motion.header
      data-header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-colors duration-500',
        scrolled ? 'border-b border-sand/10 bg-coal/85 backdrop-blur-md' : 'bg-transparent',
      )}
      initial={{ opacity: 0, y: -18 }}
      animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: -18 }}
      transition={{ duration: 1, ease: EASE.expo, delay: 0.15 }}
    >
      {/* Indicador de progresso de rolagem */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px] origin-left bg-gold will-change-transform"
        style={{ scaleX: progress }}
      />

      <div className="container-x flex h-20 items-center justify-between gap-6">
        <a
          href="#inicio"
          onClick={(event) => handleAnchorClick(event, '#inicio')}
          className="group flex items-center gap-3 sm:gap-3.5"
          aria-label="Guaçu Grill — voltar ao início"
        >
          <FlameEmblem className="h-9 w-9 transition-transform duration-700 ease-expo group-hover:scale-105 sm:h-10 sm:w-10" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-base font-medium whitespace-nowrap uppercase tracking-[0.24em] text-white sm:text-[22px] sm:tracking-[0.3em] lg:text-[18px] lg:tracking-[0.24em] xl:text-[22px] xl:tracking-[0.3em]">
              {site.brand.name}
            </span>
            <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.44em] text-gold">
              {site.brand.descriptor}
            </span>
          </span>
        </a>

        <nav
          aria-label="Navegação principal"
          className="hidden lg:flex lg:items-center lg:gap-5 xl:gap-6 2xl:gap-8"
          onMouseLeave={() => setHovered(null)}
        >
          {site.nav.map((item) => {
            const isCurrent = current === item.id
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onMouseEnter={() => setHovered(item.id)}
                onFocus={() => setHovered(item.id)}
                onClick={(event) => handleAnchorClick(event, `#${item.id}`)}
                aria-current={active === item.id ? 'true' : undefined}
                className={cn(
                  'relative py-2 text-[11px] font-semibold uppercase tracking-[0.22em] transition-colors duration-300',
                  isCurrent ? 'text-white' : 'text-sand/70 hover:text-white',
                )}
              >
                {item.label}
                {isCurrent && (
                  <motion.span
                    layoutId="nav-indicator"
                    className="absolute inset-x-0 -bottom-0.5 h-px bg-gold"
                    transition={{ type: 'spring', stiffness: 340, damping: 32 }}
                  />
                )}
              </a>
            )
          })}
        </nav>

        <div className="hidden items-center gap-2 xl:flex">
          <a
            href={phoneUrl()}
            aria-label={`Ligar para ${contact.phone}`}
            className="inline-flex items-center gap-2 px-2 text-xs font-medium text-sand/80 transition-colors duration-300 hover:text-gold"
          >
            <Phone className="h-4 w-4 text-gold" />
            {contact.phone}
          </a>

          <Button href="#localizacao" variant="outline" size="sm" icon="arrow">
            Como chegar
          </Button>
        </div>
      </div>
    </motion.header>
  )
}
