import type { Transition, Variants } from 'framer-motion'

/** Curvas de aceleração — movimento natural, sem overshoot artificial. */
export const EASE = {
  /** Saída exponencial: arranque rápido e desaceleração longa (revelações). */
  expo: [0.16, 1, 0.3, 1] as [number, number, number, number],
  /** Entrada/saída quart: transições de máscara e cortinas. */
  quart: [0.76, 0, 0.24, 1] as [number, number, number, number],
  cubic: [0.22, 1, 0.36, 1] as [number, number, number, number],
  soft: [0.45, 0, 0.15, 1] as [number, number, number, number],
}

export const T = {
  base: { duration: 0.9, ease: EASE.expo } satisfies Transition,
  slow: { duration: 1.4, ease: EASE.expo } satisfies Transition,
  mask: { duration: 1.3, ease: EASE.quart } satisfies Transition,
  quick: { duration: 0.4, ease: EASE.cubic } satisfies Transition,
  spring: { type: 'spring', stiffness: 150, damping: 22, mass: 0.9 } satisfies Transition,
  springSoft: { type: 'spring', stiffness: 70, damping: 18, mass: 1 } satisfies Transition,
}

/** Configuração padrão de entrada na viewport (uma única vez). */
export const VIEWPORT = { once: true, amount: 0.2 } as const
export const VIEWPORT_EARLY = { once: true, amount: 0.05 } as const

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 36 },
  visible: { opacity: 1, y: 0, transition: T.base },
}

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 1.1, ease: EASE.cubic } },
}

/** Palavra que sobe por trás de uma máscara (transformação acelerada por GPU). */
export const word: Variants = {
  hidden: { y: '130%', rotate: 2.5 },
  visible: { y: '0%', rotate: 0, transition: { duration: 1.15, ease: EASE.expo } },
}

export const line: Variants = {
  hidden: { y: '112%' },
  visible: { y: '0%', transition: { duration: 1.15, ease: EASE.expo } },
}

export const drawLine: Variants = {
  hidden: { scaleX: 0 },
  visible: { scaleX: 1, transition: { duration: 1.3, ease: EASE.expo } },
}

export const stagger = (staggerChildren = 0.08, delayChildren = 0): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren, delayChildren } },
})

/** Máscara de revelação por direção (clip-path). */
export const MASK_FROM = {
  up: 'inset(100% 0% 0% 0%)',
  down: 'inset(0% 0% 100% 0%)',
  left: 'inset(0% 100% 0% 0%)',
  right: 'inset(0% 0% 0% 100%)',
} as const

export const MASK_TO = 'inset(0% 0% 0% 0%)'
