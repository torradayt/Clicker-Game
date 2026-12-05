import { useSyncExternalStore } from 'react'

/**
 * Visibilidade da barra de ações do mobile, guardada fora do React.
 *
 * Ela muda durante a rolagem (ao sair do hero e ao chegar ao rodapé). Se
 * ficasse em um estado do `App`, cada mudança re-renderizaria a página
 * inteira — centenas de componentes, bem no meio da rolagem. Aqui só os
 * dois componentes que usam o valor são atualizados.
 */

let visible = false
const listeners = new Set<() => void>()

/** Atualiza o valor; só avisa os assinantes quando ele de fato muda. */
export function setActionsVisible(next: boolean): void {
  if (visible === next) return
  visible = next
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const getSnapshot = (): boolean => visible
const getServerSnapshot = (): boolean => false

/** Lê a visibilidade atual e se inscreve nas mudanças. */
export function useActionsVisible(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
