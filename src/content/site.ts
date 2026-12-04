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
  /** Fotografia de referência exibida no menu fullscreen. */
  image: ImageId
  caption: string
}

export interface DishItem {
  id: string
  name: string
  tag: string
  description: string
  ingredients: string[]
  details: { label: string; value: string }[]
  image: ImageId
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

export const sectionIds = ['inicio', 'sobre', 'servicos', 'pratos', 'galeria', 'localizacao'] as const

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
    { id: 'sobre', label: 'Sobre', image: 'about' as ImageId, caption: 'Churrasco e buffet todos os dias' },
    { id: 'servicos', label: 'O que servimos', image: 'exp-buffet' as ImageId, caption: 'No salão ou para viagem' },
    { id: 'pratos', label: 'Pratos', image: 'prato-picanha' as ImageId, caption: 'Exemplos ilustrativos' },
    { id: 'galeria', label: 'Galeria', image: 'gal-mesa' as ImageId, caption: 'Imagens ilustrativas' },
    { id: 'localizacao', label: 'Localização', image: 'exp-ambiente' as ImageId, caption: 'Av. Suécia, 250' },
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

  /**
   * Pratos de exemplo (ilustrativos). Não são o cardápio oficial: servem
   * apenas para demonstrar o formato. Substitua por itens reais quando
   * o cardápio estiver disponível.
   */
  dishes: {
    eyebrow: 'Pratos',
    titleLines: ['Do buffet', 'à brasa.'],
    badge: 'Conteúdo ilustrativo',
    note: 'Exemplos de referência, não são o cardápio oficial. Para o cardápio real, fale com o restaurante.',
    hint: 'Passe o cursor para ver os detalhes',
    touchHint: 'Toque em um prato para ver os detalhes',
    items: [
      {
        id: 'picanha',
        name: 'Picanha',
        tag: 'Brasa',
        description: 'Corte nobre assado na brasa, servido em fatias.',
        ingredients: ['Picanha', 'Sal grosso', 'Alho'],
        details: [
          { label: 'Preparo', value: 'Brasa' },
          { label: 'Corte', value: 'Em fatias' },
          { label: 'Serviço', value: 'Self-service' },
        ],
        image: 'prato-picanha' as ImageId,
      },
      {
        id: 'costela',
        name: 'Costela',
        tag: 'Brasa',
        description: 'Costela bovina assada devagar até ficar macia.',
        ingredients: ['Costela bovina', 'Sal grosso', 'Pimenta-do-reino'],
        details: [
          { label: 'Preparo', value: 'Assada lentamente' },
          { label: 'Ponto', value: 'Bem assada' },
          { label: 'Serviço', value: 'Self-service' },
        ],
        image: 'prato-costela' as ImageId,
      },
      {
        id: 'espetinho',
        name: 'Espetinho',
        tag: 'Grelha',
        description: 'Espetinhos de carne e legumes grelhados na hora.',
        ingredients: ['Carne', 'Legumes', 'Cebola', 'Pimentão'],
        details: [
          { label: 'Preparo', value: 'Grelha' },
          { label: 'Porção', value: 'Unidades' },
          { label: 'Serviço', value: 'Quente' },
        ],
        image: 'prato-espetinho' as ImageId,
      },
      {
        id: 'peixe',
        name: 'Peixe',
        tag: 'Grelha',
        description: 'Peixe assado na grelha com limão e ervas.',
        ingredients: ['Peixe', 'Limão', 'Ervas', 'Azeite'],
        details: [
          { label: 'Preparo', value: 'Grelha' },
          { label: 'Acompanha', value: 'Legumes' },
          { label: 'Serviço', value: 'Na hora' },
        ],
        image: 'prato-peixe' as ImageId,
      },
      {
        id: 'buffet',
        name: 'Buffet',
        tag: 'Self-service',
        description: 'Saladas, massas e acompanhamentos do buffet completo.',
        ingredients: ['Folhas', 'Tomate', 'Cenoura', 'Massas'],
        details: [
          { label: 'Serviço', value: 'Self-service' },
          { label: 'Acompanha', value: 'Churrasco' },
          { label: 'Opções', value: 'Variadas' },
        ],
        image: 'prato-buffet' as ImageId,
      },
      {
        id: 'sobremesa',
        name: 'Sobremesas',
        tag: 'Doces',
        description: 'Queijada e outras sobremesas para fechar o almoço.',
        ingredients: ['Queijo', 'Leite condensado', 'Ovos', 'Coco'],
        details: [
          { label: 'Destaque', value: 'Queijada' },
          { label: 'Serviço', value: 'No buffet' },
          { label: 'Porção', value: 'Individual' },
        ],
        image: 'prato-sobremesa' as ImageId,
      },
    ] as DishItem[],
  },

  /** Faixa de tipografia cinética (decorativa, sem leitura obrigatória). */
  statement: {
    top: 'Churrasco · Buffet · ',
    middle: 'Todos os dias · 11h às 15h · ',
    bottom: 'Mogi Guaçu · SP · ',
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

  /**
   * Reserva: ainda não há canal oficial. A interface simula uma conversa
   * de WhatsApp, avisa que está em desenvolvimento e some — nenhum dado
   * é enviado. Quando houver um número oficial, basta trocar o destino.
   */
  booking: {
    buttonLabel: 'Simular reserva',
    note: 'Reservas pelo WhatsApp em desenvolvimento.',
    noteAction: 'Ver a simulação',
    sim: {
      disclaimer: 'Simulação ilustrativa — nenhum dado é enviado',
      status: 'online',
      greeting: 'Olá! Vamos simular uma reserva. Quantas pessoas?',
      people: ['2 pessoas', '3 ou 4', '5 ou 6', '7 ou mais'],
      dayQuestion: 'Para quando?',
      days: ['Hoje', 'Amanhã', 'Sexta', 'Sábado'],
      timeQuestion: 'Qual horário?',
      times: ['11h30', '12h30', '13h30', '14h30'],
      nameQuestion: 'Como podemos chamar você?',
      namePlaceholder: 'Seu nome',
      sendLabel: 'Enviar',
      typing: 'digitando…',
      reply: 'As reservas pelo WhatsApp ainda estão em desenvolvimento. Em breve será possível reservar por aqui.',
      fallback: `Enquanto isso, fale pelo telefone ${contact.phone}.`,
      closeLabel: 'Fechar simulação',
    },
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
