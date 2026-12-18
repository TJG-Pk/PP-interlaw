// JSON API for InterLaw Co. The sign-in check is in functions/_middleware.js (context.data.user is set there).
import {
  CASE_STATUS, CASE_TYPES, CATEGORIES, CATEGORY_GROUPS, FILE_TYPES, MAX_FILE_BYTES, MAX_TEXT_CHARS, ROLES,
  audit, canDelete, caseSearchText, extOf, fail, json, normEmail, normalize, safeFileName, searchTokens, snippet,
} from '../../src/lib.js'

const DOC_COLS = `d.id, d.title, d.category, d.doc_date, d.tags, d.file_name, d.mime, d.size, d.created_at, d.case_id,
  c.title AS case_title, c.black_no AS case_black, c.red_no AS case_red, u.name AS uploader`
const DOC_FROM = 'FROM documents d LEFT JOIN cases c ON c.id = d.case_id LEFT JOIN users u ON u.id = d.uploaded_by'

const clamp = (v, lo, hi, dflt) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt }
const str = (v, max) => String(v ?? '').trim().slice(0, max)
const isDate = v => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v)
const readJson = async request => { try { const b = await request.json(); return b && typeof b === 'object' ? b : {} } catch { return {} } }
const idOf = s => { const n = Number(s); return Number.isInteger(n) && n > 0 ? n : 0 }

export async function onRequest({ request, env, data, params }) {
  const user = data.user
  const [a, b, c] = params.path || []
  const m = request.method
  const url = new URL(request.url)
  try {
    if (a === 'me' && m === 'GET') return json({ user })
    if (a === 'stats' && m === 'GET') return stats(env)
    if (a === 'search' && m === 'GET') return search(env, url)

    if (a === 'cases') {
      if (!b) return m === 'GET' ? listCases(env, url) : m === 'POST' ? createCase(env, user, request) : fail(405, 'method')
      const id = idOf(b); if (!id) return fail(404, 'not found')
      if (m === 'GET') return getCase(env, id)
      if (m === 'PUT') return updateCase(env, user, id, request)
      if (m === 'DELETE') return deleteCase(env, user, id)
    }

    if (a === 'docs') {
      if (!b) return m === 'GET' ? listDocs(env, url) : m === 'POST' ? uploadDoc(env, user, request) : fail(405, 'method')
      const id = idOf(b); if (!id) return fail(404, 'not found')
      if (c === 'file' && m === 'GET') return sendFile(env, user, id, request, url)
      if (!c && m === 'GET') return getDoc(env, id)
      if (!c && m === 'PUT') return updateDoc(env, user, id, request)
      if (!c && m === 'DELETE') return deleteDoc(env, user, id)
    }

    if (a === 'users') {
      if (user.role !== 'admin') return fail(403, 'ต้องเป็นผู้ดูแลระบบ')
      if (!b) return m === 'GET' ? listUsers(env) : m === 'POST' ? createUser(env, user, request) : fail(405, 'method')
      const id = idOf(b); if (!id) return fail(404, 'not found')
      if (m === 'PUT') return updateUser(env, user, id, request)
    }

    if (a === 'audit' && m === 'GET') {
      if (user.role !== 'admin') return fail(403, 'ต้องเป็นผู้ดูแลระบบ')
      const { results } = await env.DB.prepare('SELECT id, at, email, action, target, detail FROM audit_log ORDER BY id DESC LIMIT 300').all()
      return json({ items: results })
    }
    return fail(404, 'not found')
  } catch (e) {
    console.log('api error: ' + (e && e.stack || e))
    return fail(500, 'เกิดข้อผิดพลาดในระบบ')
  }
}

// ---- overview ---------------------------------------------------------------------------------------
async function stats(env) {
  const [counts, cats, cases, docs] = await env.DB.batch([
    env.DB.prepare(`SELECT (SELECT COUNT(*) FROM cases WHERE status = 'open') AS open_cases, (SELECT COUNT(*) FROM cases WHERE status = 'closed') AS closed_cases,
      (SELECT COUNT(*) FROM documents) AS docs, (SELECT COALESCE(SUM(size), 0) FROM documents) AS bytes`),
    env.DB.prepare('SELECT category, COUNT(*) AS n FROM documents GROUP BY category'),
    env.DB.prepare('SELECT id, title, case_type, black_no, red_no, client_name, status, updated_at FROM cases ORDER BY updated_at DESC, id DESC LIMIT 6'),
    env.DB.prepare(`SELECT ${DOC_COLS} ${DOC_FROM} ORDER BY d.id DESC LIMIT 8`),
  ])
  return json({ counts: counts.results[0], categories: cats.results, recentCases: cases.results, recentDocs: docs.results })
}

// ---- cases ------------------------------------------------------------------------------------------
function caseFields(body) {
  const c = {
    title: str(body.title, 200), case_type: str(body.case_type, 20) || 'civil', black_no: str(body.black_no, 60), red_no: str(body.red_no, 60),
    court: str(body.court, 120), client_name: str(body.client_name, 160), opponent: str(body.opponent, 160), status: str(body.status, 10) || 'open',
    opened_on: str(body.opened_on, 10), summary: str(body.summary, 6000), notes: str(body.notes, 6000),
  }
  if (!c.title) return { error: 'กรุณาใส่ชื่อเรื่อง' }
  if (!CASE_TYPES.includes(c.case_type)) return { error: 'ประเภทคดีไม่ถูกต้อง' }
  if (!CASE_STATUS.includes(c.status)) return { error: 'สถานะไม่ถูกต้อง' }
  if (!isDate(c.opened_on)) return { error: 'รูปแบบวันที่ไม่ถูกต้อง' }
  return { c }
}

async function listCases(env, url) {
  const where = [], args = []
  for (const t of searchTokens(url.searchParams.get('q'))) { where.push('instr(c.search_text, ?) > 0'); args.push(t) }
  const type = url.searchParams.get('type'), status = url.searchParams.get('status')
  if (CASE_TYPES.includes(type)) { where.push('c.case_type = ?'); args.push(type) }
  if (CASE_STATUS.includes(status)) { where.push('c.status = ?'); args.push(status) }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : ''
  const limit = clamp(url.searchParams.get('limit'), 1, 100, 50), offset = clamp(url.searchParams.get('offset'), 0, 1e6, 0)
  const total = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM cases c ${w}`).bind(...args).first()).n
  const { results } = await env.DB.prepare(`SELECT c.id, c.title, c.case_type, c.black_no, c.red_no, c.court, c.client_name, c.opponent, c.status, c.opened_on, c.updated_at,
    (SELECT COUNT(*) FROM documents d WHERE d.case_id = c.id) AS doc_count FROM cases c ${w} ORDER BY c.updated_at DESC, c.id DESC LIMIT ? OFFSET ?`).bind(...args, limit, offset).all()
  return json({ items: results, total })
}

async function createCase(env, user, request) {
  const { c, error } = caseFields(await readJson(request))
  if (error) return fail(400, error)
  const r = await env.DB.prepare(`INSERT INTO cases (title, case_type, black_no, red_no, court, client_name, opponent, status, opened_on, summary, notes, search_text, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(c.title, c.case_type, c.black_no, c.red_no, c.court, c.client_name, c.opponent, c.status, c.opened_on, c.summary, c.notes, caseSearchText(c), user.id).run()
  const id = r.meta.last_row_id
  await audit(env, user, 'case_create', 'case:' + id, c.title)
  return json({ id }, 201)
}

async function getCase(env, id) {
  const row = await env.DB.prepare('SELECT * FROM cases WHERE id = ?').bind(id).first()
  if (!row) return fail(404, 'ไม่พบคดี')
  delete row.search_text
  const { results } = await env.DB.prepare(`SELECT ${DOC_COLS} ${DOC_FROM} WHERE d.case_id = ? ORDER BY d.doc_date DESC, d.id DESC`).bind(id).all()
  return json({ case: row, docs: results })
}

async function updateCase(env, user, id, request) {
  const { c, error } = caseFields(await readJson(request))
  if (error) return fail(400, error)
  const r = await env.DB.prepare(`UPDATE cases SET title=?, case_type=?, black_no=?, red_no=?, court=?, client_name=?, opponent=?, status=?, opened_on=?, summary=?, notes=?,
    search_text=?, updated_at=datetime('now') WHERE id = ?`)
    .bind(c.title, c.case_type, c.black_no, c.red_no, c.court, c.client_name, c.opponent, c.status, c.opened_on, c.summary, c.notes, caseSearchText(c), id).run()
  if (!r.meta.changes) return fail(404, 'ไม่พบคดี')
  await audit(env, user, 'case_update', 'case:' + id, c.title)
  return json({ ok: true })
}

async function deleteCase(env, user, id) {
  if (user.role !== 'admin') return fail(403, 'เฉพาะผู้ดูแลระบบเท่านั้นที่ลบคดีได้')
  const row = await env.DB.prepare('SELECT title FROM cases WHERE id = ?').bind(id).first()
  if (!row) return fail(404, 'ไม่พบคดี')
  const { results } = await env.DB.prepare('SELECT file_key FROM documents WHERE case_id = ?').bind(id).all()
  for (let i = 0; i < results.length; i += 100) await env.FILES.delete(results.slice(i, i + 100).map(r => r.file_key))
  await env.DB.prepare('DELETE FROM cases WHERE id = ?').bind(id).run()                  // documents go with it (ON DELETE CASCADE)
  await audit(env, user, 'case_delete', 'case:' + id, `${row.title} (${results.length} ไฟล์)`)
  return json({ ok: true })
}

// ---- documents --------------------------------------------------------------------------------------
/** documents matching the words / filters; the words may hit the document or the case it belongs to */
async function queryDocs(env, url, tokens) {
  const where = [], args = []
  for (const t of tokens) { where.push('(instr(d.search_text, ?) > 0 OR instr(c.search_text, ?) > 0)'); args.push(t, t) }
  const cat = url.searchParams.get('category'), caseId = url.searchParams.get('case'), type = url.searchParams.get('type')
  const group = CATEGORY_GROUPS[url.searchParams.get('group')]
  if (CATEGORIES.includes(cat)) { where.push('d.category = ?'); args.push(cat) }
  else if (group) { where.push(`d.category IN (${group.map(() => '?').join(',')})`); args.push(...group) }
  if (caseId === 'none') where.push('d.case_id IS NULL')
  else if (idOf(caseId)) { where.push('d.case_id = ?'); args.push(idOf(caseId)) }
  if (CASE_TYPES.includes(type)) { where.push('c.case_type = ?'); args.push(type) }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : ''
  const limit = clamp(url.searchParams.get('limit'), 1, 100, 30), offset = clamp(url.searchParams.get('offset'), 0, 1e6, 0)
  const total = (await env.DB.prepare(`SELECT COUNT(*) AS n ${DOC_FROM} ${w}`).bind(...args).first()).n
  const { results } = await env.DB.prepare(`SELECT ${DOC_COLS} ${DOC_FROM} ${w} ORDER BY d.created_at DESC, d.id DESC LIMIT ? OFFSET ?`).bind(...args, limit, offset).all()
  return { items: results, total }
}

async function listDocs(env, url) {
  return json(await queryDocs(env, url, searchTokens(url.searchParams.get('q'))))
}

async function search(env, url) {
  const q = url.searchParams.get('q') || '', tokens = searchTokens(q)
  if (!tokens.length) return json({ docs: [], cases: [], total: 0 })
  const { items, total } = await queryDocs(env, url, tokens)
  if (items.length) {
    const ids = items.map(d => d.id)
    const { results } = await env.DB.prepare(`SELECT id, text_content FROM documents WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()
    const text = new Map(results.map(r => [r.id, r.text_content]))
    for (const d of items) d.snippet = snippet(text.get(d.id), tokens) || snippet(d.title + ' ' + d.tags, tokens)
  }
  const where = tokens.map(() => 'instr(search_text, ?) > 0').join(' AND ')
  const cases = (await env.DB.prepare(`SELECT id, title, case_type, black_no, red_no, court, client_name, status, summary, notes FROM cases WHERE ${where} ORDER BY updated_at DESC LIMIT 10`).bind(...tokens).all()).results
  for (const k of cases) { k.snippet = snippet(k.summary + ' ' + k.notes, tokens); delete k.summary; delete k.notes }
  return json({ docs: items, cases, total })
}

async function getDoc(env, id) {
  const d = await env.DB.prepare(`SELECT ${DOC_COLS}, d.text_content AS text ${DOC_FROM} WHERE d.id = ?`).bind(id).first()
  return d ? json({ doc: d }) : fail(404, 'ไม่พบเอกสาร')
}

async function uploadDoc(env, user, request) {
  let form
  try { form = await request.formData() } catch { return fail(400, 'อ่านข้อมูลที่อัปโหลดไม่ได้') }
  const file = form.get('file')
  if (!(file instanceof File) || !file.name) return fail(400, 'ไม่พบไฟล์')
  if (file.size === 0) return fail(400, 'ไฟล์ว่างเปล่า')
  if (file.size > MAX_FILE_BYTES) return fail(413, `ไฟล์ใหญ่เกิน ${MAX_FILE_BYTES / 1048576} MB`)
  const ext = extOf(file.name)
  if (!FILE_TYPES[ext]) return fail(400, 'ชนิดไฟล์นี้ไม่รองรับ (รองรับ PDF, Word, Excel, PowerPoint, รูปภาพ, txt, rtf)')
  const fileName = safeFileName(file.name)
  const title = str(form.get('title'), 200) || fileName.replace(/\.[^.]+$/, '')
  const category = str(form.get('category'), 30) || 'other'
  if (!CATEGORIES.includes(category)) return fail(400, 'หมวดเอกสารไม่ถูกต้อง')
  const docDate = str(form.get('doc_date'), 10)
  if (!isDate(docDate)) return fail(400, 'รูปแบบวันที่ไม่ถูกต้อง')
  const tags = str(form.get('tags'), 300)
  let caseId = null
  if (str(form.get('case_id'), 12)) {
    caseId = idOf(form.get('case_id'))
    if (!caseId || !(await env.DB.prepare('SELECT 1 FROM cases WHERE id = ?').bind(caseId).first())) return fail(400, 'ไม่พบคดีที่เลือก')
  }
  const text = String(form.get('text') ?? '').replace(/\u0000/g, '').slice(0, MAX_TEXT_CHARS)
  const key = 'docs/' + crypto.randomUUID()
  await env.FILES.put(key, file.stream(), { httpMetadata: { contentType: FILE_TYPES[ext][0] } })
  try {
    const r = await env.DB.prepare(`INSERT INTO documents (case_id, title, category, doc_date, tags, file_key, file_name, mime, size, text_content, search_text, uploaded_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(caseId, title, category, docDate, tags, key, fileName, FILE_TYPES[ext][0], file.size, text, normalize([title, tags, fileName, text].join(' ')), user.id).run()
    if (caseId) await env.DB.prepare("UPDATE cases SET updated_at = datetime('now') WHERE id = ?").bind(caseId).run()
    await audit(env, user, 'doc_upload', 'doc:' + r.meta.last_row_id, fileName)
    return json({ id: r.meta.last_row_id, hasText: text.length > 0 }, 201)
  } catch (e) {
    await env.FILES.delete(key)
    throw e
  }
}

async function updateDoc(env, user, id, request) {
  const row = await env.DB.prepare('SELECT title, tags, file_name, text_content, case_id FROM documents WHERE id = ?').bind(id).first()
  if (!row) return fail(404, 'ไม่พบเอกสาร')
  const body = await readJson(request)
  const title = str(body.title, 200) || row.title
  const category = str(body.category, 30)
  if (!CATEGORIES.includes(category)) return fail(400, 'หมวดเอกสารไม่ถูกต้อง')
  const docDate = str(body.doc_date, 10)
  if (!isDate(docDate)) return fail(400, 'รูปแบบวันที่ไม่ถูกต้อง')
  const tags = str(body.tags, 300)
  let caseId = null
  if (body.case_id) {
    caseId = idOf(body.case_id)
    if (!caseId || !(await env.DB.prepare('SELECT 1 FROM cases WHERE id = ?').bind(caseId).first())) return fail(400, 'ไม่พบคดีที่เลือก')
  }
  const text = typeof body.text === 'string' ? body.text.replace(/\u0000/g, '').slice(0, MAX_TEXT_CHARS) : row.text_content
  await env.DB.prepare('UPDATE documents SET title=?, category=?, doc_date=?, tags=?, case_id=?, text_content=?, search_text=? WHERE id = ?')
    .bind(title, category, docDate, tags, caseId, text, normalize([title, tags, row.file_name, text].join(' ')), id).run()
  await audit(env, user, 'doc_update', 'doc:' + id, title)
  return json({ ok: true })
}

async function deleteDoc(env, user, id) {
  if (!canDelete(user)) return fail(403, 'ไม่มีสิทธิ์ลบเอกสาร')
  const row = await env.DB.prepare('SELECT file_key, file_name FROM documents WHERE id = ?').bind(id).first()
  if (!row) return fail(404, 'ไม่พบเอกสาร')
  await env.DB.prepare('DELETE FROM documents WHERE id = ?').bind(id).run()
  await env.FILES.delete(row.file_key)
  await audit(env, user, 'doc_delete', 'doc:' + id, row.file_name)
  return json({ ok: true })
}

async function sendFile(env, user, id, request, url) {
  const row = await env.DB.prepare('SELECT file_key, file_name, mime FROM documents WHERE id = ?').bind(id).first()
  if (!row) return fail(404, 'ไม่พบเอกสาร')
  const range = request.headers.get('Range')
  const obj = await env.FILES.get(row.file_key, range ? { range: request.headers } : undefined)
  if (!obj) return fail(404, 'ไม่พบไฟล์ในที่เก็บ')
  const inline = FILE_TYPES[extOf(row.file_name)]?.[1] && url.searchParams.get('download') !== '1'
  const headers = new Headers({
    'Content-Type': row.mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(row.file_name)}`,
  })
  let status = 200
  if (range && obj.range && 'offset' in obj.range) {
    const { offset, length } = obj.range
    headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${obj.size}`)
    headers.set('Content-Length', String(length))
    status = 206
  } else headers.set('Content-Length', String(obj.size))
  if (!range || /bytes=0-/.test(range)) await audit(env, user, inline ? 'doc_view' : 'doc_download', 'doc:' + id, row.file_name)
  return new Response(obj.body, { status, headers })
}

// ---- members (administrator only) -------------------------------------------------------------------
async function listUsers(env) {
  const { results } = await env.DB.prepare('SELECT id, email, name, role, active, last_login FROM users ORDER BY active DESC, role, email').all()
  return json({ items: results })
}

async function createUser(env, admin, request) {
  const body = await readJson(request)
  const email = normEmail(body.email), name = str(body.name, 100), role = str(body.role, 10) || 'staff'
  if (!email) return fail(400, 'รูปแบบอีเมลไม่ถูกต้อง')
  if (!ROLES.includes(role)) return fail(400, 'บทบาทไม่ถูกต้อง')
  if (await env.DB.prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first()) return fail(409, 'อีเมลนี้มีอยู่ในรายชื่อแล้ว')
  const r = await env.DB.prepare('INSERT INTO users (email, name, role) VALUES (?, ?, ?)').bind(email, name, role).run()
  await audit(env, admin, 'user_create', 'user:' + r.meta.last_row_id, `${email} (${role})`)
  return json({ id: r.meta.last_row_id }, 201)
}

async function updateUser(env, admin, id, request) {
  if (id === admin.id) return fail(400, 'แก้ไขบัญชีของตัวเองไม่ได้')
  const row = await env.DB.prepare('SELECT email FROM users WHERE id = ?').bind(id).first()
  if (!row) return fail(404, 'ไม่พบสมาชิก')
  const body = await readJson(request)
  const name = str(body.name, 100), role = str(body.role, 10), active = body.active ? 1 : 0
  if (!ROLES.includes(role)) return fail(400, 'บทบาทไม่ถูกต้อง')
  await env.DB.prepare('UPDATE users SET name = ?, role = ?, active = ? WHERE id = ?').bind(name, role, active, id).run()
  await audit(env, admin, 'user_update', 'user:' + id, `${row.email} role=${role} active=${active}`)
  return json({ ok: true })
}
