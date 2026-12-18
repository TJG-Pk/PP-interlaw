const MESSAGES = {
  format: 'รูปแบบอีเมลไม่ถูกต้อง',
  unknown: 'อีเมลนี้ยังไม่อยู่ในรายชื่อสมาชิก กรุณาติดต่อผู้ดูแลระบบ',
  down: 'ตอนนี้ตรวจรายชื่อสมาชิกไม่ได้ ลองใหม่อีกครั้งภายหลัง',
  many: 'ลองผิดหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่',
}

// Hand-drawn scales of justice on a stone coaster (the "hero picture" of the welcome screen).
const HERO = `<svg viewBox="0 0 300 250" role="img" aria-label="ตาชั่งยุติธรรมบนแท่นหิน" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
<ellipse cx="150" cy="226" rx="108" ry="13" fill="#b9a58c" opacity=".35"/>
<ellipse cx="150" cy="214" rx="94" ry="19" fill="#cbb89f"/><ellipse cx="150" cy="208" rx="94" ry="19" fill="#dccbb4"/><ellipse cx="150" cy="206" rx="78" ry="14" fill="#e6d8c4"/>
<path d="M126 204h48l-6-12h-36z" fill="#3a2a24"/><rect x="146" y="70" width="8" height="126" rx="4" fill="#3a2a24"/>
<circle cx="150" cy="64" r="10" fill="#3a2a24"/><circle cx="150" cy="64" r="4" fill="#e6d8c4"/>
<rect x="54" y="80" width="192" height="7" rx="3.5" fill="#3a2a24"/>
<g stroke="#3a2a24" stroke-width="1.6" stroke-linecap="round"><path d="M62 87L38 150M62 87L86 150M238 87L214 150M238 87L262 150"/></g>
<path d="M32 150h60a30 24 0 01-60 0z" fill="#b58a4a"/><path d="M208 150h60a30 24 0 01-60 0z" fill="#b58a4a"/>
<rect x="46" y="140" width="32" height="10" rx="2" fill="#f3ead9"/><rect x="222" y="138" width="32" height="12" rx="2" fill="#f3ead9"/>
<path d="M262 34c16 8 22 26 12 42-14-6-22-24-12-42z" fill="#c9b79c" opacity=".55"/><path d="M276 30c12 10 14 26 4 38-10-8-14-24-4-38z" fill="#bba88a" opacity=".45"/>
</svg>`

export function loginPage(problem = '', remember = false, status = 401) {
  const html = `<!doctype html>
<html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>InterLaw Co. - เข้าสู่ระบบ</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/fonts/fonts.css">
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:root{color-scheme:light;--page:#e9dfd2;--ink:#2b201c;--muted:#7d7067;--chip:#f0e8dd;--espresso:#3a2a24;--cream:#f8f3eb;--bad:#b0463a}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--page);color:var(--ink);font:400 15px/1.6 "InterLaw",system-ui,"Segoe UI","Leelawadee UI",Tahoma,sans-serif;font-variant-numeric:lining-nums;-webkit-font-smoothing:antialiased}
input,button{font-family:inherit}
.bg{position:fixed;inset:0;z-index:-1;overflow:hidden;background:linear-gradient(160deg,#f5eee3,#ede1d1 55%,#e7d8c5)}
.bg i{position:absolute;display:block;border-radius:50%;will-change:transform}
.bg .b1{width:62vmax;height:62vmax;left:0;top:-10%;background:radial-gradient(circle at 35% 35%,#e9c99c,#dcb98c 45%,rgba(220,185,140,0) 70%);opacity:.85;animation:d1 24s ease-in-out infinite alternate}
.bg .b2{width:54vmax;height:54vmax;right:-5%;top:25%;background:radial-gradient(circle at 60% 40%,#f2d4c4,#e4baa5 48%,rgba(228,186,165,0) 70%);opacity:.8;animation:d2 30s ease-in-out infinite alternate}
.bg .b3{width:48vmax;height:48vmax;left:25%;bottom:-10%;background:radial-gradient(circle,#b68c67,#a47855 40%,rgba(164,120,85,0) 68%);opacity:.4;animation:d3 36s ease-in-out infinite alternate}
@keyframes d1{to{transform:translate3d(14vw,12vh,0) scale(1.18)}}@keyframes d2{to{transform:translate3d(-16vw,-10vh,0) scale(.92)}}@keyframes d3{to{transform:translate3d(10vw,-14vh,0) scale(1.2)}}
@media (prefers-reduced-motion:reduce){.bg i{animation:none}}
form{width:100%;max-width:420px;min-height:100vh;display:flex;flex-direction:column;padding:34px 24px 26px;background:linear-gradient(180deg,rgba(255,252,247,.55) 0%,rgba(250,243,232,.4) 100%);-webkit-backdrop-filter:blur(22px) saturate(1.2);backdrop-filter:blur(22px) saturate(1.2)}
@media (min-width:480px){form{min-height:0;height:min(800px,calc(100vh - 40px));border-radius:36px;box-shadow:0 24px 60px rgba(58,42,36,.16)}}
.eyebrow{font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}
h1{font-size:30px;line-height:1.18;margin:10px 0 10px;font-weight:700;letter-spacing:-.02em}
p{margin:0}.muted{color:var(--muted);font-size:14px}
.hero{flex:1;min-height:150px;margin:6px -8px 10px}
input[type=email]{width:100%;height:52px;padding:0 18px;border-radius:18px;border:0;background:rgba(255,255,255,.65);color:inherit;font:inherit;font-size:16px;box-shadow:0 1px 2px rgba(58,42,36,.06)}
input::placeholder{color:#a79a90}
input:focus-visible,button:focus-visible{outline:2px solid var(--espresso);outline-offset:2px}
label.check{display:flex;align-items:center;gap:10px;cursor:pointer;font-size:14px;margin:12px 2px 0}
label.check input{width:18px;height:18px;accent-color:var(--espresso);margin:0;flex:none}
.hint{font-size:12.5px;color:var(--muted);margin:4px 2px 0 30px}
.bad{color:var(--bad);font-size:13.5px;margin:10px 2px 0}
button{margin-top:16px;height:56px;border:0;border-radius:28px;background:var(--espresso);color:var(--cream);font:inherit;font-size:15.5px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}
button:hover{background:#2c1f1a}
button svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.dots{display:flex;gap:6px;justify-content:center;margin-top:16px}.dots i{width:6px;height:6px;border-radius:50%;background:#bfae98}.dots i:first-child{background:var(--espresso)}
</style></head><body>
<div class="bg" aria-hidden="true"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>
<form method="post" action="/__login">
<div class="eyebrow">PP InterLaw · InterLaw Co.</div>
<h1>ทุกคดีเป็นระเบียบ<br>ค้นเจอทุกเอกสาร</h1>
<p class="muted">เก็บสำนวน คำสั่งศาล และเอกสารทำงาน ไว้ในที่เดียว</p>
<div class="hero">${HERO}</div>
<input type="email" name="email" placeholder="อีเมลสมาชิก" autocomplete="email" aria-label="อีเมลสมาชิก" required autofocus>
<label class="check"><input type="checkbox" name="remember" value="1"${remember ? ' checked' : ''}> จดจำการเข้าสู่ระบบในเครื่องนี้</label>
<p class="hint">ไม่ต้องใส่อีเมลอีก 90 วัน (อย่าติ๊กบนเครื่องสาธารณะ)</p>
${problem ? `<p class="bad" role="alert">${MESSAGES[problem] || ''}</p>` : ''}
<button type="submit">เริ่มใช้งาน <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
<div class="dots" aria-hidden="true"><i></i><i></i><i></i></div>
</form></body></html>`
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'",
    },
  })
}
