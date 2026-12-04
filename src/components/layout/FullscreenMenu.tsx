import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { contact, formatAddress, maps, phoneUrl, site } from '../../content/site'
import { useFocusTrap, useScrollLock } from '../../lib/hooks'
import { EASE, fadeUp, stagger } from '../../lib/motion'
import { cn, handleAnchorClick } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Phone, WhatsApp } from '../ui/Icons'
import { SmartImage } from '../ui/SmartImage'
import { SoundToggle } from '../ui/SoundToggle'

interface FullscreenMenuProps {
  open: boolean
  onClose: () => void
  /** Seção visível no momento (destacada no menu). */
  active: string
  /** Abre a simulação de reserva. */
  onReserve: () => void
}

const twoDigits = (value: number) => String(value).padStart(2, '0')

/**
 * Menu fullscreen: abertura por máscara, links escalonados e fotografia
 * de destaque que troca com uma transição de máscara ao passar o cursor
 * (no mobile, a imagem da seção atual fica ao fundo).
 */
export function FullscreenMenu({ open, onClose, active, onReserve }: FullscreenMenuProps) {
  const panel = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const reduce = useReducedMotion()
  // Com "reduzir movimento", as máscaras abrem e fecham sem animação.
  const curtain = reduce ? { duration: 0 } : { duration: 0.85, ease: EASE.quart }
  const imageSwap = reduce ? { duration: 0 } : { duration: 0.8, ease: EASE.quart }

  useScrollLock(open)
  useFocusTrap(panel, open, true)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // A imagem de destaque acompanha o item sob o cursor; ao sair, volta para a seção ativa.
  const current = site.nav.find((item) => item.id === (hovered ?? active)) ?? site.nav[0]
  const currentIndex = site.nav.indexOf(current)

  // Paralaxe do ponteiro sobre a imagem de destaque.
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const sx = useSpring(px, { stiffness: 90, damping: 22, mass: 0.6 })
  const sy = useSpring(py, { stiffness: 90, damping: 22, mass: 0.6 })
  const imageX = useTransform(sx, [-1, 1], ['-2.5%', '2.5%'])
  const imageY = useTransform(sy, [-1, 1], ['-2.5%', '2.5%'])

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    px.set(((event.clientX - rect.left) / rect.width - 0.5) * 2)
    py.set(((event.clientY - rect.top) / rect.height - 0.5) * 2)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="menu-mobile"
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
          tabIndex={-1}
          className="fixed inset-0 z-40 overflow-hidden outline-none"
          initial="closed"
          animate="open"
          exit="closed"
          onPointerMove={onPointerMove}
        >
          <motion.div
            className="absolute inset-0 bg-coal"
            variants={{ closed: { clipPath: 'inset(0 0 100% 0)' }, open: { clipPath: 'inset(0% 0% 0% 0%)' } }}
            transition={curtain}
          />

          {/* Primeiro item do foco: fecha o menu (o cabeçalho fica fora do diálogo). */}
          <button
            type="button"
            onClick={onClose}
            data-sfx="none"
            className="sr-only focus:not-sr-only focus:fixed focus:right-6 focus:top-24 focus:z-50 focus:rounded-full focus:border focus:border-gold focus:bg-coal focus:px-4 focus:py-2 focus:text-[11px] focus:font-semibold focus:uppercase focus:tracking-[0.2em] focus:text-gold"
          >
            Fechar menu
          </button>

          {/* Imagem de fundo (mobile): a seção atual. */}
          <div aria-hidden="true" className="absolute inset-0 lg:hidden">
            <AnimatePresence>
              <motion.div
                key={current.id}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.12 }}
                animate={{ opacity: 0.34, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={reduce ? { duration: 0 } : { duration: 1, ease: EASE.expo }}
              >
                <SmartImage id={current.image} sizes="100vw" />
              </motion.div>
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-t from-coal via-coal/70 to-coal/35" />
          </div>

          <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-umber/50 blur-3xl" />

          <div className="relative grid h-full grid-cols-1 lg:grid-cols-12">
            <motion.nav
              aria-label="Navegação"
              className="flex h-full flex-col justify-between overflow-y-auto px-6 pb-10 pt-28 sm:px-10 lg:col-span-7 lg:px-[var(--gutter)] lg:pt-32"
              variants={stagger(0.07, 0.32)}
              initial="hidden"
              animate="visible"
            >
              <ul onMouseLeave={() => setHovered(null)}>
                {site.nav.map((item, index) => {
                  const isCurrent = active === item.id
                  return (
                    <li key={item.id} className="overflow-hidden">
                      <motion.a
                        variants={fadeUp}
                        href={`#${item.id}`}
                        aria-current={isCurrent ? 'true' : undefined}
                        onMouseEnter={() => setHovered(item.id)}
                        onFocus={() => setHovered(item.id)}
                        onClick={(event) => handleAnchorClick(event, `#${item.id}`, onClose)}
                        className={cn(
                          'group flex items-baseline gap-4 py-1.5 font-display text-display-md font-medium transition-colors duration-300 hover:text-gold lg:py-2 lg:text-display-lg',
                          isCurrent ? 'text-gold' : 'text-sand',
                        )}
                      >
                        <span className="font-sans text-[11px] font-semibold tracking-[0.3em] text-gold/70">
                          {twoDigits(index + 1)}
                        </span>
                        <span className="transition-transform duration-700 ease-expo group-hover:translate-x-2">
                          {item.label}
                        </span>
                        {isCurrent && (
                          <span aria-hidden="true" className="ml-1 h-1.5 w-1.5 self-center rounded-full bg-gold" />
                        )}
                      </motion.a>
                    </li>
                  )
                })}
              </ul>

              <motion.div variants={fadeUp} className="mt-10 border-t border-sand/10 pt-6">
                <p className="eyebrow text-gold">Endereço</p>
                <p className="mt-3 text-sm leading-relaxed text-sand/75">{formatAddress().join(' · ')}</p>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <Button href={maps.directions} external variant="primary" size="md" icon="external" block>
                    {site.location.routeLabel}
                  </Button>
                  <Button href={phoneUrl()} variant="outline" size="md" icon={<Phone className="h-4 w-4" />} block>
                    {contact.phone}
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      onReserve()
                    }}
                    className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-line px-6 text-xs font-semibold uppercase tracking-[0.16em] text-ink transition-colors duration-300 hover:border-gold hover:text-gold"
                  >
                    <WhatsApp className="h-4 w-4 text-gold" />
                    {site.booking.buttonLabel}
                  </button>
                  <SoundToggle withLabel />
                </div>
              </motion.div>
            </motion.nav>

            {/* Fotografia de destaque (desktop): troca com transição de máscara. */}
            <div aria-hidden="true" className="relative hidden overflow-hidden lg:col-span-5 lg:block lg:border-l lg:border-sand/10">
              <AnimatePresence>
                <motion.div
                  key={current.id}
                  className="absolute inset-0"
                  initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
                  animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
                  exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
                  transition={imageSwap}
                >
                  <motion.div className="h-full w-full will-change-transform" style={{ x: imageX, y: imageY, scale: 1.1 }}>
                    <SmartImage id={current.image} sizes="45vw" />
                  </motion.div>
                </motion.div>
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-coal/85 via-coal/20 to-transparent" />
              <div className="absolute inset-x-10 bottom-10">
                <p className="text-[11px] font-semibold tracking-[0.3em] text-gold">{twoDigits(currentIndex + 1)}</p>
                <p className="mt-2 font-display text-display-md font-medium text-white">{current.label}</p>
                <p className="mt-1 text-xs text-sand/75">{current.caption}</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
