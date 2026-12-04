import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  animate,
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from 'framer-motion'
import { contact, phoneUrl, site } from '../../content/site'
import { useFocusTrap, useScrollLock } from '../../lib/hooks'
import { EASE } from '../../lib/motion'
import { playSfx } from '../../lib/sound'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { FlameEmblem } from '../ui/FlameEmblem'
import { Check, CheckCheck, Close, Phone, Send } from '../ui/Icons'

const sim = site.booking.sim

/** Tempo de cada resposta simulada (ms). */
const BOT_DELAY = 650
/** Pausa para leitura antes de a borracha começar (ms). */
const AUTO_ERASE_MS = 9000
/** Duração das quatro passadas da borracha (s). */
const ERASE_SECONDS = 3.6
const PASS_SECONDS = ERASE_SECONDS / 4
/** A faixa apagada passa de 0 a 104% para cobrir também os cantos. */
const FULL = 104
const ERASER_WIDTH = 96
const ERASER_HEIGHT = 56

type Step = 'people' | 'day' | 'time' | 'name' | 'reply' | 'erasing' | 'done'
type ChoiceKey = 'people' | 'day' | 'time' | 'name'

interface Message {
  id: number
  from: 'bot' | 'user'
  text: string
  time: string
}

const SUMMARY: { key: ChoiceKey; label: string; step: Step }[] = [
  { key: 'people', label: 'Pessoas', step: 'people' },
  { key: 'day', label: 'Dia', step: 'day' },
  { key: 'time', label: 'Horário', step: 'time' },
  { key: 'name', label: 'Nome', step: 'name' },
]

const clock = (): string => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date())

/** Migalhas da borracha: posição e instante em que a borracha passa por ela. */
const CRUMBS = Array.from({ length: 48 }, (_, index) => {
  const pass = index % 4
  const along = (index * 0.6180339887) % 1
  const forward = pass % 2 === 0
  return {
    key: index,
    top: (pass + 0.2 + ((index * 0.37) % 1) * 0.6) * 25,
    left: (forward ? along : 1 - along) * 100,
    width: 3 + ((index * 7) % 5),
    height: 2 + ((index * 5) % 3),
    delay: (pass + along) * PASS_SECONDS + 0.04,
    drift: ((index % 5) - 2) * 7,
  }
})

const MASK_REPEAT = 'no-repeat'
/** Navegadores atuais usam `mask-composite`; os antigos, o prefixo com palavras-chave. */
const STANDARD_COMPOSITE =
  typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('mask-composite', 'subtract')
const CONTENT_SIZE = '100% 100%, 100% 25%, 100% 25%, 100% 25%, 100% 25%'
const CONTENT_POSITION = '0 0, 0 0, 0 25%, 0 50%, 0 75%'
const SMUDGE_SIZE = '100% 25%, 100% 25%, 100% 25%, 100% 25%'
const SMUDGE_POSITION = '0 0, 0 25%, 0 50%, 0 75%'

interface BookingProps {
  open: boolean
  onClose: () => void
}

/**
 * Simulação de reserva: uma conversa estilo WhatsApp, em várias etapas,
 * que avisa que o recurso está em desenvolvimento e é apagada por uma
 * borracha. Nada é enviado — é uma demonstração interativa.
 */
export function Booking({ open, onClose }: BookingProps) {
  return (
    <AnimatePresence>
      {open && <BookingDialog onClose={onClose} />}
    </AnimatePresence>
  )
}

function BookingDialog({ onClose }: { onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const [run, setRun] = useState(0)

  useScrollLock(true)
  useFocusTrap(panel, true)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-coal/80 backdrop-blur-sm" />

      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex h-[94svh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-sand/10 bg-coal-soft shadow-2xl sm:h-[min(88svh,46rem)] sm:rounded-3xl"
        initial={{ y: 48, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0 }}
        transition={{ duration: 0.6, ease: EASE.expo }}
      >
        <header className="flex items-center gap-3 border-b border-sand/10 bg-coal-raised px-4 py-3 sm:px-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-coal">
            <FlameEmblem className="h-7 w-7" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="truncate font-display text-sm font-medium text-white">
              {site.brand.name} <span className="text-sand/55">· simulação</span>
            </h2>
            <p className="flex items-center gap-1.5 text-[11px] text-sand/70">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-open" />
              {sim.status}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={sim.closeLabel}
            className="flex h-10 w-10 items-center justify-center rounded-full text-sand/70 transition-colors duration-300 hover:bg-coal hover:text-gold"
          >
            <Close className="h-5 w-5" />
          </button>
        </header>

        <p className="flex items-center gap-2 border-b border-gold/20 bg-gold/10 px-4 py-2 text-[11px] font-medium text-gold sm:px-6">
          <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
          {sim.disclaimer}
        </p>

        <Simulation key={run} onClose={onClose} onRestart={() => setRun((current) => current + 1)} />
      </motion.div>
    </motion.div>
  )
}

interface SimulationProps {
  onClose: () => void
  onRestart: () => void
}

function Simulation({ onClose, onRestart }: SimulationProps) {
  const chat = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const doneAction = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  const nextId = useRef(0)
  const passRef = useRef(-1)
  const reduce = useReducedMotion()
  const reduceRef = useRef(reduce)
  const [step, setStep] = useState<Step>('people')
  const [messages, setMessages] = useState<Message[]>([])
  const [typing, setTyping] = useState(true)
  const [choice, setChoice] = useState<Record<ChoiceKey, string>>({ people: '', day: '', time: '', name: '' })
  const [name, setName] = useState('')

  useEffect(() => {
    reduceRef.current = reduce
  }, [reduce])

  // ── Borracha: quatro passadas, alternando o sentido ──
  const progress = useMotionValue(0)
  const e0 = useMotionValue(0)
  const e1 = useMotionValue(0)
  const e2 = useMotionValue(0)
  const e3 = useMotionValue(0)
  const eraserX = useMotionValue(-400)
  const eraserY = useMotionValue(-400)
  const eraserRotate = useMotionValue(-12)
  const eraserScale = useMotionValue(1)

  useMotionValueEvent(progress, 'change', (value) => {
    const pass = Math.min(3, Math.floor(value))
    const along = Math.min(1, value - pass)
    const forward = pass % 2 === 0
    const percent = along * FULL
    const bands = [e0, e1, e2, e3]
    for (let index = 0; index < bands.length; index += 1) {
      bands[index].set(index < pass ? FULL : index === pass ? percent : 0)
    }

    const width = sheet.current?.clientWidth ?? 0
    const height = sheet.current?.clientHeight ?? 0
    const band = height / 4
    eraserX.set((forward ? along : 1 - along) * width - ERASER_WIDTH / 2)
    eraserY.set((pass + 0.5) * band - ERASER_HEIGHT / 2)
    eraserRotate.set(forward ? -12 : 12)
    eraserScale.set(Math.max(0.8, band / 110))

    // Acompanha a borracha: cada passada começa com a sua faixa visível.
    if (pass !== passRef.current) {
      passRef.current = pass
      const scroller = chat.current
      if (scroller) {
        const top = Math.min(Math.max((pass + 0.5) * band - scroller.clientHeight / 2, 0), scroller.scrollHeight - scroller.clientHeight)
        scroller.scrollTo({ top, behavior: pass === 0 ? 'auto' : 'smooth' })
      }
    }
  })

  const contentMask = useMotionTemplate`linear-gradient(#000, #000), linear-gradient(100deg, #000 calc(${e0}% - 2%), transparent calc(${e0}% + 2%)), linear-gradient(260deg, #000 calc(${e1}% - 2%), transparent calc(${e1}% + 2%)), linear-gradient(100deg, #000 calc(${e2}% - 2%), transparent calc(${e2}% + 2%)), linear-gradient(260deg, #000 calc(${e3}% - 2%), transparent calc(${e3}% + 2%))`
  const smudgeMask = useMotionTemplate`linear-gradient(100deg, transparent calc(${e0}% - 2%), #000 calc(${e0}% + 2%)), linear-gradient(260deg, transparent calc(${e1}% - 2%), #000 calc(${e1}% + 2%)), linear-gradient(100deg, transparent calc(${e2}% - 2%), #000 calc(${e2}% + 2%)), linear-gradient(260deg, transparent calc(${e3}% - 2%), #000 calc(${e3}% + 2%))`

  const contentMaskStyle = {
    maskImage: contentMask,
    WebkitMaskImage: contentMask,
    maskSize: CONTENT_SIZE,
    WebkitMaskSize: CONTENT_SIZE,
    maskPosition: CONTENT_POSITION,
    WebkitMaskPosition: CONTENT_POSITION,
    maskRepeat: MASK_REPEAT,
    WebkitMaskRepeat: MASK_REPEAT,
    ...(STANDARD_COMPOSITE
      ? { maskComposite: 'subtract, add, add, add, add' }
      : { WebkitMaskComposite: 'source-out, source-over, source-over, source-over, source-over' }),
  }
  const smudgeMaskStyle = {
    maskImage: smudgeMask,
    WebkitMaskImage: smudgeMask,
    maskSize: SMUDGE_SIZE,
    WebkitMaskSize: SMUDGE_SIZE,
    maskPosition: SMUDGE_POSITION,
    WebkitMaskPosition: SMUDGE_POSITION,
    maskRepeat: MASK_REPEAT,
    WebkitMaskRepeat: MASK_REPEAT,
    ...(STANDARD_COMPOSITE
      ? { maskComposite: 'add, add, add, add' }
      : { WebkitMaskComposite: 'source-over, source-over, source-over, source-over' }),
  }

  const push = useCallback((from: Message['from'], text: string) => {
    nextId.current += 1
    const id = nextId.current
    setMessages((current) => [...current, { id, from, text, time: clock() }])
  }, [])

  /** Resposta do restaurante: "digitando…" e, em seguida, a mensagem. */
  const ask = useCallback(
    (text: string, next: Step) => {
      setTyping(true)
      const id = window.setTimeout(
        () => {
          setTyping(false)
          push('bot', text)
          setStep(next)
          playSfx('next')
        },
        reduceRef.current ? 250 : BOT_DELAY,
      )
      timers.current.push(id)
    },
    [push],
  )

  // Boas-vindas ao abrir.
  useEffect(() => {
    const id = window.setTimeout(
      () => {
        setTyping(false)
        push('bot', sim.greeting)
        playSfx('next')
      },
      reduceRef.current ? 250 : BOT_DELAY,
    )
    return () => window.clearTimeout(id)
  }, [push])

  useEffect(
    () => () => {
      for (const id of timers.current) window.clearTimeout(id)
    },
    [],
  )

  // Mantém a conversa rolada até a última mensagem.
  useEffect(() => {
    const scroller = chat.current
    if (!scroller) return
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: reduceRef.current ? 'auto' : 'smooth' })
  }, [messages, typing])

  const startErasing = useCallback((fromUser: boolean) => {
    if (fromUser) playSfx('erase')
    passRef.current = -1
    setStep(reduceRef.current ? 'done' : 'erasing')
  }, [])

  // Após o aviso, a simulação se apaga sozinha.
  useEffect(() => {
    if (step !== 'reply') return
    const id = window.setTimeout(() => startErasing(false), AUTO_ERASE_MS)
    return () => window.clearTimeout(id)
  }, [startErasing, step])

  useEffect(() => {
    if (step !== 'erasing') return
    const controls = animate(progress, 4, {
      duration: ERASE_SECONDS,
      ease: 'linear',
      onComplete: () => setStep('done'),
    })
    return () => controls.stop()
  }, [progress, step])

  // Ao terminar, o foco vai para a ação principal.
  useEffect(() => {
    if (step !== 'done') return
    doneAction.current?.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true })
  }, [step])

  const choose = (key: ChoiceKey, value: string, question: string, next: Step) => {
    push('user', value)
    setChoice((current) => ({ ...current, [key]: value }))
    ask(question, next)
  }

  const submitName = (event: FormEvent) => {
    event.preventDefault()
    const value = name.trim()
    if (!value) return
    setName('')
    push('user', value)
    setChoice((current) => ({ ...current, name: value }))
    setTyping(true)
    const id = window.setTimeout(
      () => {
        setTyping(false)
        push('bot', sim.reply)
        push('bot', sim.fallback)
        setStep('reply')
        playSfx('next')
      },
      reduceRef.current ? 250 : 950,
    )
    timers.current.push(id)
  }

  const answered = SUMMARY.filter((item) => choice[item.key] !== '').length
  const finished = step === 'erasing' || step === 'done'

  const options =
    step === 'people'
      ? sim.people
      : step === 'day'
        ? sim.days
        : step === 'time'
          ? sim.times
          : null

  return (
    <div className="grid min-h-0 flex-1 grid-rows-[auto_1fr] lg:grid-cols-12 lg:grid-rows-1">
      {/* Resumo: preenchido ao vivo, a cada escolha. */}
      <aside
        aria-label="Resumo da simulação"
        className="border-b border-sand/10 px-4 py-3 sm:px-6 lg:order-2 lg:col-span-4 lg:border-b-0 lg:border-l lg:py-6"
      >
        <p className="eyebrow text-gold">Resumo</p>
        <ol className="mt-3 grid grid-cols-4 gap-2 lg:mt-6 lg:grid-cols-1 lg:gap-3">
          {SUMMARY.map((item) => {
            const value = choice[item.key]
            const current = item.step === step
            return (
              <li
                key={item.key}
                className={cn(
                  'rounded-xl border px-2.5 py-2 transition-colors duration-500 lg:px-4 lg:py-3',
                  value ? 'border-gold/40 bg-gold/5' : current ? 'border-sand/30' : 'border-sand/10',
                )}
              >
                <span className="flex items-center justify-between gap-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-sand/60">
                  {item.label}
                  {value && <Check className="h-3 w-3 text-gold" />}
                </span>
                <span className="mt-1 block truncate text-xs text-white lg:text-sm">{value || '—'}</span>
              </li>
            )
          })}
        </ol>
        <p className="mt-6 hidden text-xs leading-relaxed text-sand/60 lg:block">
          {answered} de {SUMMARY.length} etapas · {site.booking.note}
        </p>
      </aside>

      {/* Conversa */}
      <div className="flex min-h-0 flex-col lg:order-1 lg:col-span-8">
        <div
          ref={chat}
          role="log"
          aria-live="polite"
          aria-label="Conversa simulada"
          style={{
            backgroundImage: 'radial-gradient(rgba(241, 231, 214, 0.07) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
          className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6"
        >
          {step === 'done' ? (
            <div className="flex h-full flex-col items-center justify-center py-6 text-center">
              <motion.span
                key="done-check"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, ease: EASE.expo }}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/40 text-gold"
              >
                <Check className="h-5 w-5" />
              </motion.span>
              <motion.div
                key="done-text"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: EASE.expo, delay: 0.1 }}
              >
                <h3 className="mt-5 font-display text-xl font-medium text-white">Simulação encerrada</h3>
                <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-sand/80">{sim.reply}</p>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-sand/80">{sim.fallback}</p>
                <div ref={doneAction} className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <Button href={phoneUrl()} size="md" icon={<Phone className="h-4 w-4" />} ariaLabel={`Ligar para ${contact.phone}`}>
                    {contact.phone}
                  </Button>
                  <Button variant="outline" size="md" onClick={onRestart}>
                    Repetir
                  </Button>
                  <Button variant="ghost" size="md" onClick={onClose} ariaLabel={sim.closeLabel}>
                    Fechar
                  </Button>
                </div>
              </motion.div>
            </div>
          ) : (
            <div ref={sheet} className="relative min-h-full">
              {/* Mensagens: apagadas pelas máscaras conforme a borracha passa. */}
              <motion.div key="content" style={contentMaskStyle} className="flex min-h-full flex-col justify-end gap-3">
                {messages.map((message) => (
                  <Bubble key={message.id} message={message} />
                ))}
                {typing && <Typing />}
              </motion.div>

              {/* Rastro da borracha: a área apagada fica levemente marcada. */}
              <motion.div
                key="smudge"
                aria-hidden="true"
                style={smudgeMaskStyle}
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(241,231,214,0.1)_1px,transparent_1px)] [background-size:6px_6px]"
              />

              {step === 'erasing' && (
                <>
                  {CRUMBS.map((crumb) => (
                    <motion.span
                      key={crumb.key}
                      aria-hidden="true"
                      className="pointer-events-none absolute rounded-[2px] bg-[#cfc8ba]"
                      style={{ top: `${crumb.top}%`, left: `${crumb.left}%`, width: crumb.width, height: crumb.height }}
                      initial={{ opacity: 0, x: 0, y: 0, rotate: 0 }}
                      animate={{ opacity: [0, 0.9, 0], x: crumb.drift, y: 38, rotate: 220 }}
                      transition={{ duration: 1, delay: crumb.delay, ease: EASE.soft }}
                    />
                  ))}
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
                    style={{ x: eraserX, y: eraserY, rotate: eraserRotate, scale: eraserScale }}
                  >
                    <div className="relative h-14 w-24 -translate-x-1/2 -translate-y-1/2 rounded-xl bg-gradient-to-br from-[#f6c3bf] via-[#eba19d] to-[#d9807d] shadow-[0_14px_30px_rgba(0,0,0,0.5)]">
                      <span className="absolute inset-y-0 right-0 w-1/3 rounded-r-xl bg-gradient-to-br from-[#5b6f96] to-[#3d4c6e]" />
                      <span className="absolute left-2 top-1.5 h-1 w-12 rounded-full bg-white/35" />
                    </div>
                  </motion.div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Controles de cada etapa */}
        {!finished && (
          <div className="border-t border-sand/10 bg-coal px-4 py-3 sm:px-6">
            {options && !typing && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Opções">
                {options.map((option, index) => (
                  <button
                    key={option}
                    type="button"
                    autoFocus={index === 0}
                    onClick={() => {
                      if (step === 'people') choose('people', option, sim.dayQuestion, 'day')
                      else if (step === 'day') choose('day', option, sim.timeQuestion, 'time')
                      else choose('time', option, sim.nameQuestion, 'name')
                    }}
                    className="rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-xs font-medium text-gold transition-colors duration-300 hover:bg-gold hover:text-coal"
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}

            {step === 'name' && !typing && (
              <form onSubmit={submitName} className="flex items-center gap-2">
                <label htmlFor="booking-name" className="sr-only">
                  {sim.nameQuestion}
                </label>
                <input
                  id="booking-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={sim.namePlaceholder}
                  autoComplete="given-name"
                  autoFocus
                  maxLength={40}
                  className="h-11 min-w-0 flex-1 rounded-full border border-sand/15 bg-coal-soft px-4 text-sm text-white placeholder:text-sand/40 focus:border-gold focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={name.trim() === ''}
                  aria-label={sim.sendLabel}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold text-coal transition-opacity duration-300 disabled:opacity-30"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            )}

            {step === 'reply' && (
              <div className="relative flex items-center justify-between gap-3 overflow-hidden">
                <span className="text-xs text-sand/70">A simulação será apagada em instantes…</span>
                <button
                  type="button"
                  autoFocus
                  onClick={() => startErasing(true)}
                  className="shrink-0 rounded-full border border-sand/20 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-sand transition-colors duration-300 hover:border-gold hover:text-gold"
                >
                  Apagar agora
                </button>
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-px origin-left bg-gold"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: AUTO_ERASE_MS / 1000, ease: 'linear' }}
                />
              </div>
            )}

            {typing && <p className="h-11 text-xs leading-[2.75rem] text-sand/45">{sim.typing}</p>}
          </div>
        )}
      </div>
    </div>
  )
}

function Bubble({ message }: { message: Message }) {
  const mine = message.from === 'user'
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: EASE.expo }}
      className={cn('flex', mine ? 'justify-end' : 'justify-start')}
    >
      <div
        className={cn(
          'max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm',
          mine ? 'rounded-br-sm bg-[#1f5a3d] text-sand' : 'rounded-bl-sm bg-coal-raised text-sand',
        )}
      >
        <p>{message.text}</p>
        <span className="mt-1 flex items-center justify-end gap-1 text-[10px] text-sand/55">
          {message.time}
          {mine && <CheckCheck className="h-3 w-3 text-[#7fd3a6]" />}
        </span>
      </div>
    </motion.div>
  )
}

function Typing() {
  return (
    <div className="flex justify-start">
      <span role="status" className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-coal-raised px-4 py-3.5">
        {[0, 1, 2].map((index) => (
          <motion.span
            key={index}
            className="h-1.5 w-1.5 rounded-full bg-sand/60"
            animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: index * 0.15, ease: 'easeInOut' }}
          />
        ))}
        <span className="sr-only">{sim.typing}</span>
      </span>
    </div>
  )
}
