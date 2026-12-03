import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { address, contact, formatAddress, hours, maps, phoneUrl, site } from '../../content/site'
import { useOpenStatus } from '../../lib/hooks'
import { T } from '../../lib/motion'
import { playSfx } from '../../lib/sound'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { ArrowUpRight, Check, Clock, Copy, MapPin, Phone } from '../ui/Icons'
import { Reveal } from '../ui/Reveal'
import { SectionHeading } from '../ui/SectionHeading'
import { StatusBadge } from '../ui/StatusBadge'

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

/**
 * Localização: endereço, telefone, horário com situação em tempo real,
 * rota, cópia do endereço e mapa incorporado.
 */
export function Location() {
  const [copied, setCopied] = useState(false)
  const [mapState, setMapState] = useState<'checking' | 'ready' | 'offline'>('checking')
  const [mapLoaded, setMapLoaded] = useState(false)
  const status = useOpenStatus()
  const timer = useRef<number | undefined>(undefined)
  const lines = formatAddress()

  useEffect(() => () => window.clearTimeout(timer.current), [])

  // O mapa incorporado falha sem aviso quando o Google Maps está bloqueado
  // (rede, extensões). Uma consulta opaca detecta isso e mostra um caminho
  // alternativo em vez de um quadro vazio.
  useEffect(() => {
    let cancelled = false
    fetch(maps.embed, { mode: 'no-cors', method: 'HEAD' })
      .then(() => {
        if (!cancelled) setMapState('ready')
      })
      .catch(() => {
        if (!cancelled) setMapState('offline')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const onCopy = () => {
    void copyText(`${address.street}, ${address.number} - ${address.district}, ${address.city} - ${address.state}`).then(
      (ok) => {
        if (!ok) return
        playSfx('success')
        setCopied(true)
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setCopied(false), 2400)
      },
    )
  }

  return (
    <section id="localizacao" className="relative bg-coal py-24 sm:py-32 lg:py-40">
      <div className="container-x">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow={site.location.eyebrow} lines={site.location.titleLines} />

            <Reveal delay={0.2} className="mt-6">
              <StatusBadge status={status} />
            </Reveal>

            <Reveal delay={0.26} className="mt-8">
              <address className="flex items-start gap-4 not-italic">
                <MapPin className="mt-1.5 h-5 w-5 shrink-0 text-gold" />
                <div>
                  <p className="text-sm leading-relaxed text-sand/80 sm:text-base">
                    {lines[1]} · {lines[2]}
                  </p>
                  <p className="mt-1 text-sm text-sand/65">{lines[3]}</p>
                </div>
              </address>
            </Reveal>

            <Reveal delay={0.32} className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
              <Button href={maps.directions} external variant="primary" size="lg" icon="external" block className="sm:w-auto">
                {site.location.routeLabel}
              </Button>
              {/* O botão de copiar tem som próprio de confirmação. */}
              <div data-sfx="none">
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
                  {copied ? site.location.copiedLabel : site.location.copyLabel}
                </Button>
              </div>
            </Reveal>

            <Reveal delay={0.38} className="mt-10 border-t border-line pt-8">
              <dl className="grid gap-6 sm:grid-cols-2">
                <div className="flex items-start gap-4">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-[0.26em] text-sand/65">
                      {site.location.phoneLabel}
                    </dt>
                    <dd className="mt-1.5 text-sm text-sand/90">
                      <a href={phoneUrl()} className="link-underline hover:text-gold">
                        {contact.phone}
                      </a>
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-[0.26em] text-sand/65">
                      {site.location.hoursLabel}
                    </dt>
                    <dd className="mt-1.5 text-sm leading-relaxed text-sand/90">
                      {hours.label}
                      <span className="block text-sand/65">{hours.days}</span>
                    </dd>
                  </div>
                </div>
              </dl>
            </Reveal>
          </div>

          <div className="lg:col-span-7">
            <Reveal delay={0.15} y={40} className="h-full">
              <div className="relative h-[400px] w-full overflow-hidden rounded-[2rem] border border-line bg-coal-raised sm:h-[500px] lg:h-full lg:min-h-[580px]">
                {mapState === 'checking' && (
                  <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                    <MapPin className="h-9 w-9 text-gold" />
                    <span className="eyebrow text-sand/60">Carregando mapa</span>
                  </div>
                )}

                {mapState === 'offline' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-6 text-center">
                    <MapPin className="h-10 w-10 text-gold" />
                    <p className="text-sm leading-relaxed text-sand/80">{lines.join(' · ')}</p>
                    <Button href={maps.place} external variant="outline" size="md" icon="external">
                      {site.location.openMapLabel}
                    </Button>
                  </div>
                )}

                {mapState === 'ready' && (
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
                )}
              </div>
            </Reveal>

            {mapState === 'ready' && (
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
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
