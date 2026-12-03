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
  springSnappy: { type: 'spring', stiffness: 320, damping: 26, mass: 0.6 } satisfies Transition,
}

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 36 },
  visible: { opacity: 1, y: 0, transition: T.base },
}

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 1.1, ease: EASE.cubic } },
}

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.82 },
  visible: { opacity: 1, scale: 1, transition: T.spring },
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

/** Letra que gira em 3D e sobe por trás de uma máscara. `custom` = índice. */
export const letter: Variants = {
  hidden: { y: '115%', rotateX: -80, opacity: 0 },
  visible: (index: number) => ({
    y: '0%',
    rotateX: 0,
    opacity: 1,
    transition: { duration: 1.15, ease: EASE.expo, delay: 0.15 + index * 0.045 },
  }),
}

/** Selo/etiqueta que entra com um leve overshoot. */
export const chip: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.86 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.75, ease: EASE.expo } },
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
