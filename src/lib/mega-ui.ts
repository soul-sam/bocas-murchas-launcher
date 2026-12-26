/**
 * BOLÃO DA MEGA — contas e textos da tela (puro, testado em mega-ui.test.ts).
 *
 * A regra que vale é a da API (lib/mega/regras.ts lá). O preço aqui é uma
 * cópia só pra tela mostrar "esse jogo custa R$ 42" ENQUANTO a pessoa marca as
 * dezenas, sem ir ao servidor a cada clique.
 */

export const PRECO_SIMPLES = 600
export const MIN_DEZENAS = 6
export const MAX_DEZENAS = 20
export const TETO_ONLINE_DIA = 50_000
export const MINIMO_CARRINHO = 3_000

/**
 * Mega da Virada 2026 (pesquisado em 26/12/2026): concurso especial 3100,
 * sorteio em 01/01/2027 às 11h de Brasília, prêmio estimado de R$ 1 bilhão.
 * Apostas até 22h de 31/12; o bolão fecha às 18h pra dar tempo de comprar.
 */
export const VIRADA_2026 = {
  nome: 'Bolão dos Murchas · Mega da Virada',
  concurso: 3100,
  sorteioEm: '2027-01-01T14:00:00.000Z',
  fechaEm: '2026-12-31T21:00:00.000Z',
  limiteApostas: '2026-12-31T22:00:00-03:00',
  valorCota: 3_000,
  premioReais: 1_000_000_000
} as const

export function combinacoes(n: number, k = 6): number {
  if (!Number.isInteger(n) || n < k || k < 0) return 0
  let r = 1
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i
  return Math.round(r)
}

export function precoDoJogo(qtd: number): number {
  return combinacoes(qtd) * PRECO_SIMPLES
}

/** 3000 -> "R$ 30,00"; sem centavos quando é redondo e `curto`. */
export function reais(centavos: number, curto = false): string {
  const v = centavos / 100
  const inteiro = Number.isInteger(v)
  return v.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: curto && inteiro ? 0 : 2,
    maximumFractionDigits: curto && inteiro ? 0 : 2
  })
}

/** 1_000_000_000 (reais) -> "R$ 1 bi"; 333_333_333 -> "R$ 333,3 mi". */
export function reaisGrande(valorReais: number): string {
  const abs = Math.abs(valorReais)
  const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  if (abs >= 1e9) return `R$ ${fmt(valorReais / 1e9)} bi`
  if (abs >= 1e6) return `R$ ${fmt(valorReais / 1e6)} mi`
  if (abs >= 1e3) return `R$ ${fmt(valorReais / 1e3)} mil`
  return reais(Math.round(valorReais * 100), true)
}

export function dezena(n: number): string {
  return String(n).padStart(2, '0')
}

export function linhaDoJogo(dezenas: number[]): string {
  return dezenas.map(dezena).join(' ')
}

/** Liga/desliga uma dezena na marcação, respeitando o máximo do volante. */
export function alternar(marcadas: number[], n: number): number[] {
  if (marcadas.includes(n)) return marcadas.filter((x) => x !== n)
  if (marcadas.length >= MAX_DEZENAS || n < 1 || n > 60 || !Number.isInteger(n)) return marcadas
  return [...marcadas, n].sort((a, b) => a - b)
}

/** Lê "4, 10 23-35 41/58" (o que a pessoa colar) e devolve as dezenas válidas, sem repetir. */
export function lerDezenas(texto: string): number[] {
  const vistos = new Set<number>()
  for (const parte of texto.match(/\d+/g) ?? []) {
    const n = Number(parte)
    if (n >= 1 && n <= 60) vistos.add(n)
  }
  return [...vistos].sort((a, b) => a - b).slice(0, MAX_DEZENAS)
}

/** Parte do prêmio de quem tem `minhas` das `total` cotas, em reais. */
export function premioDaCota(premioReais: number, minhas: number, total: number): number {
  if (total <= 0 || minhas <= 0) return 0
  return Math.floor((premioReais * minhas) / total)
}

export type Passo = 'escolher' | 'comprar' | 'conferir' | 'fim'

/** Em que pé o bolão está, pra tela destacar o passo da vez. */
export function passoDoBolao(b: { status: string; aceitaEscolha: boolean; resultado: number[] | null }): Passo {
  if (b.status === 'conferido' || b.resultado) return 'fim'
  if (b.status === 'fechado') return 'comprar'
  if (b.aceitaEscolha) return 'escolher'
  // Aberto mas passou do prazo: só falta o organizador fechar.
  return 'comprar'
}

/** Texto do carrinho pra colar no WhatsApp ou conferir no site da Caixa. */
export function textoDoCarrinho(numero: number, jogos: Array<{ dezenas: number[]; preco: number }>): string {
  const total = jogos.reduce((s, j) => s + j.preco, 0)
  const linhas = jogos.map((j, i) => `${String(i + 1).padStart(2, ' ')}. ${linhaDoJogo(j.dezenas)}`)
  return [`Carrinho ${numero} · ${jogos.length} ${jogos.length === 1 ? 'jogo' : 'jogos'} · ${reais(total)}`, ...linhas].join('\n')
}

/** Resumo do bolão pra mandar no grupo. */
export function textoDoResumo(b: {
  nome: string
  valorCota: number
  pix: string | null
  orcamento: { totalCotas: number; arrecadacao: number; custo: number }
  jogos: Array<{ dezenas: number[] }>
}): string {
  const linhas = [
    `🍀 ${b.nome}`,
    `${b.orcamento.totalCotas} ${b.orcamento.totalCotas === 1 ? 'cota' : 'cotas'} de ${reais(b.valorCota)} = ${reais(b.orcamento.arrecadacao)}`,
    `${b.jogos.length} ${b.jogos.length === 1 ? 'jogo' : 'jogos'} = ${reais(b.orcamento.custo)} em apostas`
  ]
  if (b.pix) linhas.push(`Pix: ${b.pix}`)
  if (b.jogos.length) linhas.push('', ...b.jogos.map((j) => linhaDoJogo(j.dezenas)))
  return linhas.join('\n')
}

/** ISO -> valor de <input type="datetime-local"> no fuso da máquina. */
export function paraInputLocal(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

/** Valor de <input type="datetime-local"> -> ISO (ou null se vazio/inválido). */
export function deInputLocal(valor: string): string | null {
  if (!valor) return null
  const d = new Date(valor)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

/** "qui 31/12 às 18:00" */
export function quando(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const dia = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '')
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `${dia} às ${hora}`
}

/** "faltam 2 dias", "faltam 5 h", "faltam 12 min", "encerrado". */
export function contagem(iso: string, agora = Date.now()): string {
  const ms = new Date(iso).getTime() - agora
  if (!Number.isFinite(ms) || ms <= 0) return 'encerrado'
  const min = Math.ceil(ms / 60_000)
  if (min < 60) return `faltam ${min} min`
  const h = Math.floor(min / 60)
  if (h < 48) return `faltam ${h} h`
  return `faltam ${Math.floor(h / 24)} dias`
}
