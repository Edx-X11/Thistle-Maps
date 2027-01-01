/* What Thistle Maps asks of the app it's wrapped in (Android, iPhone, Mac, Windows, Linux). In a plain browser none of this does anything. (MIT) */
const m = /ThistleMaps\/([\d.]+) \((\w+)\)/.exec(navigator.userAgent), g = globalThis;
const way = !m ? null : g.ThistleAndroid ? s => g.ThistleAndroid.post(s) : g.chrome && g.chrome.webview ? s => g.chrome.webview.postMessage(s) : g.webkit && g.webkit.messageHandlers && g.webkit.messageHandlers.shell ? s => g.webkit.messageHandlers.shell.postMessage(s) : null;
export const shell = way ? { version: m[1], on: m[2], post: o => way(JSON.stringify(o)) } : null, SITE = 'https://edx-x11.github.io/Thistle-Maps/', is = (...k) => !!shell && k.includes(shell.on);
const ears = {}; export const hear = (op, f) => { ears[op] = f; }; if (shell) g.ThistleShell = { hear: o => { const f = ears[o.op]; return f ? f(o) : null; } };
if (is('ios', 'mac')) { // these pages aren't https, so the system's own location is handed over instead of the browser's
  const who = new Map(); let n = 0, on = false; const stop = () => { if (on && !who.size) { on = false; shell.post({ op: 'locate', on: false }); } };
  const add = (ok, no, once) => { who.set(++n, { ok, no, once }); if (!on) { on = true; shell.post({ op: 'locate', on: true }); } return n; };
  hear('place', p => { for (const [k, w] of [...who]) { if (w.once) who.delete(k); w.ok({ coords: { latitude: p.lat, longitude: p.lon, accuracy: p.acc }, timestamp: Date.now() }); } stop(); }); hear('noplace', e => { for (const [k, w] of [...who]) { if (w.once || e.code === 1) who.delete(k); if (w.no) w.no({ code: e.code }); } stop(); });
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: (ok, no) => { add(ok, no, true); }, watchPosition: (ok, no) => add(ok, no, false), clearWatch: k => { who.delete(k); stop(); } } });
}
if (is('ios', 'mac', 'android')) try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { shell.post({ op: 'copy', text: t }); } } }); } catch { /* it has its own */ }
if (is('ios', 'android')) try { Object.defineProperty(navigator, 'share', { configurable: true, value: async s => { shell.post({ op: 'share', title: s.title || '', url: s.url || '' }); } }); } catch { /* the same */ }
/** Reads out loud, with the phone's own voice where a web page can't. */
export const voice = { can: is('android') || !!g.speechSynthesis, say(text) { const lang = navigator.language || 'en-GB'; if (is('android')) return shell.post({ op: 'say', text, lang }); if (!g.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = lang; speechSynthesis.speak(u); }, hush() { if (is('android')) shell.post({ op: 'hush' }); else if (g.speechSynthesis) speechSynthesis.cancel(); } };
export const awake = on => { if (is('ios', 'android')) { shell.post({ op: 'awake', on }); return true; } return false; };
/** True when the app saves the file itself. */
export function keepFile(name, text, type) { if (!is('android')) return false; let s = ''; for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b); shell.post({ op: 'save', name, type, data: btoa(s) }); return true; }
