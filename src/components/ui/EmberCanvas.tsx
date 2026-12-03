import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'
import { cn } from '../../lib/utils'

interface Ember {
  x: number
  y: number
  vx: number
  vy: number
  /** Velocidade extra (empurrão do cursor), decai com o tempo. */
  ex: number
  ey: number
  size: number
  alpha: number
  life: number
  max: number
  phase: number
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)
const REACH = 170

/**
 * Brasas que sobem pelo hero (canvas 2D) e reagem ao cursor: são
 * empurradas e novas faíscas nascem onde o ponteiro passa.
 * Pausa quando o hero sai da tela ou a aba fica oculta e não é
 * renderizado para quem prefere movimento reduzido.
 */
export function EmberCanvas({ className, count = 38 }: { className?: string; count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current
    if (reduce || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const small = window.matchMedia('(max-width: 767px)').matches
    const total = small ? Math.round(count * 0.5) : count
    const maxSparks = small ? 10 : 26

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
      gradient.addColorStop(0, 'rgba(255, 226, 176, 1)')
      gradient.addColorStop(0.3, 'rgba(240, 150, 70, 0.65)')
      gradient.addColorStop(1, 'rgba(196, 154, 90, 0)')
      sctx.fillStyle = gradient
      sctx.fillRect(0, 0, 48, 48)
    }

    const spawn = (ember: Ember, initial = false): Ember => {
      ember.x = rand(0, width)
      ember.y = initial ? rand(0, height) : height + rand(0, 40)
      ember.vx = rand(-6, 6)
      ember.vy = rand(14, 42)
      ember.ex = 0
      ember.ey = 0
      ember.size = rand(1.2, 3.4)
      ember.alpha = rand(0.25, 0.8)
      ember.life = initial ? rand(0, 6) : 0
      ember.max = rand(6, 13)
      ember.phase = rand(0, Math.PI * 2)
      return ember
    }

    const embers: Ember[] = Array.from({ length: total }, () => spawn({} as Ember, true))
    const sparks: Ember[] = []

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

    // Ponteiro: posição relativa ao canvas e velocidade para lançar faíscas.
    const pointer = { x: -9999, y: -9999 }

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      const speed = Math.hypot(x - pointer.x, y - pointer.y)
      pointer.x = x
      pointer.y = y

      if (!visible || speed < 10 || sparks.length >= maxSparks) return

      sparks.push({
        x: x + rand(-8, 8),
        y: y + rand(-8, 8),
        vx: rand(-30, 30),
        vy: rand(10, 70),
        ex: 0,
        ey: 0,
        size: rand(1.4, 3.6),
        alpha: rand(0.6, 1),
        life: 0,
        max: rand(1.1, 2.4),
        phase: rand(0, Math.PI * 2),
      })
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const advance = (ember: Ember, dt: number) => {
      const dx = ember.x - pointer.x
      const dy = ember.y - pointer.y
      const distance = Math.hypot(dx, dy)
      if (distance < REACH && distance > 0.01) {
        const push = (1 - distance / REACH) * 420 * dt
        ember.ex += (dx / distance) * push
        ember.ey += (dy / distance) * push
      }
      ember.ex *= 0.94
      ember.ey *= 0.94
      ember.x += (ember.vx + ember.ex + Math.sin(ember.life * 0.9 + ember.phase) * 9) * dt
      ember.y += (-ember.vy + ember.ey) * dt
    }

    const draw = (ember: Ember) => {
      ctx.globalAlpha = ember.alpha * Math.sin(Math.PI * (ember.life / ember.max))
      ctx.drawImage(sprite, ember.x - ember.size, ember.y - ember.size, ember.size * 2, ember.size * 2)
    }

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
        advance(ember, dt)
        draw(ember)
      }

      for (let index = sparks.length - 1; index >= 0; index--) {
        const spark = sparks[index]
        spark.life += dt
        if (spark.life > spark.max) {
          sparks.splice(index, 1)
          continue
        }
        advance(spark, dt)
        draw(spark)
      }

      ctx.globalAlpha = 1
    }

    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      intersection.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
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
