import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'
import { cn } from '../../lib/utils'

interface Ember {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  life: number
  max: number
  phase: number
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)

/**
 * Brasas sutis que sobem pelo hero (canvas 2D, poucos particles).
 * Pausa automaticamente quando o hero sai da tela ou a aba fica oculta,
 * e não é renderizado para quem prefere movimento reduzido.
 */
export function EmberCanvas({ className, count = 34 }: { className?: string; count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current
    if (reduce || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const small = window.matchMedia('(max-width: 767px)').matches
    const total = small ? Math.round(count * 0.45) : count

    let width = 0
    let height = 0
    let visible = true
    let raf = 0

    // Sprite pré-renderizado: gradiente radial quente (evita criar gradientes por frame).
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 48
    const sctx = sprite.getContext('2d')
    if (sctx) {
      const gradient = sctx.createRadialGradient(24, 24, 0, 24, 24, 24)
      gradient.addColorStop(0, 'rgba(255, 222, 170, 1)')
      gradient.addColorStop(0.3, 'rgba(236, 160, 82, 0.6)')
      gradient.addColorStop(1, 'rgba(196, 154, 90, 0)')
      sctx.fillStyle = gradient
      sctx.fillRect(0, 0, 48, 48)
    }

    const spawn = (ember: Ember, initial = false): Ember => {
      ember.x = rand(0, width)
      ember.y = initial ? rand(0, height) : height + rand(0, 40)
      ember.vx = rand(-6, 6)
      ember.vy = rand(14, 42)
      ember.size = rand(1.2, 3.4)
      ember.alpha = rand(0.25, 0.8)
      ember.life = initial ? rand(0, 6) : 0
      ember.max = rand(6, 13)
      ember.phase = rand(0, Math.PI * 2)
      return ember
    }

    const embers: Ember[] = Array.from({ length: total }, () => spawn({} as Ember, true))

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)

    const intersection = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    intersection.observe(canvas)

    let last = performance.now()
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!visible || document.hidden) return

      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'lighter'

      for (const ember of embers) {
        ember.life += dt
        if (ember.life > ember.max) spawn(ember)
        ember.x += (ember.vx + Math.sin(ember.life * 0.9 + ember.phase) * 9) * dt
        ember.y -= ember.vy * dt
        const progress = ember.life / ember.max
        ctx.globalAlpha = ember.alpha * Math.sin(Math.PI * progress)
        ctx.drawImage(sprite, ember.x - ember.size, ember.y - ember.size, ember.size * 2, ember.size * 2)
      }
      ctx.globalAlpha = 1
    }

    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      intersection.disconnect()
    }
  }, [reduce, count])

  if (reduce) return null

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  )
}
