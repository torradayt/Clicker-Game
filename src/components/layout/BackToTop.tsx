import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { T } from '../../lib/motion'
import { usePageScroll } from '../../lib/scroll'
import { scrollToTarget } from '../../lib/smooth'
import { cn } from '../../lib/utils'
import { ArrowUp } from '../ui/Icons'

/** Botão voltar ao topo com anel de progresso da rolagem. */
export function BackToTop({ raised = false }: { raised?: boolean }) {
  const { scrollYProgress } = usePageScroll()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.75)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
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
          <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />
            <motion.circle
              cx="24"
              cy="24"
              r="21"
              fill="none"
              stroke="var(--color-gold)"
              strokeWidth="1.5"
              strokeLinecap="round"
              style={{ pathLength: scrollYProgress }}
            />
          </svg>
          <ArrowUp className="h-4 w-4 transition-transform duration-500 ease-expo group-hover:-translate-y-0.5" />
        </motion.button>
      )}
    </AnimatePresence>
  )
}
