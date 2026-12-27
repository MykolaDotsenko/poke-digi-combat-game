// Plays the built game in a real browser: npm run build && npm run smoke
// Needs Playwright (npm install --no-save playwright && npx playwright install chromium). No graphics card is needed.
import { createReadStream, existsSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const DIST = resolve(import.meta.dirname, '../../dist'),
  TYPES = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp' };
const server = createServer((q, r) => {
  const file = join(DIST, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/$/, '/index.html'));
  if (!file.startsWith(DIST) || !existsSync(file)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' });
  createReadStream(file).pipe(r);
});
await new Promise((ok) => server.listen(0, ok));
const names = (dir) => readdirSync(resolve(import.meta.dirname, '../../src', dir)),
  CAST = names('cast').filter((n) => !n.includes('.')),
  PLACES = names('render/lands').flatMap((n) => (/^(index|kit)\.ts$/.test(n) ? [] : [n.replace('.ts', '')])),
  browser = await chromium.launch(),
  wrong = [];
/** One fight: the menu answers, the arena opens, every move of the first beast is thrown, and the picture is not empty. */
async function fight(me, foe, place) {
  const p = await browser.newPage({ viewport: { width: 480, height: 270 } }),
    tag = `${me} - ${foe}, ${place}`,
    bad = (s) => wrong.push(`${tag}: ${s}`);
  p.on('pageerror', (e) => bad(e.message));
  p.on('console', (m) => m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text()) && bad(m.text().slice(0, 300)));
  await p.addInitScript((m) => localStorage.setItem('riftfang', JSON.stringify(m)), { mode: 'duo', place, me, foe, gfx: 'low' });
  await p.goto(`http://localhost:${server.address().port}/#manual`);
  // two pages share one drawing process: while the other one prepares its fight, this menu waits for its first picture
  await p.waitForSelector('#go', { state: 'visible', timeout: 45000 });
  // the fighters first, then the arena
  for (const page of ['.pick:not(.field)', '.field'])
    await p.waitForSelector(`${page} #go`).then(() => p.evaluate(() => document.querySelector('#go').click()));
  await p.waitForFunction(() => globalThis.riftfang.screen === 'play', null, { polling: 50, timeout: 90000 });
  const moves = await p.evaluate(() => {
    const g = globalThis.riftfang;
    g.run(
      [
        [16, 1],
        [0, 400],
      ],
      (w) => w.phase === 'fight',
    );
    const all = Object.keys(g.moves(0));
    for (const form of [0, 2])
      for (const id of all) {
        g.set((w) => {
          Object.assign(w, { phase: 'fight', freeze: 0, hitstop: 0, scene: 0, sceneOn: false, time: 5940 });
          w.shots.length = 0;
          w.f.forEach((f, i) =>
            Object.assign(f, { x: i ? 700 : -700, y: 0, vx: 0, vy: 0, hp: 900, state: 'idle', t: 0, stun: 0, facing: i ? -1 : 1 }),
          );
          Object.assign(w.f[0], {
            form,
            surge: form ? 600 : 0,
            meter: 1000,
            state: 'attack',
            move: id,
            t: 0,
            nth: 0,
            lastHit: 0,
            touched: false,
          });
          if (/^air|dive|comet/.test(id)) Object.assign(w.f[0], { y: 1600, vy: 20 });
        });
        g.run([[0, id === 'finale' ? 200 : 60]]);
      }
    g.draw();
    return all.length;
  });
  const shot = await p.screenshot({ type: 'jpeg', quality: 60 });
  if (shot.length < 12000) bad(`the picture looks empty (${shot.length} bytes)`);
  await p.close();
  console.log('ok', tag, `${moves} moves`);
}
const jobs = Array.from({ length: Math.max(CAST.length, PLACES.length) }, (_, i) => [
  CAST[i % CAST.length],
  CAST[(i + 1) % CAST.length],
  PLACES[i % PLACES.length],
]);
await Promise.all(
  [0, 1].map(async () => {
    for (let j; (j = jobs.shift());) await fight(...j).catch((e) => wrong.push(`${j}: ${e.message.slice(0, 300)}`));
  }),
);
await browser.close();
server.close();
if (wrong.length) {
  console.error(wrong.join('\n'));
  process.exit(1);
}
console.log('The game runs.');
