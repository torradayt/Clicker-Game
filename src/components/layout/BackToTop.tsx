import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useTransform } from 'framer-motion'
import { T } from '../../lib/motion'
import { subscribe, usePageScroll } from '../../lib/scroll'
import { scrollToTarget } from '../../lib/smooth'
import { cn } from '../../lib/utils'
import { useActionsVisible } from '../../lib/visibility'
import { ArrowUp } from '../ui/Icons'

/**
 * Botão voltar ao topo com anel de progresso da rolagem.
 *
 * O anel é desenhado com duas metades que giram (`transform` em camadas
 * compostas). Alterar o traço de um SVG a cada quadro, como antes, obrigava o
 * navegador a repintar e rasterizar o botão durante toda a rolagem.
 */
export function BackToTop() {
  const { scrollYProgress } = usePageScroll()
  const raised = useActionsVisible()
  const [visible, setVisible] = useState(false)

  // Cada metade cobre 180° do anel; a primeira gira de 0 a 50% da rolagem e a
  // segunda de 50% a 100%. Girar −180° deixa a metade fora do seu recorte.
  const firstHalf = useTransform(scrollYProgress, [0, 0.5], [-180, 0])
  const secondHalf = useTransform(scrollYProgress, [0.5, 1], [-180, 0])

  useEffect(() => {
    let limit = 0

    const update = (y: number): void => setVisible(y > limit)
    const measure = (): void => {
      limit = window.innerHeight * 0.75
      update(window.scrollY)
    }

    measure()
    return subscribe({ measure, update })
  }, [])

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={() => scrollToTarget(0)}
          aria-label="Voltar ao topo"
          className={cn(
            'group fixed right-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-coal/85 text-sand backdrop-blur-md transition-colors duration-300 hover:text-gold sm:right-7',
            // Acima da barra de ações rápidas no mobile.
            raised ? 'bottom-[5.25rem] lg:bottom-7' : 'bottom-5 sm:bottom-7',
          )}
          initial={{ opacity: 0, scale: 0.6, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 12 }}
          transition={T.spring}
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-0">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />
            </svg>
            <span className="absolute inset-y-0 right-0 w-1/2 overflow-hidden">
              <motion.svg
                className="absolute right-0 top-0 h-full w-[200%] max-w-none will-change-transform"
                viewBox="0 0 48 48"
                style={{ rotate: firstHalf }}
              >
                <path d="M24 3A21 21 0 0 1 24 45" fill="none" stroke="var(--color-gold)" strokeWidth="1.5" />
              </motion.svg>
            </span>
            <span className="absolute inset-y-0 left-0 w-1/2 overflow-hidden">
              <motion.svg
                className="absolute left-0 top-0 h-full w-[200%] max-w-none will-change-transform"
                viewBox="0 0 48 48"
                style={{ rotate: secondHalf }}
              >
                <path d="M24 45A21 21 0 0 1 24 3" fill="none" stroke="var(--color-gold)" strokeWidth="1.5" />
              </motion.svg>
            </span>
          </span>
          <ArrowUp className="h-4 w-4 transition-transform duration-500 ease-expo group-hover:-translate-y-0.5" />
        </motion.button>
      )}
    </AnimatePresence>
  )
}
