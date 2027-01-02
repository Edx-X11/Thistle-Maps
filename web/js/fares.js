/* What a journey by public transport costs, as far as the operators say. Most don't: then there's no price, rather than a guess. (MIT) */
const PASS = /\b(day|24|48|72|week|weekly|month|monthly|year|annual|season|pass|jour|semaine|mois|tag|woche|monat|abo)/i, one = l => { const a = l.filter(p => p && typeof p.amount === 'number' && p.currency), main = a.filter(p => !p.riderCategory || p.riderCategory.isDefaultFareCategory), k = main.filter(p => !PASS.test((p.name || '').replace(/\b(24|48|72)\s*(min)/i, ''))); return k.length ? k : main; };
const range = l => ({ low: Math.min(...l.map(p => p.amount)), high: Math.max(...l.map(p => p.amount)), name: [...new Set(l.map(p => p.name).filter(Boolean))].slice(0, 2).join(' or '), currency: l[0].currency });
/** { low, high, most, currency, tickets } for an itinerary, or null when any part of it has no price. most: changes may cost less than adding it all up. */
export function fare(t) {
  const legs = (t.legs || []).filter(l => l.tripId || l.agencyName), tickets = []; let most = false; if (!legs.length) return null;
  if (Array.isArray(t.feedFares)) { // how newer servers say it: already added up
    for (const l of legs) if (!t.feedFares[l.feedFaresIndex]) return null;
    for (const f of new Set(legs.map(l => t.feedFares[l.feedFaresIndex]))) { const p = (f.profiles || [])[0]; if (!p || typeof p.totalAmount !== 'number' || (p.fareLegProducts || []).some(x => x.unpriced)) return null; const got = (p.fareLegProducts || []).flatMap(x => x.picked || []).map(i => (f.products || [])[i]).filter(Boolean); if (!got.length && p.totalAmount) return null; for (const g of got) tickets.push({ ...range([g]) }); }
  } else if (Array.isArray(t.fareTransfers)) {
    const used = new Set(); for (const l of legs) { const g = t.fareTransfers[l.fareTransferIndex]; if (!g) return null; used.add(g); }
    for (const g of used) {
      const L = g.effectiveFareLegProducts || [], need = g.rule === 'AB' ? [] : g.rule === 'A_AB' ? L.slice(0, 1) : L; if (!L.length && !(g.transferProducts || []).length) return null;
      for (const x of need) { const k = one((x || []).flat(3)); if (!k.length || new Set(k.map(p => p.currency)).size > 1) return null; tickets.push(range(k)); }
      const more = one((g.transferProducts || []).flat(3)); if (more.length) tickets.push(range(more)); else if (g.rule === 'AB') return null; if (!g.rule && L.length > 1) most = true;
    }
    if (used.size > 1) most = true;
  } else return null;
  if (!tickets.length || new Set(tickets.map(x => x.currency)).size > 1) return null; const sum = k => Math.round(tickets.reduce((a, x) => a + x[k], 0) * 100) / 100; if (sum('high') < 0 || sum('high') > Math.max(0, sum('low')) * 1.5 + .01) return null; // too wide a spread says nothing
  return { low: Math.max(0, sum('low')), high: sum('high'), most: most && tickets.filter(x => x.high > 0).length > 1, currency: tickets[0].currency, tickets };
}
const money = (n, c) => { try { return new Intl.NumberFormat(globalThis.navigator && navigator.language || 'en-GB', { style: 'currency', currency: c, ...(Number.isInteger(n) ? { minimumFractionDigits: 0 } : {}) }).format(n); } catch { return `${n.toFixed(2)} ${c}`; } };
/** "£2.55", "$2 to $2.80", "up to €7.15" or "Free". */
export const price = f => !f.high ? 'Free' : f.most ? `up to ${money(f.high, f.currency)}` : f.low !== f.high ? `${money(f.low, f.currency)} to ${money(f.high, f.currency)}` : money(f.high, f.currency);
