import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useReveal } from '../../lib/hooks'
import { EASE, letter, T } from '../../lib/motion'
import { cn } from '../../lib/utils'

interface RevealProps {
  children: ReactNode
  delay?: number
  y?: number
  className?: string
  /** Entrada antecipada (para elementos altos). */
  early?: boolean
  /** Escala inicial (0 = sem escala). */
  scale?: number
  /** Entra desfocado (apenas para poucos elementos). */
  blur?: boolean
}

/** Entrada com deslocamento vertical e fade, uma única vez. */
export function Reveal({ children, delay = 0, y = 34, className, early = false, scale = 1, blur = false }: RevealProps) {
  const [ref, inView] = useReveal<HTMLDivElement>(early ? 0.05 : 0.2)
  const hidden = { opacity: 0, y, scale, ...(blur ? { filter: 'blur(10px)' } : {}) }
  const shown = { opacity: 1, y: 0, scale: 1, ...(blur ? { filter: 'blur(0px)' } : {}) }

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={hidden}
      animate={inView ? shown : hidden}
      transition={{ ...T.base, delay }}
    >
      {children}
    </motion.div>
  )
}

interface FadeInProps {
  children: ReactNode
  delay?: number
  className?: string
}

export function FadeIn({ children, delay = 0, className }: FadeInProps) {
  const [ref, inView] = useReveal<HTMLDivElement>(0.2)

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0 }}
      animate={{ opacity: inView ? 1 : 0 }}
      transition={{ duration: 1.2, ease: EASE.cubic, delay }}
    >
      {children}
    </motion.div>
  )
}

/**
 * Folga da máscara: a altura de linha dos títulos é menor que a caixa da
 * fonte (Poppins), então as descendentes e o cedilha ficariam cortados.
 */
const MASK = 'pb-[0.26em] -mb-[0.26em] pt-[0.08em] -mt-[0.08em]'

interface MaskedProps {
  children: ReactNode
  delay: number
}

/**
 * Linha de texto que sobe por trás de uma máscara.
 * O elemento observado é a máscara (sempre visível); quem se move é o filho.
 */
function MaskedLine({ children, delay }: MaskedProps) {
  const [ref, inView] = useReveal<HTMLSpanElement>()

  return (
    <span ref={ref} className={cn('block overflow-hidden', MASK)}>
      <motion.span
        className="block"
        initial={{ y: '118%' }}
        animate={{ y: inView ? '0%' : '118%' }}
        transition={{ duration: 1.2, ease: EASE.expo, delay }}
      >
        {children}
      </motion.span>
    </span>
  )
}

interface SplitLinesProps {
  lines: readonly string[]
  className?: string
  lineClassName?: string
  delay?: number
  stagger?: number
}

/** Título em linhas: cada linha sobe por trás de uma máscara. */
export function SplitLines({ lines, className, lineClassName, delay = 0, stagger = 0.13 }: SplitLinesProps) {
  return (
    <span className={cn('block', className)}>
      {lines.map((text, index) => (
        <span key={text} className={cn('block', lineClassName)}>
          <MaskedLine delay={delay + index * stagger}>{text}</MaskedLine>
        </span>
      ))}
    </span>
  )
}

/** Palavra que sobe por trás de uma máscara (o observado é a máscara). */
function MaskedWord({ children, delay }: MaskedProps) {
  const [ref, inView] = useReveal<HTMLSpanElement>()

  return (
    <span ref={ref} className={cn('mr-[0.24em] inline-block overflow-hidden align-bottom last:mr-0', MASK)}>
      <motion.span
        className="inline-block"
        initial={{ y: '130%' }}
        animate={{ y: inView ? '0%' : '130%' }}
        transition={{ duration: 1.15, ease: EASE.expo, delay }}
      >
        {children}
      </motion.span>
    </span>
  )
}

interface WordsRevealProps {
  text: string
  className?: string
  delay?: number
  stagger?: number
}

/**
 * Texto revelado palavra a palavra, cada uma subindo por trás de uma
 * máscara. O texto permanece legível para leitores de tela.
 */
export function WordsReveal({ text, className, delay = 0, stagger = 0.07 }: WordsRevealProps) {
  return (
    <span className={cn('block', className)}>
      {text.split(' ').map((word, index) => (
        <MaskedWord key={`${word}-${index}`} delay={delay + index * stagger}>
          {word}
        </MaskedWord>
      ))}
    </span>
  )
}

interface SplitCharsProps {
  text: string
  /** Dispara a animação quando verdadeiro. */
  play?: boolean
  className?: string
}

/**
 * Título letra a letra: cada caractere gira em 3D e sobe por trás de uma
 * máscara. O texto original fica em `aria-label` no elemento pai.
 */
export function SplitChars({ text, play = true, className }: SplitCharsProps) {
  const words = text.split(' ')
  let index = 0

  return (
    <span aria-hidden="true" className={cn('inline-block [perspective:900px]', className)}>
      {words.map((word, wordIndex) => (
        <span key={`${word}-${wordIndex}`} className="inline-block whitespace-nowrap">
          {word.split('').map((char) => {
            const current = index++
            return (
              <span key={`${char}-${current}`} className={cn('inline-block overflow-hidden align-bottom', MASK)}>
                <motion.span
                  className="inline-block origin-bottom will-change-transform"
                  custom={current}
                  variants={letter}
                  initial="hidden"
                  animate={play ? 'visible' : 'hidden'}
                  whileHover={{ color: 'var(--color-gold)', transition: { duration: 0.25 } }}
                >
                  {char}
                </motion.span>
              </span>
            )
          })}
          {wordIndex < words.length - 1 && <span className="inline-block w-[0.26em]" />}
        </span>
      ))}
    </span>
  )
}

interface DrawLineProps {
  className?: string
  delay?: number
  /** 'left' desenha da esquerda para a direita; 'center' a partir do centro. */
  origin?: 'left' | 'center' | 'right'
  /** 'accent' para destaques; 'muted' para divisórias discretas. */
  tone?: 'accent' | 'muted'
}

/** Linha fina que se desenha ao entrar na tela. */
export function DrawLine({ className, delay = 0, origin = 'left', tone = 'accent' }: DrawLineProps) {
  const [ref, inView] = useReveal<HTMLSpanElement>()

  return (
    <span ref={ref} className={cn('block', className)}>
      <motion.span
        aria-hidden
        className={cn(
          'block h-px w-full',
          tone === 'accent' ? 'bg-accent' : 'bg-line',
          origin === 'left' && 'origin-left',
          origin === 'center' && 'origin-center',
          origin === 'right' && 'origin-right',
        )}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: inView ? 1 : 0 }}
        transition={{ duration: 1.4, ease: EASE.expo, delay }}
      />
    </span>
  )
}
