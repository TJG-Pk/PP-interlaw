import test from 'node:test'
import assert from 'node:assert/strict'
import { makeSession, readSession, normalize, normEmail, searchTokens, snippet, safeFileName } from '../src/lib.js'

test('normalize: Thai digits, case and stray spaces', () => {
  assert.equal(normalize('ฎีกาที่ ๑๒๓๔/๒๕๖๐'), 'ฎีกาที่1234/2560')
  assert.equal(normalize('ผิด นัด  ชำระ\nหนี้'), 'ผิดนัดชำระหนี้')
  assert.equal(normalize('Loan Default'), 'loandefault')
})

test('searchTokens: splits on spaces, drops empties, caps at 8', () => {
  assert.deepEqual(searchTokens('  ผิดนัด   ๑๒๓ '), ['ผิดนัด', '123'])
  assert.equal(searchTokens('a b c d e f g h i j').length, 8)
  assert.deepEqual(searchTokens(''), [])
})

test('normEmail', () => {
  assert.equal(normEmail('  Staff@Example.COM '), 'staff@example.com')
  assert.equal(normEmail('not-an-email'), '')
  assert.equal(normEmail(null), '')
})

test('snippet: marks hits even when the source has stray spaces and Thai digits', () => {
  const s = snippet('คำพิพากษาศาลฎีกาที่ ๑๒๓๔/๒๕๖๐ จำเลย ผิด นัด ชำระหนี้', searchTokens('1234/2560 ผิดนัด'))
  assert.match(s, /\u0001๑๒๓๔\/๒๕๖๐\u0002/)
  assert.match(s, /\u0001ผิด นัด\u0002/)
  assert.equal(snippet('abc', searchTokens('zzz')), '')
})

test('session cookie: valid, tampered and expired', async () => {
  const secret = 'unit-test-secret-0123456789'
  const { value } = await makeSession(secret, 7, true)
  const req = v => new Request('https://x.test/', { headers: { Cookie: 'il_session=' + v } })
  assert.equal(await readSession(req(value), secret), 7)
  assert.equal(await readSession(req(value), 'another-secret-0123456789'), 0)
  const [exp, , sig] = value.split('.')
  assert.equal(await readSession(req(`${exp}.8.${sig}`), secret), 0)                    // other user id, same signature
  assert.equal(await readSession(req(`1.7.${sig}`), secret), 0)                          // expired (and wrong signature)
  assert.equal(await readSession(new Request('https://x.test/'), secret), 0)
})

test('safeFileName', () => {
  assert.equal(safeFileName('a/b\\c:d*.pdf'), 'a_b_c_d_.pdf')
  assert.equal(safeFileName(''), 'file')
})
