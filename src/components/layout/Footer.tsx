import { address, contact, dataSource, formatAddress, hours, maps, phoneUrl, site } from '../../content/site'
import { useOpenStatus } from '../../lib/hooks'
import { handleAnchorClick } from '../../lib/utils'
import { ArrowUpRight, Clock, MapPin, Phone } from '../ui/Icons'
import { FlameEmblem } from '../ui/FlameEmblem'
import { StatusBadge } from '../ui/StatusBadge'

interface FooterProps {
  onOpenCredits: () => void
}

/** Rodapé: marca, endereço, contato, horário e navegação. */
export function Footer({ onOpenCredits }: FooterProps) {
  const year = new Date().getFullYear()
  const status = useOpenStatus()

  return (
    <footer className="relative border-t border-line bg-coal pt-20 pb-28 sm:pb-24">
      <div className="container-x">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <a
              href="#inicio"
              onClick={(event) => handleAnchorClick(event, '#inicio')}
              className="group inline-flex items-center gap-3.5"
              aria-label="Guaçu Grill — voltar ao início"
            >
              <FlameEmblem className="h-11 w-11 transition-transform duration-700 ease-expo group-hover:scale-105" />
              <span className="flex flex-col leading-none">
                <span className="font-display text-2xl font-medium uppercase tracking-[0.3em] text-white">
                  {site.brand.name}
                </span>
                <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.44em] text-gold">
                  {site.brand.descriptor}
                </span>
              </span>
            </a>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-sand/75">{site.footer.description}</p>
            <div className="mt-6">
              <StatusBadge status={status} />
            </div>
          </div>

          <div className="lg:col-span-3">
            <h2 className="eyebrow font-sans text-gold">{site.footer.addressTitle}</h2>
            <address className="mt-5 flex items-start gap-3.5 not-italic">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
              <span className="text-sm leading-relaxed text-sand/85">
                {formatAddress().map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </span>
            </address>
            <a
              href={maps.directions}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline mt-5 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold"
            >
              {site.location.routeLabel}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="lg:col-span-3">
            <h2 className="eyebrow font-sans text-gold">{site.footer.contactTitle}</h2>
            <div className="mt-5 space-y-4">
              <a href={phoneUrl()} className="group flex items-start gap-3.5 transition-colors duration-300 hover:text-gold">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                <span className="flex flex-col">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-sand/60">
                    {site.location.phoneLabel}
                  </span>
                  <span className="mt-1 text-sm text-sand/85">{contact.phone}</span>
                </span>
              </a>
              <div className="flex items-start gap-3.5">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                <span className="flex flex-col">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-sand/60">
                    {site.location.hoursLabel}
                  </span>
                  <span className="mt-1 text-sm text-sand/85">
                    {hours.label} · {hours.days}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h2 className="eyebrow font-sans text-gold">{site.footer.navTitle}</h2>
            <ul className="mt-5 space-y-3">
              {site.nav.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(event) => handleAnchorClick(event, `#${item.id}`)}
                    className="link-underline text-sm text-sand/80 transition-colors duration-300 hover:text-white"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-line pt-6 text-xs text-sand/65 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {site.brand.name}. {site.footer.rights}
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <span>
              {address.city} — {address.state}
            </span>
            <button
              type="button"
              onClick={onOpenCredits}
              className="link-underline text-left text-sand/70 transition-colors duration-300 hover:text-gold"
            >
              {site.footer.creditsLabel}
            </button>
          </div>
        </div>

        <p className="mt-6 max-w-3xl text-[11px] leading-relaxed text-sand/55">
          {site.footer.photosNote} {dataSource}
        </p>
      </div>
    </footer>
  )
}
