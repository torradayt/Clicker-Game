import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

/** Selo que identifica conteúdo provisório/demonstrativo. */
export function DemoTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5 border border-gold/35 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold',
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-gold animate-ember-glow" aria-hidden />
      {children}
    </span>
  )
}
