import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { contact, formatAddress, maps, phoneUrl, site } from '../../content/site'
import { useFocusTrap, useScrollLock } from '../../lib/hooks'
import { EASE, fadeUp, stagger } from '../../lib/motion'
import { handleAnchorClick, cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { Phone } from '../ui/Icons'
import { SoundToggle } from '../ui/SoundToggle'

interface MobileMenuProps {
  open: boolean
  onClose: () => void
  /** Seção visível no momento (destacada no menu). */
  active: string
}

/** Menu mobile com abertura por máscara e links escalonados. */
export function MobileMenu({ open, onClose, active }: MobileMenuProps) {
  const panel = useRef<HTMLDivElement>(null)

  useScrollLock(open)
  useFocusTrap(panel, open)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="menu-mobile"
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
          className="fixed inset-0 z-40 lg:hidden"
          initial="closed"
          animate="open"
          exit="closed"
        >
          <motion.div
            className="absolute inset-0 bg-coal"
            variants={{ closed: { clipPath: 'inset(0 0 100% 0)' }, open: { clipPath: 'inset(0% 0% 0% 0%)' } }}
            transition={{ duration: 0.85, ease: EASE.quart }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-umber/50 blur-3xl"
          />

          <motion.nav
            aria-label="Navegação mobile"
            className="relative flex h-full flex-col justify-between overflow-y-auto px-6 pb-10 pt-28 sm:px-10"
            variants={stagger(0.07, 0.32)}
          >
            <ul>
              {site.nav.map((item, index) => {
                const isCurrent = active === item.id
                return (
                  <li key={item.id} className="overflow-hidden">
                    <motion.a
                      variants={fadeUp}
                      href={`#${item.id}`}
                      aria-current={isCurrent ? 'true' : undefined}
                      onClick={(event) => handleAnchorClick(event, `#${item.id}`, onClose)}
                      className={cn(
                        'group flex items-baseline gap-4 py-2 font-display text-display-md font-medium transition-colors duration-300 hover:text-gold',
                        isCurrent ? 'text-gold' : 'text-sand',
                      )}
                    >
                      <span className="font-sans text-[11px] font-semibold tracking-[0.3em] text-gold/70">
                        0{index + 1}
                      </span>
                      <span className="transition-transform duration-700 ease-expo group-hover:translate-x-2">
                        {item.label}
                      </span>
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          className="ml-1 h-1.5 w-1.5 self-center rounded-full bg-gold"
                        />
                      )}
                    </motion.a>
                  </li>
                )
              })}
            </ul>

            <motion.div variants={fadeUp} className="mt-10 border-t border-sand/10 pt-6">
              <p className="eyebrow text-gold">Endereço</p>
              <p className="mt-3 text-sm leading-relaxed text-sand/75">{formatAddress().join(' · ')}</p>
              <div className="mt-6 flex flex-col gap-3">
                <Button href={maps.directions} external variant="primary" size="md" icon="external" block>
                  {site.location.routeLabel}
                </Button>
                <Button href={phoneUrl()} variant="outline" size="md" icon={<Phone className="h-4 w-4" />} block>
                  {contact.phone}
                </Button>
                <SoundToggle withLabel />
              </div>
            </motion.div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
