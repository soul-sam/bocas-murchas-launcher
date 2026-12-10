import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DRAG_THRESHOLD, dropOrder, passedThreshold } from './queue-drag.ts'

const fila = ['a', 'b', 'c', 'd']

test('subir: a 3ª solta em cima da 1ª vira o topo fixado sozinha', () => {
  assert.deepEqual(dropOrder(fila, 'c', 'a'), ['c'])
})

test('subir pro meio: fixa do topo até a posição do alvo', () => {
  assert.deepEqual(dropOrder(fila, 'd', 'b'), ['a', 'd'])
})

test('descer: a 1ª solta em cima da 3ª fixa as que passaram na frente', () => {
  assert.deepEqual(dropOrder(fila, 'a', 'c'), ['b', 'c', 'a'])
})

test('soltar em cima dela mesma não manda nada', () => {
  assert.equal(dropOrder(fila, 'b', 'b'), null)
})

test('peça que saiu da fila no meio do arrasto não manda nada', () => {
  assert.equal(dropOrder(fila, 'x', 'a'), null)
  assert.equal(dropOrder(fila, 'a', 'x'), null)
})

test('aperto parado ou tremido não vira arrasto; andar o limiar vira', () => {
  assert.equal(passedThreshold(0, 0), false)
  assert.equal(passedThreshold(2, 2), false)
  assert.equal(passedThreshold(0, DRAG_THRESHOLD), true)
  assert.equal(passedThreshold(-3, -3), true)
})
