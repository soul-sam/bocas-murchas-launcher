import { test } from 'node:test'
import assert from 'node:assert/strict'
import { showcaseBadges } from './profile-showcase.ts'

const badge = (id: string, rarity: string, day = '01') => ({
  id,
  name: id,
  description: '',
  icon: '',
  rarity: rarity as 'common',
  earnedAt: `2026-11-${day}T12:00:00.000Z`
})

const ids = (list: { id: string }[]): string[] => list.map((b) => b.id)

const badges = [
  badge('comum', 'common', '09'),
  badge('rara-velha', 'rare', '01'),
  badge('rara-nova', 'rare', '05'),
  badge('lendaria', 'legendary', '02'),
  badge('suprema', 'supreme', '03')
]

test('as 3 escolhidas saem na ordem escolhida', () => {
  assert.deepEqual(
    ids(showcaseBadges({ badges, showcase: ['comum', 'lendaria', 'rara-velha'] })),
    ['comum', 'lendaria', 'rara-velha']
  )
})

test('vaga vazia completa com a mais rara, sem repetir a escolhida', () => {
  assert.deepEqual(ids(showcaseBadges({ badges, showcase: ['suprema'] })), ['suprema', 'lendaria', 'rara-nova'])
})

test('ninguém escolhido: as 3 mais raras, empate pela mais recente', () => {
  assert.deepEqual(ids(showcaseBadges({ badges, showcase: [] })), ['suprema', 'lendaria', 'rara-nova'])
})

test('API antiga sem vitrine e menos de 3 conquistas', () => {
  assert.deepEqual(ids(showcaseBadges({ badges: badges.slice(0, 2) })), ['rara-velha', 'comum'])
  assert.deepEqual(showcaseBadges({ badges: [] }), [])
})

test('ovo de páscoa só aparece se a pessoa escolheu', () => {
  const withEgg = [badge('ovo-secreto', 'supreme'), badge('comum', 'common')]
  assert.deepEqual(ids(showcaseBadges({ badges: withEgg })), ['comum'])
  assert.deepEqual(ids(showcaseBadges({ badges: withEgg, showcase: ['ovo-secreto'] })), ['ovo-secreto', 'comum'])
})

test('escolhida que a pessoa não tem mais é ignorada', () => {
  assert.deepEqual(ids(showcaseBadges({ badges: [badge('comum', 'common')], showcase: ['sumiu'] })), ['comum'])
})
