// Small music player. Lives outside the page area, so the music keeps playing when you move between pages.
// Starts paused (browsers block autoplay); the card can be hidden, which leaves a small round button.
const SVG = {
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  prev: '<path d="M6 5v14M19 5l-10 7 10 7z"/>',
  next: '<path d="M18 5v14M5 5l10 7-10 7z"/>',
  vol: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
  mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
  min: '<path d="M6 12h12"/>',
}
const ico = n => { const t = document.createElement('template'); t.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${SVG[n]}</svg>`; return t.content.firstChild }
const el = (tag, cls, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e }
const store = {
  get(k, d) { try { const v = localStorage.getItem('il_mp_' + k); return v == null ? d : JSON.parse(v) } catch { return d } },
  set(k, v) { try { localStorage.setItem('il_mp_' + k, JSON.stringify(v)) } catch { /* private mode */ } },
}
const fmt = s => (Number.isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00')

async function start() {
  let list
  try { const r = await fetch('/music/playlist.json'); if (!r.ok) return; list = await r.json() } catch { return }
  if (!Array.isArray(list) || !list.length) return

  const audio = new Audio(); audio.preload = 'none'
  let i = Math.min(list.length - 1, Math.max(0, store.get('track', 0)))
  let hidden = store.get('hidden', false), muted = store.get('muted', false)
  audio.muted = muted; audio.volume = 0.6

  const root = el('div', 'mp')
  const card = el('div', 'mp-card', { role: 'region', 'aria-label': 'เครื่องเล่นเพลง' })
  const title = el('b', 'mp-title'), sub = el('small', 'mp-sub'), time = el('small', 'mp-time')
  const bar = el('div', 'mp-bar', { role: 'slider', 'aria-label': 'ตำแหน่งเพลง', tabindex: '0', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }), fill = el('i')
  bar.append(fill)
  const btn = (cls, label, icon, onclick) => { const b = el('button', cls, { type: 'button', 'aria-label': label, title: label }); b.append(ico(icon)); b.addEventListener('click', onclick); return b }
  const prev = btn('mp-b', 'เพลงก่อนหน้า', 'prev', () => go(i - 1, audio.paused === false))
  const play = btn('mp-b mp-play', 'เล่น', 'play', () => toggle())
  const next = btn('mp-b', 'เพลงถัดไป', 'next', () => go(i + 1, audio.paused === false))
  const mute = btn('mp-b mp-small', 'ปิดเสียง', 'vol', () => { muted = !muted; audio.muted = muted; store.set('muted', muted); paint() })
  const hide = btn('mp-b mp-small', 'ซ่อนเครื่องเล่น', 'min', () => setHidden(true))
  const info = el('div', 'mp-info'); info.append(title, sub)
  card.append(play, info, prev, next, mute, hide, bar)
  const fab = el('button', 'mp-fab', { type: 'button', 'aria-label': 'เปิดเครื่องเล่นเพลง', title: 'เปิดเครื่องเล่นเพลง' })
  const eq = el('span', 'mp-eq'); eq.append(el('i'), el('i'), el('i'))
  fab.append(ico('music'), eq); fab.addEventListener('click', () => setHidden(false))
  root.append(card, fab)
  document.body.append(root)

  function paint() {
    const t = list[i], playing = !audio.paused
    title.textContent = t.title
    sub.textContent = `${t.artist} · ${t.license}`
    sub.title = `${t.title} — ${t.artist} (${t.license}). แหล่งที่มา: ${t.source}`
    play.replaceChildren(ico(playing ? 'pause' : 'play')); play.setAttribute('aria-label', playing ? 'หยุดชั่วคราว' : 'เล่น'); play.title = playing ? 'หยุดชั่วคราว' : 'เล่น'
    mute.replaceChildren(ico(muted ? 'mute' : 'vol')); mute.setAttribute('aria-label', muted ? 'เปิดเสียง' : 'ปิดเสียง')
    root.classList.toggle('playing', playing)
    card.hidden = hidden; fab.hidden = !hidden
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: 'InterLaw Co.' })
  }
  function setHidden(v) { hidden = v; store.set('hidden', v); paint(); (v ? fab : play).focus({ preventScroll: true }) }
  function load(n) { i = (n + list.length) % list.length; audio.src = '/music/' + encodeURIComponent(list[i].file); store.set('track', i); fill.style.width = '0'; time.textContent = '0:00' }
  function go(n, andPlay) { load(n); if (andPlay) audio.play().catch(() => paint()); paint() }
  function toggle() { if (!audio.src) load(i); if (audio.paused) audio.play().catch(() => { sub.textContent = 'เล่นไม่ได้ ลองใหม่อีกครั้ง' }); else audio.pause() }

  audio.addEventListener('play', paint); audio.addEventListener('pause', paint)
  audio.addEventListener('ended', () => go(i + 1, true))
  audio.addEventListener('error', () => { if (audio.src) sub.textContent = 'โหลดเพลงไม่ได้' })
  audio.addEventListener('timeupdate', () => {
    const p = audio.duration ? audio.currentTime / audio.duration : 0
    fill.style.width = (p * 100).toFixed(1) + '%'; bar.setAttribute('aria-valuenow', String(Math.round(p * 100)))
    time.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration)
  })
  const seek = x => { if (!audio.duration) return; const r = bar.getBoundingClientRect(); audio.currentTime = audio.duration * Math.min(1, Math.max(0, (x - r.left) / r.width)) }
  bar.addEventListener('click', e => seek(e.clientX))
  bar.addEventListener('keydown', e => { if (e.key === 'ArrowRight') audio.currentTime += 5; else if (e.key === 'ArrowLeft') audio.currentTime -= 5 })
  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', toggle); navigator.mediaSession.setActionHandler('pause', toggle)
    navigator.mediaSession.setActionHandler('previoustrack', () => go(i - 1, true)); navigator.mediaSession.setActionHandler('nexttrack', () => go(i + 1, true))
  }
  load(i); paint()
}
start()
