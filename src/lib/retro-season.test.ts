import test from 'node:test'
import assert from 'node:assert/strict'
import {
  awardCopy,
  bestMonth,
  bookPages,
  callEquivalence,
  heatLevel,
  isRetroSeason,
  peakSlot,
  personaCopy,
  slotLabel,
  weekdayTotals
} from './retro-season.ts'

/**
 * Retrospectiva de fim de ano: o botão no cabeçalho só existe em dezembro, e
 * os números viram frase ("quinta às 22h", "um livro de 40 páginas").
 */

test('o botão aparece o mês de dezembro inteiro e some na virada', () => {
  assert.equal(isRetroSeason(new Date(2026, 11, 1, 0, 0)), true)
  assert.equal(isRetroSeason(new Date(2026, 11, 26, 20, 0)), true)
  assert.equal(isRetroSeason(new Date(2026, 11, 31, 23, 59, 59)), true)
  assert.equal(isRetroSeason(new Date(2027, 0, 1, 0, 0)), false)
  assert.equal(isRetroSeason(new Date(2026, 10, 30, 23, 59)), false)
  assert.equal(isRetroSeason(new Date(2026, 5, 15)), false)
})

test('palavras viram páginas de livro', () => {
  assert.equal(bookPages(0), 0)
  assert.equal(bookPages(10), 1)
  assert.equal(bookPages(25_000), 100)
})

test('minutos de call viram coisa que dá pra imaginar', () => {
  assert.equal(callEquivalence(0), null)
  assert.equal(callEquivalence(100), null)
  assert.equal(callEquivalence(600), '5 filmes de duas horas')
  assert.equal(callEquivalence(9_416), '6 dias inteiros, sem dormir')
  assert.equal(callEquivalence(300_000), '208 dias inteiros, sem dormir')
})

test('o horário nobre é a casa mais cheia da semana', () => {
  const rhythm = new Array(168).fill(0)
  rhythm[4 * 24 + 22] = 50 // quinta 22h
  rhythm[0 * 24 + 15] = 10
  assert.deepEqual(peakSlot(rhythm), { weekday: 4, hour: 22, value: 50 })
  assert.equal(slotLabel({ weekday: 4, hour: 22 }), 'quinta às 22h')
  assert.equal(slotLabel({ weekday: 0, hour: 0 }), 'domingo à meia-noite')
  assert.equal(slotLabel({ weekday: 6, hour: 1 }), 'sábado à 1h')
})

test('sem presença nenhuma não tem horário nobre', () => {
  assert.equal(peakSlot(new Array(168).fill(0)), null)
  assert.equal(peakSlot(undefined), null)
  assert.equal(peakSlot([1, 2, 3]), null)
})

test('soma da semana por dia', () => {
  const rhythm = new Array(168).fill(1)
  assert.deepEqual(weekdayTotals(rhythm), [24, 24, 24, 24, 24, 24, 24])
  assert.deepEqual(weekdayTotals(undefined), [0, 0, 0, 0, 0, 0, 0])
})

test('o mês mais murcho', () => {
  assert.deepEqual(bestMonth([1, 5, 3, 0, 0, 0, 0, 0, 0, 0, 0, 2]), { month: 1, name: 'fevereiro', value: 5 })
  assert.equal(bestMonth(new Array(12).fill(0)), null)
  assert.equal(bestMonth(undefined), null)
})

test('intensidade do mapa de calor vai de 0 a 4', () => {
  assert.equal(heatLevel(0, 100), 0)
  assert.equal(heatLevel(1, 100), 1)
  assert.equal(heatLevel(100, 100), 4)
  assert.equal(heatLevel(5, 0), 0)
})

test('arquétipo desconhecido não quebra a tela', () => {
  assert.equal(personaCopy('coruja').title, 'A Coruja')
  assert.ok(personaCopy('algo-novo-do-servidor').title.length > 0)
})

test('o texto de cada prêmio usa o número certo', () => {
  assert.equal(awardCopy('kkk').value(31), 'k'.repeat(31))
  assert.equal(awardCopy('morador').value(9_416), '156h56 de call')
  assert.equal(awardCopy('sumido').value(42, '2026-05-28|2026-07-08'), '42 dias sem dar as caras')
  assert.equal(awardCopy('sumido').detail?.('2026-05-28|2026-07-08'), 'de 28 de maio a 8 de julho')
  assert.equal(awardCopy('tagarela').value(1_491), '1.491 mensagens')
  assert.equal(awardCopy('poker').value(12_500), '+12.500 murchos na mesa')
  assert.ok(awardCopy('desconhecido').title.length > 0)
})
