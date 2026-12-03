import { useCallback, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { sectionIds, site } from './content/site'
import { useActiveSection } from './lib/hooks'
import { BackToTop } from './components/layout/BackToTop'
import { CreditsModal } from './components/layout/CreditsModal'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import { Preloader } from './components/layout/Preloader'
import { SideNav } from './components/layout/SideNav'
import { About } from './components/sections/About'
import { CallToAction } from './components/sections/CallToAction'
import { Contact } from './components/sections/Contact'
import { Experience } from './components/sections/Experience'
import { Gallery } from './components/sections/Gallery'
import { Hero } from './components/sections/Hero'
import { Lightbox } from './components/sections/Lightbox'
import { Location } from './components/sections/Location'
import { Marquee } from './components/sections/Marquee'
import { MenuSection } from './components/sections/MenuSection'

const galleryLength = site.gallery.items.length

export default function App() {
  const [heroReady, setHeroReady] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [creditsOpen, setCreditsOpen] = useState(false)
  const active = useActiveSection(sectionIds)

  const navigateLightbox = useCallback((direction: 1 | -1) => {
    setLightbox((current) => (current === null ? null : (current + direction + galleryLength) % galleryLength))
  }, [])

  const closeLightbox = useCallback(() => setLightbox(null), [])
  const closeCredits = useCallback(() => setCreditsOpen(false), [])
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

      <Navbar ready={revealed} active={active} />
      <SideNav active={active} />

      <main id="conteudo">
        <Hero ready={revealed} onReady={heroLoaded} />
        <About />
        <Marquee />
        <Experience />
        <MenuSection />
        <Gallery onOpen={setLightbox} />
        <Location />
        <Contact />
        <CallToAction />
      </main>

      <Footer onOpenCredits={() => setCreditsOpen(true)} />
      <BackToTop />

      <Lightbox index={lightbox} onClose={closeLightbox} onNavigate={navigateLightbox} />
      <CreditsModal open={creditsOpen} onClose={closeCredits} />
    </MotionConfig>
  )
}
