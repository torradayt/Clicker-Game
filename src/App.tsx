import { useCallback, useEffect, useRef, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { sectionIds, site } from './content/site'
import { useActiveSection, useToggleSfx } from './lib/hooks'
import { playSfx, unlockSound } from './lib/sound'
import { startSmoothScroll, stopSmoothScroll } from './lib/smooth'
import { BackToTop } from './components/layout/BackToTop'
import { Booking } from './components/layout/Booking'
import { CreditsModal } from './components/layout/CreditsModal'
import { Footer } from './components/layout/Footer'
import { MobileActions } from './components/layout/MobileActions'
import { Navbar } from './components/layout/Navbar'
import { Preloader } from './components/layout/Preloader'
import { About } from './components/sections/About'
import { CallToAction } from './components/sections/CallToAction'
import { Dishes } from './components/sections/Dishes'
import { Gallery } from './components/sections/Gallery'
import { Hero } from './components/sections/Hero'
import { Lightbox } from './components/sections/Lightbox'
import { Location } from './components/sections/Location'
import { Marquee } from './components/sections/Marquee'
import { Services } from './components/sections/Services'
import { Statement } from './components/sections/Statement'
import { Cursor } from './components/ui/Cursor'

const galleryLength = site.gallery.items.length

/** Elemento interativo mais próximo (link, botão ou elemento marcado). */
const interactive = (target: EventTarget | null): Element | null =>
  target instanceof Element ? target.closest('a[href], button:not([disabled]), [data-sfx]') : null

/** Elementos (e descendentes) marcados com `data-sfx="none"` ficam sem som de clique/hover. */
const muted = (el: Element): boolean => el.closest('[data-sfx="none"]') !== null

export default function App() {
  const [heroReady, setHeroReady] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [creditsOpen, setCreditsOpen] = useState(false)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [actionsVisible, setActionsVisible] = useState(false)
  const active = useActiveSection(sectionIds)
  const previousSection = useRef(active)

  useEffect(() => {
    startSmoothScroll()
    return () => stopSmoothScroll()
  }, [])

  // Sons de interface: toque discreto ao passar o cursor e clique ao acionar.
  // O contexto de áudio é criado no primeiro gesto do usuário.
  useEffect(() => {
    let lastHover: Element | null = null

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const el = interactive(event.target)
      if (!el || el === lastHover) return
      lastHover = el
      if (!muted(el)) playSfx('hover')
    }

    const onPointerOut = (event: PointerEvent) => {
      if (lastHover && interactive(event.target) === lastHover && !interactive(event.relatedTarget)) lastHover = null
    }

    const onPointerDown = () => unlockSound()

    const onClick = (event: MouseEvent) => {
      // O clique é o gesto mais confiável para liberar áudio em todos os navegadores.
      unlockSound()
      const el = interactive(event.target)
      if (el && !muted(el)) playSfx('click')
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') unlockSound()
    }

    document.addEventListener('pointerover', onPointerOver, { passive: true })
    document.addEventListener('pointerout', onPointerOut, { passive: true })
    document.addEventListener('pointerdown', onPointerDown, { passive: true })
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerover', onPointerOver)
      document.removeEventListener('pointerout', onPointerOut)
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  // Barra de ações do mobile: depois do hero, antes de o rodapé entrar na tela.
  useEffect(() => {
    let raf = 0

    const update = () => {
      const footer = document.querySelector('footer')
      const pastHero = window.scrollY > window.innerHeight * 0.6
      const footerTop = footer ? footer.getBoundingClientRect().top : Number.POSITIVE_INFINITY
      const next = pastHero && footerTop > window.innerHeight
      setActionsVisible((current) => (current === next ? current : next))
    }

    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // Som grave e discreto ao mudar de seção.
  useEffect(() => {
    if (previousSection.current === active) return
    previousSection.current = active
    playSfx('section')
  }, [active])

  useToggleSfx(lightbox !== null, 'open', 'close')
  useToggleSfx(creditsOpen, 'open', 'close')
  useToggleSfx(bookingOpen, 'open', 'close')

  const navigateLightbox = useCallback((direction: 1 | -1) => {
    playSfx(direction === 1 ? 'next' : 'prev')
    setLightbox((current) => (current === null ? null : (current + direction + galleryLength) % galleryLength))
  }, [])

  const closeLightbox = useCallback(() => setLightbox(null), [])
  const closeCredits = useCallback(() => setCreditsOpen(false), [])
  const openBooking = useCallback(() => setBookingOpen(true), [])
  const closeBooking = useCallback(() => setBookingOpen(false), [])
  const reveal = useCallback(() => setRevealed(true), [])
  const heroLoaded = useCallback(() => setHeroReady(true), [])

  return (
    <MotionConfig reducedMotion="user">
      <Preloader ready={heroReady} onReveal={reveal} />

      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:bg-gold focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:uppercase focus:tracking-[0.2em] focus:text-coal"
      >
        Pular para o conteúdo
      </a>

      <div aria-hidden="true" className="grain-overlay" />
      <Cursor />

      <Navbar ready={revealed} active={active} onReserve={openBooking} />

      <main id="conteudo">
        <Hero ready={revealed} onReady={heroLoaded} />
        <About />
        <Marquee />
        <Services />
        <Dishes />
        <Statement />
        <Gallery onOpen={setLightbox} />
        <Location />
        <CallToAction onReserve={openBooking} />
      </main>

      <Footer onOpenCredits={() => setCreditsOpen(true)} />
      <MobileActions visible={actionsVisible} />
      <BackToTop raised={actionsVisible} />

      <Lightbox index={lightbox} onClose={closeLightbox} onNavigate={navigateLightbox} />
      <CreditsModal open={creditsOpen} onClose={closeCredits} />
      <Booking open={bookingOpen} onClose={closeBooking} />
    </MotionConfig>
  )
}
