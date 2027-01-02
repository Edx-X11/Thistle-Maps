/* The free services Thistle Maps asks, and only when you do something that needs them. Every address can be changed in Settings. (MIT) */
import { small } from './db.js'; import { metres } from './codes.js';
export const SERVERS = { tiles: 'https://tiles.openfreemap.org', search: 'https://photon.komoot.io', route: 'https://valhalla1.openstreetmap.de', hills: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium', info: 'https://overpass.private.coffee/api/interpreter', photos: 'https://api.panoramax.xyz', transit: 'https://api.transitous.org', reviews: 'https://api.mangrove.reviews', weather: 'https://api.open-meteo.com', sat: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/{z}/{y}/{x}.jpg' };
export const server = k => (small.get('servers', {})[k] || SERVERS[k]).replace(/\/+$/, '');
/** What went wrong, in words for people. Code trouble means a service sent something nobody expected. */
export const plain = e => { const m = String(e && e.message || e || ''); if (globalThis.navigator && navigator.onLine === false) return 'You\'re offline.'; if (e && e.name === 'TimeoutError') return 'That took too long. Try again in a moment.'; if (/Failed to fetch|NetworkError|Load failed|fetch is aborted/i.test(m)) return 'That service didn\'t answer. Try again in a moment.'; if (/^(Type|Syntax|Range|Reference)Error$/.test(e && e.name)) { console.warn(e); return 'That service sent something Thistle Maps can\'t read. Try again later.'; } return m || 'That didn\'t work. Try again in a moment.'; };
const last = {}, wait = ms => new Promise(r => setTimeout(r, ms));
/** One question at a time for each service, a second or so apart: they're shared by everybody. */
async function ask(k, path, gap, signal, base) {
  const t = Math.max(Date.now(), (last[k] || 0) + gap); last[k] = t; if (t > Date.now()) await wait(t - Date.now()); if (signal && signal.aborted) throw new DOMException('', 'AbortError');
  let r; try { r = await fetch((base || server(k)) + path, { signal, referrerPolicy: 'strict-origin-when-cross-origin', credentials: 'omit' }); } catch (e) { if (/^(Abort|Timeout)Error$/.test(e.name)) throw e; throw new Error(navigator.onLine === false ? 'You\'re offline.' : `${new URL(base || server(k)).host} didn't answer. Try again in a moment.`); }
  if (r.status === 429) throw new Error('That service is busy just now. Try again in a minute.');
  const j = await r.json().catch(() => null); if (!r.ok) { const e = new Error(j && (j.error || j.message) || `The service said ${r.status}.`); e.code = j && j.error_code; throw e; } return j;
}

// ---- finding places
const SAY = { bus_stop: 'Bus stop', tram_stop: 'Tram stop', fast_food: 'Takeaway', place_of_worship: 'Place of worship', peak: 'Hill', house: 'Address', residential: 'Street', yes: '' };
export const kind = (k, v) => { const s = SAY[v] ?? (v === 'yes' ? k : v); return s ? (s[0].toUpperCase() + s.slice(1)).replace(/_/g, ' ') : k ? (k[0].toUpperCase() + k.slice(1)).replace(/_/g, ' ') : ''; };
export function place(f) {
  const p = f.properties, [lon, lat] = f.geometry.coordinates, street = [p.housenumber, p.street].filter(Boolean).join(' '), town = p.city || p.town || p.village || p.locality || p.county, name = p.name || street || town || 'Somewhere';
  const e = p.extent; return { lat, lon, name, kind: kind(p.osm_key, p.osm_value), ...(p.housenumber ? { no: p.housenumber } : {}), ...(p.osm_key === 'highway' && !/stop|crossing|signals/.test(p.osm_value) ? { road: true } : {}), address: [...new Set([street, p.district !== town ? p.district : '', town, p.postcode, /^(Alba|Cymru|Northern Ireland) \/ /.test(p.state || '') ? p.state.split(' / ').find(s => /^(Scotland|Wales|Northern Ireland)$/.test(s)) || p.state : p.state, p.country].filter(x => x && x !== name))].join(', '), box: e && [[e[0], e[3]], [e[2], e[1]]], cc: p.countrycode, town: p.city || p.town || p.village || p.locality || p.county || p.state || '', osm: p.osm_id ? `${{ N: 'node', W: 'way', R: 'relation' }[p.osm_type]}/${p.osm_id}` : null };
}
const tongue = () => { const l = (navigator.language || 'en').slice(0, 2); return ['en', 'de', 'fr'].includes(l) ? '&lang=' + l : ''; };
const places = j => (j.features || []).map(place);
const LAST = /^(bus stop|bicycle rental|bicycle parking|parking|parking space|parking entrance|atm|vending machine|waste basket|recycling|telephone|post box|bench)$/i;
/** "central station" → what to look for among stations; null for police stations and the like. */
export const stationIn = q => { const m = /^(.*?)\b(train|railway|rail|subway|metro|tube|underground|bus)?\s*(station|bahnhof|hauptbahnhof|gare)\b(.*)$/i.exec(q); if (!m || /\b(petrol|gas|police|fire|power|charging|filling|service|space|weather|ambulance|lifeboat|polling|pumping|radio|tv|de|du|des)\s*$/i.test(m[1])) return null; if (/^\s*(road|rd|street|st|lane|way|approach|avenue|ave|square|terrace|place|court|drive|hotel|bar|cafe|café|pub|taxis?|car|house)\b/i.test(m[4])) return null; const words = (m[1] + ' ' + m[4]).replace(/\b(in|the|near|me|at)\b/gi, ' ').replace(/\s+/g, ' ').trim(); return words.length > 1 ? { words, tag: /bus/i.test(m[2] || '') ? 'amenity:bus_station' : 'railway:station' } : null; };
export async function search(q, near, signal) {
  const one = async (words, more = '') => places(await ask('search', `/api/?q=${encodeURIComponent(words)}&limit=${more ? 4 : 10}${near ? `&lat=${near.lat.toFixed(3)}&lon=${near.lon.toFixed(3)}&zoom=${Math.round(near.zoom)}` : ''}${more}${tongue()}`, 350, signal));
  const s = stationIn(q), first = s ? (await one(s.words, `&osm_tag=${s.tag}${near ? `&bbox=${[near.lon - 1.2, near.lat - .7, near.lon + 1.2, near.lat + .7].map(x => x.toFixed(2))}` : ''}`).catch(e => { if (signal && signal.aborted) throw e; return []; })) : []; let a = await one(q); const plain2 = /\b(stop|parking|car park|bike|bicycle|atm|cash|bench|bin|post ?box|phone)\b/i.test(q) ? a : [...a.filter(p => !LAST.test(p.kind)), ...a.filter(p => LAST.test(p.kind))]; a = [...first, ...plain2];
  // a house number nobody has put on the map: show the street, and say so
  const n = /^(\d+\s?[a-z]?)[,\s]+(?=.*\p{L}{3})(.+)$/iu.exec(q.trim()); if (n && !a.some(p => (!near || metres(p, near) < 1e5) && p.no && p.no.toLowerCase() === n[1].replace(/\s/g, '').toLowerCase())) { const st = (await one(n[2]).catch(e => { if (signal && signal.aborted) throw e; return []; })).filter(p => p.road).slice(0, 2).map(p => ({ ...p, kind: `Number ${n[1]} isn't on the map, but the street is` })); a = [...st, ...a]; }
  const seen = new Set(); return a.filter(p => { const k = p.osm || p.lat + ',' + p.lon; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
}
export const whats = async (lat, lon) => places(await ask('search', `/reverse?lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&limit=1${tongue()}`, 1000))[0] || null;
/** Things of one kind close by. `tags` are OpenStreetMap tags, like "amenity:cafe". */
export const near = async (tags, at, km) => places(await ask('search', `/reverse?lat=${at.lat.toFixed(5)}&lon=${at.lon.toFixed(5)}&radius=${Math.min(20, Math.max(.3, km)).toFixed(1)}&limit=40&distance_sort=true${tags.map(t => '&osm_tag=' + encodeURIComponent(t)).join('')}${tongue()}`, 1000)).filter(p => p.name);

// ---- what OpenStreetMap knows about places (Overpass)
const TYPES = ['amenity', 'shop', 'tourism', 'leisure', 'historic', 'healthcare', 'craft', 'office', 'railway', 'highway', 'natural', 'emergency'];
const spot = e => { const t = e.tags || {}, c = e.center || e, k = TYPES.find(x => t[x] && t[x] !== 'yes') || TYPES.find(x => t[x]), what = k ? kind(k, t[k]) : ''; return c.lat === undefined ? null : { lat: c.lat, lon: c.lon, name: t['name:en'] || t.name || t.brand || t.operator || what || 'Somewhere', kind: what, unnamed: !t.name, address: [[t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '), t['addr:city'], t['addr:postcode']].filter(Boolean).join(', '), cc: t['addr:country'], osm: `${e.type}/${e.id}`, tags: t }; };
// Two free servers, both happy to be asked by apps. Whichever answered last is asked first.
const INFO = [null, 'https://ovp.dresel.systems/api/interpreter']; let lucky = 0;
async function over(body, signal) {
  const own = small.get('servers', {}).info, order = own ? [null] : [INFO[lucky], INFO[1 - lucky]]; let err;
  for (const base of order) { const stop = AbortSignal.timeout(own ? 25000 : 11000); try { const j = await ask('info', '?data=' + encodeURIComponent(body), 1000, signal ? AbortSignal.any([signal, stop]) : stop, base); if (!Array.isArray(j.elements)) throw new Error('That service gave an answer that made no sense.'); lucky = Math.max(0, INFO.indexOf(base)); return j; } catch (e) { if (signal && signal.aborted) throw e; err = e; } }
  throw /^(Abort|Timeout)Error$/.test(err.name) ? new Error('That took too long. Try again in a moment.') : err;
}
/** Every place that fits one of these filters inside a box [west, south, east, north]. */
export async function inBox(filters, b, signal) { const j = await over(`[out:json][timeout:15][bbox:${[b[1], b[0], b[3], b[2]].map(x => x.toFixed(3)).join(',')}];(${filters.map(f => `nwr${f};`).join('')});out center tags 250;`, signal); if (!j.elements.length && /timed out|runtime error/i.test(j.remark || '')) throw new Error('That was too much to look through. Zoom in and try again.'); const seen = new Set(); return j.elements.map(spot).filter(p => { if (!p) return false; const k = p.name + p.lat.toFixed(3) + p.lon.toFixed(3); if (!p.unnamed && seen.has(k)) return false; seen.add(k); return true; }); }
/** More about one place, from its OpenStreetMap number such as "node/123". */
export async function about(osm) { const [t, id] = osm.split('/'); if (!/^(node|way|relation)$/.test(t) || !/^\d+$/.test(id)) return null; const j = await over(`[out:json][timeout:10];${t}(${id});out center tags;`); return j.elements[0] ? spot(j.elements[0]) : null; }

// ---- ways to get there (Valhalla)
export function decode(s, k = 1e6) { const out = []; let i = 0, a = 0, o = 0; const n = () => { let r = 0, b, sh = 0; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < s.length) { a += n(); o += n(); out.push([o / k, a / k]); } return out; }
/** The same, the other way: short enough to fit in an address. */
export function encode(line, k = 1e6) { let a = 0, o = 0, s = ''; const n = v => { v = v < 0 ? ~(v << 1) : v << 1; while (v >= 32) { s += String.fromCharCode((32 | v & 31) + 63); v >>= 5; } s += String.fromCharCode(v + 63); }; for (const [lon, lat] of line) { const A = Math.round(lat * k), O = Math.round(lon * k); n(A - a); n(O - o); a = A; o = O; } return s; }
const q = o => encodeURIComponent(JSON.stringify(o)), FAIL = { 442: 'There\'s no way between those places that way.', 171: 'One of those places isn\'t near a road or path.', 154: 'That\'s too far for this way of travelling.', 150: 'That\'s too many stops.' };
const trip = (t, stops = []) => { const line = [], steps = []; for (const [n, l] of t.legs.entries()) { const at = line.length, pts = decode(l.shape); line.push(...pts); for (const m of l.maneuvers) { const stop = n < t.legs.length - 1 && m.type >= 4 && m.type <= 6, at2 = `Stop: ${stops[n + 1] && stops[n + 1].name || n + 1}`; steps.push({ text: stop ? at2 : m.instruction, say: stop ? at2 : m.verbal_pre_transition_instruction || m.instruction, soon: m.verbal_transition_alert_instruction || '', stop, type: m.type, metres: m.length * 1000, seconds: m.time, from: at + m.begin_shape_index, to: at + m.end_shape_index }); } } return { line, steps, metres: t.summary.length * 1000, seconds: t.summary.time, toll: !!t.summary.has_toll, ferry: !!t.summary.has_ferry }; };
export async function route(stops, mode, o = {}) {
  const costing = { walk: 'pedestrian', bike: 'bicycle', drive: 'auto' }[mode], opt = mode === 'drive' ? { use_highways: o.motorways === false ? 0 : 1, use_tolls: o.tolls === false ? 0 : .5, use_ferry: o.ferries === false ? 0 : .5 } : { use_hills: o.flat ? 0 : .5, use_ferry: o.ferries === false ? 0 : .5 };
  try { const j = await ask('route', '/route?json=' + q({ locations: stops.map(p => ({ lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6) })), costing, costing_options: { [costing]: opt }, units: 'kilometers', language: o.talk || 'en-GB', ...(stops.length === 2 ? { alternates: 2 } : {}) }), 1100); return [j.trip, ...(j.alternates || []).map(a => a.trip)].map(x => trip(x, stops)); }
  catch (e) { throw FAIL[e.code] ? new Error(FAIL[e.code]) : e; }
}
/** The languages directions come in. The rest of the app is in English. */
export const TALK = { 'en-GB': 'English', 'en-US': 'English (US)', 'bg-BG': 'Български', 'ca-ES': 'Català', 'cs-CZ': 'Čeština', 'da-DK': 'Dansk', 'de-DE': 'Deutsch', 'et-EE': 'Eesti', 'el-GR': 'Ελληνικά', 'es-ES': 'Español', 'fr-FR': 'Français', 'hi-IN': 'हिन्दी', 'it-IT': 'Italiano', 'hu-HU': 'Magyar', 'nl-NL': 'Nederlands', 'ja-JP': '日本語', 'nb-NO': 'Norsk bokmål', 'pl-PL': 'Polski', 'pt-BR': 'Português (Brasil)', 'pt-PT': 'Português (Portugal)', 'ro-RO': 'Română', 'ru-RU': 'Русский', 'sk-SK': 'Slovenčina', 'sl-SI': 'Slovenščina', 'fi-FI': 'Suomi', 'sv-SE': 'Svenska', 'tr-TR': 'Türkçe', 'uk-UA': 'Українська', 'en-x-pirate': 'Pirate' };
/** The nearest of those to what someone's device speaks. */
export const talkOf = l => TALK[l] ? l : /^(no|nn)/i.test(l) ? 'nb-NO' : Object.keys(TALK).find(k => k !== 'en-US' && k.slice(0, 2) === String(l).slice(0, 2).toLowerCase()) || 'en-GB';
/** How high the ground is along a line: [[metres along, height], …]. */
export async function heights(line) { const k = Math.max(1, Math.ceil(line.length / 250)), pts = line.filter((_, i) => i % k === 0 || i === line.length - 1); const j = await ask('route', '/height?json=' + q({ range: true, encoded_polyline: encode(pts) }), 1100); return (j.range_height || []).filter(x => x[1] !== null); }
export const reach = (p, mode, mins) => ask('route', '/isochrone?json=' + q({ locations: [{ lat: p.lat, lon: p.lon }], costing: { walk: 'pedestrian', bike: 'bicycle', drive: 'auto' }[mode], contours: mins.map(time => ({ time })), polygons: true, denoise: .3 }), 1100);
