import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { useFinePointer } from '../../lib/hooks'

type Mode = 'idle' | 'link' | 'view' | 'drag'

const LABELS: Record<Mode, string> = { idle: '', link: '', view: 'Ver', drag: 'Arraste' }
const SIZES: Record<Mode, number> = { idle: 30, link: 52, view: 86, drag: 96 }
const FILLS: Record<Mode, string> = {
  idle: 'rgba(212, 166, 94, 0)',
  link: 'rgba(212, 166, 94, 0.16)',
  view: 'rgba(20, 18, 16, 0.72)',
  drag: 'rgba(20, 18, 16, 0.72)',
}

/**
 * Cursor personalizado (apenas ponteiro fino): um ponto que acompanha o
 * ponteiro exatamente e um anel com mola que cresce sobre links e botões,
 * exibe rótulos ("Ver", "Arraste") e comprime ao clicar.
 *
 * Enquanto está ativo, o cursor nativo fica oculto (classe
 * `has-custom-cursor` no elemento raiz). Em toque ou com "reduzir
 * movimento" o componente não é montado e o cursor nativo permanece.
 */
export function Cursor() {
  const finePointer = useFinePointer()
  const reduce = useReducedMotion()
  const enabled = finePointer && !reduce

  const x = useMotionValue(-200)
  const y = useMotionValue(-200)
  const sx = useSpring(x, { stiffness: 520, damping: 36, mass: 0.35 })
  const sy = useSpring(y, { stiffness: 520, damping: 36, mass: 0.35 })

  const [mode, setMode] = useState<Mode>('idle')
  const [visible, setVisible] = useState(false)
  const [pressed, setPressed] = useState(false)
  const modeRef = useRef<Mode>('idle')
  const visibleRef = useRef(false)

  useEffect(() => {
    if (!enabled) return
    const root = document.documentElement
    // Enquanto o cursor personalizado estiver ativo, o cursor nativo fica oculto.
    root.classList.add('has-custom-cursor')

    const show = () => {
      if (visibleRef.current) return
      visibleRef.current = true
      setVisible(true)
    }

    const hide = () => {
      if (!visibleRef.current) return
      visibleRef.current = false
      setVisible(false)
      setPressed(false)
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      // Sobre um iframe (mapa) o cursor nativo é do próprio iframe: o nosso some.
      if (event.target instanceof HTMLIFrameElement) {
        hide()
        return
      }
      x.set(event.clientX)
      y.set(event.clientY)
      show()

      const target = event.target instanceof Element ? event.target.closest('a, button, [data-cursor]') : null
      const custom = target?.getAttribute('data-cursor')
      const next: Mode = !target ? 'idle' : custom === 'drag' ? 'drag' : custom ? 'view' : 'link'

      if (next !== modeRef.current) {
        modeRef.current = next
        setMode(next)
      }
    }

    const onDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') setPressed(true)
    }
    const onUp = () => setPressed(false)
    // Ao sair da janela ou passar para um iframe (ex.: mapa), o cursor some.
    const onBlur = () => {
      onUp()
      hide()
    }
    const onOver = (event: MouseEvent) => {
      if (event.target instanceof HTMLIFrameElement) hide()
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('blur', onBlur)
    document.addEventListener('mouseover', onOver, { passive: true })
    root.addEventListener('mouseleave', hide)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('mouseover', onOver)
      root.removeEventListener('mouseleave', hide)
      root.classList.remove('has-custom-cursor')
    }
  }, [enabled, x, y])

  if (!enabled) return null

  const labelled = mode === 'view' || mode === 'drag'
  const size = SIZES[mode]

  return (
    <>
      {/* Ponto central: posição exata do ponteiro, sem atraso. */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[120] h-1.5 w-1.5 -ml-[3px] -mt-[3px] rounded-full bg-gold ring-1 ring-coal/70"
        style={{ x, y }}
        animate={{ opacity: visible && !labelled ? 1 : 0, scale: pressed ? 0.7 : 1 }}
        transition={{ duration: 0.15 }}
      />

      {/* Anel: segue com mola e muda de tamanho conforme o contexto. */}
      <motion.div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[120]" style={{ x: sx, y: sy }}>
        <motion.div
          className="flex items-center justify-center rounded-full border border-gold shadow-[0_0_0_1px_rgba(20,18,16,0.55)]"
          animate={{
            width: size,
            height: size,
            // Centraliza o anel no ponteiro (o transform é controlado pelo motion).
            x: -size / 2,
            y: -size / 2,
            opacity: visible ? 1 : 0,
            scale: pressed ? 0.82 : 1,
            backgroundColor: FILLS[mode],
          }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        >
          {LABELS[mode] && (
            <motion.span
              key={mode}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sand"
            >
              {LABELS[mode]}
            </motion.span>
          )}
        </motion.div>
      </motion.div>
    </>
  )
}
