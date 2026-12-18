// Gate for the whole site: nothing (pages, scripts, API, files) is served without a valid sign-in.
import { COOKIE, audit, cookieHeader, hashIp, makeSession, normEmail, readSession } from '../src/lib.js'
import { loginPage } from '../src/login.js'

const OPEN = new Set(['/favicon.svg', '/favicon.ico'])          // the browser asks for these before any sign-in
const MAX_FAILS = 10, FAIL_WINDOW_S = 600                        // failed logins per IP per 10 minutes

const goHome = setCookie => new Response(null, { status: 303, headers: { Location: '/', 'Set-Cookie': setCookie, 'Cache-Control': 'no-store' } })

export async function onRequest(context) {
  const { request, env, next } = context
  const url = new URL(request.url)
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 16) return new Response('SESSION_SECRET is not set (min 16 characters)', { status: 500 })
  if (request.method === 'GET' && (OPEN.has(url.pathname) || url.pathname.startsWith('/fonts/'))) return next()      // icon + the font files (the login page needs them)

  if (url.pathname === '/__logout') return goHome(cookieHeader('', 0))

  // Writes must come from this site (the cookie is also SameSite=Lax).
  if (!['GET', 'HEAD'].includes(request.method)) {
    const origin = request.headers.get('Origin')
    if (origin && origin !== 'null' && origin !== url.origin) return new Response('Forbidden', { status: 403 })
  }

  if (url.pathname === '/__login' && request.method === 'POST') return login(context)

  const userId = await readSession(request, env.SESSION_SECRET)
  if (userId) {
    const user = await env.DB.prepare('SELECT id, email, name, role FROM users WHERE id = ? AND active = 1').bind(userId).first()
    if (user) {
      context.data.user = user
      const res = await next()
      const out = new Response(res.body, res)
      // the songs are big and never change: let this browser keep them (private = never in a shared cache); everything else is not stored
      out.headers.set('Cache-Control', url.pathname.startsWith('/music/') && url.pathname !== '/music/playlist.json' ? 'private, max-age=604800' : 'private, no-store')
      out.headers.set('X-Robots-Tag', 'noindex, nofollow')
      out.headers.set('X-Content-Type-Options', 'nosniff')
      out.headers.set('Referrer-Policy', 'no-referrer')
      if ((out.headers.get('Content-Type') || '').includes('text/html')) {
        out.headers.set('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; style-src 'self'; script-src 'self'; worker-src 'self' blob:; frame-src 'self' blob:; object-src 'self'; frame-ancestors 'self'; form-action 'self'; base-uri 'none'")
      }
      return out
    }
  }
  if (request.method === 'GET' && (request.headers.get('Accept') || '').includes('text/html')) return loginPage()
  return new Response(JSON.stringify({ error: 'login required' }), { status: 401, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
}

async function login({ request, env }) {
  let form
  try { form = await request.formData() } catch { return loginPage() }
  const remember = form.get('remember') === '1', email = normEmail(form.get('email'))
  if (!email) return loginPage('format', remember)

  const ipHash = await hashIp(env.SESSION_SECRET, request.headers.get('CF-Connecting-IP') || 'local')
  const now = Math.floor(Date.now() / 1000)
  try {
    const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash = ? AND at > ?').bind(ipHash, now - FAIL_WINDOW_S).first()
    if (n >= MAX_FAILS) return loginPage('many', remember, 429)
  } catch { return loginPage('down', remember, 503) }

  let user
  try {
    if (env.ADMIN_EMAIL && normEmail(env.ADMIN_EMAIL) === email) {
      await env.DB.prepare("INSERT INTO users (email, name, role, active) VALUES (?, 'ผู้ดูแลระบบ', 'admin', 1) ON CONFLICT(email) DO UPDATE SET role = 'admin', active = 1").bind(email).run()
    }
    user = await env.DB.prepare('SELECT id, email, name, role FROM users WHERE email = ? AND active = 1').bind(email).first()
  } catch { return loginPage('down', remember, 503) }

  if (!user) {
    await env.DB.prepare('INSERT INTO login_attempts (ip_hash, at) VALUES (?, ?)').bind(ipHash, now).run()
    await env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(now - 86400).run()
    await audit(env, null, 'login_failed', email)
    await new Promise(r => setTimeout(r, 1000))                  // slows down trying e-mails one after another
    return loginPage('unknown', remember)
  }
  await env.DB.prepare("UPDATE users SET last_login = datetime('now') WHERE id = ?").bind(user.id).run()
  await audit(env, user, 'login')
  const s = await makeSession(env.SESSION_SECRET, user.id, remember)
  return goHome(cookieHeader(s.value, s.maxAge))
}
