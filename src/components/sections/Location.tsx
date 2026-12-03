import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { address, contact, formatAddress, maps, site } from '../../content/site'
import { T } from '../../lib/motion'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { ArrowUpRight, Check, Clock, Copy, MapPin, Phone } from '../ui/Icons'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'

/** Copia o endereço para a área de transferência, com fallback. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  }
}

/** Localização: endereço, mapa incorporado, rota e espaço para telefone e horários. */
export function Location() {
  const [copied, setCopied] = useState(false)
  const [mapLoaded, setMapLoaded] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const lines = formatAddress()

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onCopy = () => {
    void copyText(`${address.street}, ${address.number} - ${address.district}, ${address.city} - ${address.state}`).then(
      (ok) => {
        if (!ok) return
        setCopied(true)
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setCopied(false), 2400)
      },
    )
  }

  return (
    <section id="localizacao" className="relative bg-coal-soft py-24 sm:py-32 lg:py-40">
      <div className="container-x">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow={site.location.eyebrow} lines={site.location.titleLines} />

            <Reveal delay={0.2} className="mt-10">
              <address className="flex items-start gap-4 not-italic">
                <MapPin className="mt-1.5 h-5 w-5 shrink-0 text-gold" />
                <div>
                  <p className="font-display text-display-sm font-medium text-white">{lines[0]}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-sand/75 sm:text-base">
                    {lines[1]} · {lines[2]}
                  </p>
                </div>
              </address>
            </Reveal>

            <Reveal delay={0.28} className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
              <Button href={maps.directions} external variant="primary" size="lg" icon="external" block className="sm:w-auto">
                {site.location.routeLabel}
              </Button>
              <Button
                onClick={onCopy}
                variant="outline"
                size="lg"
                block
                className="sm:w-auto"
                icon={
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={copied ? 'check' : 'copy'}
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={T.quick}
                      className="inline-flex"
                    >
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </motion.span>
                  </AnimatePresence>
                }
              >
                {copied ? 'Endereço copiado' : 'Copiar endereço'}
              </Button>
            </Reveal>

            {/* Espaço reservado para telefone e horários oficiais */}
            <Reveal delay={0.36} className="mt-10 border-t border-sand/10 pt-8">
              <h3 className="eyebrow font-sans text-gold">{site.location.contactTitle}</h3>
              <dl className="mt-5 space-y-4">
                <div className="flex items-start gap-4">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-[0.26em] text-sand/45">
                      {site.location.phoneLabel}
                    </dt>
                    <dd className="mt-1 text-sm text-sand/85">
                      {contact.phone ? (
                        <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className="link-underline hover:text-gold">
                          {contact.phone}
                        </a>
                      ) : (
                        site.location.pendingLabel
                      )}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-[0.26em] text-sand/45">
                      {site.location.hoursLabel}
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-sand/85">
                      {contact.hours ? contact.hours.join(' · ') : site.location.pendingLabel}
                    </dd>
                  </div>
                </div>
              </dl>
              <p className="mt-5 text-xs leading-relaxed text-sand/50">{site.location.contactNote}</p>
            </Reveal>
          </div>

          <div className="lg:col-span-7">
            <Reveal delay={0.15} y={40} className="corner-frame h-full">
              <div className="relative h-[420px] w-full overflow-hidden bg-coal-raised sm:h-[520px] lg:h-full lg:min-h-[600px]">
                {!mapLoaded && (
                  <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
                    <span className="eyebrow text-sand/35">Carregando mapa</span>
                  </div>
                )}
                <iframe
                  src={maps.embed}
                  title="Mapa com a localização do Guaçu Grill em Mogi Guaçu"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                  onLoad={() => setMapLoaded(true)}
                  className={cn(
                    'h-full w-full border-0 transition-opacity duration-700',
                    'grayscale-[0.85] invert-[0.92] hue-rotate-180 contrast-[0.95] brightness-[0.92]',
                    mapLoaded ? 'opacity-100' : 'opacity-0',
                  )}
                />
              </div>
            </Reveal>

            <Reveal delay={0.25} y={16} className="mt-5 flex">
              <a
                href={maps.place}
                target="_blank"
                rel="noopener noreferrer"
                className="link-underline inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold"
              >
                {site.location.openMapLabel}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
}
