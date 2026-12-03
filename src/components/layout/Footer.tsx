import { address, contact, formatAddress, instagramUrl, maps, phoneUrl, site, whatsappUrl } from '../../content/site'
import { handleAnchorClick } from '../../lib/utils'
import { ArrowUpRight, Instagram, MapPin, Phone, WhatsApp } from '../ui/Icons'
import { FlameEmblem } from '../ui/FlameEmblem'

interface FooterProps {
  onOpenCredits: () => void
}

/** Canal de contato: link oficial quando confirmado, "A confirmar" caso contrário. */
function ContactRow({
  icon,
  label,
  value,
  href,
}: {
  icon: React.ReactNode
  label: string
  value: string | null
  href?: string
}) {
  const content = (
    <>
      <span className="text-gold">{icon}</span>
      <span className="flex flex-col">
        <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-sand/45">{label}</span>
        <span className="mt-1 text-sm text-sand/85">{value ?? site.location.pendingLabel}</span>
      </span>
    </>
  )

  if (value && href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-start gap-3.5 transition-colors duration-300 hover:text-gold"
      >
        {content}
      </a>
    )
  }

  return (
    <div className="flex items-start gap-3.5" aria-label={`${label}: ${site.location.pendingLabel}`}>
      {content}
    </div>
  )
}

export function Footer({ onOpenCredits }: FooterProps) {
  const year = new Date().getFullYear()

  return (
    <footer className="relative border-t border-sand/10 bg-coal pt-20 pb-24 sm:pb-20">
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
            <p className="mt-5 max-w-sm text-xs leading-relaxed text-sand/45">{site.footer.demoNote}</p>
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
              <ContactRow
                icon={<Instagram className="h-5 w-5" />}
                label="Instagram"
                value={contact.instagram ? `@${contact.instagram.replace(/^@/, '')}` : null}
                href={contact.instagram ? instagramUrl(contact.instagram) : undefined}
              />
              <ContactRow
                icon={<WhatsApp className="h-5 w-5" />}
                label="WhatsApp"
                value={contact.whatsapp}
                href={contact.whatsapp ? whatsappUrl(contact.whatsapp) : undefined}
              />
              {contact.phone && (
                <ContactRow
                  icon={<Phone className="h-5 w-5" />}
                  label="Telefone"
                  value={contact.phone}
                  href={phoneUrl(contact.phone)}
                />
              )}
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

        {/* Wordmark monumental (detalhe editorial) */}
        <div className="mt-16 overflow-hidden" aria-hidden="true">
          <p className="select-none whitespace-nowrap text-center font-display text-[clamp(2.4rem,12vw,12rem)] font-medium uppercase leading-[0.82] tracking-[0.06em] text-sand/[0.055]">
            {site.brand.name}
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-sand/10 pt-6 text-xs text-sand/50 sm:flex-row sm:items-center sm:justify-between">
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
      </div>
    </footer>
  )
}
