import type { ImageId } from './images'

/**
 * Conteúdo do site — fonte única de texto.
 *
 * Tudo o que é editável está neste arquivo. Os campos marcados como
 * `null` (telefone, WhatsApp, Instagram, horários) permanecem como
 * "A confirmar" até que o estabelecimento forneça os dados oficiais.
 */

export interface NavItem {
  id: string
  label: string
}

export interface HeadlineWord {
  text: string
  emphasis?: 'italic' | 'gold'
}

export interface GalleryItem {
  id: string
  title: string
  category: string
  image: ImageId
  /** Colunas e linhas ocupadas no grid assimétrico (desktop, 12 colunas) */
  col: number
  row: number
  /** Proporção no layout mobile/tablet */
  mobileAspect: string
  /** Direção da máscara de revelação */
  reveal: 'up' | 'down' | 'left' | 'right'
}

export const site = {
  brand: {
    name: 'Guaçu Grill',
    descriptor: 'Churrascaria',
    city: 'Mogi Guaçu',
    state: 'São Paulo',
  },

  nav: [
    { id: 'sobre', label: 'Sobre' },
    { id: 'experiencia', label: 'Experiência' },
    { id: 'cardapio', label: 'Cardápio' },
    { id: 'galeria', label: 'Galeria' },
    { id: 'localizacao', label: 'Localização' },
    { id: 'contato', label: 'Contato' },
  ] as NavItem[],

  hero: {
    eyebrow: 'Mogi Guaçu · São Paulo',
    headline: 'O sabor da tradição, na intensidade da brasa.',
    headlineLines: [
      [
        { text: 'O' },
        { text: 'sabor' },
        { text: 'da' },
        { text: 'tradição,', emphasis: 'italic' },
      ],
      [
        { text: 'na' },
        { text: 'intensidade' },
        { text: 'da' },
        { text: 'brasa.', emphasis: 'gold' },
      ],
    ] as HeadlineWord[][],
    subtitle: 'Uma experiência gastronômica que celebra o verdadeiro churrasco.',
    primaryCta: { label: 'Conheça nosso cardápio', href: '#cardapio' },
    secondaryCta: { label: 'Como chegar', href: '#localizacao' },
    image: 'hero' as ImageId,
    disclosure: 'Fotografia de referência gastronômica',
    scrollLabel: 'Role para explorar',
  },

  about: {
    eyebrow: 'Sobre a casa',
    title: 'Mais que churrasco. Uma experiência.',
    titleLines: ['Mais que churrasco.', 'Uma experiência.'],
    demoLabel: 'Conteúdo demonstrativo',
    paragraphs: [
      'O Guaçu Grill reúne, em Mogi Guaçu, a tradição do churrasco e o prazer de receber bem. A brasa é o ponto de partida: o fogo, o tempo e o cuidado no preparo de cada corte.',
      'Este texto é demonstrativo. O conteúdo institucional definitivo — história da casa, proposta gastronômica e diferenciais — será inserido aqui a partir das informações oficiais do estabelecimento.',
    ],
    quote: 'Fogo, tempo e hospitalidade — o ritmo da brasa acompanha o ritmo da mesa.',
    pillars: [
      {
        title: 'Tradição',
        text: 'O churrasco como ritual: o encontro em torno do fogo, do preparo ao serviço.',
      },
      {
        title: 'Brasa',
        text: 'Calor, fumaça e paciência. O ponto certo nasce da atenção ao fogo.',
      },
      {
        title: 'Hospitalidade',
        text: 'Um ambiente acolhedor, pensado para que cada visita seja um momento especial.',
      },
    ],
    image: 'about' as ImageId,
    detailImage: 'gal-carvao' as ImageId,
    disclosure: 'Fotografias de referência gastronômica',
  },

  marquee: ['Brasa', 'Tradição', 'Hospitalidade', 'Mogi Guaçu'],

  experience: {
    eyebrow: 'Experiência',
    title: 'O que espera por você à mesa.',
    titleLines: ['O que espera', 'por você à mesa.'],
    demoLabel: 'Descrições editáveis',
    note: 'Descrições demonstrativas e editáveis. As fotografias são referências gastronômicas.',
    items: [
      {
        id: 'carnes',
        number: '01',
        title: 'Carnes na brasa',
        description: 'O preparo sobre o fogo, no tempo certo, preservando a suculência de cada corte.',
        image: 'exp-brasa' as ImageId,
      },
      {
        id: 'buffet',
        number: '02',
        title: 'Buffet',
        description: 'Uma mesa que convida a servir-se com calma, com variedade para acompanhar o churrasco.',
        image: 'exp-buffet' as ImageId,
      },
      {
        id: 'acompanhamentos',
        number: '03',
        title: 'Acompanhamentos',
        description: 'Sabores que completam a experiência e equilibram cada garfada.',
        image: 'exp-acompanhamentos' as ImageId,
      },
      {
        id: 'ambiente',
        number: '04',
        title: 'Ambiente',
        description: 'Um espaço acolhedor, pensado para encontros, celebrações e conversas longas.',
        image: 'exp-ambiente' as ImageId,
      },
    ],
  },

  menu: {
    eyebrow: 'Cardápio',
    title: 'Espaço reservado para o cardápio oficial.',
    text: 'O cardápio do Guaçu Grill será apresentado aqui com as informações confirmadas pelo estabelecimento: cortes, acompanhamentos, bebidas e opções disponíveis.',
    note: 'Nesta versão demonstrativa, nenhum prato, preço ou promoção é exibido.',
    primaryCta: { label: 'Falar com o restaurante', href: '#contato' },
    secondaryCta: { label: 'Ver a experiência', href: '#experiencia' },
  },

  gallery: {
    eyebrow: 'Galeria',
    title: 'Brasa, mesa e ambiente.',
    titleLines: ['Brasa, mesa', 'e ambiente.'],
    text: 'Referências gastronômicas que traduzem o universo da casa. As imagens não retratam o estabelecimento.',
    referenceLabel: 'Referência gastronômica',
    items: [
      { id: 'chamas', title: 'Chamas', category: 'Preparo', image: 'gal-chamas', col: 7, row: 6, mobileAspect: '4/3', reveal: 'up' },
      { id: 'tabua', title: 'Corte', category: 'Carnes', image: 'gal-tabua', col: 5, row: 6, mobileAspect: '4/5', reveal: 'down' },
      { id: 'preparo', title: 'Mãos à obra', category: 'Preparo', image: 'gal-preparo', col: 3, row: 7, mobileAspect: '3/4', reveal: 'right' },
      { id: 'prato', title: 'À mesa', category: 'Carnes', image: 'gal-prato', col: 5, row: 7, mobileAspect: '4/3', reveal: 'up' },
      { id: 'taca', title: 'Luz baixa', category: 'Ambiente', image: 'gal-taca', col: 4, row: 7, mobileAspect: '4/5', reveal: 'left' },
      { id: 'salao', title: 'Salão', category: 'Ambiente', image: 'gal-salao', col: 7, row: 5, mobileAspect: '4/3', reveal: 'up' },
      { id: 'grelha', title: 'Grelha', category: 'Preparo', image: 'gal-grelha', col: 5, row: 5, mobileAspect: '1/1', reveal: 'down' },
      { id: 'mesa', title: 'Mesa posta', category: 'Carnes', image: 'gal-mesa', col: 4, row: 7, mobileAspect: '4/3', reveal: 'left' },
      { id: 'brasa-viva', title: 'Brasa viva', category: 'Preparo', image: 'gal-brasa-viva', col: 3, row: 7, mobileAspect: '3/4', reveal: 'up' },
      { id: 'carvao', title: 'Carvão', category: 'Detalhes', image: 'gal-carvao', col: 5, row: 7, mobileAspect: '4/3', reveal: 'right' },
      { id: 'fogo', title: 'Fogo', category: 'Detalhes', image: 'gal-fogo', col: 5, row: 6, mobileAspect: '4/5', reveal: 'down' },
      { id: 'restaurante', title: 'Ambiente', category: 'Ambiente', image: 'gal-restaurante', col: 7, row: 6, mobileAspect: '4/3', reveal: 'up' },
    ] as GalleryItem[],
  },

  location: {
    eyebrow: 'Localização',
    title: 'Onde estamos.',
    titleLines: ['Onde', 'estamos.'],
    routeLabel: 'Traçar rota no Google Maps',
    openMapLabel: 'Abrir no Google Maps',
    contactTitle: 'Contato',
    contactNote:
      'Telefone, WhatsApp, Instagram e horários serão exibidos aqui quando confirmados pelo estabelecimento.',
    pendingLabel: 'A confirmar',
    phoneLabel: 'Telefone',
    hoursLabel: 'Horários',
  },

  contact: {
    eyebrow: 'Contato',
    titleLines: ['Fale com', 'a casa.'],
    description:
      'Canais oficiais do estabelecimento. Enquanto os dados não são confirmados, cada campo permanece marcado como “A confirmar”.',
  },

  cta: {
    headline: 'Seu próximo momento especial começa à mesa.',
    primary: { label: 'Conheça o restaurante', href: '#sobre' },
    secondary: { label: 'Entre em contato', href: '#contato' },
    image: 'cta' as ImageId,
    disclosure: 'Fotografia de referência gastronômica',
  },

  footer: {
    description: 'Churrascaria em Mogi Guaçu, São Paulo.',
    addressTitle: 'Endereço',
    contactTitle: 'Contato',
    navTitle: 'Navegação',
    creditsLabel: 'Créditos das fotografias',
    demoNote:
      'Projeto demonstrativo independente. Conteúdo provisório e fotografias de referência — não são imagens do estabelecimento.',
    rights: 'Todos os direitos reservados.',
  },
} as const

/** IDs das seções, na ordem em que aparecem na página. */
export const sectionIds: string[] = ['inicio', ...site.nav.map((item) => item.id)]

/**
 * Endereço confirmado.
 * Rua Suécia, 250 — Jardim Santa Terezinha, Mogi Guaçu — SP.
 */
export const address = {
  street: 'Suécia',
  number: '250',
  district: 'Jardim Santa Terezinha',
  city: 'Mogi Guaçu',
  state: 'SP',
  country: 'Brasil',
  /** Consulta usada no mapa e no botão de rota */
  mapsQuery: 'Suécia, 250 - Jardim Santa Terezinha, Mogi Guaçu - SP',
}

/**
 * Canais oficiais — preencha SOMENTE com dados confirmados.
 * Enquanto `null`, o site exibe "A confirmar" (sem links inventados).
 *
 * Exemplo de preenchimento:
 *   phone: '(19) 0000-0000',
 *   whatsapp: '5519000000000',   // apenas dígitos, com DDI
 *   instagram: 'guacugrill',     // apenas o usuário
 *   hours: ['Segunda a sexta: 11h às 15h', 'Sábados e domingos: 11h às 16h'],
 */
export const contact: {
  phone: string | null
  whatsapp: string | null
  instagram: string | null
  hours: string[] | null
} = {
  phone: null,
  whatsapp: null,
  instagram: null,
  hours: null,
}

export const maps = {
  /** URL do mapa incorporado (Google Maps, sem chave de API) */
  embed: `https://maps.google.com/maps?q=${encodeURIComponent(address.mapsQuery)}&t=&z=16&ie=UTF8&iwloc=&output=embed`,
  /** Rota a partir da localização do visitante */
  directions: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address.mapsQuery)}&travelmode=driving`,
  /** Localização no Google Maps */
  place: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.mapsQuery)}`,
}

export function formatAddress(): string[] {
  return [
    `${address.street}, ${address.number}`,
    `${address.district}`,
    `${address.city} — ${address.state}`,
  ]
}

export function whatsappUrl(raw: string): string {
  return `https://wa.me/${raw.replace(/\D/g, '')}`
}

export function instagramUrl(handle: string): string {
  return `https://instagram.com/${handle.replace(/^@/, '')}`
}

export function phoneUrl(raw: string): string {
  return `tel:${raw.replace(/[^\d+]/g, '')}`
}
