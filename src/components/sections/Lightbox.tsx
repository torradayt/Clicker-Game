import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { photos } from '../../content/images'
import { site } from '../../content/site'
import { useFocusTrap, useScrollLock } from '../../lib/hooks'
import { EASE } from '../../lib/motion'
import { ChevronLeft, ChevronRight, Close } from '../ui/Icons'
import { imageSrc, imageSrcSet } from '../ui/SmartImage'

interface LightboxProps {
  /** Índice da foto aberta; `null` fecha. */
  index: number | null
  onClose: () => void
  onNavigate: (direction: 1 | -1) => void
}

const total = site.gallery.items.length
const twoDigits = (value: number) => String(value).padStart(2, '0')

/**
 * Lightbox animado: navegação por teclado, setas, deslize (swipe) e
 * crédito da fotografia. O foco fica preso enquanto estiver aberto.
 */
export function Lightbox({ index, onClose, onNavigate }: LightboxProps) {
  const dialog = useRef<HTMLDivElement>(null)
  const open = index !== null

  useScrollLock(open)
  useFocusTrap(dialog, open)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      else if (event.key === 'ArrowRight') onNavigate(1)
      else if (event.key === 'ArrowLeft') onNavigate(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose, onNavigate])

  const item = index !== null ? site.gallery.items[index] : null
  const photo = item ? photos[item.image] : null

  return (
    <AnimatePresence>
      {item && photo && index !== null && (
        <motion.div
          ref={dialog}
          role="dialog"
          aria-modal="true"
          aria-label={`Fotografia: ${item.title}`}
          // A navegação e o fechamento já têm sons próprios.
          data-sfx="none"
          className="fixed inset-0 z-[80] flex flex-col bg-coal/95 backdrop-blur-lg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: EASE.cubic }}
        >
          <header className="flex shrink-0 items-center justify-between gap-6 px-5 py-4 sm:px-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-sand/60">
              <span className="text-gold">{twoDigits(index + 1)}</span> / {twoDigits(total)}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar galeria"
              className="flex h-11 w-11 items-center justify-center text-sand/75 transition-colors duration-300 hover:text-gold"
            >
              <Close className="h-6 w-6" />
            </button>
          </header>

          <div
            className="relative flex min-h-0 flex-1 items-center justify-center px-3 sm:px-20"
            // Clicar fora da imagem (e dos botões) fecha a galeria.
            onClick={(event) => {
              const target = event.target
              if (target instanceof HTMLImageElement) return
              if (target instanceof Element && target.closest('button, a')) return
              onClose()
            }}
          >
            <button
              type="button"
              onClick={() => onNavigate(-1)}
              aria-label="Fotografia anterior"
              className="absolute left-3 top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-sand/20 text-sand/80 transition-colors duration-300 hover:border-gold hover:text-gold sm:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={index}
                className="flex h-full w-full items-center justify-center"
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -70) onNavigate(1)
                  else if (info.offset.x > 70) onNavigate(-1)
                }}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.55, ease: EASE.expo }}
              >
                <picture className="flex h-full w-full items-center justify-center">
                  <source type="image/avif" srcSet={imageSrcSet(photo, 'avif')} sizes="100vw" />
                  <source type="image/webp" srcSet={imageSrcSet(photo, 'webp')} sizes="100vw" />
                  <img
                    src={imageSrc(photo, photo.widths[photo.widths.length - 1])}
                    alt={photo.alt}
                    draggable={false}
                    className="max-h-full max-w-full object-contain"
                  />
                </picture>
              </motion.div>
            </AnimatePresence>

            <button
              type="button"
              onClick={() => onNavigate(1)}
              aria-label="Próxima fotografia"
              className="absolute right-3 top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-sand/20 text-sand/80 transition-colors duration-300 hover:border-gold hover:text-gold sm:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <footer className="flex shrink-0 flex-col gap-2 px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-8">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-gold">
                {item.category} · {site.gallery.referenceLabel}
              </p>
              <p className="mt-1 font-display text-display-sm font-medium text-white">{item.title}</p>
            </div>
            <p className="text-xs text-sand/65">
              <span className="hidden sm:inline">Setas ← → navegam · Esc fecha · </span>
              Foto: {photo.credit.author} — Unsplash
            </p>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
