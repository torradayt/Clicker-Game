import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { DrawLine, Reveal, SplitLines } from './Reveal'

interface SectionHeadingProps {
  eyebrow: string
  lines: readonly string[]
  description?: string
  align?: 'left' | 'center'
  tag?: ReactNode
  className?: string
}

/** Cabeçalho de seção: eyebrow dourado, título em linhas e descrição. */
export function SectionHeading({ eyebrow, lines, description, align = 'left', tag, className }: SectionHeadingProps) {
  const centered = align === 'center'

  return (
    <div className={cn(centered && 'mx-auto max-w-3xl text-center', className)}>
      <div className={cn('flex items-center gap-4', centered && 'justify-center')}>
        <DrawLine className="w-10 shrink-0" origin={centered ? 'center' : 'left'} />
        <Reveal delay={0.05} y={16}>
          <span className="eyebrow text-gold">{eyebrow}</span>
        </Reveal>
      </div>

      <h2 className="mt-6 font-display text-display-lg font-medium text-white">
        <SplitLines lines={lines} />
      </h2>

      {tag && (
        <Reveal delay={0.2} y={20} className={cn('mt-6', centered && 'flex justify-center')}>
          {tag}
        </Reveal>
      )}

      {description && (
        <Reveal delay={0.25} y={24}>
          <p className={cn('mt-6 text-base leading-relaxed text-sand/75 sm:text-lg', centered ? 'mx-auto max-w-2xl' : 'max-w-xl')}>
            {description}
          </p>
        </Reveal>
      )}
    </div>
  )
}
