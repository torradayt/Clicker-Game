import { useSoundEnabled } from '../../lib/hooks'
import { playSfx, setSoundEnabled, unlockSound } from '../../lib/sound'
import { cn } from '../../lib/utils'
import { SoundOff, SoundOn } from './Icons'

interface SoundToggleProps {
  /** Exibe o rótulo ao lado do ícone (menu mobile). */
  withLabel?: boolean
  className?: string
}

/** Botão que liga/desliga os efeitos sonoros (preferência salva). */
export function SoundToggle({ withLabel = false, className }: SoundToggleProps) {
  const enabled = useSoundEnabled()
  const label = enabled ? 'Desativar sons' : 'Ativar sons'

  const toggle = () => {
    const next = !enabled
    setSoundEnabled(next)
    if (next) {
      unlockSound()
      playSfx('success')
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      data-sfx="none"
      aria-pressed={enabled}
      aria-label={label}
      title={label}
      className={cn(
        'group flex items-center gap-3 text-sand/75 transition-colors duration-300 hover:text-gold',
        withLabel ? 'h-12 w-full rounded-full border border-line px-5' : 'h-11 w-11 justify-center rounded-full',
        className,
      )}
    >
      {enabled ? <SoundOn className="h-5 w-5" /> : <SoundOff className="h-5 w-5" />}
      {withLabel && (
        <span className="text-xs font-semibold uppercase tracking-[0.18em]">
          Sons {enabled ? 'ativados' : 'desativados'}
        </span>
      )}
    </button>
  )
}
