// Opens the published app and asks the real services, to notice when one of them has changed. Kept small: they're shared by everybody.
import fs from 'fs'; import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright'), SITE = process.env.SITE || 'https://edx-x11.github.io/Thistle-Maps/', HERE = SITE + '#15/55.8642/-4.2518';
let bad = 0; const step = async (n, f) => { try { const x = await f(); console.log('ok   ' + n + (x ? ': ' + x : '')); } catch (e) { bad++; console.log('FAIL ' + n + '  ' + String(e.message).split('\n')[0]); } };
const b = await pw.chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-GB' }), p = await c.newPage();
p.on('console', m => m.type() === 'error' && console.log('     ' + m.text().slice(0, 300))); p.on('pageerror', e => console.log('     ' + e.message));
const text = s => p.textContent(s).then(t => t.replace(/\s+/g, ' ').slice(0, 160)), drawn = l => p.waitForFunction(l => globalThis.ThistleMaps && ThistleMaps.map.loaded() && ThistleMaps.map.queryRenderedFeatures({ layers: [l] }).length > 5, l, { timeout: 60000 });
await step('the map draws', async () => { await p.goto(HERE); await drawn('road-small'); await drawn('poi'); });
await step('search answers', async () => { await p.fill('#q', 'glasgow cathedral'); await p.click('#guess .row:has-text("Cathedral")', { timeout: 20000 }); await p.waitForSelector('.codes'); return text('#body .top'); });
await step('directions answer', async () => { await p.click('#body .btn:has-text("Directions")'); await p.fill('.stop input >> nth=0', '55.8688, -4.2906'); await p.click('#body .row:has-text("Exactly here")'); await p.waitForSelector('.way', { timeout: 30000 }); return text('.way'); });
await step('and the hills on the way', async () => { await p.waitForSelector('.hill', { timeout: 30000 }); });
await step('how far you can get', async () => { await p.click('#back'); await p.click('#body .btn:has-text("Walking")'); await p.waitForFunction(() => /darker/.test(document.querySelector('#body').textContent), null, { timeout: 30000 }); });
await step('cafés are found', async () => { await p.goto('about:blank'); await p.goto(HERE); await drawn('road-small'); await p.click('.kinds button:has-text("Cafés")'); await p.waitForSelector('#body .rows .row', { timeout: 20000 }); return await p.locator('#body .rows .row').count() + ' of them'; });
await step('slopes are shaded', async () => { const r = p.waitForResponse(x => /terrarium/.test(x.url()) && x.ok(), { timeout: 30000 }); await p.click('#tools [aria-label="Map look"]'); await p.click('.sw:has-text("Shades the slopes")'); await r; });
await step('the weather lens', async () => { await p.click('#body .row:has-text("Lenses")'); await p.click('.sw:has-text("Weather here")'); await p.mouse.click(900, 620); await p.waitForFunction(() => /Now -?\d/.test(document.querySelector('#lens').textContent), null, { timeout: 20000 }); return text('#lens'); });
await b.close(); process.exit(bad ? 1 : 0);
// Last checked against the real services: 1 January 2027
