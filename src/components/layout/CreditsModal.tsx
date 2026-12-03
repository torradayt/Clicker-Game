import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { imageLicense, photoList } from '../../content/images'
import { useFocusTrap, useScrollLock } from '../../lib/hooks'
import { EASE, T } from '../../lib/motion'
import { Close } from '../ui/Icons'
import { SmartImage } from '../ui/SmartImage'

interface CreditsModalProps {
  open: boolean
  onClose: () => void
}

/**
 * Créditos das fotografias: origem, autoria e licença de cada imagem.
 * Reforça que são referências gastronômicas, não fotos do estabelecimento.
 */
export function CreditsModal({ open, onClose }: CreditsModalProps) {
  const dialog = useRef<HTMLDivElement>(null)

  useScrollLock(open)
  useFocusTrap(dialog, open)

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
          role="dialog"
          aria-modal="true"
          aria-labelledby="credits-title"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-8"
          initial="closed"
          animate="open"
          exit="closed"
        >
          <motion.div
            className="absolute inset-0 bg-coal/90 backdrop-blur-md"
            variants={{ closed: { opacity: 0 }, open: { opacity: 1 } }}
            transition={{ duration: 0.4, ease: EASE.cubic }}
            onClick={onClose}
          />

          <motion.div
            ref={dialog}
            className="relative z-10 flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-[1.75rem] border border-sand/15 bg-coal-soft"
            variants={{ closed: { opacity: 0, y: 28, scale: 0.97 }, open: { opacity: 1, y: 0, scale: 1 } }}
            transition={T.spring}
          >
            <div className="flex items-start justify-between gap-6 border-b border-sand/10 px-6 py-5 sm:px-8">
              <div>
                <p className="eyebrow text-gold">Transparência</p>
                <h2 id="credits-title" className="mt-2 font-display text-display-sm font-medium text-white">
                  Créditos das fotografias
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar créditos"
                className="flex h-10 w-10 shrink-0 items-center justify-center text-sand/70 transition-colors duration-300 hover:text-gold"
              >
                <Close className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-6 sm:px-8 sm:py-8">
              <p className="max-w-2xl text-sm leading-relaxed text-sand/75">
                Todas as fotografias deste site são reais, obtidas no Unsplash e utilizadas sob a{' '}
                <a
                  href={imageLicense.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-underline text-gold"
                >
                  {imageLicense.name}
                </a>
                . São referências gastronômicas e de ambiente — não retratam o estabelecimento. Nenhuma imagem foi
                gerada por inteligência artificial.
              </p>

              <ul className="mt-8 grid gap-6 sm:grid-cols-2">
                {photoList.map((photo) => (
                  <li key={photo.id} className="flex gap-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden">
                      <SmartImage id={photo.id} sizes="80px" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-lg leading-snug text-white">{photo.credit.title}</p>
                      <p className="mt-0.5 text-xs text-sand/60">
                        por {photo.credit.author}
                        {photo.credit.camera ? ` · ${photo.credit.camera}` : ''}
                      </p>
                      <a
                        href={photo.credit.page}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link-underline mt-1.5 inline-block text-[10px] font-semibold uppercase tracking-[0.22em] text-gold"
                      >
                        Ver no Unsplash
                      </a>
                    </div>
                  </li>
                ))}
              </ul>

              <p className="mt-8 border-t border-sand/10 pt-5 text-xs leading-relaxed text-sand/60">
                {imageLicense.name}: {imageLicense.summary}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
