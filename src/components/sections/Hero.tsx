import { useRef } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { address, contact, hours, price, rating, site } from '../../content/site'
import { useFinePointer, useOpenStatus } from '../../lib/hooks'
import { EASE, fadeIn, fadeUp, stagger } from '../../lib/motion'
import { LEAVE, useScrollProgress } from '../../lib/scroll'
import { handleAnchorClick } from '../../lib/utils'
import { Button } from '../ui/Button'
import { EmberCanvas } from '../ui/EmberCanvas'
import { Phone, Star } from '../ui/Icons'
import { SplitChars } from '../ui/Reveal'
import { SmartImage } from '../ui/SmartImage'
import { StatusBadge } from '../ui/StatusBadge'

interface HeroProps {
  /** Cena liberada pelo preloader — dispara as animações de entrada. */
  ready: boolean
  /** Imagem principal carregada. */
  onReady: () => void
}

/**
 * Hero: fotografia em tela cheia que responde ao cursor e à rolagem,
 * título letra a letra, selo de funcionamento em tempo real e fatos
 * rápidos (avaliação, preço, horário e endereço).
 */
export function Hero({ ready, onReady }: HeroProps) {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const finePointer = useFinePointer()
  const status = useOpenStatus()
  const interactive = finePointer && !reduce

  const scrollYProgress = useScrollProgress(ref, LEAVE)
  // A escala acompanha o deslocamento para que as bordas nunca fiquem à mostra.
  const imageScrollY = useTransform(scrollYProgress, [0, 1], ['0%', '8%'])
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.06, 1.22])
  const contentScrollY = useTransform(scrollYProgress, [0, 1], ['0%', '28%'])
  // Terceira velocidade: as brasas ficam entre a fotografia e o texto.
  const embersScrollY = useTransform(scrollYProgress, [0, 1], ['0%', '46%'])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])

  // Paralaxe do ponteiro: a fotografia e o texto se deslocam em sentidos opostos.
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const sx = useSpring(px, { stiffness: 70, damping: 20, mass: 0.6 })
  const sy = useSpring(py, { stiffness: 70, damping: 20, mass: 0.6 })
  const imageX = useTransform(sx, [-1, 1], ['-1.6%', '1.6%'])
  const imagePointerY = useTransform(sy, [-1, 1], ['-1.6%', '1.6%'])
  const imageY = useTransform([imageScrollY, imagePointerY], ([scroll, pointer]: string[]) => `calc(${scroll} + ${pointer})`)
  const contentX = useTransform(sx, [-1, 1], ['14px', '-14px'])
  const contentPointerY = useTransform(sy, [-1, 1], ['10px', '-10px'])
  const contentY = useTransform([contentScrollY, contentPointerY], ([scroll, pointer]: string[]) => `calc(${scroll} + ${pointer})`)

  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (!interactive) return
    const rect = event.currentTarget.getBoundingClientRect()
    px.set(((event.clientX - rect.left) / rect.width - 0.5) * 2)
    py.set(((event.clientY - rect.top) / rect.height - 0.5) * 2)
  }

  const onPointerLeave = () => {
    px.set(0)
    py.set(0)
  }

  const state = ready ? 'visible' : 'hidden'

  return (
    <section
      id="inicio"
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-coal pb-10 pt-28 sm:pb-14 lg:pb-16"
    >
      {/* Fotografia principal: zoom de entrada, paralaxe do cursor e da rolagem */}
      {/*
        O invólucro da fotografia não tem transformação própria: ele só recorta
        a imagem e as camadas de luz. Animar o raio dos cantos aqui obrigava o
        navegador a repintar e rasterizar a faixa inferior do hero a cada
        quadro da rolagem — e, com o degradê escuro, o arredondamento nem
        aparecia. O efeito foi removido; o recorte continua estático.
      */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <motion.div
          className="h-full w-full will-change-transform"
          style={reduce ? undefined : { x: imageX, y: imageY, scale: imageScale }}
        >
          <motion.div
            className="h-full w-full"
            initial={{ scale: 1.28 }}
            animate={{ scale: ready ? 1 : 1.28 }}
            transition={{ duration: 2.6, ease: EASE.expo }}
          >
            <SmartImage id="hero" priority sizes="100vw" onLoad={onReady} />
          </motion.div>
        </motion.div>

        {/* Camadas de luz: legibilidade do texto e profundidade */}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-coal via-coal/55 to-transparent" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-coal/85 via-coal/35 to-transparent" />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-coal/70 to-transparent" />
      </div>

      <motion.div className="absolute inset-0 z-[1] will-change-transform" style={reduce ? undefined : { y: embersScrollY }}>
        <EmberCanvas />
      </motion.div>

      {/*
        O conteúdo do hero é uma camada própria: a opacidade e o deslocamento
        ligados à rolagem passam a ser resolvidos pelo compositor. Sem isso,
        cada quadro da rolagem repintava e rasterizava de novo todo o bloco
        de texto do hero.
      */}
      <motion.div
        className="container-x relative z-10 will-change-[transform,opacity]"
        style={reduce ? undefined : { opacity: contentOpacity, x: contentX, y: contentY }}
      >
        <motion.div
          className="flex flex-wrap items-center gap-x-5 gap-y-3"
          variants={stagger(0.1, 0.1)}
          initial="hidden"
          animate={state}
        >
          <motion.span variants={fadeIn} className="eyebrow text-gold">
            {site.hero.eyebrow}
          </motion.span>
          <motion.span variants={fadeIn}>
            <StatusBadge status={status} />
          </motion.span>
        </motion.div>

        <h1 aria-label={site.hero.title} className="mt-5 font-display text-display-xl font-bold text-white">
          <SplitChars text={site.hero.title} play={ready} />
        </h1>

        <motion.div className="mt-6 max-w-2xl" variants={stagger(0.12, 0.7)} initial="hidden" animate={state}>
          <motion.p variants={fadeUp} className="text-base leading-relaxed text-sand/90 sm:text-xl">
            {site.hero.subtitle}
          </motion.p>

          <motion.div variants={fadeUp} className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button href={site.hero.primaryCta.href} external size="lg" icon="external" block className="sm:w-auto">
              {site.hero.primaryCta.label}
            </Button>
            <Button
              href={site.hero.secondaryCta.href}
              variant="outline"
              size="lg"
              icon={<Phone className="h-4 w-4" />}
              ariaLabel={`Ligar para ${contact.phone}`}
              block
              className="sm:w-auto"
            >
              {site.hero.secondaryCta.label}
            </Button>
          </motion.div>
        </motion.div>

        <motion.dl
          className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-sand/15 pt-5 md:grid-cols-4 lg:mt-10 lg:flex lg:flex-wrap lg:gap-x-12 lg:pt-6"
          variants={stagger(0.09, 1.05)}
          initial="hidden"
          animate={state}
        >
          <motion.div variants={fadeUp}>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sand/65">Avaliação</dt>
            <dd className="mt-2 flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-2">
              <span className="flex items-center gap-2">
                <span className="font-display text-xl font-semibold text-white lg:text-2xl">
                  {rating.value.toFixed(1).replace('.', ',')}
                </span>
                <Star className="h-4 w-4 text-gold" />
              </span>
              <span className="text-xs text-sand/70">{rating.count} avaliações</span>
            </dd>
          </motion.div>

          <motion.div variants={fadeUp}>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sand/65">Preço médio</dt>
            <dd className="mt-2 flex flex-col gap-1 lg:flex-row lg:items-baseline lg:gap-2">
              <span className="font-display text-xl font-semibold text-white lg:text-2xl">{price.label}</span>
              <span className="text-xs text-sand/70">por pessoa</span>
            </dd>
          </motion.div>

          <motion.div variants={fadeUp}>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sand/65">Horário</dt>
            <dd className="mt-2 flex flex-col gap-1 lg:flex-row lg:items-baseline lg:gap-2">
              <span className="font-display text-xl font-semibold text-white lg:text-2xl">{hours.label}</span>
              <span className="text-xs text-sand/70">todos os dias</span>
            </dd>
          </motion.div>

          <motion.div variants={fadeUp}>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sand/65">Endereço</dt>
            <dd className="mt-2 flex flex-col gap-1 lg:flex-row lg:items-baseline lg:gap-2">
              <span className="font-display text-xl font-semibold text-white lg:text-2xl">
                {address.street}, {address.number}
              </span>
            </dd>
          </motion.div>
        </motion.dl>
      </motion.div>

      {/* Indicador de rolagem (desktop) */}
      <motion.div
        className="absolute right-[var(--gutter)] top-1/2 z-10 hidden -translate-y-1/2 xl:block 2xl:hidden"
        variants={stagger(0, 1.7)}
        initial="hidden"
        animate={state}
      >
        <motion.a
          variants={fadeIn}
          href="#sobre"
          onClick={(event) => handleAnchorClick(event, '#sobre')}
          aria-label="Ir para a seção Sobre"
          className="group flex flex-col items-center gap-4"
        >
          <span className="eyebrow [writing-mode:vertical-rl] text-sand/60 transition-colors duration-300 group-hover:text-gold">
            {site.hero.scrollLabel}
          </span>
          <span aria-hidden="true" className="relative h-16 w-px overflow-hidden bg-sand/15">
            <span className="animate-cue-down absolute inset-x-0 top-0 h-1/2 bg-gold" />
          </span>
        </motion.a>
      </motion.div>
    </section>
  )
}
