import * as React from 'react'
import type { WrappedLive } from './api-retro'

/**
 * RETROSPECTIVA AO VIVO — o estado compartilhado entre o palco e o botão.
 *
 * O palco (components/social/retro/LiveRetro.tsx) escuta o socket; o botão do
 * cabeçalho do chat precisa saber se tem apresentação no ar pra virar "AO
 * VIVO". Um store de módulo resolve sem mais um provider na pilha do App: é
 * um valor só, e quem escreve é sempre o mesmo componente.
 *
 * "Saí da apresentação" é por lançamento (`id`): quem fechou volta a ver o
 * convite no cabeçalho, e um lançamento novo abre pra todo mundo de novo.
 */

interface Snapshot {
  live: WrappedLive
  /** Quem fechou a apresentação corrente (por id do lançamento). */
  dismissed: boolean
}

let snapshot: Snapshot = { live: { active: false }, dismissed: false }
let dismissedId: string | null = null
const listeners = new Set<() => void>()

function publish(live: WrappedLive): void {
  snapshot = { live, dismissed: live.active && dismissedId === live.id }
  for (const fn of listeners) fn()
}

export function setLive(next: WrappedLive): void {
  const current = snapshot.live
  // Só ignora atualização velha do MESMO lançamento (slide anterior chegando
  // depois do próximo não acontece pelo socket, mas o GET de reconexão pode
  // cruzar com o evento).
  if (next.active && current.active && next.id === current.id && next.index === current.index) return
  publish(next)
}

export function dismissLive(): void {
  if (snapshot.live.active) dismissedId = snapshot.live.id
  publish(snapshot.live)
}

export function rejoinLive(): void {
  dismissedId = null
  publish(snapshot.live)
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useRetroLive(): Snapshot {
  return React.useSyncExternalStore(subscribe, () => snapshot)
}
