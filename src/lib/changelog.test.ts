import test from 'node:test'
import assert from 'node:assert/strict'
import { CHANGELOG, shouldShowChangelog } from './changelog.ts'

const comEntrada = CHANGELOG[0].version

test('shouldShowChangelog: instalação do zero não mostra novidades', () => {
  assert.equal(shouldShowChangelog(comEntrada, null), false)
  assert.equal(shouldShowChangelog(comEntrada, undefined), false)
})

test('shouldShowChangelog: mostra só quando a versão mudou e tem entrada', () => {
  assert.equal(shouldShowChangelog(comEntrada, '0.0.1'), true)
  assert.equal(shouldShowChangelog(comEntrada, comEntrada), false)
  assert.equal(shouldShowChangelog('999.999.999', '0.0.1'), false)
  assert.equal(shouldShowChangelog(null, '0.0.1'), false)
})

import { CHANGELOG_PER_PAGE, changelogPage, compareVersions, formatChangelogDate } from './changelog.ts'

test('compareVersions: número a número, não texto', () => {
  assert.ok(compareVersions('2.10.0', '2.9.3') > 0)
  assert.ok(compareVersions('1.100.0', '1.99.0') > 0)
  assert.equal(compareVersions('2.4.0', '2.4.0'), 0)
})

test('changelogPage: 10 por página, mais nova no topo', () => {
  const entries = Array.from({ length: 23 }, (_, i) => ({
    version: `1.${i}.0`,
    date: '2026-01-01',
    headline: 'x',
    items: []
  }))
  const first = changelogPage(1, entries)
  assert.equal(first.pages, 3)
  assert.equal(first.total, 23)
  assert.equal(first.entries.length, 10)
  assert.equal(first.entries[0].version, '1.22.0')
  const last = changelogPage(3, entries)
  assert.equal(last.entries.length, 3)
  assert.equal(last.entries[2].version, '1.0.0')
})

test('changelogPage: página fora do intervalo é grampeada', () => {
  assert.equal(changelogPage(99).page, changelogPage(99).pages)
  assert.equal(changelogPage(0).page, 1)
  assert.equal(changelogPage(Number.NaN).page, 1)
})

test('CHANGELOG: toda entrada tem data AAAA-MM-DD e versões não se repetem', () => {
  const seen = new Set<string>()
  for (const entry of CHANGELOG) {
    assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/, entry.version)
    assert.ok(!seen.has(entry.version), `versão repetida: ${entry.version}`)
    seen.add(entry.version)
  }
  assert.equal(changelogPage(1).entries.length, Math.min(CHANGELOG_PER_PAGE, CHANGELOG.length))
})

test('formatChangelogDate: dia/mês/ano', () => {
  assert.equal(formatChangelogDate('2026-12-09'), '09/12/2026')
})

import { filterChangelog } from './changelog.ts'

test('filterChangelog: por categoria, "outros" = sem categoria, null = todas', () => {
  const entries = [
    { version: '1.2.0', date: '2026-01-02', headline: 'a', items: [], categories: ['jogos' as const] },
    { version: '1.1.0', date: '2026-01-01', headline: 'b', items: [], categories: ['voz' as const, 'jogos' as const] },
    { version: '1.0.0', date: '2026-01-01', headline: 'c', items: [] }
  ]
  assert.deepEqual(filterChangelog('jogos', entries).map((e) => e.version), ['1.2.0', '1.1.0'])
  assert.deepEqual(filterChangelog('voz', entries).map((e) => e.version), ['1.1.0'])
  assert.deepEqual(filterChangelog('outros', entries).map((e) => e.version), ['1.0.0'])
  assert.equal(filterChangelog(null, entries).length, 3)
})
