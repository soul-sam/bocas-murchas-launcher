/**
 * RETROSPECTIVA DE FIM DE ANO — a temporada e as frases.
 *
 * Duas coisas que a tela precisa e que não dependem de React:
 *
 * 1. QUANDO o botão do cabeçalho existe. Dezembro inteiro, no relógio de quem
 *    está olhando; na virada ele some sozinho, sem release. A retrospectiva
 *    continua abrindo por /retrospectiva e pelo recap — o que some é o convite.
 * 2. Como um número vira frase: "quinta às 22h", "um livro de 40 páginas",
 *    "6 dias inteiros, sem dormir". Número cru é planilha; a frase é o que faz
 *    a sala rir.
 *
 * Sem import de alias (`@/…`): roda direto no `node --test`.
 */

// ---------------------------------------------------------------------------
// Temporada
// ---------------------------------------------------------------------------

/** O botão do cabeçalho mora em dezembro e some à meia-noite do dia 31. */
export function isRetroSeason(now: Date = new Date()): boolean {
  return now.getMonth() === 11
}

/** Chave do "já abriu a deste ano" (tira a bolinha de novidade do botão). */
export function retroSeenKey(year: number): string {
  return `bocas:retro-vista:${year}`
}

// ---------------------------------------------------------------------------
// Números em frase
// ---------------------------------------------------------------------------

const NUMBER = new Intl.NumberFormat('pt-BR')

export function formatNumber(value: number): string {
  return NUMBER.format(Math.round(value))
}

/** "3h10" / "25 min" — a mesma régua de lib/api-retro (copiada: sem alias aqui). */
function minutesLabel(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  if (total < 60) return `${total} min`
  const h = Math.floor(total / 60)
  const m = total % 60
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}

/** Uma página de livro tem umas 250 palavras. */
export function bookPages(words: number): number {
  if (!words || words <= 0) return 0
  return Math.max(1, Math.round(words / 250))
}

/** Minutos de call em algo que dá pra imaginar. Pouco tempo não ganha frase. */
export function callEquivalence(minutes: number): string | null {
  if (minutes >= 2 * 1440) return `${formatNumber(Math.floor(minutes / 1440))} dias inteiros, sem dormir`
  if (minutes >= 240) return `${formatNumber(Math.floor(minutes / 120))} filmes de duas horas`
  return null
}

// ---------------------------------------------------------------------------
// Ritmo (168 casas: weekday * 24 + hora)
// ---------------------------------------------------------------------------

export const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
export const WEEKDAYS_SHORT = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
export const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro'
]

export function peakSlot(
  rhythm: number[] | undefined
): { weekday: number; hour: number; value: number } | null {
  if (!rhythm || rhythm.length !== 168) return null
  let best = -1
  let value = 0
  rhythm.forEach((v, i) => {
    if (v > value) {
      value = v
      best = i
    }
  })
  if (best < 0) return null
  return { weekday: Math.floor(best / 24), hour: best % 24, value }
}

export function slotLabel(slot: { weekday: number; hour: number }): string {
  const day = WEEKDAYS[slot.weekday] ?? ''
  if (slot.hour === 0) return `${day} à meia-noite`
  if (slot.hour === 1) return `${day} à 1h`
  return `${day} às ${slot.hour}h`
}

export function weekdayTotals(rhythm: number[] | undefined): number[] {
  const out = [0, 0, 0, 0, 0, 0, 0]
  if (!rhythm || rhythm.length !== 168) return out
  rhythm.forEach((v, i) => {
    out[Math.floor(i / 24)] += v
  })
  return out
}

export function bestMonth(
  months: number[] | undefined
): { month: number; name: string; value: number } | null {
  if (!months || months.length !== 12) return null
  let month = -1
  let value = 0
  months.forEach((v, i) => {
    if (v > value) {
      value = v
      month = i
    }
  })
  return month < 0 ? null : { month, name: MONTHS[month], value }
}

/** Degrau do mapa de calor: 0 vazio, 4 a casa mais cheia. */
export function heatLevel(value: number, max: number): number {
  if (!max || max <= 0 || value <= 0) return 0
  return Math.max(1, Math.min(4, Math.ceil((value / max) * 4)))
}

/** "28 de maio" a partir de "2026-05-28". */
function dayLabel(key: string): string {
  const [, m, d] = key.split('-').map(Number)
  if (!m || !d) return key
  return `${d} de ${MONTHS[m - 1]}`
}

// ---------------------------------------------------------------------------
// Arquétipos (a chave vem do servidor: lib/wrapped-insights.ts)
// ---------------------------------------------------------------------------

export interface PersonaCopy {
  emoji: string
  title: string
  line: string
}

const PERSONAS: Record<string, PersonaCopy> = {
  coruja: { emoji: '🦉', title: 'A Coruja', line: 'O grupo dorme, você digita.' },
  'morador-da-call': { emoji: '🎧', title: 'Morador da Call', line: 'Pagava aluguel na sala de voz.' },
  tagarela: { emoji: '🗣️', title: 'O Tagarela', line: 'Se tinha silêncio no chat, não era culpa sua.' },
  dj: { emoji: '🔊', title: 'O DJ do Caos', line: 'O soundboard tem seu nome gravado.' },
  viciado: { emoji: '🎮', title: 'O Viciado', line: 'Uma partida só. Várias vezes.' },
  apostador: { emoji: '🎰', title: 'O Apostador', line: 'Viu uma partida, viu uma aposta.' },
  mecenas: { emoji: '💸', title: 'O Mecenas', line: 'Distribuiu murcho como se fosse de graça.' },
  reagidor: { emoji: '❤️', title: 'O Reagidor', line: 'Nenhuma mensagem ficou sem resposta — nem que fosse um emoji.' },
  risada: { emoji: '😂', title: 'A Risada Oficial', line: 'Responsável por metade dos kkkk do grupo.' },
  cineasta: { emoji: '🎬', title: 'O Cineasta', line: 'Se aconteceu na call, você clipou.' },
  presenca: { emoji: '🌱', title: 'A Presença', line: 'Apareceu quando deu — e contou.' }
}

export function personaCopy(key: string | undefined): PersonaCopy {
  return (key && PERSONAS[key]) || PERSONAS.presenca
}

// ---------------------------------------------------------------------------
// Prêmios da noite (a chave vem do servidor: buildAwards)
// ---------------------------------------------------------------------------

export interface AwardCopy {
  emoji: string
  title: string
  /** O número que deu o prêmio, em frase. */
  value: (value: number, detail?: string) => string
  /** Linha pequena embaixo, quando o prêmio tem detalhe. */
  detail?: (detail: string) => string | null
}

const plural = (n: number, one: string, many: string): string =>
  `${formatNumber(n)} ${n === 1 ? one : many}`

const AWARDS: Record<string, AwardCopy> = {
  tagarela: { emoji: '🗣️', title: 'Tagarela do ano', value: (v) => plural(v, 'mensagem', 'mensagens') },
  morador: { emoji: '🏠', title: 'Morador da call', value: (v) => `${minutesLabel(v)} de call` },
  maratonista: {
    emoji: '🏃',
    title: 'Maratonista',
    value: (v) => `${minutesLabel(v)} sem sair da call`,
    detail: (iso) => {
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return null
      return `começou em ${date.getDate()} de ${MONTHS[date.getMonth()]}`
    }
  },
  coruja: { emoji: '🦉', title: 'Coruja do ano', value: (v) => `${plural(v, 'mensagem', 'mensagens')} de madrugada` },
  risada: { emoji: '😂', title: 'Risada oficial', value: (v) => `${plural(v, 'risada', 'risadas')} por escrito` },
  kkk: { emoji: '🤣', title: 'O maior kkkk do ano', value: (v) => 'k'.repeat(Math.min(Math.max(0, v), 60)) },
  dj: {
    emoji: '🔊',
    title: 'DJ do caos',
    value: (v) => `${plural(v, 'som tocado', 'sons tocados')}`,
    detail: (sound) => `o hit: ${sound}`
  },
  reagidor: { emoji: '❤️', title: 'Fã de todo mundo', value: (v) => plural(v, 'reação dada', 'reações dadas') },
  idolo: { emoji: '⭐', title: 'O mais reagido', value: (v) => plural(v, 'reação recebida', 'reações recebidas') },
  cineasta: { emoji: '🎬', title: 'Cineasta', value: (v) => plural(v, 'clipe salvo', 'clipes salvos') },
  sumido: {
    emoji: '👻',
    title: 'Sumido do ano',
    value: (v) => `${plural(v, 'dia', 'dias')} sem dar as caras`,
    detail: (range) => {
      const [from, to] = range.split('|')
      return from && to ? `de ${dayLabel(from)} a ${dayLabel(to)}` : null
    }
  },
  mecenas: { emoji: '💸', title: 'Mecenas', value: (v) => `${formatNumber(v)} murchos de gorjeta` },
  apostador: { emoji: '🎰', title: 'Apostador compulsivo', value: (v) => plural(v, 'aposta', 'apostas') },
  poker: { emoji: '🃏', title: 'Tubarão do pôquer', value: (v) => `+${formatNumber(v)} murchos na mesa` }
}

export function awardCopy(key: string): AwardCopy {
  return AWARDS[key] ?? { emoji: '🏆', title: 'Prêmio especial', value: (v) => formatNumber(v) }
}
