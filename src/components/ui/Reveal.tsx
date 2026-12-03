import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useReveal } from '../../lib/hooks'
import { EASE, T } from '../../lib/motion'
import { cn } from '../../lib/utils'

interface RevealProps {
  children: ReactNode
  delay?: number
  y?: number
  className?: string
  /** Entrada antecipada (para elementos altos). */
  early?: boolean
}

/** Entrada com deslocamento vertical e fade, uma única vez. */
export function Reveal({ children, delay = 0, y = 34, className, early = false }: RevealProps) {
  const [ref, inView] = useReveal<HTMLDivElement>(early ? 0.05 : 0.2)

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y }}
      animate={{ opacity: inView ? 1 : 0, y: inView ? 0 : y }}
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
    <span ref={ref} className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
      <motion.span
        className="block"
        initial={{ y: '112%' }}
        animate={{ y: inView ? '0%' : '112%' }}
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

/**
 * Título em linhas: cada linha sobe por trás de uma máscara.
 * A máscara tem folga inferior para não cortar as descendentes.
 */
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
    <span
      ref={ref}
      className="mr-[0.22em] inline-block overflow-hidden pb-[0.16em] -mb-[0.16em] align-bottom last:mr-0"
    >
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

interface DrawLineProps {
  className?: string
  delay?: number
  /** 'left' desenha da esquerda para a direita; 'center' a partir do centro. */
  origin?: 'left' | 'center' | 'right'
  /** 'gold' para destaques; 'muted' para divisórias discretas. */
  tone?: 'gold' | 'muted'
}

/** Linha fina que se desenha ao entrar na tela. */
export function DrawLine({ className, delay = 0, origin = 'left', tone = 'gold' }: DrawLineProps) {
  const [ref, inView] = useReveal<HTMLSpanElement>()

  return (
    <span ref={ref} className={cn('block', className)}>
      <motion.span
        aria-hidden
        className={cn(
          'block h-px w-full',
          tone === 'gold' ? 'bg-gold' : 'bg-sand/12',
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
