// Pictures for the book of the legend, taken from the film itself: node tools/leaves.mjs [address] (default: http://localhost:5199/)
// Needs a running build. Writes src/assets/leaves/<id>.webp, 1280 by 720 points.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const at = process.argv[2] ?? 'http://localhost:5199/',
  only = process.argv.slice(3);
/** shot and second of every leaf */
const LEAVES = {
  knock: [0, 9.6],
  oak: [1, 13.6],
  hammer: [2, 3],
  vows: [3, 3.6],
  snake: [8, 9.6],
  feast: [9, 4.4],
  stand: [10, 2.6],
  plough: [11, 2.6],
  fangs: [12, 9],
  storm: [13, 3.9],
  seats: [14, 3.6],
  sleep: [15, 6],
  wires: [16, 10.2],
  acorn: [17, 3],
  eyes: [18, 5.8],
  dawn: [19, 3],
};
const b = await chromium.launch(),
  p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.setDefaultTimeout(90000);
await p.addInitScript(() => localStorage.setItem('riftfang', JSON.stringify({ gfx: 'high' })));
await p.goto(`${at}#manual`);
await p.waitForFunction(() => document.querySelector('#load').className === 'off');
await p.addStyleTag({ content: '#film{visibility:hidden}' });
mkdirSync('src/assets/leaves', { recursive: true });
let begun = false;
for (const [id, [shot, second]] of Object.entries(LEAVES)) {
  if (only.length && !only.includes(id)) continue;
  if (!begun) {
    await p.evaluate((i) => void riftfang.saga(i), shot);
    await p.waitForFunction(() => !document.querySelector('#film').className.includes('dark'));
    begun = true;
  }
  await p.evaluate(([i, t]) => riftfang.seek(i, t), [shot, second]);
  await p.waitForTimeout(900);
  const png = (await p.screenshot()).toString('base64'),
    webp = await p.evaluate(async (s) => {
      const i = new Image();
      i.src = `data:image/png;base64,${s}`;
      await i.decode();
      const c = document.createElement('canvas');
      c.width = 1280;
      c.height = 720;
      c.getContext('2d').drawImage(i, 0, 0);
      return c.toDataURL('image/webp', 0.82).split(',')[1];
    }, png);
  writeFileSync(`src/assets/leaves/${id}.webp`, Buffer.from(webp, 'base64'));
  console.log(id, Math.round((webp.length * 0.75) / 1024), 'KB');
}
await b.close();
