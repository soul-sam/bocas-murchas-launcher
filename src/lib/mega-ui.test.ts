import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_DEZENAS,
  VIRADA_2026,
  alternar,
  contagem,
  deInputLocal,
  dezena,
  lerDezenas,
  linhaDoJogo,
  paraInputLocal,
  passoDoBolao,
  precoDoJogo,
  premioDaCota,
  reais,
  reaisGrande,
  textoDoCarrinho,
  textoDoResumo
} from './mega-ui.ts'

// Intl do Node separa "R$" do número com espaço não quebrável.
const sp = (s: string) => s.replace(/ /g, ' ')

test('preço do jogo segue a tabela da Caixa', () => {
  assert.equal(precoDoJogo(6), 600)
  assert.equal(precoDoJogo(7), 4_200)
  assert.equal(precoDoJogo(10), 126_000)
  assert.equal(precoDoJogo(15), 3_003_000)
  assert.equal(precoDoJogo(5), 0)
})

test('reais e reaisGrande', () => {
  assert.equal(sp(reais(3_000)), 'R$ 30,00')
  assert.equal(sp(reais(3_000, true)), 'R$ 30')
  assert.equal(sp(reais(4_250, true)), 'R$ 42,50')
  assert.equal(sp(reais(0)), 'R$ 0,00')
  assert.equal(reaisGrande(1_000_000_000), 'R$ 1 bi')
  assert.equal(reaisGrande(333_333_333), 'R$ 333,3 mi')
  assert.equal(reaisGrande(52_631), 'R$ 52,6 mil')
  assert.equal(sp(reaisGrande(999)), 'R$ 999')
})

test('dezenas com dois dígitos', () => {
  assert.equal(dezena(7), '07')
  assert.equal(linhaDoJogo([1, 7, 60]), '01 07 60')
  assert.equal(linhaDoJogo([]), '')
})

test('alternar marca, desmarca e para no máximo', () => {
  assert.deepEqual(alternar([10, 3], 7), [3, 7, 10])
  assert.deepEqual(alternar([3, 7, 10], 7), [3, 10])
  const cheio = Array.from({ length: MAX_DEZENAS }, (_, i) => i + 1)
  assert.deepEqual(alternar(cheio, 60), cheio)
  assert.deepEqual(alternar(cheio, 20), cheio.slice(0, 19))
  assert.deepEqual(alternar([], 61), [])
  assert.deepEqual(alternar([], 0), [])
})

test('lerDezenas aceita o que a pessoa colar', () => {
  assert.deepEqual(lerDezenas('4, 10 23-35 41/58'), [4, 10, 23, 35, 41, 58])
  assert.deepEqual(lerDezenas('04 04 99 0 60'), [4, 60])
  assert.deepEqual(lerDezenas(''), [])
  assert.deepEqual(lerDezenas('sem número nenhum, ção'), [])
  assert.equal(lerDezenas(Array.from({ length: 30 }, (_, i) => i + 1).join(' ')).length, MAX_DEZENAS)
})

test('prêmio dividido por cota', () => {
  assert.equal(premioDaCota(1_000_000_000, 1, 19), 52_631_578)
  assert.equal(premioDaCota(1_000_000_000, 2, 4), 500_000_000)
  assert.equal(premioDaCota(1_000_000_000, 0, 4), 0)
  assert.equal(premioDaCota(1_000_000_000, 1, 0), 0)
})

test('passo do bolão', () => {
  assert.equal(passoDoBolao({ status: 'aberto', aceitaEscolha: true, resultado: null }), 'escolher')
  assert.equal(passoDoBolao({ status: 'aberto', aceitaEscolha: false, resultado: null }), 'comprar')
  assert.equal(passoDoBolao({ status: 'fechado', aceitaEscolha: false, resultado: null }), 'comprar')
  assert.equal(passoDoBolao({ status: 'conferido', aceitaEscolha: false, resultado: [1, 2, 3, 4, 5, 6] }), 'fim')
})

test('texto do carrinho e do resumo', () => {
  const t = sp(textoDoCarrinho(2, [{ dezenas: [1, 2, 3, 4, 5, 6], preco: 600 }, { dezenas: [7, 8, 9, 10, 11, 12, 13], preco: 4_200 }]))
  assert.equal(t, 'Carrinho 2 · 2 jogos · R$ 48,00\n 1. 01 02 03 04 05 06\n 2. 07 08 09 10 11 12 13')
  const r = sp(
    textoDoResumo({
      nome: 'Bolão dos Murchas',
      valorCota: 3_000,
      pix: 'sam@pix.com',
      orcamento: { totalCotas: 1, arrecadacao: 3_000, custo: 600 },
      jogos: [{ dezenas: [1, 2, 3, 4, 5, 6] }]
    })
  )
  assert.equal(r, '🍀 Bolão dos Murchas\n1 cota de R$ 30,00 = R$ 30,00\n1 jogo = R$ 6,00 em apostas\nPix: sam@pix.com\n\n01 02 03 04 05 06')
  const vazio = sp(textoDoResumo({ nome: 'X', valorCota: 600, pix: null, orcamento: { totalCotas: 0, arrecadacao: 0, custo: 0 }, jogos: [] }))
  assert.equal(vazio, '🍀 X\n0 cotas de R$ 6,00 = R$ 0,00\n0 jogos = R$ 0,00 em apostas')
})

test('datetime-local ida e volta', () => {
  const iso = VIRADA_2026.fechaEm
  assert.equal(deInputLocal(paraInputLocal(iso)), iso)
  assert.equal(paraInputLocal('lixo'), '')
  assert.equal(deInputLocal(''), null)
  assert.equal(deInputLocal('lixo'), null)
})

test('contagem regressiva', () => {
  const agora = Date.parse('2026-12-26T12:00:00Z')
  assert.equal(contagem('2026-12-26T12:10:00Z', agora), 'faltam 10 min')
  assert.equal(contagem('2026-12-26T17:00:00Z', agora), 'faltam 5 h')
  assert.equal(contagem('2026-12-31T21:00:00Z', agora), 'faltam 5 dias')
  assert.equal(contagem('2026-12-26T11:00:00Z', agora), 'encerrado')
  assert.equal(contagem('lixo', agora), 'encerrado')
})

test('a Virada fecha antes do limite das apostas e do sorteio', () => {
  const fecha = Date.parse(VIRADA_2026.fechaEm)
  assert.ok(fecha < Date.parse(VIRADA_2026.limiteApostas))
  assert.ok(Date.parse(VIRADA_2026.limiteApostas) < Date.parse(VIRADA_2026.sorteioEm))
})
