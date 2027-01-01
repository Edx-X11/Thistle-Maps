/* The free services Thistle Maps asks, and only when you do something that needs them. Every address can be changed in Settings. (MIT) */
import { small } from './db.js';
export const SERVERS = { tiles: 'https://tiles.openfreemap.org', search: 'https://photon.komoot.io', route: 'https://valhalla1.openstreetmap.de', hills: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium' };
export const server = k => (small.get('servers', {})[k] || SERVERS[k]).replace(/\/+$/, '');
const last = {}, wait = ms => new Promise(r => setTimeout(r, ms));
/** One question at a time for each service, a second or so apart: they're shared by everybody. */
async function ask(k, path, gap, signal) {
  const t = Math.max(Date.now(), (last[k] || 0) + gap); last[k] = t; if (t > Date.now()) await wait(t - Date.now()); if (signal && signal.aborted) throw new DOMException('', 'AbortError');
  let r; try { r = await fetch(server(k) + path, { signal, referrerPolicy: 'strict-origin-when-cross-origin', credentials: 'omit' }); } catch (e) { if (e.name === 'AbortError') throw e; throw new Error(navigator.onLine === false ? 'You\'re offline.' : `${new URL(server(k)).host} didn't answer. Try again in a moment.`); }
  if (r.status === 429) throw new Error('That service is busy just now. Try again in a minute.');
  const j = await r.json().catch(() => null); if (!r.ok) { const e = new Error(j && (j.error || j.message) || `The service said ${r.status}.`); e.code = j && j.error_code; throw e; } return j;
}

// ---- finding places
const SAY = { bus_stop: 'Bus stop', tram_stop: 'Tram stop', fast_food: 'Takeaway', place_of_worship: 'Place of worship', peak: 'Hill', house: 'Address', residential: 'Street', yes: '' };
export const kind = (k, v) => { const s = SAY[v] ?? (v === 'yes' ? k : v); return s ? (s[0].toUpperCase() + s.slice(1)).replace(/_/g, ' ') : k ? (k[0].toUpperCase() + k.slice(1)).replace(/_/g, ' ') : ''; };
export function place(f) {
  const p = f.properties, [lon, lat] = f.geometry.coordinates, street = [p.housenumber, p.street].filter(Boolean).join(' '), town = p.city || p.town || p.village || p.locality || p.county, name = p.name || street || town || 'Somewhere';
  const e = p.extent; return { lat, lon, name, kind: kind(p.osm_key, p.osm_value), address: [...new Set([street, p.district !== town ? p.district : '', town, p.postcode, p.state, p.country].filter(x => x && x !== name))].join(', '), box: e && [[e[0], e[3]], [e[2], e[1]]], osm: p.osm_id ? `${{ N: 'node', W: 'way', R: 'relation' }[p.osm_type]}/${p.osm_id}` : null };
}
const tongue = () => { const l = (navigator.language || 'en').slice(0, 2); return ['en', 'de', 'fr'].includes(l) ? '&lang=' + l : ''; };
const places = j => (j.features || []).map(place);
export const search = async (q, near, signal) => places(await ask('search', `/api/?q=${encodeURIComponent(q)}&limit=8${near ? `&lat=${near.lat.toFixed(3)}&lon=${near.lon.toFixed(3)}&zoom=${Math.round(near.zoom)}` : ''}${tongue()}`, 350, signal));
export const whats = async (lat, lon) => places(await ask('search', `/reverse?lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&limit=1${tongue()}`, 1000))[0] || null;
/** Things of one kind close by. `tags` are OpenStreetMap tags, like "amenity:cafe". */
export const near = async (tags, at, km) => places(await ask('search', `/reverse?lat=${at.lat.toFixed(5)}&lon=${at.lon.toFixed(5)}&radius=${Math.min(20, Math.max(.3, km)).toFixed(1)}&limit=40&distance_sort=true${tags.map(t => '&osm_tag=' + encodeURIComponent(t)).join('')}${tongue()}`, 1000)).filter(p => p.name);

// ---- ways to get there (Valhalla)
export function decode(s, k = 1e6) { const out = []; let i = 0, a = 0, o = 0; const n = () => { let r = 0, b, sh = 0; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < s.length) { a += n(); o += n(); out.push([o / k, a / k]); } return out; }
/** The same, the other way: short enough to fit in an address. */
export function encode(line, k = 1e6) { let a = 0, o = 0, s = ''; const n = v => { v = v < 0 ? ~(v << 1) : v << 1; while (v >= 32) { s += String.fromCharCode((32 | v & 31) + 63); v >>= 5; } s += String.fromCharCode(v + 63); }; for (const [lon, lat] of line) { const A = Math.round(lat * k), O = Math.round(lon * k); n(A - a); n(O - o); a = A; o = O; } return s; }
const q = o => encodeURIComponent(JSON.stringify(o)), FAIL = { 442: 'There\'s no way between those places that way.', 171: 'One of those places isn\'t near a road or path.', 154: 'That\'s too far for this way of travelling.', 150: 'That\'s too many stops.' };
const trip = t => { const line = [], steps = []; for (const l of t.legs) { const at = line.length, pts = decode(l.shape); line.push(...pts); for (const m of l.maneuvers) steps.push({ text: m.instruction, say: m.verbal_pre_transition_instruction || m.instruction, type: m.type, metres: m.length * 1000, seconds: m.time, from: at + m.begin_shape_index, to: at + m.end_shape_index }); } return { line, steps, metres: t.summary.length * 1000, seconds: t.summary.time, toll: !!t.summary.has_toll, ferry: !!t.summary.has_ferry }; };
export async function route(stops, mode, o = {}) {
  const costing = { walk: 'pedestrian', bike: 'bicycle', drive: 'auto' }[mode], opt = mode === 'drive' ? { use_highways: o.motorways === false ? 0 : 1, use_tolls: o.tolls === false ? 0 : .5, use_ferry: o.ferries === false ? 0 : .5 } : { use_hills: o.flat ? 0 : .5, use_ferry: o.ferries === false ? 0 : .5 };
  try { const j = await ask('route', '/route?json=' + q({ locations: stops.map(p => ({ lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6) })), costing, costing_options: { [costing]: opt }, units: 'kilometers', language: navigator.language || 'en-GB', ...(stops.length === 2 ? { alternates: 2 } : {}) }), 1100); return [j.trip, ...(j.alternates || []).map(a => a.trip)].map(trip); }
  catch (e) { throw FAIL[e.code] ? new Error(FAIL[e.code]) : e; }
}
/** How high the ground is along a line: [[metres along, height], …]. */
export async function heights(line) { const k = Math.max(1, Math.ceil(line.length / 250)), pts = line.filter((_, i) => i % k === 0 || i === line.length - 1); const j = await ask('route', '/height?json=' + q({ range: true, encoded_polyline: encode(pts) }), 1100); return (j.range_height || []).filter(x => x[1] !== null); }
export const reach = (p, mode, mins) => ask('route', '/isochrone?json=' + q({ locations: [{ lat: p.lat, lon: p.lon }], costing: { walk: 'pedestrian', bike: 'bicycle', drive: 'auto' }[mode], contours: mins.map(time => ({ time })), polygons: true, denoise: .3 }), 1100);
