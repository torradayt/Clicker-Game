import { AnimatePresence, motion } from 'framer-motion'
import { maps, phoneUrl, site } from '../../content/site'
import { EASE } from '../../lib/motion'
import { useActionsVisible } from '../../lib/visibility'
import { Button } from '../ui/Button'
import { Phone } from '../ui/Icons'

/**
 * Barra fixa no mobile com as duas ações mais úteis para quem procura um
 * restaurante: ligar e traçar a rota. Aparece depois do hero e some quando
 * o rodapé entra na tela (lá as mesmas ações já estão disponíveis).
 */
export function MobileActions() {
  const visible = useActionsVisible()
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="region"
          aria-label="Ações rápidas"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-coal/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:hidden"
          initial={{ y: '110%' }}
          animate={{ y: '0%' }}
          exit={{ y: '110%' }}
          transition={{ duration: 0.6, ease: EASE.expo }}
        >
          <div className="mx-auto flex max-w-md gap-3">
            <div className="flex-1">
              <Button
                href={phoneUrl()}
                variant="outline"
                size="sm"
                icon={<Phone className="h-4 w-4" />}
                block
                className="h-12! px-3! text-[10px]!"
              >
                {site.hero.secondaryCta.label}
              </Button>
            </div>
            <div className="flex-1">
              <Button
                href={maps.directions}
                external
                variant="primary"
                size="sm"
                icon="external"
                block
                className="h-12! px-3! text-[10px]!"
              >
                {site.hero.primaryCta.label}
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
