import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { contact, instagramUrl, phoneUrl, site, whatsappUrl } from '../../content/site'
import { useReveal } from '../../lib/hooks'
import { T } from '../../lib/motion'
import { ArrowUpRight, Clock, Instagram, Phone, WhatsApp } from '../ui/Icons'
import { SectionHeading } from '../ui/SectionHeading'

interface Channel {
  label: string
  value: string | null
  href?: string
  icon: ReactNode
}

/** Linha de canal: link oficial quando confirmado, "A confirmar" caso contrário. */
function ContactRow({ channel, index }: { channel: Channel; index: number }) {
  const [ref, inView] = useReveal<HTMLLIElement>(0.05)
  const external = channel.href?.startsWith('http') ?? false

  const body = (
    <>
      <span className="flex items-center gap-4">
        <span className="text-gold">{channel.icon}</span>
        <span className="eyebrow text-sand/50">{channel.label}</span>
      </span>
      <span className="flex items-center justify-between gap-6">
        <span
          className={
            channel.value
              ? 'font-display text-display-md font-medium text-white'
              : 'font-display text-display-md font-medium text-sand/35'
          }
        >
          {channel.value ?? site.location.pendingLabel}
        </span>
        {channel.href && (
          <ArrowUpRight className="h-5 w-5 shrink-0 text-gold transition-transform duration-500 ease-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        )}
      </span>
    </>
  )

  const layout = 'flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-8'

  return (
    <motion.li
      ref={ref}
      className="border-b border-sand/10"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: inView ? 1 : 0, y: inView ? 0 : 24 }}
      transition={{ ...T.base, delay: index * 0.08 }}
    >
      {channel.href ? (
        <a
          href={channel.href}
          target={external ? '_blank' : undefined}
          rel={external ? 'noopener noreferrer' : undefined}
          className={`group ${layout} transition-colors duration-300 hover:text-gold`}
        >
          {body}
        </a>
      ) : (
        <div className={layout} aria-label={`${channel.label}: ${site.location.pendingLabel}`}>
          {body}
        </div>
      )}
    </motion.li>
  )
}

/**
 * Contato: canais oficiais em linhas editoriais.
 * Enquanto o estabelecimento não confirmar os dados, cada linha exibe
 * "A confirmar" — nenhum link é inventado.
 */
export function Contact() {
  const channels: Channel[] = [
    {
      label: site.location.phoneLabel,
      value: contact.phone,
      href: contact.phone ? phoneUrl(contact.phone) : undefined,
      icon: <Phone className="h-5 w-5" />,
    },
    {
      label: 'WhatsApp',
      value: contact.whatsapp,
      href: contact.whatsapp ? whatsappUrl(contact.whatsapp) : undefined,
      icon: <WhatsApp className="h-5 w-5" />,
    },
    {
      label: 'Instagram',
      value: contact.instagram ? `@${contact.instagram.replace(/^@/, '')}` : null,
      href: contact.instagram ? instagramUrl(contact.instagram) : undefined,
      icon: <Instagram className="h-5 w-5" />,
    },
    {
      label: site.location.hoursLabel,
      value: contact.hours ? contact.hours.join(' · ') : null,
      icon: <Clock className="h-5 w-5" />,
    },
  ]

  return (
    <section id="contato" className="relative bg-coal py-24 sm:py-32 lg:py-40">
      <div className="container-x">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow={site.contact.eyebrow}
              lines={site.contact.titleLines}
              description={site.contact.description}
            />
          </div>

          <ul className="border-t border-sand/10 lg:col-span-7">
            {channels.map((channel, index) => (
              <ContactRow key={channel.label} channel={channel} index={index} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
