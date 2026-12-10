/**
 * ARRASTAR A FILA DA IMPRESSORA — a conta, sem DOM.
 *
 * O arrasto em si mora em PrintPage (QueueCard) e usa eventos de ponteiro
 * escutados no `window`, o mesmo padrão de ui/alca.tsx e ui/arrastavel.tsx.
 * Aqui fica só o que dá pra testar: quando um aperto vira arrasto e qual
 * topo fixado sai de "soltei a peça X em cima da peça Y".
 */

/** Quanto o ponteiro anda (px) antes de o aperto virar arrasto. */
export const DRAG_THRESHOLD = 4

/** O aperto já andou o bastante pra ser arrasto (e não um clique tremido)? */
export function passedThreshold(dx: number, dy: number, threshold = DRAG_THRESHOLD): boolean {
  return Math.hypot(dx, dy) >= threshold
}

/**
 * Soltou `draggedId` em cima de `targetId`: a arrastada ocupa a posição do
 * alvo e TUDO do topo até ela vira o topo fixado (o servidor substitui o
 * topo por essa lista; o resto segue a ordem automática).
 *
 * `null` = nada a mandar (soltou em cima dela mesma, ou alguma das duas
 * saiu da fila no meio do arrasto).
 */
export function dropOrder(ids: readonly string[], draggedId: string, targetId: string): string[] | null {
  if (draggedId === targetId) return null
  const from = ids.indexOf(draggedId)
  const to = ids.indexOf(targetId)
  if (from < 0 || to < 0) return null
  const next = ids.filter((id) => id !== draggedId)
  next.splice(to, 0, draggedId)
  return next.slice(0, to + 1)
}
