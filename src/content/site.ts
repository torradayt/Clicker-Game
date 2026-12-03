import type { ImageId } from './images'

/**
 * Conteúdo do site — fonte única de texto e de dados.
 *
 * Os dados de contato, horário, preço e avaliações são fatos públicos
 * do estabelecimento, obtidos no Google Maps (exibidos pelo Restaurant
 * Guru) em 3 de dezembro de 2026. Confirme antes de publicar.
 */

export interface NavItem {
  id: string
  label: string
}

export interface GalleryItem {
  id: string
  title: string
  category: string
  image: ImageId
}

export const address = {
  street: 'Av. Suécia',
  number: '250',
  district: 'Jardim Santa Terezinha',
  city: 'Mogi Guaçu',
  state: 'SP',
  postalCode: '13848-315',
  country: 'Brasil',
  lat: -22.331726,
  lng: -46.9305639,
} as const

export const contact = {
  phone: '(19) 95326-6029',
  phoneRaw: '+5519953266029',
} as const

/** Funcionamento: todos os dias, no horário de Brasília. */
export const hours = {
  open: 11,
  close: 15,
  days: 'Todos os dias',
  label: '11h às 15h',
} as const

/** Avaliações no Google e posição no ranking do Restaurant Guru. */
export const rating = {
  value: 5,
  count: 558,
  rank: 2,
  total: 768,
} as const

/** Faixa de preço por pessoa estimada pelo Google. */
export const price = {
  min: 40,
  max: 60,
  label: 'R$ 40–60',
} as const

export const dataSource =
  'Telefone, horário, faixa de preço e avaliações: dados públicos do Google Maps (via Restaurant Guru), consultados em 3 de dezembro de 2026.'

export const sectionIds = ['inicio', 'sobre', 'servicos', 'galeria', 'localizacao'] as const

export const formatAddress = (): string[] => [
  `${address.street}, ${address.number}`,
  address.district,
  `${address.city} — ${address.state}`,
  `CEP ${address.postalCode}`,
]

export const phoneUrl = (): string => `tel:${contact.phoneRaw}`

const placeQuery = encodeURIComponent(
  `${address.street}, ${address.number} - ${address.district}, ${address.city} - ${address.state}`,
)

export const maps = {
  directions: `https://www.google.com/maps/dir/?api=1&destination=${placeQuery}&travelmode=driving`,
  place: `https://www.google.com/maps/search/?api=1&query=${placeQuery}`,
  reviews: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Guaçu Grill Churrascaria Mogi Guaçu')}`,
  embed: `https://maps.google.com/maps?q=${address.lat},${address.lng}&z=16&output=embed`,
} as const

export interface OpenStatus {
  open: boolean
  label: string
  detail: string
}

/** Situação atual (horário de Brasília), sem depender do fuso do visitante. */
export function getOpenStatus(now: Date = new Date()): OpenStatus {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(now)

  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0)
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0)
  const current = hour * 60 + minute
  const opens = hours.open * 60
  const closes = hours.close * 60

  if (current >= opens && current < closes) {
    return { open: true, label: 'Aberto agora', detail: `até às ${hours.close}h` }
  }
  if (current < opens) {
    return { open: false, label: 'Fechado', detail: `abre às ${hours.open}h` }
  }
  return { open: false, label: 'Fechado', detail: `abre amanhã às ${hours.open}h` }
}

export const site = {
  brand: {
    name: 'Guaçu Grill',
    descriptor: 'Churrascaria',
    city: 'Mogi Guaçu',
    state: 'SP',
  },

  nav: [
    { id: 'sobre', label: 'Sobre' },
    { id: 'servicos', label: 'O que servimos' },
    { id: 'galeria', label: 'Galeria' },
    { id: 'localizacao', label: 'Localização' },
  ] as NavItem[],

  hero: {
    eyebrow: 'Churrascaria · Mogi Guaçu, SP',
    title: 'Guaçu Grill',
    subtitle: 'Churrasco e buffet completo. Todos os dias, das 11h às 15h.',
    primaryCta: { label: 'Como chegar', href: maps.directions },
    secondaryCta: { label: 'Ligar', href: phoneUrl() },
    scrollLabel: 'Ver mais',
  },

  marquee: ['Churrasco', 'Buffet completo', 'Delivery', 'Retirada', 'Reservas', '11h às 15h'],

  about: {
    eyebrow: 'Sobre',
    titleLines: ['Churrasco e buffet', 'todos os dias.'],
    text: 'Na Av. Suécia, 250, no Jardim Santa Terezinha, em Mogi Guaçu. Churrasco e buffet completo no almoço.',
    features: ['Delivery', 'Retirada', 'Reservas', 'Aceita cartões', 'Acessível'],
    image: 'about' as ImageId,
    imageCaption: 'Imagem ilustrativa',
  },

  services: {
    eyebrow: 'O que servimos',
    titleLines: ['No salão ou', 'para viagem.'],
    items: [
      {
        id: 'churrasco',
        number: '01',
        title: 'Churrasco',
        description: 'Carnes assadas na brasa.',
        image: 'exp-brasa' as ImageId,
      },
      {
        id: 'buffet',
        number: '02',
        title: 'Buffet completo',
        description: 'Servido junto com o churrasco.',
        image: 'exp-buffet' as ImageId,
      },
      {
        id: 'viagem',
        number: '03',
        title: 'Para viagem',
        description: 'Retirada no balcão e delivery.',
        image: 'exp-acompanhamentos' as ImageId,
      },
    ],
    mentionsLabel: 'Também citados nas avaliações do Google',
    mentions: ['Virado', 'Peixe', 'Filé americano', 'Queijada'],
  },

  gallery: {
    eyebrow: 'Galeria',
    titleLines: ['Imagens', 'ilustrativas.'],
    referenceLabel: 'Imagem ilustrativa',
    hint: 'Arraste',
    items: [
      { id: 'chamas', title: 'Chamas', category: 'Preparo', image: 'gal-chamas' },
      { id: 'tabua', title: 'Corte', category: 'Carnes', image: 'gal-tabua' },
      { id: 'preparo', title: 'Mãos à obra', category: 'Preparo', image: 'gal-preparo' },
      { id: 'prato', title: 'À mesa', category: 'Carnes', image: 'gal-prato' },
      { id: 'taca', title: 'Luz baixa', category: 'Ambiente', image: 'gal-taca' },
      { id: 'salao', title: 'Salão', category: 'Ambiente', image: 'gal-salao' },
      { id: 'grelha', title: 'Grelha', category: 'Preparo', image: 'gal-grelha' },
      { id: 'mesa', title: 'Mesa posta', category: 'Carnes', image: 'gal-mesa' },
      { id: 'brasa-viva', title: 'Brasa viva', category: 'Preparo', image: 'gal-brasa-viva' },
      { id: 'carvao', title: 'Carvão', category: 'Detalhes', image: 'gal-carvao' },
      { id: 'fogo', title: 'Fogo', category: 'Detalhes', image: 'gal-fogo' },
      { id: 'restaurante', title: 'Ambiente', category: 'Ambiente', image: 'gal-restaurante' },
    ] as GalleryItem[],
  },

  rating: {
    eyebrow: 'Avaliações',
    source: 'Google',
    rankLabel: `${rating.rank}º de ${rating.total} restaurantes em Mogi Guaçu`,
    rankSource: 'Restaurant Guru',
    ctaLabel: 'Ver avaliações',
  },

  location: {
    eyebrow: 'Localização',
    titleLines: ['Av. Suécia, 250'],
    routeLabel: 'Traçar rota',
    copyLabel: 'Copiar endereço',
    copiedLabel: 'Endereço copiado',
    openMapLabel: 'Abrir no Google Maps',
    phoneLabel: 'Telefone',
    hoursLabel: 'Horário',
  },

  cta: {
    titleLines: ['Almoço todos os dias,', 'das 11h às 15h.'],
    image: 'cta' as ImageId,
    imageCaption: 'Imagem ilustrativa',
  },

  footer: {
    description: 'Churrascaria em Mogi Guaçu, SP.',
    addressTitle: 'Endereço',
    hoursTitle: 'Horário',
    contactTitle: 'Contato',
    navTitle: 'Navegação',
    rights: 'Todos os direitos reservados.',
    creditsLabel: 'Créditos das fotos',
    photosNote: 'Fotos ilustrativas: não retratam o estabelecimento.',
  },
} as const
