import { useEffect, useEffectEvent, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { site } from '../../content/site'
import { useScrollLock } from '../../lib/hooks'
import { EASE, stagger, word } from '../../lib/motion'
import { FlameEmblem } from '../ui/FlameEmblem'

const STORAGE_KEY = 'guacu-grill:intro'
const MIN_DURATION = 1150
const MAX_DURATION = 2800

interface PreloaderProps {
  /** Imagem principal carregada. */
  ready: boolean
  /** Disparado quando a cortina começa a abrir. */
  onReveal: () => void
}

/**
 * Abertura cinematográfica: emblema desenhado, wordmark letra a letra e
 * uma linha de progresso. A cortina sobe e libera o hero.
 * Exibida apenas na primeira visita da sessão e nunca para quem prefere
 * movimento reduzido.
 */
export function Preloader({ ready, onReveal }: PreloaderProps) {
  const reduce = useReducedMotion()
  const reveal = useEffectEvent(onReveal)

  const [firstVisit] = useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY) !== '1'
    } catch {
      return true
    }
  })
  const [minElapsed, setMinElapsed] = useState(false)
  const [timedOut, setTimedOut] = useState(false)

  const active = firstVisit && reduce !== true
  const visible = active && ((ready && minElapsed) || timedOut)
  const show = active && !visible

  useScrollLock(show)

  useEffect(() => {
    if (!show) {
      reveal()
      return
    }
    const min = window.setTimeout(() => setMinElapsed(true), MIN_DURATION)
    const max = window.setTimeout(() => setTimedOut(true), MAX_DURATION)
    return () => {
      window.clearTimeout(min)
      window.clearTimeout(max)
    }
  }, [show])

  useEffect(() => {
    if (!visible) return
    try {
      sessionStorage.setItem(STORAGE_KEY, '1')
    } catch {
      /* armazenamento indisponível — segue sem registrar */
    }
  }, [visible])

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="preloader"
          aria-hidden="true"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-coal"
          initial={{ y: '0%' }}
          exit={{ y: '-101%', transition: { duration: 1.15, ease: EASE.quart } }}
        >
          <div className="flex flex-col items-center">
            <FlameEmblem animated className="h-20 w-20 sm:h-24 sm:w-24" />

            <motion.p
              className="mt-7 flex font-display text-2xl font-medium uppercase tracking-[0.42em] text-sand sm:text-3xl"
              variants={stagger(0.045, 0.45)}
              initial="hidden"
              animate="visible"
            >
              {site.brand.name.split('').map((char, index) =>
                char === ' ' ? (
                  <span key={`space-${index}`} className="inline-block w-[0.5em]" />
                ) : (
                  <span key={`${char}-${index}`} className="inline-block overflow-hidden pb-[0.12em]">
                    <motion.span variants={word} className="inline-block">
                      {char}
                    </motion.span>
                  </span>
                ),
              )}
            </motion.p>

            <motion.span
              className="mt-4 text-[10px] font-semibold uppercase tracking-[0.42em] text-sand/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.95, duration: 0.9, ease: EASE.cubic }}
            >
              {site.brand.city} · {site.brand.state}
            </motion.span>
          </div>

          <div className="absolute inset-x-0 bottom-0 h-px bg-sand/10">
            <motion.span
              className="block h-full origin-left bg-gold"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.6, ease: EASE.soft }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
