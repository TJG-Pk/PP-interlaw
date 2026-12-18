// Hand-drawn pictures for the four cover-flow cards (warm cream / caramel / espresso, like the rest of the app).
// Trusted, static SVG: it is inserted as markup, never built from user data.
const head = (label, bg, blob1, blob2) => `<svg class="pic" viewBox="0 0 216 190" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}">
<rect width="216" height="190" fill="${bg}"/><circle cx="178" cy="30" r="76" fill="${blob1}"/><circle cx="26" cy="178" r="64" fill="${blob2}"/>
<ellipse cx="108" cy="172" rx="84" ry="9" fill="#3a2a24" opacity=".14"/>`

const LINES = (x, ys, ws, o = 0.2) => ys.map((y, i) => `<rect x="${x}" y="${y}" width="${ws[i]}" height="4" rx="2" fill="#3a2a24" opacity="${o}"/>`).join('')

export const ART = {
  // คดี: case file folder with papers, and a judge's gavel
  cases: `${head('แฟ้มคดีและค้อนผู้พิพากษา', '#efdfc8', '#f7ecda', '#e3cba6')}
<path d="M44 60a8 8 0 018-8h34l9 10h69a8 8 0 018 8v90a8 8 0 01-8 8H52a8 8 0 01-8-8z" fill="#cfa970"/>
<g transform="rotate(-5 100 100)"><rect x="58" y="44" width="94" height="104" rx="5" fill="#fffaf1"/><rect x="70" y="58" width="50" height="6" rx="3" fill="#3a2a24" opacity=".75"/>${LINES(70, [74, 85, 96], [70, 64, 68])}</g>
<g transform="rotate(4 112 100)"><rect x="66" y="52" width="94" height="100" rx="5" fill="#ffffff" opacity=".92"/><rect x="78" y="66" width="44" height="6" rx="3" fill="#3a2a24" opacity=".6"/>${LINES(78, [82, 93], [66, 58], 0.16)}</g>
<path d="M44 94a8 8 0 018-8h112a8 8 0 018 8v64a8 8 0 01-8 8H52a8 8 0 01-8-8z" fill="#b58a4a"/><rect x="44" y="86" width="128" height="8" rx="4" fill="#cda05e"/>
<rect x="62" y="112" width="68" height="26" rx="5" fill="#fbf3e3"/><rect x="70" y="119" width="40" height="4" rx="2" fill="#3a2a24" opacity=".7"/><rect x="70" y="127" width="28" height="3" rx="1.5" fill="#3a2a24" opacity=".3"/>
<rect x="136" y="152" width="56" height="12" rx="5" fill="#5b4033"/><ellipse cx="164" cy="152" rx="28" ry="4" fill="#7a5640"/>
<g transform="translate(160 116) rotate(-32)"><rect x="-4.5" y="2" width="9" height="46" rx="4.5" fill="#7a5640"/><rect x="-22" y="-14" width="38" height="18" rx="5" fill="#3a2a24"/><rect x="-22" y="-14" width="6" height="18" rx="3" fill="#c9a45c"/><rect x="10" y="-14" width="6" height="18" rx="3" fill="#c9a45c"/></g>
</svg>`,

  // เอกสารคดี: a stack of court papers with a signature and a gold seal
  docs: `${head('เอกสารคดีพร้อมตราประทับ', '#ecd9bf', '#f6e9d4', '#dcc29b')}
<g transform="rotate(-8 108 100)"><rect x="50" y="34" width="104" height="132" rx="6" fill="#e3cdac"/></g>
<g transform="rotate(5 108 100)"><rect x="56" y="30" width="104" height="132" rx="6" fill="#f2e4cc"/></g>
<rect x="54" y="26" width="108" height="140" rx="6" fill="#fffaf1"/>
<rect x="68" y="42" width="58" height="7" rx="3.5" fill="#3a2a24" opacity=".8"/><rect x="68" y="55" width="38" height="4" rx="2" fill="#3a2a24" opacity=".3"/>
${LINES(68, [72, 83, 94, 105], [80, 76, 80, 50])}
<path d="M70 142c8-12 12 6 20-4s10 4 18-2" fill="none" stroke="#3a2a24" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<path d="M66 24v-10a6 6 0 0112 0v26" fill="none" stroke="#8c7f76" stroke-width="2.4" stroke-linecap="round"/>
<g transform="translate(140 138)"><path d="M-9 12l-6 22 15-9 15 9-6-22z" fill="#a3763a"/><circle r="19" fill="#c9a45c"/><circle r="14" fill="none" stroke="#fff3d6" stroke-width="1.6"/><path d="M0-8l2.4 5 5.4.8-3.9 3.8.9 5.4L0 4l-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z" fill="#fff3d6"/></g>
</svg>`,

  // เอกสารทำงาน: contract with signature, stamp and pen, plus a notice envelope
  work: `${head('สัญญา ใบแต่งทนาย และโนติส', '#efdcc6', '#f8ecd9', '#e2c8a3')}
<rect x="70" y="24" width="102" height="136" rx="6" fill="#fffaf1"/>
<rect x="84" y="40" width="54" height="7" rx="3.5" fill="#3a2a24" opacity=".8"/>${LINES(84, [58, 69, 80, 91, 102], [76, 70, 76, 60, 70])}
<circle cx="150" cy="50" r="14" fill="none" stroke="#b0463a" stroke-width="2.4" opacity=".65"/><circle cx="150" cy="50" r="9" fill="none" stroke="#b0463a" stroke-width="1.4" stroke-dasharray="3 2" opacity=".65"/>
<path d="M84 136c7-11 11 5 18-3s9 3 16-2" fill="none" stroke="#3a2a24" stroke-width="2" stroke-linecap="round" opacity=".7"/><rect x="84" y="142" width="58" height="2" rx="1" fill="#3a2a24" opacity=".35"/>
<g transform="rotate(-6 58 142)"><rect x="16" y="116" width="86" height="54" rx="6" fill="#e8c4b0"/><path d="M16 122l43 31 43-31" fill="none" stroke="#c99a84" stroke-width="2.4" stroke-linejoin="round"/><rect x="62" y="146" width="22" height="8" rx="2" fill="#fff" opacity=".4"/></g>
<g transform="translate(152 104) rotate(38)"><rect x="-6" y="-42" width="12" height="72" rx="6" fill="#3a2a24"/><rect x="-6" y="-14" width="12" height="6" fill="#c9a45c"/><path d="M-6 30h12l-6 17z" fill="#c9a45c"/><rect x="-2" y="-36" width="3" height="40" rx="1.5" fill="#fff" opacity=".2"/></g>
</svg>`,

  // แบบฟอร์มและเทมเพลต: clipboard with a checklist form and a pencil
  forms: `${head('แบบฟอร์มและเทมเพลต', '#f1e2cf', '#f9eedc', '#e4cca8')}
<rect x="52" y="24" width="112" height="146" rx="12" fill="#b58a4a"/><rect x="62" y="40" width="92" height="122" rx="5" fill="#fffaf1"/>
<rect x="86" y="14" width="44" height="22" rx="7" fill="#3a2a24"/><circle cx="108" cy="23" r="4" fill="#c9a45c"/>
<rect x="72" y="54" width="12" height="12" rx="3" fill="none" stroke="#3a2a24" stroke-width="1.6" opacity=".6"/><path d="M74.5 60l3 3 5-6" fill="none" stroke="#4f7a5a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="72" y="76" width="12" height="12" rx="3" fill="none" stroke="#3a2a24" stroke-width="1.6" opacity=".6"/><path d="M74.5 82l3 3 5-6" fill="none" stroke="#4f7a5a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="72" y="98" width="12" height="12" rx="3" fill="none" stroke="#3a2a24" stroke-width="1.6" opacity=".6"/>
${LINES(92, [58, 80, 102], [48, 40, 52], 0.25)}
<rect x="72" y="122" width="74" height="11" rx="3" fill="#f0e8dd"/><rect x="72" y="139" width="50" height="11" rx="3" fill="#f0e8dd"/>
<g transform="translate(170 118) rotate(28)"><rect x="-5" y="-34" width="10" height="56" rx="2" fill="#d9a441"/><path d="M-5 22h10l-5 13z" fill="#f2d6a8"/><path d="M-1.8 31h3.6l-1.8 4z" fill="#3a2a24"/><rect x="-5" y="-39" width="10" height="8" rx="2" fill="#e08a7a"/></g>
</svg>`,
}
