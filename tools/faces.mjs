// Portraits for the menus, cut out of the game's own models: node tools/faces.mjs <beast> [address of a running build]
// Needs Playwright, ffmpeg and a served build (npm run build && npx vite preview). Writes src/assets/faces/<beast>.webp:
// four busts in a row, from the young one to the divine stage. A new beast needs a line in CAMERA.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

/** Per stage: where the camera looks (across, up), how far it stands, how far round, how much higher. */
const CAMERA = {
  vykhluna: [
    [0.14, 0.25, 1.85, 0.6, 0.12],
    [0.18, 1.14, 2.5, 0.5, 0],
    [0.2, 1.27, 3, 0.5, 0],
    [0.13, 1.24, 3.3, 0.5, 0],
  ],
  zivra: [
    [0.05, 0.5, 2.7, 0.6, 0.15],
    [0.05, 1.8, 3.1, 0.5, 0],
    [0.1, 2.18, 3.3, 0.5, 0],
    [0.1, 1.95, 3.8, 0.5, 0],
  ],
  kordrak: [
    [0.14, 0.42, 2.7, 0.6, 0.15],
    [0.36, 1.88, 3.4, 0.5, 0],
    [0.42, 2.16, 3.6, 0.5, 0],
    [0.32, 2.08, 4.1, 0.5, 0],
  ],
  tykhovii: [
    [0.03, 0.52, 2.5, 0.6, 0.15],
    [0.2, 2.2, 3.2, 0.5, 0],
    [0.18, 2.42, 3.4, 0.5, 0],
    [0.14, 2.42, 4.0, 0.5, 0],
  ],
};
const [beast, address = 'http://localhost:4173/'] = process.argv.slice(2),
  shots = CAMERA[beast];
if (!shots) throw new Error(`No camera for “${beast}” in tools/faces.mjs`);
const browser = await chromium.launch(),
  page = await browser.newPage({ viewport: { width: 640, height: 800 } }),
  dir = mkdtempSync(join(tmpdir(), 'faces-')),
  names = [];
await page.addInitScript((m) => localStorage.setItem('riftfang', JSON.stringify(m)), {
  mode: 'duo',
  place: 'temple',
  me: beast,
  foe: beast === 'kordrak' ? 'zivra' : 'kordrak',
  gfx: 'high',
});
await page.goto(address + '#manual');
await page.waitForSelector('#go', { state: 'visible' });
await page.evaluate(() => document.querySelector('#go').click());
await page.waitForFunction(() => globalThis.riftfang.screen === 'play', null, { timeout: 60000, polling: 100 });
await page.evaluate(() =>
  globalThis.riftfang.run(
    [
      [16, 1],
      [0, 400],
    ],
    (w) => w.phase === 'fight',
  ),
);
for (let i = 0; i < 4; i++) {
  const url = await page.evaluate(
    async ([i, cam, beast]) => {
      const R = globalThis.riftfang,
        v = R.view,
        s = v.scene,
        r = v.renderer,
        W = 640,
        H = 800,
        wait = (t) => new Promise((ok) => setTimeout(ok, t));
      for (const o of s.children) o.visible = true;
      R.set((w) => Object.assign(w.f[0], { form: Math.max(0, i - 1), surge: i > 1 ? 1800 : 0, hp: 900 }));
      R.run([[0, i > 1 ? 140 : 20]]);
      R.draw();
      // its young one sits among the spectators
      const g = i ? v.rigs[0].group : v.cubs.find((c) => c.char === beast).group;
      for (const o of s.children) if (o !== g && !o.isLight) o.visible = false;
      if (!i) g.rotation.y = -0.35;
      const [x, y, far, turn, lift] = cam;
      v.cam.clearViewOffset();
      v.cam.aspect = W / H;
      v.cam.position.set(g.position.x + x + far * Math.sin(turn), y + lift, g.position.z + far * Math.cos(turn));
      v.cam.lookAt(g.position.x + x, y, g.position.z);
      v.cam.updateProjectionMatrix();
      const Color = v.col.constructor,
        pen = () => Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
      // the same picture on black and on white: the difference is what shows through
      const on = async (ground) => {
        s.background = new Color(ground);
        r.render(s, v.cam);
        await wait(700);
        r.render(s, v.cam);
        const t = pen();
        t.drawImage(r.domElement, 0, 0, W, H);
        return t.getImageData(0, 0, W, H).data;
      };
      const dark = await on('#000000'),
        light = await on('#ffffff'),
        full = light[0] - dark[0],
        t = pen(),
        out = t.createImageData(W, H);
      for (let q = 0; q < dark.length; q += 4) {
        const through = Math.max(light[q] - dark[q], light[q + 1] - dark[q + 1], light[q + 2] - dark[q + 2]) / full,
          a = Math.max(0, Math.min(1, 1 - through));
        for (let j = 0; j < 3; j++) out.data[q + j] = a ? Math.min(255, dark[q + j] / a) : 0;
        out.data[q + 3] = a < 0.03 ? 0 : a * 255;
      }
      t.putImageData(out, 0, 0);
      s.background = null;
      return t.canvas.toDataURL('image/png');
    },
    [i, shots[i], beast],
  );
  names.push(join(dir, `${i}.png`));
  writeFileSync(names[i], Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
const out = resolve(import.meta.dirname, `../src/assets/faces/${beast}.webp`);
execFileSync('ffmpeg', [
  '-v',
  'error',
  '-y',
  ...names.flatMap((n) => ['-i', n]),
  '-filter_complex',
  `${names.map((_, i) => `[${i}]scale=400:500:flags=lanczos[s${i}]`).join(';')};[s0][s1][s2][s3]hstack=4,format=yuva420p`,
  '-frames:v',
  '1',
  '-c:v',
  'libwebp',
  '-quality',
  '80',
  '-compression_level',
  '6',
  out,
]);
console.log(out);
