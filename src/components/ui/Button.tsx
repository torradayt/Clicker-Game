import { useRef, type ReactNode } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, type Variants } from 'framer-motion'
import { useFinePointer } from '../../lib/hooks'
import { EASE } from '../../lib/motion'
import { cn, handleAnchorClick } from '../../lib/utils'

type Variant = 'primary' | 'outline' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps {
  children: ReactNode
  href?: string
  onClick?: () => void
  variant?: Variant
  size?: Size
  /** Abre em nova aba (links externos). */
  external?: boolean
  icon?: 'arrow' | 'external' | ReactNode
  className?: string
  ariaLabel?: string
  /** Ocupa toda a largura disponível (botões empilhados no mobile). */
  block?: boolean
}

const base =
  'group relative inline-flex items-center justify-center overflow-hidden rounded-full font-sans font-semibold uppercase tracking-[0.16em] whitespace-normal sm:whitespace-nowrap transition-colors duration-300 select-none'

const sizes: Record<Size, string> = {
  sm: 'h-10 px-5 text-[11px]',
  md: 'h-12 px-6 text-xs sm:px-7',
  lg: 'h-14 px-7 text-[12px] sm:px-8 sm:text-[13px]',
}

const variants: Record<Variant, string> = {
  primary: 'bg-gold text-coal',
  outline: 'border border-line text-ink hover:border-gold hover:text-coal',
  ghost: 'text-ink hover:text-gold',
}

/** Camada que sobe por trás do rótulo no hover (transform, sem reflow). */
const layers: Record<Variant, string> = {
  primary: 'bg-gold-light translate-y-full group-hover:translate-y-0',
  outline: 'bg-gold translate-y-full group-hover:translate-y-0',
  ghost: 'hidden',
}

const arrowMotion: Variants = {
  rest: { x: 0, opacity: 1 },
  hover: {
    x: [0, 30, -30, 0],
    opacity: [1, 0, 0, 1],
    transition: { duration: 0.8, ease: EASE.soft, times: [0, 0.42, 0.58, 1] },
  },
}

const externalMotion: Variants = {
  rest: { x: 0, y: 0 },
  hover: { x: 3, y: -3, transition: { duration: 0.5, ease: EASE.expo } },
}

function Icon({ kind }: { kind: ButtonProps['icon'] }) {
  if (!kind) return null

  if (kind === 'arrow') {
    return (
      <motion.span variants={arrowMotion} className="inline-flex">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 12h15" />
          <path d="M13 6l6 6-6 6" />
        </svg>
      </motion.span>
    )
  }

  if (kind === 'external') {
    return (
      <motion.span variants={externalMotion} className="inline-flex">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M7 17L17 7" />
          <path d="M8 7h9v9" />
        </svg>
      </motion.span>
    )
  }

  return <>{kind}</>
}

/**
 * Botão com microinterações: efeito magnético no desktop, camada de
 * preenchimento no hover, compressão ao toque e ícone animado.
 */
export function Button({
  children,
  href,
  onClick,
  variant = 'primary',
  size = 'md',
  external = false,
  icon,
  className,
  ariaLabel,
  block = false,
}: ButtonProps) {
  const ref = useRef<HTMLDivElement>(null)
  const finePointer = useFinePointer()
  const reduce = useReducedMotion()
  const magnetic = finePointer && !reduce

  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 190, damping: 17, mass: 0.35 })
  const sy = useSpring(y, { stiffness: 190, damping: 17, mass: 0.35 })

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!magnetic || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    x.set((event.clientX - (rect.left + rect.width / 2)) * 0.26)
    y.set((event.clientY - (rect.top + rect.height / 2)) * 0.36)
  }

  const onPointerLeave = () => {
    x.set(0)
    y.set(0)
  }

  const classes = cn(base, sizes[size], variants[variant], block && 'w-full', className)

  const content = (
    <>
      <span aria-hidden className={cn('absolute inset-0 transition-transform duration-700 ease-expo', layers[variant])} />
      <span className="relative z-10 flex items-center gap-3">
        {children}
        <Icon kind={icon} />
      </span>
    </>
  )

  return (
    <motion.div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={{ x: sx, y: sy }}
      className={cn(block ? 'block w-full' : 'inline-block')}
    >
      {href ? (
        <motion.a
          href={href}
          aria-label={ariaLabel}
          initial="rest"
          animate="rest"
          whileHover="hover"
          whileTap={{ scale: 0.97 }}
          onClick={(event) => {
            if (onClick) {
              event.preventDefault()
              onClick()
              return
            }
            handleAnchorClick(event, href)
          }}
          target={external ? '_blank' : undefined}
          rel={external ? 'noopener noreferrer' : undefined}
          className={classes}
        >
          {content}
        </motion.a>
      ) : (
        <motion.button
          type="button"
          aria-label={ariaLabel}
          initial="rest"
          animate="rest"
          whileHover="hover"
          whileTap={{ scale: 0.97 }}
          onClick={onClick}
          className={classes}
        >
          {content}
        </motion.button>
      )}
    </motion.div>
  )
}
