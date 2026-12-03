import { useCallback, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { photos, type ImageId, type Photo } from '../../content/images'
import { cn } from '../../lib/utils'
import { EASE, MASK_FROM, MASK_TO } from '../../lib/motion'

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
  direction?: keyof typeof MASK_FROM
  delay?: number
  /** Intensidade do parallax vertical (em % da altura). 0 desativa. */
  parallax?: number
  /** Zoom suave e contínuo enquanto a imagem está visível. */
  drift?: boolean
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

  return (
    <div ref={ref} className={cn('relative overflow-hidden', className)}>
      <motion.div
        className="h-full w-full"
        initial={reduce ? false : { clipPath: MASK_FROM[direction] }}
        animate={{ clipPath: revealed ? MASK_TO : MASK_FROM[direction] }}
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
    </div>
  )
}
