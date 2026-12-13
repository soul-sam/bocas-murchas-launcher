import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filenameFromDisposition } from './download-name.ts'

test('prefere filename* em UTF-8', () => {
  const h = `attachment; filename="peca _nova_.gcode"; filename*=UTF-8''pe%C3%A7a%20%22nova%22.gcode`
  assert.equal(filenameFromDisposition(h, 'x.gcode'), 'peça "nova".gcode')
})

test('sem filename*, usa filename entre aspas', () => {
  assert.equal(filenameFromDisposition('attachment; filename="suporte.gcode"', 'x.gcode'), 'suporte.gcode')
})

test('sem cabeçalho, usa o fallback', () => {
  assert.equal(filenameFromDisposition(null, 'x.gcode'), 'x.gcode')
})

test('barra não escolhe pasta', () => {
  assert.equal(filenameFromDisposition(`attachment; filename*=UTF-8''..%2F..%2Fa.gcode`, 'x'), '.._.._a.gcode')
})

test('percent-encoding quebrado cai pro filename simples', () => {
  assert.equal(filenameFromDisposition(`attachment; filename="ok.gcode"; filename*=UTF-8''%E0%A4%A`, 'x'), 'ok.gcode')
})
