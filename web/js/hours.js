/* Opening hours as OpenStreetMap writes them: "Mo-Fr 09:00-17:00; Sa 10:00-16:00". Says nothing when they're too clever to be sure of. (MIT) */
const D = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], DAYS = '(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)';
/** → seven lists of [from, to] in minutes, Monday first (to can run past midnight), or null. */
export function week(s) {
  s = String(s || '').trim(); if (!s || s.length > 400) return null; if (/^(24\/7|00:00-24:00)$/.test(s)) return D.map(() => [[0, 1440]]); const out = D.map(() => []);
  for (let r of s.replace(/(\d|\+|off|closed)\s*,\s*(?=(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)\b)/g, '$1 && ').split(/\s*(?:;|(&&))\s*/).reduce((a, x, i, l) => { if (x === '&&') return a; if (x) a.push([x, l[i - 1] === '&&']); return a; }, [])) {
    const [rule, more] = r, m = new RegExp(`^(${DAYS}(?:\\s*[-,]\\s*${DAYS})*)?\\s*:?\\s*(.*)$`).exec(rule.trim()); if (!m) return null; const on = new Set(); let hol = false;
    if (m[1]) for (const p of m[1].split(/\s*,\s*/)) { const [a, b] = p.split(/\s*-\s*/); if (/PH|SH/.test(a)) { hol = true; continue; } const i = D.indexOf(a), j = b ? D.indexOf(b) : i; if (i < 0 || j < 0) return null; for (let k = i; ; k = (k + 1) % 7) { on.add(k); if (k === j) break; } } else for (let i = 0; i < 7; i++) on.add(i);
    if (/^(off|closed)$/i.test(m[2])) { for (const i of on) out[i] = []; continue; } const t = []; if (!m[2]) return null; if (m[2] === '24/7') t.push([0, 1440]); else for (const p of m[2].split(/\s*,\s*/)) { const x = /^(\d{1,2}):(\d\d)\s*-\s*(\d{1,2}):(\d\d)$/.exec(p); if (!x) return null; const a = +x[1] * 60 + +x[2]; let b = +x[3] * 60 + +x[4]; if (a > 1440 || b > 2880) return null; if (b <= a) b += 1440; t.push([a, b]); }
    if (hol && !on.size) continue; for (const i of on) out[i] = more ? [...out[i], ...t] : t;
  } return out;
}
const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const lines = w => w.map((t, i) => [FULL[i], t.length ? t.map(([a, b]) => b - a === 1440 && !a ? 'All day' : `${hm(a)} to ${b === 1440 ? 'midnight' : hm(b)}`).join(', ') : 'Closed']);
// countries with one clock, so "open now" can be right wherever you're looking from
const ZONE = { GB: 'Europe/London', IE: 'Europe/Dublin', DE: 'Europe/Berlin', FR: 'Europe/Paris', NL: 'Europe/Amsterdam', BE: 'Europe/Brussels', LU: 'Europe/Luxembourg', AT: 'Europe/Vienna', CH: 'Europe/Zurich', IT: 'Europe/Rome', PL: 'Europe/Warsaw', CZ: 'Europe/Prague', SK: 'Europe/Bratislava', HU: 'Europe/Budapest', DK: 'Europe/Copenhagen', SE: 'Europe/Stockholm', NO: 'Europe/Oslo', FI: 'Europe/Helsinki', EE: 'Europe/Tallinn', LV: 'Europe/Riga', LT: 'Europe/Vilnius', SI: 'Europe/Ljubljana', HR: 'Europe/Zagreb', RS: 'Europe/Belgrade', BG: 'Europe/Sofia', RO: 'Europe/Bucharest', GR: 'Europe/Athens', IS: 'Atlantic/Reykjavik', MT: 'Europe/Malta', TR: 'Europe/Istanbul', JP: 'Asia/Tokyo', KR: 'Asia/Seoul', SG: 'Asia/Singapore', IN: 'Asia/Kolkata', IL: 'Asia/Jerusalem', ZA: 'Africa/Johannesburg' };
/** → { open, until } by its usual hours, or null when it can't be told. Holidays aren't known about. */
export function now(w, country, when = new Date()) {
  const z = ZONE[(country || '').toUpperCase()]; if (!w || !z) return null; const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: z, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(when).map(x => [x.type, x.value])), d = D.indexOf(p.weekday.slice(0, 2)), m = +p.hour * 60 + +p.minute;
  for (const [t, o] of [[w[d], 0], [w[(d + 6) % 7], 1440]]) for (const [a, b] of t) if (m + o >= a && m + o < b) return { open: true, until: w.every(x => x.length === 1 && x[0][1] - x[0][0] === 1440) ? '' : hm(b) };
  for (let k = 0; k < 7; k++) { const n = w[(d + k) % 7].map(x => x[0]).filter(a => k || a > m).sort((a, b) => a - b)[0]; if (n !== undefined) return { open: false, until: (k === 0 ? '' : k === 1 ? 'tomorrow ' : FULL[(d + k) % 7] + ' ') + hm(n) }; } return { open: false, until: '' };
}
