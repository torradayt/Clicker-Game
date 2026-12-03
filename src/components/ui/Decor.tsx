import { useId } from 'react'
import { cn } from '../../lib/utils'

/**
 * Texto circular (SVG) que gira lentamente — selo editorial.
 * O texto é distribuído exatamente ao longo da circunferência.
 */
export function CircularText({ text, className }: { text: string; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 200 200" className={cn('h-32 w-32', className)} aria-hidden="true" focusable="false">
      <defs>
        <path id={id} d="M 100, 100 m -76, 0 a 76,76 0 1,1 152,0 a 76,76 0 1,1 -152,0" />
      </defs>
      <text className="fill-current text-[11px] font-semibold uppercase tracking-[0.3em]">
        <textPath href={`#${id}`} textLength="477">
          {text}
        </textPath>
      </text>
    </svg>
  )
}

/** Órbita decorativa: anel fino com um ponto dourado que o percorre. */
export function Orbit({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute rounded-full border border-gold/15', className)}>
      <span className="absolute inset-0 animate-spin-slow">
        <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/70" />
      </span>
    </div>
  )
}
