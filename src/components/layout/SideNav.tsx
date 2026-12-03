import { site } from '../../content/site'
import { cn, handleAnchorClick } from '../../lib/utils'

const ITEMS = [{ id: 'inicio', label: 'Início' }, ...site.nav]

/**
 * Indicador lateral da seção atual (telas amplas).
 * Marcadores minimalistas: o ativo se alonga e ganha a cor dourada.
 */
export function SideNav({ active }: { active: string }) {
  return (
    <nav
      aria-label="Indicador de seções"
      className="fixed right-7 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-4 2xl:flex"
    >
      {ITEMS.map((item) => {
        const isActive = active === item.id
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={(event) => handleAnchorClick(event, `#${item.id}`)}
            aria-label={item.label}
            title={item.label}
            aria-current={isActive ? 'true' : undefined}
            className="group flex h-4 items-center pl-3"
          >
            <span
              aria-hidden="true"
              className={cn(
                'block h-px transition-all duration-700 ease-expo',
                isActive ? 'w-7 bg-gold' : 'w-3 bg-sand/35 group-hover:w-5 group-hover:bg-sand/80',
              )}
            />
          </a>
        )
      })}
    </nav>
  )
}
