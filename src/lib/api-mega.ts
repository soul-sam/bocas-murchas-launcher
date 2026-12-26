import { request } from './api'

/**
 * BOLÃO DA MEGA — /api/mega. As regras moram na API (lib/mega lá); os tipos
 * aqui são uma CÓPIA dos de lá. Dinheiro sempre em centavos.
 *
 *   GET    /                         -> BolaoResumo[]
 *   POST   /                         -> Bolao
 *   GET    /:id                      -> Bolao
 *   PATCH  /:id                      -> Bolao (organizador)
 *   DELETE /:id
 *   PUT    /:id/participacao         { participa, cotas? }
 *   PUT    /:id/pagamento/:userId    { pagamento }
 *   POST   /:id/jogos                { dezenas } | { surpresinha } (+ grupo)
 *   DELETE /:id/jogos/:jogoId
 *   POST   /:id/completar
 *   PUT    /:id/compra               { jogoIds, comprado }
 *   PUT    /:id/resultado            { dezenas: number[] | null }
 *
 * Socket: `mega:mudou { id }` pra todo mundo a cada escrita.
 *
 * O resultado oficial vem de /api/lottery/concurso/:n (a API consulta a Caixa).
 */

export type Status = 'aberto' | 'fechado' | 'conferido'
export type Pagamento = 'nao' | 'avisou' | 'confirmado'

export interface Conferencia {
  acertos: number[]
  senas: number
  quinas: number
  quadras: number
}

export interface Jogo {
  id: string
  userId: string
  dezenas: number[]
  preco: number
  grupo: boolean
  surpresinha: boolean
  compradoPorId: string | null
  compradoEm: string | null
  conferencia: Conferencia | null
}

export interface Membro {
  userId: string
  participa: boolean
  cotas: number
  pagamento: Pagamento
}

export interface Orcamento {
  totalCotas: number
  arrecadacao: number
  custo: number
  saldo: number
  surpresinhasQueCabem: number
  porPessoa: Record<string, { limite: number; gasto: number }>
}

export interface Bolao {
  id: string
  nome: string
  concurso: number | null
  sorteioEm: string
  fechaEm: string
  valorCota: number
  pix: string | null
  status: Status
  resultado: number[] | null
  premioReais: number | null
  createdById: string
  createdAt: string
  aceitaEscolha: boolean
  membros: Membro[]
  jogos: Jogo[]
  orcamento: Orcamento
  carrinhos: Array<{ ids: string[]; total: number; comprados: number }>
  soNaLoterica: string[]
  premiacao: { senas: number; quinas: number; quadras: number } | null
}

export interface BolaoResumo {
  id: string
  nome: string
  status: Status
  sorteioEm: string
  fechaEm: string
  valorCota: number
  createdById: string
  aceitaEscolha: boolean
  participantes: number
  totalCotas: number
  jogos: number
  euParticipo: boolean | null
}

export interface NovoBolao {
  nome: string
  concurso?: number | null
  sorteioEm: string
  fechaEm: string
  valorCota: number
  pix?: string | null
  premioReais?: number | null
}

export interface ResultadoCaixa {
  concurso: number
  dataApuracao: string
  numeros: number[]
}

const json = (body: unknown) => JSON.stringify(body)

export const mega = {
  listar: (token: string) => request<BolaoResumo[]>('/mega', { token }),
  abrir: (token: string, id: string) => request<Bolao>(`/mega/${id}`, { token }),
  criar: (token: string, dados: NovoBolao) => request<Bolao>('/mega', { token, method: 'POST', body: json(dados) }),
  editar: (token: string, id: string, dados: Partial<NovoBolao> & { status?: 'aberto' | 'fechado' }) =>
    request<Bolao>(`/mega/${id}`, { token, method: 'PATCH', body: json(dados) }),
  apagar: (token: string, id: string) => request<null>(`/mega/${id}`, { token, method: 'DELETE' }),
  participar: (token: string, id: string, participa: boolean, cotas?: number) =>
    request<Bolao>(`/mega/${id}/participacao`, { token, method: 'PUT', body: json({ participa, cotas }) }),
  pagamento: (token: string, id: string, userId: string, pagamento: Pagamento) =>
    request<Bolao>(`/mega/${id}/pagamento/${userId}`, { token, method: 'PUT', body: json({ pagamento }) }),
  jogar: (token: string, id: string, dados: { dezenas?: number[]; surpresinha?: number; grupo?: boolean }) =>
    request<Bolao>(`/mega/${id}/jogos`, { token, method: 'POST', body: json(dados) }),
  tirar: (token: string, id: string, jogoId: string) =>
    request<Bolao>(`/mega/${id}/jogos/${jogoId}`, { token, method: 'DELETE' }),
  completar: (token: string, id: string) => request<Bolao>(`/mega/${id}/completar`, { token, method: 'POST' }),
  compra: (token: string, id: string, jogoIds: string[], comprado: boolean) =>
    request<Bolao>(`/mega/${id}/compra`, { token, method: 'PUT', body: json({ jogoIds, comprado }) }),
  resultado: (token: string, id: string, dezenas: number[] | null) =>
    request<Bolao>(`/mega/${id}/resultado`, { token, method: 'PUT', body: json({ dezenas }) }),
  resultadoCaixa: (concurso: number) => request<ResultadoCaixa>(`/lottery/concurso/${concurso}`)
}

/** Site oficial de apostas da Caixa (Loterias Online). */
export const SITE_CAIXA = 'https://www.loteriasonline.caixa.gov.br/silce-web/#/mega-sena'
