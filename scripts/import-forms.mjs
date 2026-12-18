// Loads the court forms in seed/court-forms into the app's document library (any environment, over the normal API).
//   node scripts/import-forms.mjs <base url> <member e-mail>
//   node scripts/import-forms.mjs http://127.0.0.1:8788 admin@example.test
// Safe to run twice: a form whose title is already in the library is skipped.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import mammoth from 'mammoth'

const [base = 'http://127.0.0.1:8788', email] = process.argv.slice(2)
if (!email) { console.error('usage: node scripts/import-forms.mjs <base url> <member e-mail>'); process.exit(1) }
const dir = 'seed/court-forms'
const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))

const login = await fetch(base + '/__login', {
  method: 'POST', redirect: 'manual', headers: { Origin: new URL(base).origin, 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ email, remember: '' }),
})
const cookie = (login.headers.getSetCookie?.() || []).map(c => c.split(';')[0]).find(c => c.startsWith('il_session='))
if (!cookie) { console.error('login failed (HTTP ' + login.status + '): is the e-mail in the member list?'); process.exit(1) }
const headers = { Cookie: cookie, Origin: new URL(base).origin }

const have = new Set()
for (let offset = 0; ; offset += 100) {
  const r = await (await fetch(`${base}/api/docs?category=${manifest.category}&limit=100&offset=${offset}`, { headers })).json()
  r.items.forEach(d => have.add(d.title))
  if (offset + 100 >= r.total) break
}

let added = 0, skipped = 0
// The library lists newest first, so adding the highest form number first makes form 1, 4, 5 ... appear in order.
for (const it of [...manifest.items].reverse()) {
  if (have.has(it.title)) { console.log('skip (already there):', it.title); skipped++; continue }
  const buf = readFileSync(join(dir, it.file))
  const text = (await mammoth.extractRawText({ buffer: buf })).value.replace(/\u0000/g, '').slice(0, 300000)
  const fd = new FormData()
  fd.append('file', new File([buf], it.name, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }))
  fd.append('title', it.title); fd.append('category', manifest.category); fd.append('tags', it.tags); fd.append('text', text)
  const r = await fetch(base + '/api/docs', { method: 'POST', headers, body: fd })
  const body = await r.json().catch(() => ({}))
  if (!r.ok) { console.error('FAILED', it.title, r.status, body.error); process.exitCode = 1; continue }
  console.log('added:', it.title, text ? `(${text.length} chars of text)` : '(no text found)')
  added++
}
console.log(`done: ${added} added, ${skipped} skipped`)
