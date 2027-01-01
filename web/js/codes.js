/* Ways of writing down a place: coordinates, Plus Codes, OS grid references, Maidenhead squares, geohashes, and links from other maps.
   All worked out here, without asking any server. (MIT) */
const clampLat = a => Math.max(-90, Math.min(90, a)), wrapLon = o => ((o + 180) % 360 + 360) % 360 - 180, rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
export const ok = (a, o) => Number.isFinite(a) && Number.isFinite(o) && Math.abs(a) <= 90 && Math.abs(o) <= 180;

// ---- Plus Codes (Open Location Code), 10 digits: about 14 by 14 metres
const P = '23456789CFGHJMPQRVWX';
export function plus(lat, lon) {
  let a = Math.floor((Math.min(clampLat(lat), 90 - 1e-9) + 90) * 8000 + 1e-7), o = Math.floor((wrapLon(lon) + 180) * 8000 + 1e-7), s = '';
  for (let i = 0; i < 5; i++) { s = P[a % 20] + P[o % 20] + s; a = Math.floor(a / 20); o = Math.floor(o / 20); }
  return s.slice(0, 8) + '+' + s.slice(8);
}
export function fromPlus(code, near) {
  const c = code.toUpperCase().trim(), m = /^([23456789CFGHJMPQRVWX]{2,8})(0*)\+([23456789CFGHJMPQRVWX]{2,7})?$/.exec(c); if (!m) return null;
  let d = m[1] + (m[3] || ''); const short = m[1].length + m[2].length < 8;
  if (m[1].length % 2 || (short && (m[2] || !m[3] || !near))) return null;
  if (short) { // a short code means the nearest one to where the map is
    const cut = 8 - m[1].length, full = fromPlus(plus(near.lat, near.lon).slice(0, cut) + m[1] + '+' + m[3]), size = [20, 1, .05, .0025][cut / 2 - 1]; if (!full) return null;
    if (full.lat - near.lat > size / 2 && full.lat - size > -90) full.lat -= size; else if (near.lat - full.lat > size / 2 && full.lat + size < 90) full.lat += size;
    if (full.lon - near.lon > size / 2) full.lon -= size; else if (near.lon - full.lon > size / 2) full.lon += size;
    return { lat: full.lat, lon: wrapLon(full.lon) };
  }
  let a = -90, o = -180, sa = 400, so = 400; const pairs = d.slice(0, 10), rest = d.slice(10);
  for (let i = 0; i < pairs.length; i += 2) { sa /= 20; so /= 20; a += P.indexOf(pairs[i]) * sa; o += P.indexOf(pairs[i + 1]) * so; }
  for (const x of rest) { const k = P.indexOf(x); sa /= 5; so /= 4; a += Math.floor(k / 4) * sa; o += (k % 4) * so; }
  return a + sa / 2 <= 90 && o + so / 2 <= 180 ? { lat: a + sa / 2, lon: o + so / 2 } : null;
}

// ---- Maidenhead squares, as radio amateurs use
export function maidenhead(lat, lon) { const o = Math.min(wrapLon(lon) + 180, 360 - 1e-9), a = Math.min(clampLat(lat) + 90, 180 - 1e-9), A = n => String.fromCharCode(65 + n); return A(Math.floor(o / 20)) + A(Math.floor(a / 10)) + Math.floor(o % 20 / 2) + Math.floor(a % 10) + A(Math.floor(o % 2 * 12)).toLowerCase() + A(Math.floor(a % 1 * 24)).toLowerCase(); }
export function fromMaidenhead(s) { const m = /^([A-R])([A-R])(\d)(\d)(?:([A-X])([A-X]))?$/i.exec(s.trim()); if (!m) return null; const n = (x, u = 65) => x.toUpperCase().charCodeAt(0) - u; let o = n(m[1]) * 20 + +m[3] * 2 - 180, a = n(m[2]) * 10 + +m[4] - 90; if (m[5]) { o += n(m[5]) / 12 + 1 / 24; a += n(m[6]) / 24 + 1 / 48; } else { o += 1; a += .5; } return { lat: a, lon: o }; }

// ---- geohash
const G = '0123456789bcdefghjkmnpqrstuvwxyz';
export function geohash(lat, lon, n = 9) { let a = [-90, 90], o = [-180, 180], s = '', bit = 0, v = 0, even = true; while (s.length < n) { const r = even ? o : a, x = even ? lon : lat, m = (r[0] + r[1]) / 2; v *= 2; if (x >= m) { v++; r[0] = m; } else r[1] = m; even = !even; if (++bit === 5) { s += G[v]; bit = v = 0; } } return s; }

// ---- OS National Grid (Great Britain), good to about 5 metres
const EL = { airy: [6377563.396, 6356256.909], wgs: [6378137, 6356752.314245] }, H = [-446.448, 125.157, -542.06, 20.4894, -.1502, -.247, -.8421];
/** Moves a point from one model of the Earth to another (WGS84 to OSGB36 with k = 1, back with k = -1). */
const shift = (lat, lon, from, to, k) => {
  const [a, b] = EL[from], e = 1 - b * b / (a * a), f = rad(lat), l = rad(lon), nu = a / Math.sqrt(1 - e * Math.sin(f) ** 2), x = nu * Math.cos(f) * Math.cos(l), y = nu * Math.cos(f) * Math.sin(l), z = nu * (1 - e) * Math.sin(f);
  const [tx, ty, tz, ppm, ax, ay, az] = H.map(v => v * k), s = 1 + ppm / 1e6, rx = rad(ax / 3600), ry = rad(ay / 3600), rz = rad(az / 3600);
  const X = tx + s * x - rz * y + ry * z, Y = ty + rz * x + s * y - rx * z, Z = tz - ry * x + rx * y + s * z;
  const [A, B] = EL[to], E = 1 - B * B / (A * A), p = Math.hypot(X, Y); let q = Math.atan2(Z, p * (1 - E)); for (let i = 0; i < 8; i++) q = Math.atan2(Z + E * A / Math.sqrt(1 - E * Math.sin(q) ** 2) * Math.sin(q), p);
  return [deg(q), deg(Math.atan2(Y, X))];
};
const [a0, b0] = EL.airy, F0 = .9996012717, N0 = -100000, E0 = 400000, f0 = rad(49), l0 = rad(-2), e2 = 1 - b0 * b0 / (a0 * a0), n0 = (a0 - b0) / (a0 + b0);
const arc = f => b0 * F0 * ((1 + n0 + 5 / 4 * n0 ** 2 + 5 / 4 * n0 ** 3) * (f - f0) - (3 * n0 + 3 * n0 ** 2 + 21 / 8 * n0 ** 3) * Math.sin(f - f0) * Math.cos(f + f0) + (15 / 8 * n0 ** 2 + 15 / 8 * n0 ** 3) * Math.sin(2 * (f - f0)) * Math.cos(2 * (f + f0)) - 35 / 24 * n0 ** 3 * Math.sin(3 * (f - f0)) * Math.cos(3 * (f + f0)));
function toEN(lat, lon) {
  const [A, O] = shift(lat, lon, 'wgs', 'airy', 1), f = rad(A), s = Math.sin(f), c = Math.cos(f), t = Math.tan(f), nu = a0 * F0 / Math.sqrt(1 - e2 * s * s), rho = a0 * F0 * (1 - e2) * (1 - e2 * s * s) ** -1.5, h = nu / rho - 1, d = rad(O) - l0;
  const N = arc(f) + N0 + nu / 2 * s * c * d ** 2 + nu / 24 * s * c ** 3 * (5 - t ** 2 + 9 * h) * d ** 4 + nu / 720 * s * c ** 5 * (61 - 58 * t ** 2 + t ** 4) * d ** 6;
  return [E0 + nu * c * d + nu / 6 * c ** 3 * (nu / rho - t ** 2) * d ** 3 + nu / 120 * c ** 5 * (5 - 18 * t ** 2 + t ** 4 + 14 * h - 58 * t ** 2 * h) * d ** 5, N];
}
function fromEN(E, N) {
  let f = f0; for (let i = 0; i < 20; i++) { const r = N - N0 - arc(f); f += r / (a0 * F0); if (Math.abs(r) < 1e-5) break; }
  const s = Math.sin(f), t = Math.tan(f), sc = 1 / Math.cos(f), nu = a0 * F0 / Math.sqrt(1 - e2 * s * s), rho = a0 * F0 * (1 - e2) * (1 - e2 * s * s) ** -1.5, h = nu / rho - 1, d = E - E0;
  const A = f - t / (2 * rho * nu) * d ** 2 + t / (24 * rho * nu ** 3) * (5 + 3 * t ** 2 + h - 9 * t ** 2 * h) * d ** 4 - t / (720 * rho * nu ** 5) * (61 + 90 * t ** 2 + 45 * t ** 4) * d ** 6;
  const O = l0 + sc / nu * d - sc / (6 * nu ** 3) * (nu / rho + 2 * t ** 2) * d ** 3 + sc / (120 * nu ** 5) * (5 + 28 * t ** 2 + 24 * t ** 4) * d ** 5;
  const [lat, lon] = shift(deg(A), deg(O), 'airy', 'wgs', -1); return { lat, lon };
}
const L25 = 'ABCDEFGHJKLMNOPQRSTUVWXYZ';
export function osgrid(lat, lon) {
  if (lat < 49.7 || lat > 61.2 || lon < -9.5 || lon > 2.2) return null; const [E, N] = toEN(lat, lon); if (E < 0 || N < 0 || E >= 700000 || N >= 1300000) return null;
  const e = Math.floor(E / 1e5), n = Math.floor(N / 1e5), k = 19 - n - (19 - n) % 5 + Math.floor((e + 10) / 5), m = (19 - n) * 5 % 25 + e % 5, p = v => String(Math.floor(v % 1e5 / 10)).padStart(4, '0');
  return `${L25[k]}${L25[m]} ${p(E)} ${p(N)}`;
}
export function fromOsgrid(s) {
  const m = /^([HJNOST][A-HJ-Z])\s*((?:\d\s*){2,10})$/i.exec(s.trim()); if (!m) return null; const d = m[2].replace(/\s/g, ''); if (d.length % 2) return null;
  const a = L25.indexOf(m[1][0].toUpperCase()), b = L25.indexOf(m[1][1].toUpperCase()), e = ((a - 2) % 5) * 5 + b % 5, n = 19 - Math.floor(a / 5) * 5 - Math.floor(b / 5); if (e < 0 || e > 6 || n < 0 || n > 12) return null;
  const k = d.length / 2, size = 10 ** (5 - k); return fromEN(e * 1e5 + (+d.slice(0, k) + .5) * size, n * 1e5 + (+d.slice(k) + .5) * size);
}

export const plain = (lat, lon) => `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
export const all = (lat, lon) => [['Coordinates', plain(lat, lon)], ['Plus Code', plus(lat, lon)], ['OS grid', osgrid(lat, lon)], ['Maidenhead', maidenhead(lat, lon)], ['Geohash', geohash(lat, lon)]].filter(x => x[1]);

/** What someone typed or pasted, if it names a place by itself. A short Plus Code is read as the one nearest the map. */
export function read(text, near) {
  const s = String(text).trim(), N = '[-+]?\\d{1,3}(?:\\.\\d+)?', pt = (a, o, name) => ok(+a, +o) ? { lat: +a, lon: +o, name } : null; let m;
  if (/^(https?:|geo:|www\.)/i.test(s)) return link(s);
  if ((m = new RegExp(`^(${N})\\s*°?\\s*([NS])?[\\s,;]+(${N})\\s*°?\\s*([EW])?$`, 'i').exec(s)) && (/\./.test(s) || /,/.test(s) || m[2])) return pt((/s/i.test(m[2] || '') ? -1 : 1) * m[1], (/w/i.test(m[4] || '') ? -1 : 1) * m[3]);
  if ((m = /^(\d{1,2})[°\s]+(\d{1,2})['′\s]+([\d.]+)?["″\s]*([NS])[,\s]+(\d{1,3})[°\s]+(\d{1,2})['′\s]+([\d.]+)?["″\s]*([EW])$/i.exec(s))) return pt((/s/i.test(m[4]) ? -1 : 1) * (+m[1] + m[2] / 60 + (m[3] || 0) / 3600), (/w/i.test(m[8]) ? -1 : 1) * (+m[5] + m[6] / 60 + (m[7] || 0) / 3600));
  if (s.includes('+')) { const p = fromPlus(s, near); if (p) return { ...p, name: s.toUpperCase() }; }
  const g = fromOsgrid(s); if (g) return { ...g, name: s.toUpperCase() };
  if (/^[A-R]{2}\d\d[A-X]{2}$/i.test(s)) return { ...fromMaidenhead(s), name: s };
  return null;
}
/** Links copied from Google Maps, Apple Maps, OpenStreetMap, Bing, or a geo: link. Shortened links can't be read without visiting them. */
function link(s) {
  const pt = (a, o) => ok(+a, +o) ? { lat: +a, lon: +o } : null, n = '(-?\\d+(?:\\.\\d+)?)'; let m, d = s; try { d = decodeURIComponent(s); } catch { /* as it is */ }
  for (const r of [`^geo:${n},${n}`, `!3d${n}!4d${n}`, `[?&#](?:q|query|ll|sll|center|cp|destination|daddr|coordinate)=(?:loc:)?${n}[,~]\\s*${n}`, `[?&]mlat=${n}&mlon=${n}`, `@${n},${n}`, `#map=[\\d.]+/${n}/${n}`, `#[\\d.]+/${n}/${n}`]) if ((m = new RegExp(r, 'i').exec(d)) && pt(m[1], m[2])) return pt(m[1], m[2]);
  return null;
}

export function metres(a, b) { const s = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2; return 12742017.6 * Math.asin(Math.min(1, Math.sqrt(s))); }
/** The point that far away in that direction. */
export function along(p, m, bearing) { const d = m / 6371008.8, b = rad(bearing), f = rad(p.lat), g = Math.asin(Math.sin(f) * Math.cos(d) + Math.cos(f) * Math.sin(d) * Math.cos(b)); return { lat: deg(g), lon: wrapLon(p.lon + deg(Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(f), Math.cos(d) - Math.sin(f) * Math.sin(g)))) }; }
