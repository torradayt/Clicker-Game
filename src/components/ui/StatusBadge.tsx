import type { OpenStatus } from '../../content/site'
import { cn } from '../../lib/utils'

interface StatusBadgeProps {
  status: OpenStatus
  className?: string
}

/** Selo de funcionamento em tempo real: aberto (ponto verde pulsando) ou fechado. */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      role="status"
      className={cn(
        'inline-flex items-center gap-2.5 rounded-full border border-line bg-coal/70 px-3.5 py-1.5 backdrop-blur-md',
        className,
      )}
    >
      <span className="relative flex h-2 w-2">
        {status.open && <span className="animate-pulse-ring absolute inset-0 rounded-full bg-open" />}
        <span className={cn('relative h-2 w-2 rounded-full', status.open ? 'bg-open' : 'bg-current opacity-40')} />
      </span>
      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">{status.label}</span>
      <span className="text-[11px] text-ink-muted">{status.detail}</span>
    </span>
  )
}
