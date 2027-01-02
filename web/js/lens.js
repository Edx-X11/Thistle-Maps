/* Lenses: RBIScript add-ons for the map. A script sees only what is listed here. It can't reach the page, your saved
   places or your whereabouts, and it can only talk to the sites it names with @net. (MIT) */
import * as C from './codes.js'; import { PARTS } from './style.js'; import { small } from './db.js';
const R = globalThis.RBIS, { Table, Tuple, Host, Nat, fail, type, arg, sArg, fnA, str, fromJson, toJson, bare } = R;
export function head(code) { const m = { name: '', description: '', net: [] }; for (const l of String(code).split('\n')) { if (/^\s*$/.test(l)) continue; const c = /^\s*\/\/(.*)$/.exec(l); if (!c) break; const h = /^\s*@(\w+)\s+(.*?)\s*$/.exec(c[1]); if (!h) continue; if (h[1] === 'net') m.net.push(...h[2].toLowerCase().split(/[\s,]+/).filter(x => /^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(x))); else if (h[1] === 'name' || h[1] === 'description') m[h[1]] = h[2].slice(0, 160); } return m; }
const num = (v, what) => { const n = typeof v === 'bigint' ? Number(v) : v && v.n !== undefined ? Number(v.n) : v; if (typeof n !== 'number' || !Number.isFinite(n)) throw type(`${what} should be a number, not ${R.typeName(v)}.`); return n; };
const point = v => { let a, o; if (v instanceof Table) { a = v.get('lat'); o = v.get('lon'); if (a == null && v.arr.length === 2) [a, o] = v.arr; } else if (v instanceof Tuple) [a, o] = v.xs; else if (Array.isArray(v) && v.length === 2) [a, o] = v; if (a == null || o == null) throw type('That needs a place: a table with lat and lon, or [lat, lon].'); return { lat: num(a, 'lat'), lon: num(o, 'lon') }; };
const points = v => { if (!Array.isArray(v) || v.length < 2) throw type('That needs a list of at least two places.'); return v.map(point); };
const big = n => BigInt(Math.round(n)), T = o => Table.of(Object.fromEntries(Object.entries(o).filter(x => x[1] !== undefined)));
const colour = (a, d = '#e7a3ad') => { const v = a.named.get('color') ?? a.named.get('colour'); if (v == null) return d; const s = str(v); if (!(globalThis.CSS && CSS.supports('color', s))) throw fail('ValueError', `"${s}" isn't a colour.`); return s; };
const opt = (a, k, d) => a.named.has(k) ? num(a.named.get(k), k) : d;
const mark = v => T({ lat: v.lat, lon: v.lon, name: v.name, kind: v.kind });
const DRAWN = { name: 'Drawing', methods: bare({ remove: r => { r.off(); return null; }, on: (r, a, I) => { r.click = a.block || fnA(a, 1); r.I = I; return null; } }) }, LISTEN = { name: 'Listener', methods: bare({ stop: r => { r(); return null; } }) };
const ANSWER = { name: 'Answer', props: bare({ status: r => BigInt(r.status), ok: r => r.ok, text: r => r.text }), methods: bare({ json: r => fromJson(r.text) }) };

/** stage is what the app lends a lens: { map, draw(item) → off, parts(name, paint|visible), panel(text), toast(text), view(), go(), find(kinds) }. */
export function start(lens, stage, say) {
  const meta = head(lens.code), undo = [], on = { click: [], move: [] }; let drawn = 0;
  const I = new R.Interp({ print: t => say('print', t.replace(/\n$/, '')), error: e => say('error', `${e.kind}: ${e.message}${e.line ? ` (line ${e.line})` : ''}${e.hint ? '\n' + e.hint : ''}`) });
  const draw = item => { if (++drawn > 5000) throw fail('Error', 'That lens has drawn more than 5,000 things, so it was stopped.'); const r = { off: () => {} }; item.hit = at => { if (r.click) I.fire(r.click, T(at)); return !!r.click; }; r.off = stage.draw(item); undo.push(() => r.off()); return new Host(DRAWN, r); };
  const keep = f => { if (undo.length > 6000) { f(); throw fail('Error', 'That lens keeps changing the map, so it was stopped.'); } undo.push(f); };
  const live = f => { const g = () => f(); g.live = true; return g; };
  const text = (a, i) => a.pos.length > i && a.pos[i] !== null ? str(a.pos[i]) : a.named.has('text') ? str(a.named.get('text')) : '';
  I.addModule('map', {
    center: live(() => { const v = stage.view(); return T({ lat: v.lat, lon: v.lon }); }), zoom: live(() => stage.view().zoom), dark: live(() => stage.view().dark), box: live(() => { const b = stage.view().box; return T({ south: b[1], west: b[0], north: b[3], east: b[2] }); }),
    go: function* (a) { const p = point(arg(a, 0)); stage.go(p, opt(a, 'zoom', undefined)); yield new Promise(r => setTimeout(r, 150)); return null; },
    pin: a => { const p = point(arg(a, 0)); return draw({ type: 'pin', at: p, text: text(a, 1), colour: colour(a) }); }, label: a => draw({ type: 'label', at: point(arg(a, 0)), text: text(a, 1), colour: colour(a, '') }),
    line: a => draw({ type: 'line', line: points(arg(a, 0)), colour: colour(a), width: Math.min(40, opt(a, 'width', 4)), dashed: R.truthy(a.named.get('dashed') ?? null) }), area: a => draw({ type: 'area', line: points(arg(a, 0)), colour: colour(a), opacity: Math.min(1, opt(a, 'opacity', .2)) }),
    circle: a => { const p = point(arg(a, 0)), m = num(arg(a, 1), 'The radius in metres'); return draw({ type: 'area', line: Array.from({ length: 73 }, (_, i) => C.along(p, m, i * 5)), colour: colour(a), opacity: Math.min(1, opt(a, 'opacity', .15)) }); },
    find: a => { const k = a.pos.flatMap(v => Array.isArray(v) ? v : [v]).map(v => str(v && v.name !== undefined && !(v instanceof Table) ? v.name : v)); if (!k.length) throw type('map.find needs kinds of place, like map.find("pub", "cafe").'); return stage.find(k).map(mark); },
    paint: a => { const n = sArg(a, 0); if (!PARTS[n]) throw fail('ValueError', `There's no part of the map called "${n}".`, 'They are: ' + Object.keys(PARTS).join(', ')); keep(stage.paint(PARTS[n], colour({ named: new Map([['color', arg(a, 1)]]) }))); return null; },
    hide: a => { const n = sArg(a, 0); if (!PARTS[n]) throw fail('ValueError', `There's no part of the map called "${n}".`, 'They are: ' + Object.keys(PARTS).join(', ')); keep(stage.hide(PARTS[n])); return null; },
    on: a => { const e = arg(a, 0), n = str(e && e.name ? e.name : e), f = a.block || fnA(a, 1); if (!on[n]) throw fail('ValueError', 'map.on can wait for "click" or "move".'); const g = x => I.fire(f, ...(x ? [T(x)] : [])); on[n].push(g); return new Host(LISTEN, () => { on[n] = on[n].filter(x => x !== g); }); },
    distance: a => C.metres(point(arg(a, 0)), point(arg(a, 1))), along: a => { const p = C.along(point(arg(a, 0)), num(arg(a, 1), 'The distance'), num(arg(a, 2), 'The direction')); return T(p); },
    code: a => { const p = point(arg(a, 0)), k = a.pos.length > 1 ? str(a.pos[1]) : 'plus'; const f = { plus: C.plus, osgrid: C.osgrid, maidenhead: C.maidenhead, geohash: C.geohash, plain: C.plain }[k]; if (!f) throw fail('ValueError', 'The codes are plus, osgrid, maidenhead, geohash and plain.'); return f(p.lat, p.lon); },
    panel: a => { stage.panel(text(a, 0)); return null; }, toast: a => { stage.toast(text(a, 0)); return null; }, clear: () => { for (const f of undo.splice(0)) f(); drawn = 0; return null; } }, true);
  const allowed = h => meta.net.some(n => n.startsWith('*.') ? h.endsWith(n.slice(1)) : h === n);
  I.addModule('http', { get: function* (a) {
    let u; try { u = new URL(sArg(a, 0)); } catch { throw fail('ValueError', 'That isn\'t a full address.'); } const qs = a.named.get('query') ?? a.named.get('params'); if (qs instanceof Table) for (const [k, v] of qs.map) u.searchParams.set(str(k), str(v));
    if (u.protocol !== 'https:') throw fail('CapabilityError', 'Lenses can only use https addresses.'); if (!allowed(u.hostname)) throw fail('CapabilityError', `This lens hasn't said it talks to ${u.hostname}.`, `Put  // @net ${u.hostname}  at the top of the script.`);
    // no redirects: one could lead somewhere the lens never named
    return new Host(ANSWER, yield fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' }).then(async r => { const text = await r.text(); if (text.length > 5e6) throw fail('HttpError', 'That answer is too big.'); return { status: r.status, ok: r.ok, text }; }, () => { throw fail('HttpError', `${u.hostname} didn't answer, or doesn't let web apps read it.`); })); } }, true);
  const key = 'lens.' + lens.id; I.addModule('store', { get: a => { const v = small.get(key, {})[sArg(a, 0)]; return v === undefined ? a.pos[1] ?? null : fromJson(v); }, set: a => { const o = small.get(key, {}); o[sArg(a, 0)] = toJson(arg(a, 1)); if (JSON.stringify(o).length > 2e5) throw fail('Error', 'A lens can keep up to 200 KB.'); small.set(key, o); return null; } }, true);
  try { const r = I.run(lens.code); if (r instanceof Promise) r.catch(e => I.report(e)); } catch (e) { I.report(e); }
  return { id: lens.id, event: (n, x) => { for (const f of on[n]) f(x); return on[n].length > 0; }, stop() { I.stop(); for (const f of undo.splice(0)) try { f(); } catch { /* already gone */ } stage.panel(null); } };
}
