import { useCallback, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { photos, type ImageId, type Photo } from '../../content/images'
import { cn } from '../../lib/utils'
import { EASE, MASKS, SWEEPS, type MaskDirection } from '../../lib/motion'

const BASE = `${import.meta.env.BASE_URL}images/`

/** URL de uma variante específica (largura em px). */
export const imageSrc = (image: Photo, width: number, ext: 'avif' | 'webp' = 'webp') =>
  `${BASE}${image.id}-${width}.${ext}`

/** Conjunto de fontes responsivas para um formato. */
export const imageSrcSet = (image: Photo, ext: 'avif' | 'webp') =>
  image.widths.map((w) => `${imageSrc(image, w, ext)} ${w}w`).join(', ')

interface SmartImageProps {
  id: ImageId
  /** Atributo sizes — descreve a largura renderizada em cada breakpoint. */
  sizes?: string
  priority?: boolean
  className?: string
  imgClassName?: string
  onLoad?: () => void
}

/**
 * Imagem responsiva com fontes AVIF e WebP, lazy loading e placeholder
 * desfocado (LQIP) que permanece até o carregamento terminar.
 */
export function SmartImage({
  id,
  sizes = '100vw',
  priority = false,
  className,
  imgClassName,
  onLoad,
}: SmartImageProps) {
  const image = photos[id]
  const notified = useRef(false)
  const [loaded, setLoaded] = useState(false)

  // Imagem já em cache: o evento load não dispara, então avisa ao anexar.
  const attach = useCallback(
    (node: HTMLImageElement | null) => {
      if (!node || notified.current || !node.complete) return
      notified.current = true
      setLoaded(true)
      onLoad?.()
    },
    [onLoad],
  )

  const fallbackWidth = image.widths[Math.min(1, image.widths.length - 1)]

  return (
    <picture
      className={cn('relative block h-full w-full overflow-hidden bg-coal-raised', className)}
      style={{
        backgroundImage: image.lqip ? `url(${image.lqip})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <source type="image/avif" srcSet={imageSrcSet(image, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={imageSrcSet(image, 'webp')} sizes={sizes} />
      <img
        ref={attach}
        src={imageSrc(image, fallbackWidth)}
        alt={image.alt}
        width={Math.round(image.aspect * 1000)}
        height={1000}
        draggable={false}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => {
          notified.current = true
          setLoaded(true)
          onLoad?.()
        }}
        className={cn(
          'h-full w-full object-cover transition-opacity duration-700 ease-out',
          loaded ? 'opacity-100' : 'opacity-0',
          imgClassName,
        )}
      />
    </picture>
  )
}

interface RevealImageProps extends SmartImageProps {
  direction?: MaskDirection
  delay?: number
  /** Intensidade do parallax vertical (em % da altura). 0 desativa. */
  parallax?: number
  /** Zoom suave e contínuo enquanto a imagem está visível. */
  drift?: boolean
  /** Linha dourada que acompanha a borda da máscara durante a revelação. */
  sweep?: boolean
}

/**
 * Fotografia com revelação por máscara animada, parallax ligado à rolagem
 * e zoom progressivo. Todas as transformações são aceleradas por GPU.
 *
 * O elemento observado é o invólucro; a máscara (`clip-path`) fica no filho
 * para que o IntersectionObserver enxergue o elemento.
 */
export function RevealImage({
  id,
  sizes,
  priority,
  className,
  imgClassName,
  onLoad,
  direction = 'up',
  delay = 0,
  parallax = 0,
  drift = false,
  sweep = true,
}: RevealImageProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const inView = useInView(ref, { once: true, amount: 0.05 })
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [`-${parallax}%`, `${parallax}%`])
  const active = parallax > 0 && !reduce
  // A escala extra cria folga para o deslocamento sem expor as bordas.
  const overscan = active ? 1 + parallax / 40 : 1
  const revealed = inView || reduce === true
  const mask = MASKS[direction]
  const line = SWEEPS[direction]

  return (
    <div ref={ref} className={cn('relative overflow-hidden', className)}>
      <motion.div
        className="h-full w-full"
        initial={reduce ? false : { clipPath: mask.from }}
        animate={{ clipPath: revealed ? mask.to : mask.from }}
        transition={{ duration: 1.35, ease: EASE.quart, delay }}
      >
        <motion.div
          className="h-full w-full will-change-transform"
          style={active ? { y, scale: overscan } : undefined}
        >
          <motion.div
            className="h-full w-full"
            initial={reduce ? false : { scale: 1.28 }}
            animate={{ scale: revealed ? (drift ? 1.04 : 1) : 1.28 }}
            transition={{ duration: 2.2, ease: EASE.expo, delay: delay + 0.1 }}
          >
            <SmartImage id={id} sizes={sizes} priority={priority} imgClassName={imgClassName} onLoad={onLoad} />
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Linha dourada que viaja junto com a borda da máscara. */}
      {!reduce && sweep && line && (
        <motion.span
          aria-hidden="true"
          className={cn('pointer-events-none absolute bg-gold', line.axis === 'top' ? 'inset-x-0 top-0 h-px' : 'inset-y-0 left-0 w-px')}
          initial={{ [line.axis]: line.from, opacity: 0 }}
          animate={{ [line.axis]: revealed ? line.to : line.from, opacity: revealed ? [0, 1, 1, 0] : 0 }}
          transition={{ duration: 1.35, ease: EASE.quart, delay, opacity: { duration: 1.35, delay, times: [0, 0.06, 0.9, 1] } }}
        />
      )}
    </div>
  )
}
