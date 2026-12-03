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
 * Cursor reativo (apenas ponteiro fino): um anel que segue o mouse com
 * mola, cresce sobre links e botões e exibe rótulos ("Ver", "Arraste")
 * sobre elementos com `data-cursor`. O cursor nativo permanece visível.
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
  const modeRef = useRef<Mode>('idle')
  const visibleRef = useRef(false)

  useEffect(() => {
    if (!enabled) return

    const onMove = (event: PointerEvent) => {
      x.set(event.clientX)
      y.set(event.clientY)

      if (!visibleRef.current) {
        visibleRef.current = true
        setVisible(true)
      }

      const target = event.target instanceof Element ? event.target.closest('a, button, [data-cursor]') : null
      const custom = target?.getAttribute('data-cursor')
      const next: Mode = !target ? 'idle' : custom === 'drag' ? 'drag' : custom ? 'view' : 'link'

      if (next !== modeRef.current) {
        modeRef.current = next
        setMode(next)
      }
    }

    const onLeave = () => {
      if (!visibleRef.current) return
      visibleRef.current = false
      setVisible(false)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  }, [enabled, x, y])

  if (!enabled) return null

  return (
    <motion.div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[90]" style={{ x: sx, y: sy }}>
      <motion.div
        className="flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-gold/80"
        animate={{ width: SIZES[mode], height: SIZES[mode], opacity: visible ? 1 : 0, backgroundColor: FILLS[mode] }}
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
  )
}
