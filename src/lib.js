// Shared helpers for InterLaw Co. (Cloudflare Pages Functions).
// Login model: the same as TradingLab web - e-mail only, no password or code. Whoever knows a member's
// e-mail can sign in. Everything about that choice lives in this file and functions/_middleware.js, so it
// can be replaced by e-mail + one-time code later without touching the rest of the app.

// Document categories, organised in three groups (the app shows the groups first, then the categories inside).
export const CATEGORY_GROUPS = {
  case: ['case_file', 'pleading', 'court_order', 'judgment', 'appeal'],        // เอกสารคดี
  work: ['power_of_attorney', 'notice', 'contract', 'other'],                  // เอกสารทำงาน
  forms: ['court_form', 'template'],                                           // แบบฟอร์มและเทมเพลต
}
export const CATEGORIES = Object.values(CATEGORY_GROUPS).flat()
export const CASE_TYPES = ['civil', 'criminal', 'contract', 'business', 'other']
export const CASE_STATUS = ['open', 'closed']
export const ROLES = ['admin', 'lawyer', 'staff']

export const MAX_FILE_BYTES = 25 * 1024 * 1024    // the upload goes through a Worker (128 MB memory); bigger files need direct-to-R2 upload
export const MAX_TEXT_CHARS = 300000

// extension -> [mime type, may be shown inline in the browser]
export const FILE_TYPES = {
  pdf: ['application/pdf', true],
  jpg: ['image/jpeg', true], jpeg: ['image/jpeg', true], png: ['image/png', true],
  txt: ['text/plain; charset=utf-8', true],
  doc: ['application/msword', false],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', false],
  xls: ['application/vnd.ms-excel', false],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', false],
  ppt: ['application/vnd.ms-powerpoint', false],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation', false],
  rtf: ['application/rtf', false],
  odt: ['application/vnd.oasis.opendocument.text', false],
  tif: ['image/tiff', false], tiff: ['image/tiff', false],
}

const enc = new TextEncoder()
const THAI_DIGITS = '๐๑๒๓๔๕๖๗๘๙'

/** Text used for searching: lower-case, Thai digits -> 0-9, all white space removed (PDFs of Thai text often have stray spaces). */
export function normalize(s) {
  return String(s ?? '').normalize('NFC').toLowerCase().replace(/[๐-๙]/g, d => String(THAI_DIGITS.indexOf(d))).replace(/\s+/g, '')
}

/** The words of a search box (split on white space, normalised, at most 8). */
export function searchTokens(q) {
  return String(q ?? '').split(/\s+/).map(normalize).filter(Boolean).slice(0, 8)
}

export const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' } })
export const fail = (status, message) => json({ error: message }, status)

const EMAIL_RE = /^[A-Za-z0-9._%+'\-]{1,64}@[A-Za-z0-9.\-]{1,190}\.[A-Za-z]{2,24}$/
export const normEmail = e => { const v = String(e || '').trim().toLowerCase(); return v.length <= 254 && EMAIL_RE.test(v) ? v : '' }

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 }

async function hmac(secret, text) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(text)))
}
export const hashIp = (secret, ip) => hmac(secret, 'ip|' + ip)

// ---- session cookie: <expires>.<user id>.<signature> -------------------------------------------------
export const COOKIE = 'il_session'
export const REMEMBER_S = 90 * 86400
export const SESSION_S = 12 * 3600

export function cookieHeader(value, maxAge) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax` + (maxAge === null ? '' : `; Max-Age=${maxAge}`)
}

export async function makeSession(secret, userId, remember) {
  const exp = Math.floor(Date.now() / 1000) + (remember ? REMEMBER_S : SESSION_S)
  const body = `${exp}.${userId}`
  return { value: `${body}.${await hmac(secret, body)}`, maxAge: remember ? REMEMBER_S : null }
}

/** user id from a valid, unexpired cookie, else 0 */
export async function readSession(request, secret) {
  const m = new RegExp('(?:^|;\\s*)' + COOKIE + '=(\\d{1,12})\\.(\\d{1,12})\\.([0-9a-f]{64})(?:;|$)').exec(request.headers.get('Cookie') || '')
  if (!m || Number(m[1]) * 1000 < Date.now()) return 0
  return same(m[3], await hmac(secret, `${m[1]}.${m[2]}`)) ? Number(m[2]) : 0
}

export async function audit(env, user, action, target = '', detail = '') {
  try {
    await env.DB.prepare('INSERT INTO audit_log (user_id, email, action, target, detail) VALUES (?, ?, ?, ?, ?)')
      .bind(user?.id ?? null, user?.email ?? '', action, String(target).slice(0, 200), String(detail).slice(0, 500)).run()
  } catch (e) { console.log('audit: ' + e.message) }
}

export const canDelete = user => user.role === 'admin' || user.role === 'lawyer'

/** the normalised search blob of a case */
export const caseSearchText = c => normalize([c.title, c.case_type, c.black_no, c.red_no, c.court, c.client_name, c.opponent, c.summary, c.notes].join(' '))

/** a short piece of `text` around the first hit of any word, hits wrapped in \u0001 ... \u0002 */
export function snippet(text, tokens, width = 170) {
  if (!text || !tokens.length) return ''
  const flat = String(text).replace(/\s+/g, ' ')
  const make = t => new RegExp([...t].map(ch => {
    const i = THAI_DIGITS.indexOf(ch), d = /[0-9]/.test(ch) ? Number(ch) : i
    const esc = ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return d >= 0 && d <= 9 ? `[${d}${THAI_DIGITS[d]}]` : esc
  }).join('\\s*'), 'gi')
  let first = -1
  for (const t of tokens) { const m = make(t).exec(flat); if (m && (first < 0 || m.index < first)) first = m.index }
  if (first < 0) return ''
  const start = Math.max(0, first - 50)
  let out = flat.slice(start, start + width)
  for (const t of tokens) out = out.replace(make(t), s => '\u0001' + s + '\u0002')
  return (start > 0 ? '… ' : '') + out + (start + width < flat.length ? ' …' : '')
}

export function safeFileName(name) {
  return String(name || 'file').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 180) || 'file'
}
export const extOf = name => (String(name).match(/\.([A-Za-z0-9]{1,5})$/)?.[1] || '').toLowerCase()
