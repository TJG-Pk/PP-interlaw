// InterLaw Co. - single-page app (no build step). All text from the server is inserted with textContent, never as HTML.
import { ART } from '/art.js'

const CAT = {
  case_file: 'สำนวนคดี', pleading: 'คำฟ้อง/คำร้อง/คำให้การ', court_order: 'คำสั่งศาล', judgment: 'คำพิพากษา', appeal: 'ฎีกา/อุทธรณ์',
  power_of_attorney: 'ใบแต่งทนาย', notice: 'โนติส/หนังสือบอกกล่าว', contract: 'สัญญา', other: 'เอกสารอื่นๆ',
  court_form: 'แบบพิมพ์ศาล', template: 'เทมเพลตสำนักงาน',
}
// Three groups instead of a long flat list (keep in step with CATEGORY_GROUPS in src/lib.js).
const GROUPS = [
  { key: 'case', label: 'เอกสารคดี', icon: 'cases', cats: ['case_file', 'pleading', 'court_order', 'judgment', 'appeal'] },
  { key: 'work', label: 'เอกสารทำงาน', icon: 'folder', cats: ['power_of_attorney', 'notice', 'contract', 'other'] },
  { key: 'forms', label: 'แบบฟอร์มและเทมเพลต', icon: 'form', cats: ['court_form', 'template'] },
]
const groupOf = cat => GROUPS.find(g => g.cats.includes(cat))?.key || ''
const TYPE = { civil: 'แพ่ง', criminal: 'อาญา', contract: 'สัญญา', business: 'ธุรกิจ', other: 'อื่นๆ' }
const STATUS = { open: 'กำลังดำเนินการ', closed: 'ปิดคดีแล้ว' }
const ROLE = { admin: 'ผู้ดูแลระบบ', lawyer: 'ทนายความ', staff: 'ผู้ช่วย/พนักงาน' }
const ACTION = {
  login: 'เข้าสู่ระบบ', login_failed: 'เข้าสู่ระบบไม่สำเร็จ', case_create: 'เพิ่มคดี', case_update: 'แก้ไขคดี', case_delete: 'ลบคดี',
  doc_upload: 'อัปโหลดเอกสาร', doc_update: 'แก้ไขเอกสาร', doc_delete: 'ลบเอกสาร', doc_view: 'เปิดดูเอกสาร', doc_download: 'ดาวน์โหลดเอกสาร',
  user_create: 'เพิ่มสมาชิก', user_update: 'แก้ไขสมาชิก',
}
const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
const GRID = 12, ROWS = 30

const ICONS = {
  home: '<path d="M3 11.5L12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/>',
  cases: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V7M3 13h18"/>',
  file: '<path d="M14 3H7.5A2.5 2.5 0 005 5.5v13A2.5 2.5 0 007.5 21h9a2.5 2.5 0 002.5-2.5V8z"/><path d="M14 3v5h5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5L16 16"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c0-3.6 3.4-5.5 7.5-5.5s7.5 1.9 7.5 5.5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.4 2.9-5.2 6.5-5.2s6.5 1.8 6.5 5.2M16 4.8a3.5 3.5 0 010 6.4M18.5 15.2c2 .6 3.2 2 3.2 4.8"/>',
  folder: '<path d="M3.5 7.5A2.5 2.5 0 016 5h3.5l2 2.5H18a2.5 2.5 0 012.5 2.5v7.5A2.5 2.5 0 0118 20H6a2.5 2.5 0 01-2.5-2.5z"/>',
  form: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3.5h6V4M8.5 11h7M8.5 15h5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  tag: '<path d="M3.5 12.5V4.5a1 1 0 011-1h8l8 8-9 9z"/><circle cx="8" cy="8" r="1.3"/>', edit: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/>',
  logout: '<path d="M10 4.5H5v15h5M15 8l4 4-4 4M19 12H9"/>', down: '<path d="M12 4v12M6.5 11.5L12 17l5.5-5.5M5 20h14"/>',
}
function icon(name) {
  const t = document.createElement('template')
  t.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`
  return t.content.firstChild
}

// ---- helpers ----------------------------------------------------------------------------------------
function h(tag, props, ...kids) {
  const el = document.createElement(tag)
  let value
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue
    if (k === 'class') el.className = v
    else if (k === 'value') value = v
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (['checked', 'selected', 'disabled', 'required', 'multiple', 'open'].includes(k)) el[k] = true
    else el.setAttribute(k, v === true ? '' : v)
  }
  for (const kid of kids.flat(Infinity)) { if (kid == null || kid === false) continue; el.append(kid.nodeType ? kid : document.createTextNode(String(kid))) }
  if (value !== undefined) el.value = value
  return el
}
const $app = document.getElementById('app')
let me = null, main = null, renderToken = 0

const fmtDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${+m[1] + 543}` : '' }
const fmtDT = s => { if (!s) return ''; const d = new Date(String(s).replace(' ', 'T') + 'Z'); return isNaN(d) ? '' : d.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) }
const fmtSize = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'
const extOf = name => (/\.([A-Za-z0-9]{1,5})$/.exec(name || '') || [, ''])[1].toLowerCase()
const caseNo = c => [c.black_no && 'ดำ ' + c.black_no, c.red_no && 'แดง ' + c.red_no].filter(Boolean).join(' · ')
const canDelete = () => me && (me.role === 'admin' || me.role === 'lawyer')
const greeting = () => { const hr = new Date().getHours(); return hr < 12 ? 'สวัสดีตอนเช้า' : hr < 17 ? 'สวัสดีตอนบ่าย' : 'สวัสดีตอนเย็น' }

function toast(msg, bad = false) {
  const el = h('div', { class: bad ? 'bad' : '' }, msg)
  document.getElementById('toast').append(el)
  setTimeout(() => el.remove(), bad ? 6000 : 3000)
}

async function api(path, opts = {}) {
  const init = { credentials: 'same-origin', method: opts.method || 'GET', headers: {} }
  if (opts.json !== undefined) { init.body = JSON.stringify(opts.json); init.headers['Content-Type'] = 'application/json' }
  if (opts.body) init.body = opts.body
  const r = await fetch('/api' + path, init)
  if (r.status === 401) { location.href = '/'; throw new Error('หมดอายุการเข้าสู่ระบบ') }
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(data.error || 'เกิดข้อผิดพลาด (' + r.status + ')')
  return data
}
const qs = o => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v !== '' && v != null && v !== 0) p.set(k, v); const s = p.toString(); return s ? '?' + s : '' }

/** text with \u0001hit\u0002 markers -> nodes with <mark> */
function marked(text) {
  return String(text || '').split(/(\u0001[^\u0002]*\u0002)/).filter(Boolean).map(p => p.startsWith('\u0001') ? h('mark', {}, p.slice(1, -1)) : p)
}

function select(options, value, props = {}) {
  return h('select', { ...props, value }, Object.entries(options).map(([k, v]) => h('option', { value: k }, v)))
}
function field(label, input, id) { return h('div', { class: 'field' }, h('label', { for: id }, label), input) }

/** pill buttons that behave like a radio group; `.value` reads and sets the choice */
function pills(options, value) {
  const el = h('div', { class: 'pills', role: 'radiogroup' })
  let cur = value
  const draw = () => el.replaceChildren(...Object.entries(options).map(([k, v]) =>
    h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === cur), class: 'pill' + (k === cur ? ' on' : ''), onclick: () => { cur = k; draw() } }, v)))
  Object.defineProperty(el, 'value', { get: () => cur, set: v => { cur = v; draw() } })
  draw()
  return el
}
/** a scrolling row of filter chips */
function chips(options, value, onPick, cls = '') {
  const wrap = h('div', { class: 'chips ' + cls })
  const draw = () => wrap.replaceChildren(...Object.entries(options).map(([k, v]) =>
    h('button', { type: 'button', class: 'chip' + (k === value ? ' on' : ''), onclick: () => { value = k; draw(); onPick(k) } }, v)))
  draw()
  return wrap
}

/** category chooser for forms: the three groups, each with its categories as pills; `.value` is the chosen category */
function catPicker(value) {
  const root = h('div', { class: 'catpicker', role: 'radiogroup' })
  let cur = value
  const draw = () => root.replaceChildren(...GROUPS.map(g => h('div', { class: 'cgroup' }, h('div', { class: 'cg-label' }, g.label),
    h('div', { class: 'pills' }, g.cats.map(k => h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === cur), class: 'pill' + (k === cur ? ' on' : ''), onclick: () => { cur = k; draw() } }, CAT[k]))))))
  Object.defineProperty(root, 'value', { get: () => cur, set: v => { cur = v; draw() } })
  draw()
  return root
}

/** group -> category filter. With `counts` the groups are shown as big tiles (document library), otherwise as chips. */
function catFilter(state, onChange, counts) {
  const wrap = h('div', { class: 'catfilter' })
  const pick = (group, category = '') => { state.group = group; state.category = category; draw(); onChange() }
  const n = ks => ks.reduce((a, k) => a + (counts?.[k] || 0), 0)
  function draw() {
    const g = GROUPS.find(x => x.key === state.group)
    const top = counts
      ? h('div', { class: 'gtiles' }, [{ key: '', label: 'ทั้งหมด', icon: 'file', cats: Object.keys(CAT) }, ...GROUPS].map(x =>
        h('button', { type: 'button', class: 'gtile' + (x.key === state.group ? ' on' : ''), onclick: () => pick(x.key) }, icon(x.icon), h('div', { class: 'gt' }, x.label), h('div', { class: 'gn' }, n(x.cats) + ' ไฟล์'))))
      : chips({ '': 'ทั้งหมด', ...Object.fromEntries(GROUPS.map(x => [x.key, x.label])) }, state.group, k => pick(k))
    const subs = g ? chips({ '': 'ทั้งกลุ่ม', ...Object.fromEntries(g.cats.map(k => [k, CAT[k] + (counts ? ' ' + (counts[k] || 0) : '')])) }, state.category, k => { state.category = k; draw(); onChange() }, 'sm') : null
    wrap.replaceChildren(...[top, subs].filter(Boolean))
    wrap.querySelector('.gtile.on')?.scrollIntoView({ inline: 'center', block: 'nearest' })     // keep the chosen tile visible on a phone
  }
  draw()
  return wrap
}

function modal(title, body, foot) {
  const dlg = h('dialog', {},
    h('div', { class: 'dlg-head' }, h('button', { class: 'ibtn', type: 'button', 'aria-label': 'ปิด', onclick: () => dlg.close() }, icon('back')), h('h2', {}, title), h('span', {})),
    h('div', { class: 'dlg-body' }, body))
  if (foot) dlg.append(h('div', { class: 'dlg-foot' }, foot(dlg)))
  dlg.addEventListener('close', () => dlg.remove())
  document.body.append(dlg)
  dlg.showModal()
  return dlg
}

const navbar = (title, backHref, right) => h('div', { class: 'navbar' }, h('a', { class: 'ibtn', href: backHref, 'aria-label': 'กลับ' }, icon('back')), h('div', { class: 'ttl' }, title), right || h('span', {}))
const cta = (...btns) => h('div', { class: 'cta' }, h('div', { class: 'cta-in' }, btns))
const emptyBox = text => h('div', { class: 'empty' }, text)
const profileBtn = () => h('button', { class: 'ibtn', type: 'button', 'aria-label': 'บัญชีของฉัน', onclick: profileDialog }, icon('user'))

function profileDialog() {
  modal('บัญชีของฉัน', h('div', {},
    h('div', { class: 'profile' }, h('div', { class: 'avatar' }, (me.name || me.email).slice(0, 1).toUpperCase()), h('h2', {}, me.name || me.email), h('div', { class: 'muted small' }, me.email + ' · ' + ROLE[me.role])),
    me.role === 'admin' ? h('a', { class: 'btn block', href: '#/members', onclick: () => document.querySelector('dialog')?.close() }, icon('users'), 'จัดการสมาชิกและประวัติการใช้งาน') : null),
  dlg => [h('a', { class: 'btn danger', href: '/__logout' }, icon('logout'), 'ออกจากระบบ')])
}

// ---- cards and rows ---------------------------------------------------------------------------------
const TINTS = ['t1', 't2', 't3', 't4']
const docThumb = d => h('div', { class: 'thumb ' + TINTS[Math.max(0, Object.keys(CAT).indexOf(d.category)) % 4] }, icon('file'), h('span', {}, extOf(d.file_name) || 'file'))
const caseThumb = c => h('div', { class: 'thumb ' + TINTS[Math.max(0, Object.keys(TYPE).indexOf(c.case_type)) % 4] }, h('span', {}, TYPE[c.case_type]))

function docCard(d) {
  return h('a', { class: 'dcard', href: '#/doc/' + d.id }, docThumb(d),
    h('div', { class: 'meta' }, h('div', { class: 'txt' }, h('div', { class: 't' }, d.title), h('div', { class: 's' }, (CAT[d.category] || '') + (d.doc_date ? ' · ' + fmtDate(d.doc_date) : ''))), h('span', { class: 'go' }, icon('arrow'))))
}
function docRow(d) {
  return h('a', { class: 'rowitem', href: '#/doc/' + d.id }, docThumb(d),
    h('div', { class: 'grow' }, h('div', { class: 't' }, d.title),
      h('div', { class: 's' }, [CAT[d.category], d.case_id ? d.case_title : 'เอกสารทั่วไป', fmtDate(d.doc_date), fmtSize(d.size)].filter(Boolean).join(' · ')),
      d.snippet ? h('div', { class: 'snip' }, marked(d.snippet)) : null),
    h('span', { class: 'go' }, icon('arrow')))
}
function caseRow(c) {
  return h('a', { class: 'rowitem', href: '#/case/' + c.id }, caseThumb(c),
    h('div', { class: 'grow' }, h('div', { class: 't' }, c.title),
      h('div', { class: 's' }, [caseNo(c), c.court, c.client_name && 'ลูกความ: ' + c.client_name].filter(Boolean).join(' · ')),
      h('div', { class: 's' }, h('span', { class: 'tag ' + c.status }, STATUS[c.status]), c.doc_count != null ? '  ' + c.doc_count + ' เอกสาร' : ''),
      c.snippet ? h('div', { class: 'snip' }, marked(c.snippet)) : null),
    h('span', { class: 'go' }, icon('arrow')))
}
const searchPill = (input, onSubmit, button) => h('form', { class: 'searchpill', onsubmit: e => { e.preventDefault(); onSubmit && onSubmit() } }, icon('search'), input, button || null)

/** document grid with category chips; `withFilter` adds a live text filter */
async function docBrowser({ group = '', category = '', q = '', withFilter = false, tiles = false }) {
  const counts = tiles ? Object.fromEntries((await api('/stats')).categories.map(c => [c.category, c.n])) : null
  const state = { group: category ? groupOf(category) : group, category, q, offset: 0 }
  const grid = h('div', { class: 'dgrid' }), empty = emptyBox('ยังไม่มีเอกสาร'), more = h('div', { class: 'more' })
  const input = h('input', { type: 'search', value: q, placeholder: 'กรองด้วยคำค้น…', 'aria-label': 'กรองเอกสาร' })
  async function load(reset) {
    if (reset) state.offset = 0
    state.q = input.value
    const r = await api('/docs' + qs({ q: state.q, group: state.group, category: state.category, limit: GRID, offset: state.offset }))
    const cards = r.items.map(docCard)
    if (reset) grid.replaceChildren(...cards); else grid.append(...cards)
    empty.classList.toggle('hidden', r.total > 0)
    empty.textContent = state.q || state.category || state.group ? 'ไม่พบเอกสาร' : 'ยังไม่มีเอกสาร กด “+” เพื่ออัปโหลด'
    state.offset += r.items.length
    more.replaceChildren(state.offset < r.total ? h('button', { class: 'btn', onclick: () => load(false).catch(e => toast(e.message, true)) }, 'ดูเพิ่มเติม') : '')
  }
  let t; input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => load(true).catch(e => toast(e.message, true)), 250) })
  const el = h('div', {}, withFilter ? searchPill(input) : null, catFilter(state, () => load(true).catch(e => toast(e.message, true)), counts), grid, empty, more)
  el.reload = () => load(true)
  await load(true)
  return el
}

// ---- text extraction (in the browser, so search can look inside documents) ---------------------------
let pdfjs = null
function loadScript(src) {
  return new Promise((ok, no) => { const s = h('script', { src }); s.onload = ok; s.onerror = () => no(new Error('โหลด ' + src + ' ไม่ได้')); document.head.append(s) })
}
async function extractText(file) {
  const ext = extOf(file.name)
  let text = ''
  if (ext === 'txt') text = await file.text()
  else if (ext === 'pdf') {
    pdfjs ||= await import('/vendor/pdf.min.mjs')
    pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs'
    const task = pdfjs.getDocument({ data: await file.arrayBuffer() })
    const doc = await task.promise
    for (let i = 1; i <= doc.numPages && text.length < 300000; i++) {
      const tc = await (await doc.getPage(i)).getTextContent()
      text += tc.items.map(t => t.str + (t.hasEOL ? '\n' : '')).join('') + '\n'
    }
    try { await task.destroy() } catch { /* the text is already read */ }
  } else if (ext === 'docx') {
    if (!window.mammoth) await loadScript('/vendor/mammoth.browser.min.js')
    text = (await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value
  }
  return text.replace(/\u0000/g, '').slice(0, 300000)
}

// ---- upload sheet (laid out like a cart: items, options, summary, one big button) --------------------
async function uploadDialog({ caseId = '', done }) {
  const cases = (await api('/cases' + qs({ limit: 100 }))).items
  const cat = catPicker(caseId ? 'case_file' : 'court_form')
  const caseSel = h('select', { id: 'u-case', value: String(caseId || '') }, h('option', { value: '' }, 'ไม่ผูกกับคดี (เอกสารใช้งานทั่วไป)'),
    cases.map(c => h('option', { value: String(c.id) }, c.title + (caseNo(c) ? ' · ' + caseNo(c) : ''))))
  const date = h('input', { id: 'u-date', type: 'date' })
  const tags = h('input', { id: 'u-tags', maxlength: 300, placeholder: 'แท็ก เช่น ฎีกา 1234/2560, ที่ดิน' })
  const title = h('input', { id: 'u-title', maxlength: 200, placeholder: 'ถ้าเว้นว่างจะใช้ชื่อไฟล์' })
  const titleBox = field('ชื่อเอกสาร', title, 'u-title'); titleBox.classList.add('hidden')
  const input = h('input', { type: 'file', multiple: true, class: 'hidden', accept: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.rtf,.odt,.jpg,.jpeg,.png,.tif,.tiff' })
  const list = h('ul', { class: 'files' }), sumCount = h('b', {}, '0'), sumSize = h('b', {}, '0 KB'), sumTotal = h('b', {}, 'ยังไม่ได้เลือกไฟล์')
  let chosen = [], busy = false, uploaded = 0
  const redraw = () => {
    list.replaceChildren(...chosen.map((f, i) => h('li', {}, h('div', { class: 'thumb t1' }, extOf(f.name) || 'file'),
      h('div', { class: 'nm' }, f.name, h('small', {}, fmtSize(f.size))), h('span', { class: 'st small' }),
      h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'เอาออก', onclick: () => { if (busy) return; chosen.splice(i, 1); redraw() } }, icon('x')))))
    titleBox.classList.toggle('hidden', chosen.length !== 1)
    sumCount.textContent = String(chosen.length); sumSize.textContent = fmtSize(chosen.reduce((a, f) => a + f.size, 0))
    sumTotal.textContent = chosen.length ? `${chosen.length} ไฟล์` : 'ยังไม่ได้เลือกไฟล์'
  }
  const setFiles = fs => { chosen = [...chosen, ...fs]; redraw() }
  input.addEventListener('change', () => { setFiles(input.files); input.value = '' })
  const drop = h('div', { class: 'drop', tabindex: '0', role: 'button', onclick: () => input.click(), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click() } } },
    'แตะเพื่อเลือกไฟล์ หรือลากมาวางที่นี่', h('div', { class: 'small' }, 'PDF, Word, Excel, PowerPoint, รูปภาพ, txt · ไม่เกิน 25 MB ต่อไฟล์'))
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over') })
  drop.addEventListener('dragleave', () => drop.classList.remove('over'))
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); setFiles(e.dataTransfer.files) })

  const body = h('div', {}, drop, input, list, titleBox,
    h('div', { class: 'field' }, h('div', { class: 'lbl' }, 'หมวดเอกสาร'), cat),
    field('คดี', caseSel, 'u-case'), field('วันที่ของเอกสาร', date, 'u-date'),
    h('div', { class: 'field' }, h('div', { class: 'tagrow' }, icon('tag'), tags)),
    h('div', { class: 'sum' }, h('span', {}, 'จำนวนไฟล์'), sumCount), h('div', { class: 'sum' }, h('span', {}, 'ขนาดรวม'), sumSize),
    h('div', { class: 'sum total' }, h('span', {}, 'พร้อมอัปโหลด'), sumTotal))

  modal('อัปโหลดเอกสาร', body, dlg => {
    const go = h('button', { class: 'btn primary', type: 'button' }, 'อัปโหลด', icon('arrow'))
    go.addEventListener('click', async () => {
      if (busy) return
      if (!chosen.length) return toast('กรุณาเลือกไฟล์ก่อน', true)
      busy = true; go.disabled = true
      const rows = [...list.children]
      for (let i = 0; i < chosen.length; i++) {
        const f = chosen[i], st = rows[i].querySelector('.st')
        if (st.classList.contains('ok')) continue
        try {
          st.className = 'st small'; st.textContent = 'อ่านข้อความ…'
          let text = ''
          try { text = await extractText(f) } catch (e) { console.warn('extract', e) }
          st.textContent = 'อัปโหลด…'
          const fd = new FormData()
          fd.append('file', f); fd.append('category', cat.value); fd.append('case_id', caseSel.value); fd.append('doc_date', date.value); fd.append('tags', tags.value)
          if (chosen.length === 1 && title.value.trim()) fd.append('title', title.value.trim())
          fd.append('text', text)
          await api('/docs', { method: 'POST', body: fd })
          uploaded++
          const readable = ['pdf', 'docx', 'txt'].includes(extOf(f.name))
          st.className = 'st small ' + (text || !readable ? 'ok' : 'warn')
          st.textContent = text ? 'สำเร็จ · ค้นในเนื้อหาได้' : readable ? 'สำเร็จ · ไม่พบข้อความ (ไฟล์สแกน?)' : 'สำเร็จ · ค้นจากชื่อ/แท็ก'
        } catch (e) { st.className = 'st small err'; st.textContent = e.message }
      }
      busy = false; go.disabled = false
      if (uploaded) { toast(`อัปโหลดแล้ว ${uploaded} ไฟล์`); done && done() }
    })
    return [go]
  })
}

// ---- case sheet -------------------------------------------------------------------------------------
function caseDialog(existing, done) {
  const c = existing || { title: '', case_type: 'civil', status: 'open', black_no: '', red_no: '', court: '', client_name: '', opponent: '', opened_on: '', summary: '', notes: '' }
  const f = {
    title: h('input', { id: 'c-title', value: c.title, maxlength: 200, required: true }),
    case_type: pills(TYPE, c.case_type), status: pills(STATUS, c.status),
    black_no: h('input', { id: 'c-black', value: c.black_no, maxlength: 60, placeholder: 'เช่น พ.123/2568' }), red_no: h('input', { id: 'c-red', value: c.red_no, maxlength: 60 }),
    court: h('input', { id: 'c-court', value: c.court, maxlength: 120 }), opened_on: h('input', { id: 'c-date', type: 'date', value: c.opened_on }),
    client_name: h('input', { id: 'c-client', value: c.client_name, maxlength: 160 }), opponent: h('input', { id: 'c-opp', value: c.opponent, maxlength: 160 }),
    summary: h('textarea', { id: 'c-sum', value: c.summary, maxlength: 6000, placeholder: 'ข้อเท็จจริงโดยย่อ ประเด็นกฎหมาย ผลคดี — ใช้ค้นหางานที่คล้ายกันภายหลัง' }),
    notes: h('textarea', { id: 'c-notes', value: c.notes, maxlength: 6000 }),
  }
  modal(existing ? 'แก้ไขคดี' : 'เพิ่มคดี', h('div', {},
    field('ชื่อเรื่อง *', f.title, 'c-title'),
    h('div', { class: 'field' }, h('div', { class: 'lbl' }, 'ประเภทคดี'), f.case_type),
    h('div', { class: 'field' }, h('div', { class: 'lbl' }, 'สถานะ'), f.status),
    h('div', { class: 'row2' }, field('เลขคดีดำ', f.black_no, 'c-black'), field('เลขคดีแดง', f.red_no, 'c-red')),
    h('div', { class: 'row2' }, field('ศาล', f.court, 'c-court'), field('วันที่รับเรื่อง', f.opened_on, 'c-date')),
    h('div', { class: 'row2' }, field('ลูกความ', f.client_name, 'c-client'), field('คู่ความอีกฝ่าย', f.opponent, 'c-opp')),
    field('สรุปเรื่อง / ผลคดี', f.summary, 'c-sum'), field('หมายเหตุ', f.notes, 'c-notes')),
  dlg => {
    const save = h('button', { class: 'btn primary', type: 'button' }, 'บันทึก', icon('arrow'))
    save.addEventListener('click', async () => {
      const data = Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value]))
      if (!data.title.trim()) return toast('กรุณาใส่ชื่อเรื่อง', true)
      save.disabled = true
      try {
        const r = await api(existing ? '/cases/' + existing.id : '/cases', { method: existing ? 'PUT' : 'POST', json: data })
        dlg.close(); toast('บันทึกแล้ว'); done(existing ? existing.id : r.id)
      } catch (e) { toast(e.message, true); save.disabled = false }
    })
    return [save]
  })
}

// ---- pages ------------------------------------------------------------------------------------------
/**
 * 3D "cover flow" menu: glass cards in a row, the chosen one in front, the others tilted back.
 * Choose with a tap on a side card, the arrows, the dots, a swipe left/right, or the arrow keys; tap the front card to open it.
 * The page background slides with the choice (CSS variable --flow).
 */
/** a picture from art.js (trusted static SVG) */
function pic(key) { const t = document.createElement('template'); t.innerHTML = ART[key] || ''; return t.content.firstChild || document.createTextNode('') }

function flowMenu(items) {
  const n = items.length
  let cur = 0, dir = 1, dragX = null, swiped = false
  try { cur = Math.min(n - 1, Math.max(0, Number(sessionStorage.getItem('il_flow')) || 0)) } catch { /* storage unavailable */ }
  const cards = items.map((it, i) => h('button', { type: 'button', class: 'fcard', 'aria-label': it.title, onclick: () => { if (swiped) return; if (i === cur) location.hash = it.href; else step(i - cur) } },
    h('div', { class: 'art ' + TINTS[i % 4] }, pic(it.art), h('span', { class: 'cnt' }, it.count)),
    h('div', { class: 'tx' }, h('b', {}, it.title), h('span', {}, it.desc)),
    h('span', { class: 'open' }, 'เปิด', icon('arrow'))))
  const stage = h('div', { class: 'flow-stage', tabindex: '0', role: 'group', 'aria-roledescription': 'carousel', 'aria-label': 'เมนูหลัก' }, cards)
  const mid = h('div', { class: 'mid' }), dots = h('div', { class: 'fdots' })
  const arrows = []
  const btn = (cls, label, ic, d) => { const b = h('button', { type: 'button', class: cls, 'aria-label': label, onclick: () => step(d) }, icon(ic)); arrows.push([b, d]); return b }
  const bar = h('div', { class: 'flow-bar' }, btn('ibtn', 'ก่อนหน้า', 'back', -1), mid, btn('ibtn', 'ถัดไป', 'next', 1))

  function paint() {
    cards.forEach((c, i) => {
      const d = i - cur, a = Math.abs(d)
      c.style.setProperty('--d', d); c.style.setProperty('--a', Math.min(a, 3))
      c.classList.toggle('far', a >= 3); c.classList.toggle('now', d === 0)
      c.tabIndex = d === 0 ? 0 : -1; c.setAttribute('aria-hidden', a >= 3 ? 'true' : 'false')
    })
    const it = items[cur]
    mid.replaceChildren(h('span', { class: 'ico' }, icon(it.icon)), h('div', { class: 'tx' + (dir < 0 ? ' from-l' : '') }, h('b', {}, it.title), h('small', {}, it.count)))
    dots.replaceChildren(...items.map((x, i) => h('button', { type: 'button', class: i === cur ? 'on' : '', 'aria-label': x.title, onclick: () => step(i - cur) })))
    for (const [b, d] of arrows) b.disabled = cur + d < 0 || cur + d >= n          // stops at the first / last card
    document.documentElement.style.setProperty('--flow', cur)
    try { sessionStorage.setItem('il_flow', String(cur)) } catch { /* ignore */ }
  }
  function step(d) { const to = cur + d; if (!d || to < 0 || to >= n) return; dir = d > 0 ? 1 : -1; cur = to; paint() }

  stage.addEventListener('pointerdown', e => { dragX = e.clientX; swiped = false })
  stage.addEventListener('pointerup', e => {
    if (dragX == null) return
    const dx = e.clientX - dragX; dragX = null
    if (Math.abs(dx) > 40) { swiped = true; step(dx < 0 ? 1 : -1); setTimeout(() => { swiped = false }, 80) }
  })
  stage.addEventListener('pointercancel', () => { dragX = null })
  stage.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1) } else if (e.key === 'ArrowRight') { e.preventDefault(); step(1) } })
  const sidePrev = btn('fnav prev', 'ก่อนหน้า', 'back', -1), sideNext = btn('fnav next', 'ถัดไป', 'next', 1)
  paint()
  return h('section', { class: 'flow' }, stage, sidePrev, sideNext, bar, dots)
}

async function viewHome() {
  const s = await api('/stats')
  const q = h('input', { type: 'search', placeholder: 'ค้นหาคดี เอกสาร ฎีกา คำพิพากษา…', 'aria-label': 'ค้นหา' })
  const by = Object.fromEntries(s.categories.map(c => [c.category, c.n]))
  const sum = key => GROUPS.find(g => g.key === key).cats.reduce((a, k) => a + (by[k] || 0), 0)
  const menu = flowMenu([
    { icon: 'cases', title: 'คดี', art: 'cases', desc: 'แฟ้มคดี ความคืบหน้า และเอกสารในแต่ละคดี', count: `${s.counts.open_cases} คดีที่กำลังดำเนินการ`, href: '#/cases' },
    { icon: 'file', title: 'เอกสารคดี', art: 'docs', desc: 'สำนวน คำสั่งศาล คำพิพากษา ฎีกา อุทธรณ์', count: `${sum('case')} ไฟล์`, href: '#/docs?group=case' },
    { icon: 'folder', title: 'เอกสารทำงาน', art: 'work', desc: 'ใบแต่งทนาย โนติส สัญญา', count: `${sum('work')} ไฟล์`, href: '#/docs?group=work' },
    { icon: 'form', title: 'แบบฟอร์มและเทมเพลต', art: 'forms', desc: 'แบบพิมพ์ศาลยุติธรรม และเทมเพลตสำนักงาน', count: `${sum('forms')} ไฟล์`, href: '#/docs?group=forms' },
  ])
  return h('div', {},
    h('div', { class: 'head' }, h('div', { class: 'grow' }, h('div', { class: 'greet' }, `${greeting()}, ${me.name || me.email}`), h('h1', {}, 'PP InterLaw'),
      h('div', { class: 'sub' }, 'ขอให้มีความสุขกับการทำงานค่ะ')), profileBtn()),
    searchPill(q, () => { location.hash = '#/search' + qs({ q: q.value.trim() }) }, h('button', { class: 'btn primary small', type: 'submit' }, 'ค้นหา')),
    menu,
    h('div', { class: 'sect' }, h('h2', {}, 'เอกสารล่าสุด'), h('a', { class: 'small muted', href: '#/docs' }, 'ดูทั้งหมด ›')),
    s.recentDocs.length ? h('div', { class: 'dgrid' }, s.recentDocs.map(docCard)) : emptyBox('ยังไม่มีเอกสาร กด “เอกสาร” แล้วแตะ “+” เพื่ออัปโหลด'))
}

async function viewCases(query) {
  const state = { q: query.get('q') || '', type: query.get('type') || '', status: query.get('status') || '', offset: 0 }
  const box = h('div', {}), more = h('div', { class: 'more' })
  const q = h('input', { type: 'search', value: state.q, placeholder: 'ค้นหาชื่อเรื่อง เลขคดี ลูกความ คู่ความ ศาล…', 'aria-label': 'ค้นหาคดี' })
  const total = h('div', { class: 'sub' })
  async function load(reset) {
    if (reset) { state.offset = 0 }
    state.q = q.value
    const r = await api('/cases' + qs({ q: state.q, type: state.type, status: state.status, limit: ROWS, offset: state.offset }))
    const rows = r.items.map(caseRow)
    if (reset) box.replaceChildren()
    if (reset && !rows.length) box.replaceChildren(emptyBox('ไม่พบคดี'))
    else if (rows.length) { let list = box.querySelector('.rows'); if (!list) { list = h('div', { class: 'rows' }); box.replaceChildren(list) } list.append(...rows) }
    state.offset += r.items.length
    total.textContent = `ทั้งหมด ${r.total} คดี`
    more.replaceChildren(state.offset < r.total ? h('button', { class: 'btn', onclick: () => load(false).catch(e => toast(e.message, true)) }, 'ดูเพิ่มเติม') : '')
  }
  let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => load(true).catch(e => toast(e.message, true)), 250) })
  await load(true)
  return h('div', {},
    h('div', { class: 'head' }, h('div', { class: 'grow' }, h('h1', {}, 'คดี'), total),
      h('button', { class: 'ibtn dark', 'aria-label': 'เพิ่มคดี', onclick: () => caseDialog(null, id => { location.hash = '#/case/' + id }) }, icon('plus'))),
    searchPill(q),
    chips({ '': 'ทุกประเภท', ...TYPE }, state.type, k => { state.type = k; load(true).catch(e => toast(e.message, true)) }),
    chips({ '': 'ทุกสถานะ', ...STATUS }, state.status, k => { state.status = k; load(true).catch(e => toast(e.message, true)) }, 'sm'),
    box, more)
}

async function viewCase(id) {
  const { case: c, docs } = await api('/cases/' + id)
  const reload = () => render()
  const byCat = Object.keys(CAT).filter(k => docs.some(d => d.category === k))
  const info = [['เลขคดี', caseNo(c)], ['ศาล', c.court], ['ลูกความ', c.client_name], ['คู่ความอีกฝ่าย', c.opponent], ['วันที่รับเรื่อง', fmtDate(c.opened_on)], ['สรุปเรื่อง / ผลคดี', c.summary], ['หมายเหตุ', c.notes]].filter(([, v]) => v)
  return h('div', {},
    navbar('รายละเอียดคดี', '#/cases', h('button', { class: 'ibtn', 'aria-label': 'แก้ไขคดี', onclick: () => caseDialog(c, reload) }, icon('edit'))),
    h('h1', {}, c.title),
    h('div', { class: 'sub' }, h('span', { class: 'tag' }, TYPE[c.case_type]), ' ', h('span', { class: 'tag ' + c.status }, STATUS[c.status])),
    info.length ? h('div', { class: 'card' }, h('dl', { class: 'kv' }, info.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))) : null,
    h('div', { class: 'sect' }, h('h2', {}, `เอกสารในคดี (${docs.length})`)),
    docs.length ? byCat.map(k => h('div', {}, h('div', { class: 'lbl muted' }, CAT[k]), h('div', { class: 'rows' }, docs.filter(d => d.category === k).map(docRow)))) : emptyBox('ยังไม่มีเอกสารในคดีนี้'),
    me.role === 'admin' ? h('button', { class: 'linkbtn', onclick: async () => {
      if (!confirm(`ลบคดี “${c.title}” พร้อมเอกสารทั้งหมด ${docs.length} ไฟล์?\nลบแล้วกู้คืนไม่ได้`)) return
      try { await api('/cases/' + id, { method: 'DELETE' }); toast('ลบคดีแล้ว'); location.hash = '#/cases' } catch (e) { toast(e.message, true) }
    } }, 'ลบคดีนี้') : null,
    cta(h('button', { class: 'btn primary', onclick: () => uploadDialog({ caseId: id, done: reload }) }, icon('plus'), 'อัปโหลดเอกสาร')))
}

async function viewDocs(query) {
  const browser = await docBrowser({ group: query.get('group') || '', category: query.get('category') || '', q: query.get('q') || '', withFilter: true, tiles: true })
  return h('div', {},
    h('div', { class: 'head' }, h('div', { class: 'grow' }, h('h1', {}, 'เอกสาร'), h('div', { class: 'sub' }, 'สำนวน คำสั่ง คำพิพากษา ใบแต่งทนาย โนติส')),
      h('button', { class: 'ibtn dark', 'aria-label': 'อัปโหลดเอกสาร', onclick: () => uploadDialog({ done: () => browser.reload() }) }, icon('plus'))),
    browser)
}

async function viewDoc(id) {
  const { doc: d } = await api('/docs/' + id)
  const cases = (await api('/cases' + qs({ limit: 100 }))).items
  if (d.case_id && !cases.some(c => c.id === d.case_id)) cases.unshift({ id: d.case_id, title: d.case_title, black_no: d.case_black, red_no: d.case_red })
  const ext = extOf(d.file_name), src = `/api/docs/${id}/file`
  const preview = ext === 'pdf' || ext === 'txt' ? h('iframe', { class: 'preview', src, title: d.title })
    : ['jpg', 'jpeg', 'png'].includes(ext) ? h('img', { class: 'preview', src, alt: d.title })
    : h('div', { class: 'notice' }, 'ไฟล์ชนิดนี้แสดงตัวอย่างในเบราว์เซอร์ไม่ได้ กด “ดาวน์โหลด” เพื่อเปิดด้วยโปรแกรมในเครื่อง')
  const f = {
    title: h('input', { id: 'd-title', value: d.title, maxlength: 200 }), category: catPicker(d.category),
    doc_date: h('input', { id: 'd-date', type: 'date', value: d.doc_date }), tags: h('input', { id: 'd-tags', value: d.tags, maxlength: 300, placeholder: 'แท็ก คั่นด้วยจุลภาค' }),
    case_id: h('select', { id: 'd-case', value: String(d.case_id || '') }, h('option', { value: '' }, 'ไม่ผูกกับคดี'),
      cases.map(c => h('option', { value: String(c.id) }, c.title + (caseNo(c) ? ' · ' + caseNo(c) : '')))),
    text: h('textarea', { id: 'd-text', value: d.text, rows: 8, placeholder: 'ข้อความที่ใช้ค้นหา (ระบบอ่านจากไฟล์ให้อัตโนมัติ ถ้าเป็นไฟล์สแกนวางข้อความเองได้ที่นี่)' }),
  }
  const save = h('button', { class: 'btn block' }, 'บันทึกการแก้ไข')
  save.addEventListener('click', async () => {
    save.disabled = true
    try { await api('/docs/' + id, { method: 'PUT', json: Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value])) }); toast('บันทึกแล้ว') } catch (e) { toast(e.message, true) }
    save.disabled = false
  })
  return h('div', {},
    navbar('เอกสาร', d.case_id ? '#/case/' + d.case_id : '#/docs'),
    preview,
    h('div', { class: 'title-line' }, h('h1', {}, d.title)),
    h('div', { class: 'price' }, [fmtSize(d.size), fmtDate(d.doc_date)].filter(Boolean).join(' · ')),
    h('p', { class: 'muted small' }, `${d.file_name} · อัปโหลดโดย ${d.uploader || '-'} · ${fmtDT(d.created_at)}`),
    field('ชื่อเอกสาร', f.title, 'd-title'),
    h('div', { class: 'field' }, h('div', { class: 'lbl' }, 'หมวดเอกสาร'), f.category),
    field('คดี', f.case_id, 'd-case'), field('วันที่ของเอกสาร', f.doc_date, 'd-date'),
    h('div', { class: 'field' }, h('div', { class: 'tagrow' }, icon('tag'), f.tags)),
    h('details', { class: 'fold' }, h('summary', {}, 'ข้อความที่ใช้ค้นหา'), f.text),
    save,
    canDelete() ? h('button', { class: 'linkbtn', onclick: async () => {
      if (!confirm(`ลบเอกสาร “${d.title}”?\nลบแล้วกู้คืนไม่ได้`)) return
      try { await api('/docs/' + id, { method: 'DELETE' }); toast('ลบเอกสารแล้ว'); location.hash = d.case_id ? '#/case/' + d.case_id : '#/docs' } catch (e) { toast(e.message, true) }
    } }, 'ลบเอกสารนี้') : null,
    cta(h('a', { class: 'btn primary', href: src + '?download=1' }, icon('down'), `ดาวน์โหลด · ${fmtSize(d.size)}`)))
}

async function viewSearch(query) {
  const state = { q: query.get('q') || '', group: query.get('group') || '', category: query.get('category') || '', offset: 0 }
  if (state.category) state.group = groupOf(state.category)
  const q = h('input', { type: 'search', value: state.q, placeholder: 'ค้นหาในชื่อ แท็ก เนื้อหา และข้อมูลคดี', 'aria-label': 'ค้นหา', autofocus: !state.q })
  const out = h('div', {})
  async function load() {
    state.q = q.value.trim()
    history.replaceState(null, '', '#/search' + qs({ q: state.q, group: state.group, category: state.category }))
    if (!state.q) { out.replaceChildren(emptyBox('พิมพ์คำที่ต้องการค้นหา เช่น เลขฎีกา ชื่อคู่ความ หรือข้อความในคำพิพากษา')); return }
    const r = await api('/search' + qs({ q: state.q, group: state.group, category: state.category, limit: ROWS, offset: state.offset }))
    const prev = state.offset > 0, next = state.offset + ROWS < r.total
    out.replaceChildren(...[
      r.cases.length && !state.category && !state.group ? [h('div', { class: 'sect' }, h('h2', {}, `คดี (${r.cases.length})`)), h('div', { class: 'rows' }, r.cases.map(caseRow))] : null,
      h('div', { class: 'sect' }, h('h2', {}, `เอกสาร (${r.total})`)),
      r.docs.length ? h('div', { class: 'rows' }, r.docs.map(docRow)) : emptyBox('ไม่พบเอกสารที่ตรงกับคำค้น'),
      prev || next ? h('div', { class: 'more' }, prev ? h('button', { class: 'btn', onclick: () => { state.offset -= ROWS; load() } }, '‹ ก่อนหน้า') : null, next ? h('button', { class: 'btn', onclick: () => { state.offset += ROWS; load() } }, 'ถัดไป ›') : null) : null].flat().filter(Boolean))
  }
  const go = () => { state.offset = 0; load().catch(e => toast(e.message, true)) }
  await load()
  return h('div', {},
    h('div', { class: 'head' }, h('div', { class: 'grow' }, h('h1', {}, 'ค้นหา'), h('div', { class: 'sub' }, 'ค้นได้ทั้งชื่อเอกสาร เนื้อหาในไฟล์ และข้อมูลคดี'))),
    searchPill(q, go, h('button', { class: 'btn primary small', type: 'submit' }, 'ค้นหา')),
    catFilter(state, go), out)
}

async function viewMembers() {
  if (me.role !== 'admin') return emptyBox('เฉพาะผู้ดูแลระบบ')
  const [{ items: users }, { items: log }] = await Promise.all([api('/users'), api('/audit')])
  const email = h('input', { type: 'email', placeholder: 'อีเมล', 'aria-label': 'อีเมลสมาชิกใหม่', required: true }), name = h('input', { placeholder: 'ชื่อ', 'aria-label': 'ชื่อสมาชิกใหม่', maxlength: 100 }), role = select(ROLE, 'staff', { 'aria-label': 'บทบาท' })
  const add = h('form', { class: 'addrow', onsubmit: async e => {
    e.preventDefault()
    try { await api('/users', { method: 'POST', json: { email: email.value, name: name.value, role: role.value } }); toast('เพิ่มสมาชิกแล้ว'); render() } catch (err) { toast(err.message, true) }
  } }, email, name, role, h('button', { class: 'btn primary small', type: 'submit' }, icon('plus'), 'เพิ่ม'))
  const rows = users.map(u => {
    const nm = h('input', { value: u.name, 'aria-label': 'ชื่อ', maxlength: 100 }), rl = select(ROLE, u.role, { 'aria-label': 'บทบาท' }), ac = h('input', { type: 'checkbox', checked: !!u.active, 'aria-label': 'ใช้งานอยู่' })
    const self = u.id === me.id
    if (self) { nm.disabled = rl.disabled = ac.disabled = true }
    return h('tr', {}, h('td', {}, u.email), h('td', {}, nm), h('td', {}, rl), h('td', {}, ac), h('td', { class: 'small muted nowrap' }, fmtDT(u.last_login)),
      h('td', {}, self ? h('span', { class: 'muted small' }, 'คุณ') : h('button', { class: 'btn small', onclick: async () => {
        try { await api('/users/' + u.id, { method: 'PUT', json: { name: nm.value, role: rl.value, active: ac.checked } }); toast('บันทึกแล้ว') } catch (e) { toast(e.message, true) }
      } }, 'บันทึก')))
  })
  return h('div', {},
    navbar('สมาชิก', '#/'),
    h('p', { class: 'muted small' }, 'เฉพาะอีเมลที่อยู่ในรายชื่อนี้เท่านั้นที่เข้าระบบได้ · ปิด “ใช้งานอยู่” เพื่อตัดสิทธิ์ทันที'),
    h('div', { class: 'card' }, add, h('div', { class: 'scroll-x' }, h('table', {}, h('thead', {}, h('tr', {}, ['อีเมล', 'ชื่อ', 'บทบาท', 'ใช้งาน', 'เข้าล่าสุด', ''].map(t => h('th', {}, t)))), h('tbody', {}, rows)))),
    h('div', { class: 'card' }, h('details', { class: 'fold' }, h('summary', {}, 'ประวัติการใช้งานล่าสุด (300 รายการ)'),
      h('div', { class: 'scroll-x' }, h('table', {}, h('thead', {}, h('tr', {}, ['เวลา', 'ผู้ใช้', 'การกระทำ', 'รายการ'].map(t => h('th', {}, t)))),
        h('tbody', {}, log.map(l => h('tr', {}, h('td', { class: 'small nowrap' }, fmtDT(l.at)), h('td', { class: 'small' }, l.email || '-'), h('td', { class: 'small' }, ACTION[l.action] || l.action), h('td', { class: 'small muted' }, [l.target, l.detail].filter(Boolean).join(' · ')))))))))) 
}

// ---- shell and router -------------------------------------------------------------------------------
const TABS = [['/', 'home', 'หน้าแรก'], ['/cases', 'cases', 'คดี'], ['/docs', 'file', 'เอกสาร'], ['/search', 'search', 'ค้นหา']]
function shell() {
  main = h('main', {})
  $app.replaceChildren(h('div', { class: 'screen' }, main),
    h('nav', { class: 'tabbar', 'aria-label': 'เมนูหลัก' }, h('span', { class: 'ind' }), TABS.map(([p, ic, t]) => h('a', { href: '#' + p, 'data-p': p }, icon(ic), h('span', {}, t)))))
  window.addEventListener('resize', moveInd)
  document.fonts?.ready.then(moveInd)                    // widths change once the font has loaded
}

/** the dark pill behind the chosen tab glides left/right to the new one */
let indReady = false
function moveInd() {
  const nav = document.querySelector('.tabbar')
  if (!nav || !nav.getClientRects().length) return
  const on = nav.querySelector('a.on'), ind = nav.querySelector('.ind')
  if (!on || !ind) return
  if (!indReady) ind.style.transition = 'none'
  ind.style.width = on.offsetWidth + 'px'
  ind.style.transform = `translateX(${on.offsetLeft}px)`
  if (!indReady) { ind.getBoundingClientRect(); ind.style.transition = ''; indReady = true }
}

async function render() {
  const token = ++renderToken
  const raw = location.hash.slice(1) || '/'
  const [p, query] = raw.split('?'), parts = p.split('/').filter(Boolean), params = new URLSearchParams(query || '')
  const root = '/' + (parts[0] || '')
  document.body.classList.toggle('detail', ['case', 'doc', 'members'].includes(parts[0]))
  for (const a of document.querySelectorAll('.tabbar a')) a.classList.toggle('on', a.dataset.p === (root === '/case' ? '/cases' : root === '/doc' ? '/docs' : root))
  moveInd(); setTimeout(moveInd, 80)
  main.replaceChildren(h('p', { class: 'muted' }, 'กำลังโหลด…'))
  let view
  try {
    if (!parts.length) view = await viewHome()
    else if (parts[0] === 'cases') view = await viewCases(params)
    else if (parts[0] === 'case' && parts[1]) view = await viewCase(parts[1])
    else if (parts[0] === 'docs') view = await viewDocs(params)
    else if (parts[0] === 'doc' && parts[1]) view = await viewDoc(parts[1])
    else if (parts[0] === 'search') view = await viewSearch(params)
    else if (parts[0] === 'members') view = await viewMembers()
    else view = emptyBox('ไม่พบหน้านี้')
  } catch (e) { view = emptyBox(e.message) }
  if (token === renderToken) { main.replaceChildren(view); window.scrollTo(0, 0) }
}

;(async () => {
  try { me = (await api('/me')).user } catch { return }
  shell()
  window.addEventListener('hashchange', render)
  render()
})()
