import { useCallback, useEffect, useState } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'
import { contact, phoneUrl, site } from '../../content/site'
import { useToggleSfx } from '../../lib/hooks'
import { EASE } from '../../lib/motion'
import { cn, handleAnchorClick } from '../../lib/utils'
import { Button } from '../ui/Button'
import { FlameEmblem } from '../ui/FlameEmblem'
import { Phone } from '../ui/Icons'
import { SoundToggle } from '../ui/SoundToggle'
import { FullscreenMenu } from './FullscreenMenu'

interface NavbarProps {
  /** Cena liberada pelo preloader. */
  ready: boolean
  active: string
  /** Abre a simulação de reserva. */
  onReserve: () => void
}

export function Navbar({ ready, active, onReserve }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 32, restDelta: 0.001 })

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Som de abertura/fechamento do menu.
  useToggleSfx(menuOpen, 'open', 'close')

  // O indicador segue o item sob o cursor e, ao sair, volta para a seção ativa.
  const current = hovered ?? (active === 'inicio' ? null : active)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  // Com o menu fullscreen aberto, a navegação em linha sai de cena.
  const inline = cn('transition-opacity duration-300', menuOpen && 'lg:pointer-events-none lg:opacity-0')

  return (
    <>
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
          className="absolute inset-x-0 top-0 h-[2px] origin-left bg-gold"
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
            className={cn('hidden lg:flex lg:items-center lg:gap-5 xl:gap-6 2xl:gap-8', inline)}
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

          <div className="flex items-center gap-1 sm:gap-2">
            {/* Com o menu aberto, telefone e rota ficam só no próprio menu. */}
            <div className={cn('hidden items-center gap-2 xl:flex', menuOpen && 'xl:hidden')}>
              <a
                href={phoneUrl()}
                aria-label={`Ligar para ${contact.phone}`}
                className="hidden items-center gap-2 px-2 text-xs font-medium text-sand/80 transition-colors duration-300 hover:text-gold xl:inline-flex"
              >
                <Phone className="h-4 w-4 text-gold" />
                {contact.phone}
              </a>

              <div className="hidden xl:block">
                <Button href="#localizacao" variant="outline" size="sm" icon="arrow">
                  Como chegar
                </Button>
              </div>
            </div>

            <SoundToggle />

            {/* Menu fullscreen (desktop): a navegação em linha continua disponível. */}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="menu-mobile"
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu completo'}
              data-sfx="none"
              className="hidden h-11 items-center gap-2.5 pl-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-sand/80 transition-colors duration-300 hover:text-gold lg:inline-flex"
            >
              {menuOpen ? 'Fechar' : 'Menu'}
              <span className="relative flex h-4 w-6 items-center">
                <motion.span
                  aria-hidden="true"
                  className="absolute h-px w-6 bg-current"
                  animate={menuOpen ? { rotate: 45, y: 0 } : { rotate: 0, y: -4 }}
                  transition={{ duration: 0.5, ease: EASE.expo }}
                />
                <motion.span
                  aria-hidden="true"
                  className="absolute h-px w-6 bg-current"
                  animate={menuOpen ? { rotate: -45, y: 0 } : { rotate: 0, y: 4 }}
                  transition={{ duration: 0.5, ease: EASE.expo }}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="menu-mobile"
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              data-sfx="none"
              className="relative flex h-11 w-11 items-center justify-center lg:hidden"
            >
              <motion.span
                aria-hidden="true"
                className="absolute h-px w-6 bg-sand"
                animate={menuOpen ? { rotate: 45, y: 0 } : { rotate: 0, y: -4 }}
                transition={{ duration: 0.5, ease: EASE.expo }}
              />
              <motion.span
                aria-hidden="true"
                className="absolute h-px w-6 bg-sand"
                animate={menuOpen ? { rotate: -45, y: 0 } : { rotate: 0, y: 4 }}
                transition={{ duration: 0.5, ease: EASE.expo }}
              />
            </button>
          </div>
        </div>
      </motion.header>

      <FullscreenMenu open={menuOpen} onClose={closeMenu} active={active} onReserve={onReserve} />
    </>
  )
}
