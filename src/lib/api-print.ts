import { downloadFile, request, upload, uploadWithProgress } from './api'
import { filenameFromDisposition } from './download-name'

/**
 * G-code é texto e comprime ~6× — a API conta com isso (o teto de upload é do
 * envelope) e descomprime antes do hash e do parse. Só `.gcode`: o `.gcode.3mf`
 * já é zip. Sem `CompressionStream` (ou se falhar), vai cru, como antes.
 */
async function gzipGcode(file: File): Promise<Blob | null> {
  if (!/\.gcode$/i.test(file.name) || typeof CompressionStream === 'undefined') return null
  try {
    return await new Response(file.stream().pipeThrough(new CompressionStream('gzip'))).blob()
  } catch {
    return null
  }
}

/**
 * Fila de impressão 3D — a Kobra S1 que o grupo comprou em rateio.
 *
 * Os tipos aqui espelham o que `/api/print/*` devolve, igual api-polls.ts faz
 * com as enquetes.
 *
 * Duas coisas que a UI **não** faz, de propósito:
 *
 * 1. **Não recalcula a regra de justiça.** A posição na fila e o motivo dela
 *    (`reasonText`) vêm prontos do servidor. Se a tela recalculasse, existiriam
 *    duas fontes de verdade e elas divergiriam num domingo à noite — e a
 *    primeira coisa que alguém do grupo faria era abrir uma discussão sobre
 *    qual das duas está certa.
 * 2. **Não estima nada.** O tempo e as gramas saem do arquivo, lidos pelo
 *    servidor. O launcher é código do usuário; a estimativa é a moeda da cota.
 */

export type PrintJobStatus =
  | 'queued'
  | 'dispatching'
  | 'sent'
  | 'starting'
  | 'printing'
  | 'paused'
  | 'cancelling'
  | 'cancelled'
  | 'finished'
  | 'failed'

export type BlockedReason =
  | 'quota'
  | 'bed_dirty'
  | 'agent_offline'
  | 'printer_busy'
  | 'printer_error'
  | 'needs_approval'
  | 'autostart_off'
  | 'quiet_hours'
  | 'printer_disabled'
  /** O ACE não tem o filamento (tipo ou cor) que a peça pede. */
  | 'filament_mismatch'
  /** O rolo do slot é de um grupo do qual o dono da peça não faz parte. */
  | 'filament_private'
  /** Quem mandou agendou pra mais tarde. */
  | 'scheduled'
  /** Pela estimativa, a peça entraria no horário de silêncio. */
  | 'quiet_overrun'

/** Um filamento que a peça usa. `tool` 0 = slot 1 do ACE. */
export interface FilamentSlotUse {
  tool: number
  type: string | null
  colorHex: string | null
  grams: number | null
}

/**
 * O veredito de UMA ferramenta da peça contra o slot dela. Vem pronto do
 * servidor — a tela não compara cor nem material.
 *
 *   ok        bate (ou o arquivo não diz o que quer)
 *   unknown   ninguém sabe o que tem no slot: avisa, não trava
 *   empty     o ACE diz que o slot está vazio
 *   mismatch  material ou cor diferente
 *   elsewhere diferente aqui, mas o que a peça pede está em outro slot
 *   private   o rolo é de um grupo do qual o dono da peça não faz parte
 */
export type ToolStatus = 'ok' | 'mismatch' | 'empty' | 'unknown' | 'elsewhere' | 'private'

export interface ToolCheck {
  tool: number
  status: ToolStatus
  want: { type: string | null; colorHex: string | null }
  have: { type: string | null; colorHex: string | null; source: 'ace' | 'spool' | 'none' }
  /** `elsewhere`: slot (0-based) onde o filamento pedido está. */
  suggestedSlot: number | null
  /** `private`: de quem é o rolo. */
  group: { id: string; name: string } | null
}

export interface PrintOwner {
  id: string
  displayName: string
  username?: string
  avatar?: string | null
  profileColor?: string | null
}

export interface PrintQueueItem {
  id: string
  title: string
  note: string | null
  status: PrintJobStatus
  printerPhase: string | null
  owner: PrintOwner
  estimatedSeconds: number
  estimatedGrams: number | null
  layers: number | null
  position: number
  reason: string
  /** Frase pronta em português explicando a posição. Vem do servidor. */
  reasonText: string
  eligible: boolean
  blockedReason: BlockedReason | null
  blockedText: string | null
  etaStartAt: string | null
  etaFinishAt: string | null
  /** Não sai antes disto. Ausente em API velha; null = assim que der. */
  scheduledFor?: string | null
  queuedAt: string
  /** Miniatura que o fatiador embutiu no arquivo. */
  thumbUrl?: string | null
  filaments?: FilamentSlotUse[]
  /** Quem opera liberou mesmo com o filamento diferente. */
  filamentOverride?: boolean
  /** A peça contra a máquina, por ferramenta. Ausente em API velha. */
  filamentChecks?: ToolCheck[]
  /** Grupos que já liberaram a peça a usar os rolos deles. */
  releasedGroupIds?: string[]
  /**
   * Autorização do operador (peça longa ou que entraria no silêncio).
   * `status === 'pending'` = a peça espera alguém que opera decidir.
   * Ausente em API velha.
   */
  approval?: { status: string; longJob: boolean; night: boolean } | null
  /** Fixada no topo da fila por quem opera. Ausente em API velha. */
  pinned?: { by: string; at: string } | null  /**
   * Pela projeção, passa da cota semanal do dono quando a vez chegar: fica na
   * fila, mas trava na vez se ainda não couber. Ausente em API velha.
   */
  overQuota?: boolean
}

export interface PrintRunning {
  id: string
  title: string
  status: PrintJobStatus
  printerPhase: string | null
  owner: PrintOwner
  progress: number
  currLayer: number | null
  totalLayers: number | null
  remainSeconds: number | null
  estimatedSeconds: number
  startedAt: string | null
  /** Paramos de receber telemetria — a peça provavelmente continua. */
  telemetryStale: boolean
  thumbUrl?: string | null
  /**
   * Etapa da ENTREGA do arquivo (`downloading`/`uploading`), enquanto a peça
   * ainda está indo pro Pi. Não vem de `/print/state`: chega pelo socket
   * (`print:telemetry`) e só existe nesses minutos — depois some, porque
   * quem está trabalhando passa a ser a impressora.
   */
  stage?: string | null
  stagePercent?: number | null
}

export interface PrinterInfo {
  id: string
  name: string
  model: string
  state: string
  printerPhase: string | null
  bedClear: boolean
  bedDirtySince: string | null
  agentOnline: boolean
  agentLastSeenAt: string | null
  /** Luz da câmara. `null` = sem agente ou a máquina ainda não respondeu. */
  lightOn?: boolean | null
  autoStart: boolean
  lastErrorCode: number | null
  lastErrorMessage: string | null
  acceptedFilaments: string[]
  maxJobSeconds: number
  maxQueuedJobs: number
  defaultWindowSeconds: number
  /** Janela de silêncio (hora de SP, 0–23). null = sem janela. */
  quietStartHour?: number | null
  quietEndHour?: number | null
}

export interface PrintQuota {
  quotaSeconds: number
  usedSeconds: number
  /** Só impressão real (sem transferências). Ausente em API velha. */
  printedSeconds?: number
  reservedSeconds: number
  availableSeconds: number
  overSeconds: number
  liveJobs: number
  /** Horas recebidas / cedidas nesta semana (compra e doação). Ausente em API velha. */
  receivedSeconds?: number
  givenSeconds?: number
  /** Quando a semana zera (ISO). Ausente em API velha. */
  resetAt?: string
  /** Legado: API nova manda 7 / null / 0. */
  windowDays: number
  nextReleaseAt: string | null
  nextReleaseSeconds: number
}

export interface PrintState {
  me: { canQueue: boolean; canOperate: boolean; isAdmin: boolean; canLocal?: boolean }
  printer: PrinterInfo
  running: PrintRunning | null
  queue: PrintQueueItem[]
  globalBlock: BlockedReason | null
  globalBlockText: string | null
  quota: PrintQuota
  /** Ausente em API velha. */
  filament?: PrintFilament
}

export interface FilamentSpoolRow {
  id: string
  material: string
  colorName: string
  colorHex: string
  brand: string | null
  totalGrams: number
  remainingGrams: number
  /** 0-based; null = na prateleira. */
  slot: number | null
  status: 'active' | 'empty' | 'archived'
  low: boolean
  notes: string | null
  lastUsedAt: string | null
  /** Grupo dono do rolo. null/ausente = estoque geral. */
  groupId?: string | null
  /** Quem está olhando pode imprimir com este rolo. Ausente em API velha. */
  usable?: boolean
}

export interface FilamentGroupRow {
  id: string
  name: string
  notes: string | null
  /** Quem está olhando faz parte. */
  mine: boolean
  members: Array<{ id: string; displayName: string; avatar: string | null }>
}

/** Pedido de troca em aberto: "põe este rolo neste slot". */
export interface SwapRequestRow {
  id: string
  /** 0-based. */
  slot: number
  status: 'open' | 'done' | 'declined' | 'cancelled'
  note: string | null
  jobId: string | null
  requester: { id: string; displayName: string; avatar: string | null }
  mine: boolean
  spool: { id: string; material: string; colorName: string; colorHex: string; groupId: string | null } | null
  createdAt: string
}

export interface LoadedSlotRow {
  slot: number
  type: string | null
  colorHex: string | null
  empty: boolean
  /** De onde veio: a própria máquina (ACE) ou o rolo marcado aqui. */
  source: 'ace' | 'spool' | 'none'
  spoolId: string | null
  /** O ACE e o rolo marcado discordam: alguém trocou e não marcou. */
  stale?: boolean
  group?: { id: string; name: string } | null
}

export interface PrintFilament {
  aceReportedAt: string | null
  aceFresh: boolean
  aceLoadedSlot: number | null
  slots: LoadedSlotRow[]
  spools: FilamentSpoolRow[]
  /** Ausentes em API velha. */
  groups?: FilamentGroupRow[]
  swaps?: SwapRequestRow[]
}

export interface PrintStats {
  pieces: number
  seconds: number
  grams: number
}

export interface PrintGalleryItem {
  id: string
  title: string
  note: string | null
  owner: PrintOwner
  thumbUrl: string | null
  photoUrl: string | null
  timelapseUrl: string | null
  billedSeconds: number | null
  grams: number | null
  layers: number | null
  filaments: FilamentSlotUse[]
  finishedAt: string | null
  reprintable: boolean
  isReprint: boolean
  fromRequest: boolean
}

export interface MaintenanceTask {
  id: string
  key: string
  label: string
  detail: string | null
  intervalHours: number
  hoursSince: number
  ratio: number
  due: boolean
  lastDoneAt: string
  lastDoneById: string | null
  lastDoneByName: string | null
}

export type PrintRequestStatus = 'open' | 'accepted' | 'printing' | 'delivered' | 'cancelled'

export interface PrintRequestRow {
  id: string
  title: string
  detail: string | null
  link: string | null
  status: PrintRequestStatus
  offerCoins: number
  requester: { id: string; displayName: string }
  maker: { id: string; displayName: string } | null
  thumbUrl: string | null
  estimatedSeconds: number | null
  estimatedGrams: number | null
  hasFile: boolean
  jobId: string | null
  createdAt: string
  deliveredAt: string | null
}

/** O card `print` do chat: peça pronta ou encomenda. */
export type PrintCardMetadata =
  | {
      kind: 'job'
      jobId: string
      title: string
      ownerId: string
      ownerName: string
      status: PrintJobStatus
      thumbUrl: string | null
      photoUrl: string | null
      timelapseUrl: string | null
      billedSeconds: number | null
      grams: number | null
      layers: number | null
      finishedAt: string | null
      reprintable: boolean
      requestId: string | null
    }
  | {
      kind: 'request'
      requestId: string
      title: string
      detail: string | null
      link: string | null
      status: PrintRequestStatus
      offerCoins: number
      requesterId: string
      requesterName: string
      makerId: string | null
      makerName: string | null
      thumbUrl: string | null
      estimatedSeconds: number | null
      estimatedGrams: number | null
      hasFile: boolean
      jobId: string | null
    }

export interface PrintHistoryItem {
  id: string
  title: string
  status: PrintJobStatus
  owner: PrintOwner
  fileName: string
  estimatedSeconds: number
  billedSeconds: number | null
  refundedSeconds: number
  actualGrams: number | null
  estimatedGrams: number | null
  failureCause: string | null
  printerErrorCode: number | null
  startedAt: string | null
  finishedAt: string | null
  thumbUrl?: string | null
  photoUrl?: string | null
  timelapseUrl?: string | null
  reprintable?: boolean
}

export interface PrintUsageRow extends PrintQuota {
  user: PrintOwner
}

export interface PrintAccessRow {
  user: PrintOwner & { role: string }
  canQueue: boolean
  canOperate: boolean
  windowSeconds: number | null
  effectiveWindowSeconds: number
  maxQueuedJobs: number | null
  priority: number
  requiresApproval: boolean
  driftStrikes: number
  notes: string | null
  usedSeconds: number
  reservedSeconds: number
}

/**
 * O Raspberry Pi que faz a ponte com a máquina.
 *
 * `token` só existe na resposta de quem CRIA — o servidor guarda hash, e não
 * tem rota pra ver de novo. Perdeu, cria outro e revoga o velho.
 */
export interface PrintAgentRow {
  id: string
  label: string
  tokenPrefix: string
  lastSeenAt: string | null
  lastIp: string | null
  agentVersion: string | null
  revokedAt: string | null
  createdAt: string
}

export interface EnqueueResult {
  message: string
  job: PrintQueueItem | null
  deduped: boolean
  warnings: string[]
  quota: PrintQuota
  /** O filamento da peça contra a máquina, na hora do envio. */
  filament?: ToolCheck[]
}

// ---- mercado de horas ----

export interface MarketPerson {
  id: string
  displayName: string
  username: string
  avatar: string | null
  profileColor: string | null
}

export interface HourListing {
  id: string
  seller: MarketPerson
  /** Teto que o vendedor pôs. */
  secondsLeft: number
  /** Quanto dá pra comprar agora. */
  forSaleSeconds: number
  pricePerHour: number
  createdAt: string
}

export interface HourMarketView {
  listings: HourListing[]
  mine: HourListing | null
}

// ---- autorização do operador ----

export type ApprovalAction = 'approve' | 'schedule' | 'deny'

/** Previsão de começo e fim de uma peça, em ISO. */
export interface ApprovalEta {
  startAt: string
  finishAt: string
}

/**
 * Pedido de autorização pendente, como quem opera vê. As previsões vêm prontas
 * do servidor (mesma simulação da fila) — a tela não calcula horário.
 */
export interface PrintApproval {
  id: string
  job: { id: string; title: string; estimatedSeconds: number; thumbUrl: string | null }
  owner: MarketPerson
  ownerQuota: {
    quotaSeconds: number
    usedSeconds: number
    availableSeconds: number
    receivedSeconds: number
  }
  /** `longJob`: passa do limite de horas; `night`: terminaria no silêncio. */
  reasons: { longJob: boolean; night: boolean }
  /** Se aprovar agora. */
  etaNow: ApprovalEta | null
  /** Se programar pro fim do silêncio (`scheduleAt`). */
  etaScheduled: ApprovalEta | null
  createdAt: string
}

export const printApi = {
  state: (token: string | null) => request<PrintState>('/print/state', { token }),

  queue: (token: string | null) =>
    request<{ queue: PrintQueueItem[]; running: PrintRunning | null; globalBlock: BlockedReason | null }>(
      '/print/queue',
      { token }
    ),

  quota: (token: string | null) => request<PrintQuota>('/print/quota', { token }),

  market: (token: string | null) => request<HourMarketView>('/print/market', { token }),
  marketPeople: (token: string | null) =>
    request<{ people: MarketPerson[] }>('/print/market/people', { token }),
  upsertListing: (token: string | null, body: { seconds: number; pricePerHour: number }) =>
    request<{ message: string; listing: HourListing }>('/print/market/listing', {
      method: 'PUT',
      token,
      body: JSON.stringify(body)
    }),
  cancelListing: (token: string | null) =>
    request<{ message: string }>('/print/market/listing', { method: 'DELETE', token }),
  buyHours: (token: string | null, listingId: string, seconds: number) =>
    request<{ message: string; seconds: number; price: number; listing: HourListing | null }>(
      `/print/market/listings/${listingId}/buy`,
      { method: 'POST', token, body: JSON.stringify({ seconds }) }
    ),
  donateHours: (token: string | null, body: { toUserId: string; seconds: number }) =>
    request<{ message: string; seconds: number }>('/print/market/donate', {
      method: 'POST',
      token,
      body: JSON.stringify(body)
    }),

  /** Pendentes pra quem opera (403 pra quem não opera). `scheduleAt` = fim do silêncio. */
  approvals: (token: string | null) =>
    request<{ approvals: PrintApproval[]; scheduleAt: string | null }>('/print/approvals', { token }),
  /** 409 = já decidida por outra pessoa; 403 = peça sua. */
  decideApproval: (
    token: string | null,
    id: string,
    body: { action: ApprovalAction; note?: string; scheduledFor?: string }
  ) =>
    request<{ message: string; status: string; scheduledFor: string | null }>(
      `/print/approvals/${id}/decide`,
      { method: 'POST', token, body: JSON.stringify(body) }
    ),

  /** Ordem manual: estas peças ficam fixadas no topo, nesta ordem. */
  setQueueOrder: (token: string | null, jobIds: string[]) =>
    request<{ message: string }>('/print/queue/order', {
      method: 'PUT',
      token,
      body: JSON.stringify({ jobIds })
    }),
  unpinJob: (token: string | null, jobId: string) =>
    request<{ message: string }>(`/print/queue/order/${jobId}`, { method: 'DELETE', token }),
  unpinAll: (token: string | null) =>
    request<{ message: string }>('/print/queue/order', { method: 'DELETE', token }),

  usage: (token: string | null) => request<{ usage: PrintUsageRow[] }>('/print/usage', { token }),

  history: (token: string | null, mine = false) =>
    request<{ jobs: PrintHistoryItem[] }>(`/print/jobs${mine ? '?mine=1' : ''}`, { token }),

  /**
   * Sobe um arquivo já fatiado. O `title` é só o nome que aparece na fila; o
   * tempo e as gramas o servidor tira do próprio arquivo.
   */
  enqueue: async (
    token: string | null,
    file: File,
    options: {
      title?: string
      note?: string
      scheduledFor?: string | null
      /** 0–100 do ENVIO (o arquivo já comprimido). */
      onProgress?: (percent: number) => void
    } = {}
  ) => {
    const form = new FormData()
    const packed = await gzipGcode(file)
    if (packed) {
      form.append('file', packed, `${file.name}.gz`)
      form.append('gzipped', '1')
    } else {
      form.append('file', file)
    }
    if (options.title) form.append('title', options.title)
    if (options.note) form.append('note', options.note)
    if (options.scheduledFor) form.append('scheduledFor', options.scheduledFor)
    return uploadWithProgress<EnqueueResult>('/print/jobs', form, token, options.onProgress)
  },

  /** Muda o "começar a partir de" de uma peça na fila. `null` tira. */
  schedule: (token: string | null, jobId: string, scheduledFor: string | null) =>
    request<{ message: string }>(`/print/jobs/${jobId}/schedule`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ scheduledFor })
    }),

  cancel: (token: string | null, jobId: string, reason?: string) =>
    request<{ message: string; quota: PrintQuota }>(`/print/jobs/${jobId}`, {
      method: 'DELETE',
      token,
      body: JSON.stringify({ reason })
    }),

  bedClear: (token: string | null) =>
    request<{ message: string }>('/print/bed-clear', { method: 'POST', token, body: '{}' }),

  control: (token: string | null, action: 'pause' | 'resume' | 'stop') =>
    request<{ message: string }>('/print/control', {
      method: 'POST',
      token,
      body: JSON.stringify({ action })
    }),

  light: (token: string | null, on: boolean) =>
    request<{ message: string }>('/print/light', {
      method: 'POST',
      token,
      body: JSON.stringify({ on })
    }),

  /**
   * "Quero uma igual": o mesmo arquivo, na SUA cota. Com `forOwner`, o operador
   * local recoloca peça que falhou/saiu da fila no nome e na cota do dono.
   */
  reprint: (token: string | null, jobId: string, options: { forOwner?: boolean } = {}) =>
    request<{ message: string; jobId: string }>(`/print/jobs/${jobId}/reprint`, {
      method: 'POST',
      token,
      body: JSON.stringify(options.forOwner ? { forOwner: true } : {})
    }),

  /**
   * Baixa o G-code da peça (só operador local/admin — o servidor barra o
   * resto) pra conferir as configurações no fatiador. Abre o "salvar como".
   */
  downloadGcode: async (token: string | null, jobId: string, fallbackName: string): Promise<void> => {
    const { blob, disposition } = await downloadFile(`/print/jobs/${jobId}/file`, token)
    const url = URL.createObjectURL(blob)
    try {
      const a = document.createElement('a')
      a.href = url
      a.download = filenameFromDisposition(disposition, fallbackName)
      document.body.appendChild(a)
      a.click()
      a.remove()
    } finally {
      // Dá tempo do navegador começar a gravar antes de soltar o blob.
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    }
  },

  /** "Tanto faz a cor": libera a peça travada por filamento diferente. */
  filamentOk: (token: string | null, jobId: string) =>
    request<{ message: string }>(`/print/jobs/${jobId}/filament-ok`, { method: 'POST', token, body: '{}' }),

  gallery: (token: string | null, options: { before?: string | null; userId?: string } = {}) => {
    const params = new URLSearchParams()
    if (options.before) params.set('before', options.before)
    if (options.userId) params.set('userId', options.userId)
    const query = params.toString()
    return request<{ items: PrintGalleryItem[]; nextBefore: string | null }>(
      `/print/gallery${query ? `?${query}` : ''}`,
      { token }
    )
  },

  /** Peças prontas, horas e filamento de alguém (topo do mural no perfil). */
  stats: (token: string | null, userId: string) =>
    request<{ stats: PrintStats }>(`/print/stats/${encodeURIComponent(userId)}`, { token }),

  filament: (token: string | null) => request<PrintFilament>('/print/filament', { token }),

  createSpool: (
    token: string | null,
    spool: {
      material: string
      colorName: string
      colorHex: string
      brand?: string
      totalGrams?: number
      remainingGrams?: number
      slot?: number | null
      groupId?: string | null
    }
  ) =>
    request<{ message: string; filament: PrintFilament }>('/print/filament/spools', {
      method: 'POST',
      token,
      body: JSON.stringify(spool)
    }),

  updateSpool: (
    token: string | null,
    spoolId: string,
    patch: Partial<{
      material: string
      colorName: string
      colorHex: string
      brand: string | null
      totalGrams: number
      remainingGrams: number
      slot: number | null
      status: 'active' | 'empty' | 'archived'
      notes: string | null
      groupId: string | null
    }>
  ) =>
    request<{ message: string; filament: PrintFilament }>(`/print/filament/spools/${spoolId}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(patch)
    }),

  // ---- grupos de filamento (quem opera) ----
  createGroup: (token: string | null, input: { name: string; notes?: string; memberIds?: string[] }) =>
    request<{ message: string; groupId: string; filament: PrintFilament }>('/print/filament/groups', {
      method: 'POST',
      token,
      body: JSON.stringify(input)
    }),

  updateGroup: (
    token: string | null,
    groupId: string,
    patch: Partial<{ name: string; notes: string | null; archived: true }>
  ) =>
    request<{ message: string; filament: PrintFilament }>(`/print/filament/groups/${groupId}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(patch)
    }),

  addGroupMember: (token: string | null, groupId: string, userId: string) =>
    request<{ message: string; filament: PrintFilament }>(`/print/filament/groups/${groupId}/members`, {
      method: 'POST',
      token,
      body: JSON.stringify({ userId })
    }),

  removeGroupMember: (token: string | null, groupId: string, userId: string) =>
    request<{ message: string; filament: PrintFilament }>(
      `/print/filament/groups/${groupId}/members/${userId}`,
      { method: 'DELETE', token }
    ),

  // ---- pedido de troca ----
  createSwap: (
    token: string | null,
    input: { spoolId: string; slot: number; jobId?: string | null; note?: string }
  ) =>
    request<{ message: string; filament: PrintFilament }>('/print/filament/swaps', {
      method: 'POST',
      token,
      body: JSON.stringify(input)
    }),

  /** "Troquei": o rolo fica marcado no slot. Só quem opera. */
  swapDone: (token: string | null, swapId: string) =>
    request<{ message: string; filament: PrintFilament }>(`/print/filament/swaps/${swapId}/done`, {
      method: 'POST',
      token,
      body: '{}'
    }),

  swapDecline: (token: string | null, swapId: string, reason: string) =>
    request<{ message: string; filament: PrintFilament }>(`/print/filament/swaps/${swapId}/decline`, {
      method: 'POST',
      token,
      body: JSON.stringify({ reason })
    }),

  swapCancel: (token: string | null, swapId: string) =>
    request<{ message: string; filament: PrintFilament }>(`/print/filament/swaps/${swapId}/cancel`, {
      method: 'POST',
      token,
      body: '{}'
    }),

  /**
   * Libera a peça a usar o rolo de um grupo. Cada grupo libera a sua parte;
   * quem opera libera tudo. `waiting` são os grupos que ainda faltam.
   */
  groupOk: (token: string | null, jobId: string) =>
    request<{ message: string; released?: string[]; waiting?: string[] }>(`/print/jobs/${jobId}/group-ok`, { method: 'POST', token, body: '{}' }),

  maintenance: (token: string | null) =>
    request<{ odometerHours: number; tasks: MaintenanceTask[] }>('/print/maintenance', { token }),

  maintenanceDone: (token: string | null, taskId: string) =>
    request<{ message: string }>(`/print/maintenance/${taskId}/done`, { method: 'POST', token, body: '{}' }),

  setMaintenanceInterval: (token: string | null, taskId: string, intervalHours: number) =>
    request<{ message: string }>(`/print/maintenance/${taskId}`, {
      method: 'PUT',
      token,
      body: JSON.stringify({ intervalHours })
    }),

  requests: (token: string | null, scope: 'active' | 'mine' | 'done' = 'active') =>
    request<{ requests: PrintRequestRow[] }>(`/print/requests?scope=${scope}`, { token }),

  /** Encomenda nova. Arquivo, link e descrição são todos opcionais — um basta. */
  createRequest: (
    token: string | null,
    input: { title: string; detail?: string; link?: string; offerCoins?: number; file?: File | null }
  ) => {
    const form = new FormData()
    form.append('title', input.title)
    if (input.detail) form.append('detail', input.detail)
    if (input.link) form.append('link', input.link)
    form.append('offerCoins', String(input.offerCoins ?? 0))
    if (input.file) form.append('file', input.file)
    return upload<{ message: string; request: PrintRequestRow }>('/print/requests', form, token)
  },

  acceptRequest: (token: string | null, requestId: string) =>
    request<{ message: string; request: PrintRequestRow }>(`/print/requests/${requestId}/accept`, {
      method: 'POST',
      token,
      body: '{}'
    }),

  /** Quem aceitou manda pra fila — com o arquivo anexado ou um novo. */
  requestJob: (token: string | null, requestId: string, file?: File | null) => {
    const form = new FormData()
    if (file) form.append('file', file)
    return upload<{ message: string; jobId: string }>(`/print/requests/${requestId}/job`, form, token)
  },

  cancelRequest: (token: string | null, requestId: string) =>
    request<{ message: string }>(`/print/requests/${requestId}/cancel`, { method: 'POST', token, body: '{}' }),

  abandonRequest: (token: string | null, requestId: string) =>
    request<{ message: string }>(`/print/requests/${requestId}/abandon`, { method: 'POST', token, body: '{}' }),

  // ---- admin ----
  listAccess: (token: string | null) =>
    request<{
      members: PrintAccessRow[]
      printer: { defaultWindowSeconds: number; host: string | null; hasApiKey: boolean }
    }>('/print/admin/access', { token }),

  setAccess: (
    token: string | null,
    userId: string,
    patch: Partial<{
      canQueue: boolean
      canOperate: boolean
      windowSeconds: number | null
      maxQueuedJobs: number | null
      priority: number
      requiresApproval: boolean
      notes: string
    }>
  ) =>
    request<{ message: string }>(`/print/admin/access/${userId}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(patch)
    }),

  grantHours: (token: string | null, userId: string, seconds: number, reason: string) =>
    request<{ message: string; quota: PrintQuota }>(`/print/admin/access/${userId}/grant`, {
      method: 'POST',
      token,
      body: JSON.stringify({ seconds, reason })
    }),

  setPrinter: (
    token: string | null,
    patch: Partial<{
      name: string
      host: string
      printerApiKey: string
      autoStart: boolean
      acceptedFilaments: string
      state: 'idle' | 'disabled'
      defaultWindowSeconds: number
      maxJobSeconds: number
      maxQueuedJobs: number
      quietStartHour: number | null
      quietEndHour: number | null
      notes: string
    }>
  ) =>
    request<{ message: string }>('/print/admin/printer', {
      method: 'PUT',
      token,
      body: JSON.stringify(patch)
    }),

  refund: (token: string | null, jobId: string, reason: string, seconds?: number) =>
    request<{ message: string }>(`/print/admin/jobs/${jobId}/refund`, {
      method: 'POST',
      token,
      body: JSON.stringify({ reason, seconds })
    }),

  forceIdle: (token: string | null) =>
    request<{ message: string; releasedJobId: string | null }>('/print/admin/force-idle', {
      method: 'POST',
      token,
      body: '{}'
    }),

  listAgents: (token: string | null) =>
    request<{ connected: boolean; agents: PrintAgentRow[] }>('/print/admin/agents', { token }),

  createAgent: (token: string | null, label: string) =>
    request<{ message: string; agent: PrintAgentRow; token: string }>('/print/admin/agents', {
      method: 'POST',
      token,
      body: JSON.stringify({ label })
    }),

  revokeAgent: (token: string | null, agentId: string) =>
    request<{ message: string }>(`/print/admin/agents/${agentId}`, { method: 'DELETE', token }),

  storage: (token: string | null) =>
    request<{ files: number; bytes: number; budgetBytes: number; retentionDays: number }>(
      '/print/admin/storage',
      { token }
    )
}

/** "4h37", "25 min", "1h" — mesmo formato que o servidor usa nas mensagens. */
export function formatSeconds(seconds: number | null | undefined): string {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const minutes = Math.round(total / 60)
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}
