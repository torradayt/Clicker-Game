import manifest from '../../scripts/images.manifest.json'
import lqipData from '../assets/lqip.json'

/**
 * Registro de mídia.
 *
 * Todas as fotografias são reais (Unsplash, Unsplash License) e estão
 * catalogadas em scripts/images.manifest.json. As variantes otimizadas
 * (AVIF/WebP) ficam em public/images. Nenhuma imagem é gerada por IA e
 * nenhuma delas retrata o estabelecimento: são referências gastronômicas.
 */
export type ImageId =
  | 'hero'
  | 'about'
  | 'exp-brasa'
  | 'exp-buffet'
  | 'exp-acompanhamentos'
  | 'exp-ambiente'
  | 'cta'
  | 'gal-chamas'
  | 'gal-prato'
  | 'gal-mesa'
  | 'gal-tabua'
  | 'gal-preparo'
  | 'gal-grelha'
  | 'gal-brasa-viva'
  | 'gal-taca'
  | 'gal-carvao'
  | 'gal-salao'
  | 'gal-fogo'
  | 'gal-restaurante'
  | 'prato-picanha'
  | 'prato-costela'
  | 'prato-espetinho'
  | 'prato-peixe'
  | 'prato-buffet'
  | 'prato-sobremesa'

export interface Photo {
  id: ImageId
  role: string
  alt: string
  widths: number[]
  /** Proporção largura/altura do original */
  aspect: number
  /** Placeholder desfocado (data URI) exibido até a imagem carregar */
  lqip: string
  credit: {
    title: string
    author: string
    profile: string
    page: string
    unsplashId: string
    camera?: string
  }
}

const lqip = lqipData as Record<string, { src: string; width: number; height: number }>

const build = (img: (typeof manifest.images)[number]): Photo => {
  const placeholder = lqip[img.id]
  return {
    ...img,
    id: img.id as ImageId,
    aspect: placeholder ? placeholder.width / placeholder.height : 1,
    lqip: placeholder?.src ?? '',
  }
}

export const photoList: Photo[] = manifest.images.map(build)

export const photos = Object.fromEntries(photoList.map((p) => [p.id, p])) as Record<ImageId, Photo>

export const imageLicense = manifest.license
