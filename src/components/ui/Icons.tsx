import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const

export function ArrowRight(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 12h15" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  )
}

export function ArrowLeft(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M20 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </svg>
  )
}

export function ArrowUpRight(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M7 17L17 7" />
      <path d="M8 7h9v9" />
    </svg>
  )
}

export function ArrowUp(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 20V5" />
      <path d="M6 11l6-6 6 6" />
    </svg>
  )
}

export function ChevronLeft(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M14.5 6l-6 6 6 6" />
    </svg>
  )
}

export function ChevronRight(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M9.5 6l6 6-6 6" />
    </svg>
  )
}

export function MapPin(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  )
}

export function Phone(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M6.5 3.5h3l1.5 4.5-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2 4.5 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5Z" />
    </svg>
  )
}

export function Clock(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  )
}

export function Instagram(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function WhatsApp(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5Z" />
      <path d="M9.3 8.9c.2-.4.5-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.5c.1.2 0 .4-.1.6l-.5.6c-.1.2-.2.3 0 .6.3.5.8 1.1 1.4 1.5.5.3 1 .5 1.3.6.3.1.4 0 .6-.1l.6-.7c.2-.2.4-.2.6-.1l1.5.7c.3.1.4.2.4.4 0 .5-.2 1.2-.7 1.6-.5.4-1.1.5-1.8.3-1.3-.4-2.6-1.2-3.7-2.3-1-1-1.7-2.2-2-3.3-.2-.7 0-1.3.3-1.7Z" />
    </svg>
  )
}

export function Close(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  )
}

export function Expand(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M9 4H4v5" />
      <path d="M15 4h5v5" />
      <path d="M9 20H4v-5" />
      <path d="M15 20h5v-5" />
    </svg>
  )
}

export function Copy(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="9" y="9" width="11" height="11" rx="1" />
      <path d="M5 15V5a1 1 0 0 1 1-1h9" />
    </svg>
  )
}

export function Check(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

/** Duplo visto (mensagem entregue). */
export function CheckCheck(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M2.5 12.5l4 4L15 7.5" />
      <path d="M9.5 12.5l4 4L21.5 7.5" />
    </svg>
  )
}

/** Avião de papel (enviar). */
export function Send(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M21 3L10.5 13.5" />
      <path d="M21 3l-6.5 18-4-7.5L3 9.5 21 3Z" />
    </svg>
  )
}

/** Alto-falante com ondas (som ativado). */
export function SoundOn(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4Z" />
      <path d="M15.5 9a4 4 0 0 1 0 6" />
      <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  )
}

/** Alto-falante riscado (som desativado). */
export function SoundOff(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4Z" />
      <path d="M16 9.5l5 5" />
      <path d="M21 9.5l-5 5" />
    </svg>
  )
}

/** Estrela preenchida (avaliações). */
export function Star(props: IconProps) {
  return (
    <svg {...base} {...props} fill="currentColor" strokeWidth={0}>
      <path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.7l-5.4 2.9 1.1-6.1-4.5-4.3 6.1-.8L12 2.8Z" />
    </svg>
  )
}

/** Chama estilizada (mesma construção do emblema). */
export function Flame(props: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden focusable="false" {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M32 9c0 0-15 13.4-15 26.6C17 44.8 23.7 52 32 52s15-7.2 15-16.4c0-5.6-2.6-10.6-6.2-14.2-.4 4.4-2.8 7.6-5.9 9.2C36.2 23 34.6 15 32 9Zm0 25.5c0 0-6.2 6.3-6.2 10.8 0 3.6 2.8 6.4 6.2 6.4s6.2-2.8 6.2-6.4c0-4.5-6.2-10.8-6.2-10.8Z"
      />
    </svg>
  )
}
