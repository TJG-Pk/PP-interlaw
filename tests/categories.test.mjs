import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CATEGORIES, CATEGORY_GROUPS } from '../src/lib.js'

// The browser keeps its own copy of the groups (public/app.js, no build step); this makes sure the two never drift apart.
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8')

test('every category belongs to exactly one group', () => {
  const all = Object.values(CATEGORY_GROUPS).flat()
  assert.equal(new Set(all).size, all.length)
  assert.deepEqual([...CATEGORIES].sort(), [...all].sort())
})

test('app.js groups match src/lib.js', () => {
  const block = app.slice(app.indexOf('const GROUPS = ['), app.indexOf('const groupOf'))
  for (const [key, cats] of Object.entries(CATEGORY_GROUPS)) {
    const m = new RegExp(`key: '${key}'[^\\n]*cats: \\[([^\\]]*)\\]`).exec(block)
    assert.ok(m, 'group ' + key + ' missing in app.js')
    assert.deepEqual([...m[1].matchAll(/'([a-z_]+)'/g)].map(x => x[1]), cats)
  }
  for (const k of CATEGORIES) assert.match(app, new RegExp(`\\b${k}: '`), 'no Thai label for ' + k)
})

test('import manifest uses a valid category and every file exists', () => {
  const dir = new URL('../seed/court-forms/', import.meta.url)
  const m = JSON.parse(readFileSync(new URL('manifest.json', dir), 'utf8'))
  assert.ok(CATEGORIES.includes(m.category))
  for (const it of m.items) assert.ok(readFileSync(new URL(it.file, dir)).length > 1000, it.file)
})
