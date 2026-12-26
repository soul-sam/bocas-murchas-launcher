import { request } from './api'

/**
 * RETROSPECTIVAS — o dia, a lembrança e o ano.
 *
 * Três coisas com o mesmo espírito: contar de volta pro grupo o que ele já
 * fez. Ficam juntas porque são lidas pelas mesmas telas e porque nenhuma
 * delas escreve nada — são todas leitura de coisa que já aconteceu.
 *
 * As rotas moram em /api/gamification (é lá que o recap de domingo já vivia);
 * o arquivo é separado só pra não engordar api-gamification.ts.
 */

// ============================================
// O DIA
// ============================================

export interface DayHighlight {
  key: string
  emoji: string
  title: string
  userId: string
  displayName: string
  label: string
}

export interface DayTotals {
  messages: number
  voiceMinutes: number
  games: number
  wins: number
  soundPlays: number
  clips: number
  tips: number
  tipTotal: number
}

export interface DayRecap {
  dayKey: string
  totals: DayTotals
  highlights: DayHighlight[]
  people: Array<{ id: string; displayName: string; avatar: string | null }>
  bestGame: {
    userId: string
    displayName: string
    champion: string | null
    kills: number
    deaths: number
    assists: number
    result: string | null
  } | null
}

// ============================================
// NAQUELE DIA
// ============================================

export interface MemoryMessage {
  id: string
  content: string
  type: string
  imageUrl: string | null
  gifUrl: string | null
  stickerUrl: string | null
  reactions: number
  authorId: string
  displayName: string
  avatar: string | null
  channelId: string | null
  channelName: string | null
  createdAt: string
}

export interface Memory {
  label: string
  months: number
  dayKey: string
  messages: number
  voiceMinutes: number
  games: number
  /** Peças da impressora que ficaram prontas naquele dia. Ausente em card antigo. */
  prints?: number
  top: MemoryMessage[]
  people: Array<{ id: string; displayName: string; avatar: string | null }>
}

/** O card de lembrança no chat carrega a Memory inteira no metadata. */
export interface MemoryCardMetadata extends Memory {
  kind: 'memory'
}

// ============================================
// RETROSPECTIVA MURCHA
// ============================================

export interface WrappedPerson {
  id: string
  displayName: string
  avatar: string | null
}

export interface WrappedGame {
  champion: string | null
  kills: number
  deaths: number
  assists: number
  result: string | null
  at: string
}

export interface WrappedMessage {
  id: string
  content: string
  type: string
  imageUrl: string | null
  gifUrl: string | null
  stickerUrl: string | null
  reactions: number
  authorId: string
  displayName: string
  channelName: string | null
  at: string
}

export interface WrappedClip {
  id: string
  title: string
  url: string
  durationMs: number
  authorId: string
  displayName: string
  reactions: number
  at: string
}

export interface UserWrapped {
  kind: 'user'
  year: number
  user: WrappedPerson

  messages: number
  voiceMinutes: number
  peakHour: number | null
  nightMessages: number
  busiestDay: { dayKey: string; messages: number; voiceMinutes: number } | null
  activeDays: number

  games: number
  wins: number
  bestGame: WrappedGame | null
  favoriteChampion: { name: string; games: number } | null

  soundPlays: number
  favoriteSound: { id: string; name: string; emoji: string; plays: number } | null

  coinsEarned: number
  coinsSpent: number
  biggestWagerWin: number
  biggestWagerLoss: number
  tipsGiven: number
  tipsReceived: number

  xp: number
  level: number
  bestStreak: number
  badgesEarned: number

  clips: number
  clipsIn: number
  topClip: WrappedClip | null

  /** Impressora 3D. Opcional: retrospectiva gravada antes disso não tem. */
  prints?: number
  printSeconds?: number
  printGrams?: number
  biggestPrint?: { title: string; seconds: number } | null

  topDuo: (WrappedPerson & { minutes: number }) | null
  topMessage: WrappedMessage | null

  rank: number
  of: number

  // --- v2: as heurísticas de fim de ano. Opcionais: linha antiga não tem. ---
  v?: number
  words?: number
  wordOfYear?: { word: string; count: number } | null
  topWords?: Array<{ word: string; count: number }>
  laughs?: number
  longestLaugh?: number
  topEmoji?: { emoji: string; count: number } | null
  /** 168 casas: `weekday * 24 + hora`, no relógio de São Paulo. */
  rhythm?: number[]
  months?: number[]
  streak?: WrappedDayRun | null
  gap?: WrappedDayRun | null
  marathon?: { minutes: number; startedAt: string } | null
  firstMessage?: { content: string; at: string; channelName: string | null } | null
  reactionsGiven?: number
  reactionsReceived?: number
  favoriteReaction?: { emoji: string; count: number } | null
  topFan?: (WrappedPerson & { count: number }) | null
  persona?: WrappedPersona
  table?: {
    pokerHands: number
    pokerNet: number
    boardGames: number
    boardWins: number
    /** Opcionais: só vêm quando o quiz e o hall de citações existem no servidor. */
    quizWins?: number
    quizCorrect?: number
    quotes?: number
  }
}

export interface WrappedDayRun {
  days: number
  from: string
  to: string
}

export interface WrappedPersona {
  key: string
  /** Quantas vezes a média do grupo. */
  ratio: number
  also: string | null
}

export interface WrappedAward {
  key: string
  person: WrappedPerson
  value: number
  detail?: string
}

export interface GroupWrapped {
  kind: 'grupo'
  year: number
  messages: number
  voiceMinutes: number
  games: number
  wins: number
  soundPlays: number
  clips: number
  tipTotal: number
  prints?: number
  printSeconds?: number
  printGrams?: number
  members: Array<WrappedPerson & { xp: number; messages: number; voiceMinutes: number }>
  busiestDay: { dayKey: string; messages: number; voiceMinutes: number } | null
  topMessage: WrappedMessage | null
  topClip: WrappedClip | null
  topPair: { a: WrappedPerson; b: WrappedPerson; minutes: number } | null

  // --- v2 ---
  v?: number
  words?: number
  topWords?: Array<{ word: string; count: number }>
  laughs?: number
  topEmoji?: { emoji: string; count: number } | null
  rhythm?: number[]
  months?: number[]
  reactions?: number
  busiestChannel?: { name: string; messages: number } | null
  firstMessage?: (WrappedMessage & { avatar: string | null }) | null
  awards?: WrappedAward[]
  personas?: Array<WrappedPerson & { persona: WrappedPersona }>
}

// ============================================
// AO VIVO
// ============================================

/** Estado da apresentação ao vivo (ver api lib/wrapped-live.ts). */
export type WrappedLive =
  | { active: false }
  | {
      active: true
      id: string
      year: number
      index: number
      by: { id: string; displayName: string }
      startedAt: string
    }

export type Wrapped = UserWrapped | GroupWrapped

// ============================================
// CHAMADAS
// ============================================

export const retro = {
  /**
   * O dia. Sem `day`, é hoje.
   *
   * `posted` diz se o card das 23h já saiu. Quando false, o que voltou é o
   * placar parcial calculado na hora — a tela mostra "até agora" em vez de
   * "fechou assim".
   */
  async day(token: string, day?: string): Promise<{ day: DayRecap; posted: boolean }> {
    const query = day ? `?day=${encodeURIComponent(day)}` : ''
    return request<{ day: DayRecap; posted: boolean }>(`/gamification/day${query}`, { token })
  },

  async onThisDay(token: string): Promise<Memory | null> {
    const res = await request<{ memory: Memory | null }>('/gamification/onthisday', { token })
    return res?.memory ?? null
  },

  /**
   * A retrospectiva do ano. `scope: 'grupo'` traz a do grupo inteiro.
   *
   * A PRIMEIRA chamada de cada ano recalcula tudo no servidor e pode levar
   * alguns segundos — quem chama precisa mostrar carregando de verdade, não
   * um spinner de meio segundo.
   */
  async wrapped(token: string, year: number, scope?: 'grupo'): Promise<Wrapped | null> {
    const query = scope ? `?scope=${scope}` : ''
    const res = await request<{ wrapped: Wrapped }>(`/gamification/wrapped/${year}${query}`, {
      token
    })
    return res?.wrapped ?? null
  },

  async live(token: string): Promise<WrappedLive> {
    const res = await request<{ live: WrappedLive }>('/gamification/wrapped-live', { token })
    return res?.live ?? { active: false }
  },

  /**
   * Lança pro grupo (só admin). O servidor recalcula o ano antes de avisar
   * todo mundo — leva uns segundos, e o botão precisa dizer isso.
   */
  async startLive(token: string, year: number): Promise<WrappedLive> {
    const res = await request<{ live: WrappedLive }>('/gamification/wrapped-live', {
      token,
      method: 'POST',
      body: JSON.stringify({ year })
    })
    return res.live
  },

  async liveSlide(token: string, index: number): Promise<WrappedLive> {
    const res = await request<{ live: WrappedLive }>('/gamification/wrapped-live/slide', {
      token,
      method: 'POST',
      body: JSON.stringify({ index })
    })
    return res.live
  },

  async stopLive(token: string): Promise<void> {
    await request('/gamification/wrapped-live', { token, method: 'DELETE' })
  }
}

// ============================================
// FORMATAÇÃO
// ============================================

/** "3h10" / "25 min" — mesma régua do servidor. */
export function formatMinutes(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  if (total < 60) return `${total} min`
  const h = Math.floor(total / 60)
  const m = total % 60
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}

/** "8 de setembro" a partir de "2026-09-08". Sem ano: o card já diz qual é. */
export function formatDayKey(key: string): string {
  const [year, month, day] = key.split('-').map(Number)
  if (!year || !month || !day) return key
  const date = new Date(Date.UTC(year, month - 1, day, 12))
  return date.toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC'
  })
}

/**
 * "de madrugada", "de manhã"… a partir da hora de pico.
 *
 * O número cru ("sua hora foi 2") não diz nada; a faixa do dia é a forma como
 * as pessoas de fato se descrevem.
 */
export function hourLabel(hour: number | null): string | null {
  if (hour === null) return null
  if (hour < 6) return 'de madrugada'
  if (hour < 12) return 'de manhã'
  if (hour < 18) return 'à tarde'
  if (hour < 22) return 'à noite'
  return 'antes de dormir'
}
