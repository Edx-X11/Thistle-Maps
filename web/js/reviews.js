/* Open reviews from Mangrove (mangrove.reviews): anyone can read or write them, no account needed, CC BY 4.0. And a few lines from Wikipedia. (MIT)
   A review is signed with a key made on this device, so reviews by the same hand can be told apart without a name. */
import { server } from './services.js'; import { kv } from './db.js'; import { metres } from './codes.js';
const get = async u => { const r = await fetch(u, { credentials: 'omit', signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(`The reviews service said ${r.status}.`); return r.json(); };
const subject = (p, u) => `geo:${p.lat.toFixed(6)},${p.lon.toFixed(6)}?q=${encodeURIComponent(p.name)}&u=${u}`;
const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '');
/** The place a review is about: reviews are kept by spot and name. */
const about = x => { const m = /^geo:(-?[\d.]+),(-?[\d.]+)\?(.*)$/.exec(x && x.sub || ''), q = m && plain(new URLSearchParams(m[3]).get('q') || ''); return q ? { lat: +m[1], lon: +m[2], q } : null; };
/** Everything people wrote about a place. */
export async function read(p) {
  const j = await get(`${server('reviews')}/reviews?sub=${encodeURIComponent(`geo:${p.lat.toFixed(5)},${p.lon.toFixed(5)}?u=200`)}&limit=500`), seen = new Set(), me = await key().then(k => k && pem(k.publicKey)).catch(() => null);
  const list = (j.reviews || []).filter(r => { const s = about(r.payload); return s && s.q === plain(p.name) && metres(s, p) < 120; }).map(r => { const x = r.payload || {}, m = x.metadata || {}; return { by: String(m.nickname || [m.given_name, m.family_name].filter(Boolean).join(' ') || '').slice(0, 60), stars: typeof x.rating === 'number' ? Math.round(Math.max(0, Math.min(100, x.rating)) / 20) : null, text: String(x.opinion || '').slice(0, 1500), when: x.iat ? x.iat * 1000 : 0, owner: !!m.is_affiliated, bot: !!m.is_generated, mine: !!me && r.kid === me, id: r.signature, action: x.action }; }).filter(r => !r.bot && !r.action && (r.text || r.stars !== null) && !seen.has(r.id) && seen.add(r.id)).sort((a, b) => b.when - a.when), rated = list.filter(r => r.stars !== null && !r.owner);
  return { list, count: rated.length, stars: rated.length ? rated.reduce((a, r) => a + r.stars, 0) / rated.length : null };
}
async function key(make) { let k = await kv.get('reviewer').catch(() => null); if (!k && make) { k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']); await kv.set('reviewer', k); } return k; }
const pem = async k => `-----BEGIN PUBLIC KEY-----${btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('spki', k))))}-----END PUBLIC KEY-----`;
const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), utf = s => new TextEncoder().encode(s);
/** A review, signed and ready to send. */
export async function sign(p, { stars, text, name, owner }) {
  const k = await key(true), head = { alg: 'ES256', typ: 'JWT', kid: await pem(k.publicKey), jwk: JSON.stringify(await crypto.subtle.exportKey('jwk', k.publicKey)), enc: 'utf-8' }, body = { iat: Math.floor(Date.now() / 1000), sub: subject(p, 30), rating: stars * 20, ...(text ? { opinion: text.slice(0, 1000) } : {}), metadata: { client_id: 'https://github.com/Edx-X11/Thistle-Maps', is_personal_experience: true, ...(name ? { nickname: name.slice(0, 40) } : {}), ...(owner ? { is_affiliated: true } : {}) } };
  const s = b64(utf(JSON.stringify(head))) + '.' + b64(utf(JSON.stringify(body))); return s + '.' + b64(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.privateKey, utf(s))));
}
export async function send(p, r) { const x = await fetch(`${server('reviews')}/submit/${await sign(p, r)}`, { method: 'PUT', credentials: 'omit', signal: AbortSignal.timeout(20000) }); if (!x.ok) throw new Error((await x.text().catch(() => '')).replace(/<[^>]+>/g, ' ').trim().slice(0, 160) || `The reviews service said ${x.status}.`); }

/** The first lines of a place's Wikipedia page, if OpenStreetMap says which page that is. */
export async function wiki(tags) {
  let m = /^([a-z]{2,3}(?:-[a-z]+)?):(.+)$/.exec(tags.wikipedia || ''); const q = /^Q\d+$/.test(tags.wikidata || '') ? tags.wikidata : null, l = (navigator.language || 'en').slice(0, 2).replace(/[^a-z]/g, '') || 'en';
  if (q && (!m || m[1] !== l)) { const j = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${q}&props=sitelinks&sitefilter=${l}wiki|enwiki&format=json&origin=*`), s = ((j.entities || {})[q] || {}).sitelinks || {}, f = s[l + 'wiki'] || (!m && s.enwiki); if (f) m = [0, f.site.replace(/wiki$/, ''), f.title]; }
  if (!m) return null; const j = await get(`https://${m[1]}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(m[2].replace(/ /g, '_'))}?redirect=true`); if (j.type !== 'standard' || !j.extract) return null;
  return { text: j.extract, link: j.content_urls && j.content_urls.desktop.page || `https://${m[1]}.wikipedia.org/wiki/${encodeURIComponent(m[2])}`, pic: j.thumbnail && /^https:\/\/upload\.wikimedia\.org\//.test(j.thumbnail.source) ? j.thumbnail.source : null };
}
/** Stars for everything reviewed in an area, asked for once: gives back a way to look up one place. */
export async function area(at, wide) {
  const j = await get(`${server('reviews')}/reviews?sub=${encodeURIComponent(`geo:${at.lat.toFixed(4)},${at.lon.toFixed(4)}?u=${Math.round(Math.min(20000, wide))}`)}&limit=1000`), all = [];
  for (const r of j.reviews || []) { const x = r.payload || {}, s = about(x); if (!s || typeof x.rating !== 'number' || x.action || (x.metadata && (x.metadata.is_generated || x.metadata.is_affiliated))) continue; all.push({ ...s, stars: Math.max(0, Math.min(100, x.rating)) / 20 }); }
  return p => { const n = plain(p.name), l = all.filter(r => r.q === n && metres(r, p) < 120); return l.length ? { stars: l.reduce((a, r) => a + r.stars, 0) / l.length, count: l.length } : null; };
}
