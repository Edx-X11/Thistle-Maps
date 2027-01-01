/* Colours for people who see them differently. Any look can be worn through suit(), which moves only the colours that would otherwise be mistaken for each other. (MIT) */
import { mix, contrast, rgb } from './style.js';
// How a colour looks with no red, no green or no blue cones (Machado, Oliveira and Fernandes, 2009)
const SEEN = { red: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]], green: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]], blue: [[1.255528, -.076749, -.178779], [-.078411, .930809, .147602], [.004733, .691367, .3039]], grey: [[.2126, .7152, .0722], [.2126, .7152, .0722], [.2126, .7152, .0722]] };
export const EYES = { rg: { name: 'Red and green', sees: ['red', 'green'] }, by: { name: 'Blue and yellow', sees: ['blue'] }, mono: { name: 'No colour', sees: ['grey'] } };
const lab = (h, m) => { let [r, g, b] = rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); if (m) [r, g, b] = m.map(k => Math.max(0, Math.min(1, k[0] * r + k[1] * g + k[2] * b))); const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), a = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), c = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * a - .0040720468 * c, 1.9779984951 * l - 2.428592205 * a + .4505937099 * c, .0259040371 * l + .7827717662 * a - .808675766 * c]; };
/** How far apart two colours look to these eyes. 0 is the same; below about 0.04 is hard to tell. */
export const apart = (a, b, eyes) => Math.min(...(EYES[eyes] ? EYES[eyes].sees : ['']).map(k => { const x = lab(a, SEEN[k]), y = lab(b, SEEN[k]); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); }));
const clear = (c, from, eyes) => Math.min(...from.map(([f, d]) => apart(c, f, eyes) - d));
/** The nearest shade of a colour that stands clear of the others. */
const shift = (c, from, eyes) => { if (clear(c, from, eyes) >= 0) return c; let best = c, far = clear(c, from, eyes); for (let i = 1; i <= 40; i++) for (const to of ['#000000', '#ffffff', '#0072b2', '#e69f00']) { const k = mix(c, to, i / 40), d = clear(k, from, eyes); if (d >= 0) return k; if (d > far) { far = d; best = k; } } return best; };
export const GAP = { rg: [.05, .09], by: [.05, .09], mono: [.05, .1] };
const good = { rg: ['#8cc8ff', '#0b5394'], by: ['#7fe0d8', '#00615c'], mono: ['#ffffff', '#111111'] }, bad = { rg: ['#ffb454', '#8a4300'], by: ['#ff9c9c', '#9c1230'], mono: ['#d0d0d0', '#3c3c3c'] };
const readable = (c, on) => { const to = contrast('#ffffff', on) > contrast('#000000', on) ? '#ffffff' : '#000000'; for (let i = 0; i <= 20; i++) if (contrast(mix(c, to, i / 20), on) >= 4.6) return mix(c, to, i / 20); return to; };
/** What is drawn over the map: the way you picked, its edge, the other ways, and the words. */
export const over = (c, eyes) => { const d = c.dark ? 0 : 1, rose = [['#f2b3bd', '#160c12', '#8f6b78', '#fff4f6'], ['#a33a55', '#ffffff', '#c79aa6', '#3a2430']][d], [line, edge, other, words] = { rg: [['#7cc6ff', '#06121c', '#5f7f99', '#ffffff'], ['#00509b', '#ffffff', '#86a5c4', '#14202c']][d], by: [['#ffa8bb', '#14060a', '#94707a', '#ffffff'], ['#a3123f', '#ffffff', '#c79aa6', '#2a1018']][d], mono: [['#ffffff', '#000000', '#8c8c8c', '#ffffff'], ['#000000', '#ffffff', '#8c8c8c', '#000000']][d] }[eyes] || (c.way ? [c.way, c.dark ? '#0b0f14' : '#ffffff', mix(c.way, c.land, .5), c.ink] : rose); return { line, edge, other, words }; };
const worn = new WeakMap();
export function suit(c, eyes) {
  if (!EYES[eyes]) return c; const old = worn.get(c); if (old && old.eyes === eyes) return old.look;
  const [near, road] = GAP[eyes], o = { ...c }; o.water = shift(c.water, [[c.land, near * 1.6], [c.home, near]], eyes); o.park = shift(c.park, [[c.land, near], [o.water, near]], eyes); o.wood = shift(c.wood, [[c.land, near], [o.water, near]], eyes); o.grass = mix(c.land, o.wood, .5); o.stream = o.water;
  const on = [[c.land, road], [o.park, road], [o.wood, road], [o.water, road]]; o.big = shift(c.big, on, eyes); o.main = shift(c.main, [[c.land, near], [o.park, near], [o.wood, near], [o.water, near]], eyes);
  const p = c.ui ? c.ui.raised : c.dark ? '#331a26' : '#f3e6e9', d = c.dark ? 0 : 1; o.marks = { good: readable(good[eyes][d], p), bad: readable(bad[eyes][d], p) }; worn.set(c, { eyes, look: o }); return o;
}
