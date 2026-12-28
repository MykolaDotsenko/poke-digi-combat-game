// Portraits for the menus, cut out of the game's own models: node tools/faces.mjs <beast> [address of a running build]
// Needs Playwright, ffmpeg and a served build (npm run build && npx vite preview). Writes src/assets/faces/<beast>.webp:
// four busts in a row, from the young one to the divine stage,
// and src/assets/moods/<beast>.webp: their heads, small, once for every feeling in MOODS. A new beast needs a line in CAMERA and one in MUZZLE.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

/** Per stage: where the camera looks (across, up), how far it stands, how far round, how much higher. */
const CAMERA = {
  medobir: [
    [0.12, 0.52, 2.5, 0.6, 0.12],
    [0.16, 2.1, 3.3, 0.5, 0],
    [0.16, 2.14, 3.6, 0.5, 0],
    [0.12, 2.2, 4.1, 0.5, 0],
  ],
  mys: [
    [0.12, 0.56, 2.5, 0.6, 0.12],
    [0.14, 1.72, 2.8, 0.5, 0],
    [0.14, 1.8, 3.1, 0.5, 0],
    [0.12, 1.84, 3.7, 0.5, 0],
  ],
  siroman: [
    [0.08, 0.44, 2.3, 0.6, 0.12],
    [0.12, 1.76, 2.9, 0.5, 0],
    [0.12, 1.84, 3.2, 0.5, 0],
    [0.1, 1.88, 3.8, 0.5, 0],
  ],
  svaroh: [
    [0.02, 0.52, 2.2, 0.6, 0.12],
    [0.06, 1.84, 3.0, 0.5, 0],
    [0.06, 1.96, 3.4, 0.5, 0],
    [0.02, 1.98, 3.8, 0.5, 0],
  ],
  mokosha: [
    [0.02, 0.5, 2.2, 0.6, 0.12],
    [0.04, 1.9, 2.9, 0.5, 0],
    [0.04, 2.0, 3.3, 0.5, 0],
    [0.02, 2.02, 3.7, 0.5, 0],
  ],
  dazhboh: [
    [0.02, 0.5, 2.3, 0.6, 0.12],
    [0.04, 1.96, 3.1, 0.5, 0],
    [0.04, 2.06, 3.4, 0.5, 0],
    [0.02, 2.06, 3.8, 0.5, 0],
  ],
  veles: [
    [0.02, 0.5, 2.2, 0.6, 0.12],
    [0.08, 1.9, 3.1, 0.5, 0],
    [0.08, 2.0, 3.6, 0.5, 0],
    [0.06, 2.0, 3.9, 0.5, 0],
  ],
  perun: [
    [0.02, 0.5, 2.1, 0.6, 0.12],
    [0.06, 1.9, 2.9, 0.5, 0],
    [0.06, 2.0, 3.2, 0.5, 0],
    [0.02, 2.02, 3.7, 0.5, 0],
  ],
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
  // The giant is measured from his head; the first of the four is the little one who was inside.
  nadrohryz: [
    [0, -0.02, 1.7, 0.75, 0.2],
    [0.25, 0.1, 5.4, 0.62, 0.25],
    [0.2, 0.2, 5.6, 0.62, 0.3],
    [0.15, 0.45, 6.2, 0.62, 0.3],
  ],
  // One serpent, four pictures: at peace, and each of the three heads.
  nenaid: [
    [0.35, -0.55, 6.6, 0.42, 0.6],
    [0.35, -0.5, 6.9, 0.5, 0.35],
    [0.35, -0.5, 6.9, 0.5, 0.35],
    [0.35, -0.5, 6.9, 0.5, 0.35],
  ],
  morana: [
    [0.02, 0.5, 2.2, 0.6, 0.12],
    [0.04, 1.9, 2.9, 0.5, 0],
    [0.04, 2.0, 3.3, 0.5, 0],
    [0.02, 2.02, 3.7, 0.5, 0],
  ],
  tykhovii: [
    [0.03, 0.52, 2.5, 0.6, 0.15],
    [0.2, 2.2, 3.2, 0.5, 0],
    [0.18, 2.42, 3.4, 0.5, 0],
    [0.14, 2.42, 4.0, 0.5, 0],
  ],
};
/** Rows of the second sheet, in the order of HEAT in src/app/faces.ts. */
const MOODS = ['calm', 'rage', 'pain', 'weary', 'glad'];
/** How far in front of the skull the middle of the head lies. */
const MUZZLE = {
  medobir: 0.21,
  mys: 0.13,
  siroman: 0.17,
  zivra: 0.1,
  kordrak: 0.19,
  tykhovii: 0.21,
  vykhluna: 0.2,
  perun: 0.06,
  veles: 0.08,
  dazhboh: 0.06,
  mokosha: 0.06,
  svaroh: 0.06,
  morana: 0.06,
  nadrohryz: 0.3,
  nenaid: 0.1,
};
/** Hands that would hide the chin: which bones are turned away, and how far. */
const LOWER = { mokosha: [['armL', 0.55]] };
/** Those who are met only in a chapter of the tale, and how many times larger their heads are. */
const GIANTS = {
  nadrohryz: { chapter: 'below', head: [0.72, 2.25, 2.25, 2.3] },
  nenaid: { chapter: 'nenaid', head: [3.7, 3.7, 3.7, 3.7], necks: true },
};
/** Those of ordinary size who are met only in a chapter: which one, and at which trial they stand on the far side. */
const GUESTS = { morana: { chapter: 'shrine', at: 1 } };
/** `node tools/faces.mjs perun http://localhost:4173/ busts` draws only the large portraits of the pages around a fight, src/assets/busts/<beast>-<stage>.webp: before it, after a victory, after a defeat. */
const [beast, address = 'http://localhost:4173/', only] = process.argv.slice(2),
  busts = only === 'busts',
  size = busts ? { width: 960, height: 1200 } : { width: 640, height: 800 },
  shots = CAMERA[beast],
  giant = GIANTS[beast],
  guest = GUESTS[beast];
if (!shots) throw new Error(`No camera for “${beast}” in tools/faces.mjs`);
const browser = await chromium.launch(),
  page = await browser.newPage({ viewport: size }),
  dir = mkdtempSync(join(tmpdir(), 'faces-')),
  names = [];
await page.addInitScript((m) => localStorage.setItem('riftfang', JSON.stringify(m)), {
  mode: 'duo',
  place: 'temple',
  me: beast,
  foe: beast === 'kordrak' ? 'zivra' : 'kordrak',
  gfx: 'high',
  told: true,
  heard: 2,
  ...(guest
    ? {
        mode: 'road',
        me: 'zivra',
        level: 0,
        told: true,
        taught: true,
        fights: 9,
        chapter: { zivra: guest.chapter },
        done: ['zivra/road'],
        trip: { kind: 'road', chapter: guest.chapter, at: guest.at, picks: [], me: 'zivra', level: 0 },
      }
    : {}),
  ...(giant
    ? {
        mode: 'road',
        me: 'zivra',
        chapter: { zivra: giant.chapter },
        done: ['zivra', 'kordrak', 'tykhovii', 'vykhluna'].map((c) => `${c}/road`).concat('zivra/wheel'),
      }
    : {}),
});
await page.goto(address + '#manual');
// past the title and the two doors
await page.waitForFunction(
  () => {
    const seen = (q) => document.querySelector(q)?.checkVisibility();
    if (seen('#go')) return true;
    (seen('#ring') ? document.querySelector('#ring') : document.querySelector('#title'))?.click();
    return false;
  },
  null,
  { timeout: 60000, polling: 500 },
);
await page.evaluate(() => document.querySelector('#go').click());
// a free fight asks for the arena on a page of its own
if (!giant && !guest) await page.evaluate(() => document.querySelector('.field #go').click());
if (giant || guest)
  // past the talk and the page about the trial
  while (await page.evaluate(() => globalThis.riftfang.screen !== 'play')) {
    await page.evaluate(() => (document.querySelector('.talk #back:not([hidden])') ?? document.querySelector('#on'))?.click());
    await page.waitForTimeout(400);
  }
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
if (giant && !giant.necks) await page.evaluate(() => globalThis.riftfang.view.rigs[1].wear([0, -1, 1, 2]));
for (let i = 0; i < 4; i++) {
  const all = await page.evaluate(
    async ([i, cam, beast, moods, muzzle, big, lower, side, W, H, whole]) => {
      const R = globalThis.riftfang,
        v = R.view,
        s = v.scene,
        r = v.renderer,
        wait = (t) => new Promise((ok) => setTimeout(ok, t));
      for (const o of s.children) o.visible = true;
      if (big)
        R.set((w) => {
          Object.assign(w.f[1], { x: -1500, facing: 1, state: 'idle', t: 0 });
          Object.assign(w.boss, { wait: 9999, ...(w.boss.belly === undefined ? {} : { belly: 420 }) });
          w.f[0].x = 2600;
        });
      else R.set((w) => Object.assign(w.f[side], { form: Math.max(0, i - 1), surge: i > 1 ? 1800 : 0, hp: 900 }));
      if (side) {
        // the guest stands where the player would, and does nothing
        R.still();
        R.set((w) => {
          Object.assign(w.f[1], { x: -1200, facing: 1, state: 'idle', t: 0, move: '' });
          w.f[0].x = 2600;
          w.shots.length = 0;
        });
      }
      if (big) v.rigs[1].show(i - 1);
      R.run([[0, !big && i > 1 ? 140 : 20]]);
      R.draw();
      // its young one sits among the spectators
      // a neck has no body: what is asked of one is done by the neck itself
      const neck = big && v.rigs[1].necks?.[Math.max(0, i - 1)],
        eyes = i ? 1 : 0.35,
        long = neck && {
          face: { play() {}, set: { value: { x: 0 } }, gape: 0 },
          bones: { get: () => ({ b: { getWorldPosition: (o) => o.copy(neck.brow) } }) },
          aim: (_, z) => {
            neck.at.jaw = z ? 6 - z * 1.5 : 7;
            neck.at.pitch = i ? z * -0.4 - 4 : -9;
            neck.pose(0.4, 0, eyes);
          },
        };
      if (neck) {
        for (const n of v.rigs[1].necks) n.group.visible = n === neck;
        for (const c of v.rigs[1].chains) c.group.visible = false;
        Object.assign(neck.at, { x: 0, y: 2, z: 0, way: 1, rx: -1.2, rz: -5, pitch: i ? -4 : -9, yaw: 30, roll: i ? -4 : 4 });
        neck.pose(0.4, 0, eyes);
      }
      const who = neck ? long : big ? v.rigs[1].body : i ? v.rigs[side] : v.cubs.find((c) => c.char === beast),
        g = big ? v.rigs[1].group : who.group;
      for (const o of s.children) if (o !== g && !o.isLight) o.visible = false;
      if (!i && !big) g.rotation.y = -0.35;
      // nothing in front of the face: what it holds stays outside
      const held = !big && i && v.rigs[side].look.body.tool;
      if (held && lower) for (const [n, by] of lower) who.bones.get(n).b.rotateZ(by);
      if (held) for (const n of ['L', 'R']) for (const t of [held.bones, held.off]) who.bones.get(t + n)?.b.scale.setScalar(0.001);
      const [x, up, far, turn, lift] = cam,
        skull = big ? who.bones.get('head').b.getWorldPosition(v.look.clone()) : g.position,
        y = up + (big ? skull.y : 0);
      v.cam.clearViewOffset();
      v.cam.aspect = W / H;
      v.cam.position.set(skull.x + x + far * Math.sin(turn), y + lift, skull.z + far * Math.cos(turn));
      v.cam.lookAt(skull.x + x, y, skull.z);
      v.cam.updateProjectionMatrix();
      const Color = v.col.constructor,
        pen = () => Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
      s.background = new Color('#000000');
      r.render(s, v.cam);
      await wait(700); // the first picture of a body waits for its shaders
      // the same picture on black and on white: the difference is what shows through
      const on = (ground) => {
        s.background = new Color(ground);
        r.render(s, v.cam);
        const t = pen();
        t.drawImage(r.domElement, 0, 0, W, H);
        return t.getImageData(0, 0, W, H).data;
      };
      const urls = [];
      for (const [n, mood] of moods.entries()) {
        // the face settles, and is caught between two blinks
        const lid = (t) => (who.face.play(mood, t, 1), who.face.set.value.x);
        who.face.play(mood, 0, 200);
        for (let t = 0; t < 4 && Math.max(lid(t), lid(t + 0.1)) - lid(t + 0.05) > 0.01; t += 0.31);
        const drop = -who.face.gape;
        if (i && !big) who.rotate('jaw', drop, 0, 0);
        else who.aim('jaw', big ? (whole ? [0, -15, -9] : [0, 0, -24, -30, -9, -15])[n] : drop * 0.65, 0, 0); // without eyes the jaws must tell it all
        if (n === 1 && !whole) {
          // from here on only the head, in a square
          const at = who.bones.get('head').b.getWorldPosition(v.look.clone()),
            small = big || (i ? 1 : 0.95);
          at.x += muzzle * small;
          at.y += neck ? -0.75 : big ? 0 : i ? 0.12 : 0.13;
          v.cam.fov = 30;
          v.cam.position.set(at.x + 1.62 * small * Math.sin(0.6), at.y + 0.06, at.z + 1.62 * small * Math.cos(0.6));
          v.cam.lookAt(at);
          v.cam.updateProjectionMatrix();
        }
        // bones reach the graphics card once a frame
        if (neck) await wait(80);
        const dark = on('#000000'),
          light = on('#ffffff'),
          full = light.reduce((m, l, q) => (q % 4 ? m : Math.max(m, l - dark[q])), 1), // bare ground, wherever it shows
          t = pen(),
          out = t.createImageData(W, H);
        for (let q = 0; q < dark.length; q += 4) {
          const through = Math.max(light[q] - dark[q], light[q + 1] - dark[q + 1], light[q + 2] - dark[q + 2]) / full,
            a = Math.max(0, Math.min(1, 1 - through));
          for (let j = 0; j < 3; j++) out.data[q + j] = a ? Math.min(255, dark[q + j] / a) : 0;
          out.data[q + 3] = a < 0.03 ? 0 : a * 255;
        }
        // layers of fur let a little ground through at their edges: inside the figure nothing may be clear
        const seen = new Uint8Array(W * H).map((_, q) => (out.data[q * 4 + 3] > 0 ? 1 : 0)),
          R = 3;
        for (let y = R; y < H - R; y++)
          for (let x = R; x < W - R; x++) {
            const q = y * W + x;
            if (!seen[q] || out.data[q * 4 + 3] === 255) continue;
            let inside = true;
            for (let k = 0; inside && k < 8; k++) {
              const u = Math.round(Math.cos((k * Math.PI) / 4) * R),
                w = Math.round(Math.sin((k * Math.PI) / 4) * R);
              inside = !!seen[q + w * W + u];
            }
            if (inside) out.data[q * 4 + 3] = 255;
          }
        t.putImageData(out, 0, 0);
        urls.push(t.canvas.toDataURL('image/png'));
      }
      s.background = null;
      return urls;
    },
    [
      i,
      shots[i],
      beast,
      busts ? ['calm', 'proud', 'weary'] : ['calm', ...MOODS],
      MUZZLE[beast],
      giant?.head[i] ?? 0,
      LOWER[beast],
      guest ? 1 : 0,
      size.width,
      size.height,
      busts,
    ],
  );
  all.forEach((url, n) => {
    names[n * 4 + i] = join(dir, `${n}-${i}.png`);
    writeFileSync(names[n * 4 + i], Buffer.from(url.split(',')[1], 'base64'));
  });
}
await browser.close();
const sheet = (folder, list, [w, h], quality) => {
  const out = resolve(import.meta.dirname, `../src/assets/${folder}/${beast}.webp`),
    rows = list.length / 4,
    cut = list.map((_, i) => `[${i}]scale=${w}:${h}:flags=lanczos[s${i}]`),
    row = Array.from({ length: rows }, (_, r) => `[s${r * 4}][s${r * 4 + 1}][s${r * 4 + 2}][s${r * 4 + 3}]hstack=4[r${r}]`),
    all = rows > 1 ? `${row.map((_, r) => `[r${r}]`).join('')}vstack=${rows},` : '[r0]';
  execFileSync('ffmpeg', [
    ...['-v', 'error', '-y'],
    ...list.flatMap((n) => ['-i', n]),
    ...['-filter_complex', `${[...cut, ...row].join(';')};${all}format=yuva420p`],
    ...['-frames:v', '1', '-c:v', 'libwebp', '-quality', quality, '-compression_level', '6', out],
  ]);
  console.log(out);
};
if (busts)
  // a sheet of its own for every stage: a fight fetches just two of them
  for (let i = 0; i < 4; i++) {
    const out = resolve(import.meta.dirname, `../src/assets/busts/${beast}-${i}.webp`),
      three = [0, 1, 2].map((n) => names[n * 4 + i]);
    execFileSync('ffmpeg', [
      ...['-v', 'error', '-y'],
      ...three.flatMap((n) => ['-i', n]),
      ...[
        '-filter_complex',
        `${three.map((_, n) => `[${n}]scale=800:1000:flags=lanczos[s${n}]`).join(';')};[s0][s1][s2]hstack=3,format=yuva420p`,
      ],
      ...['-frames:v', '1', '-c:v', 'libwebp', '-quality', '80', '-compression_level', '6', out],
    ]);
    console.log(out);
  }
else {
  sheet('faces', names.slice(0, 4), [400, 500], '80');
  sheet('moods', names.slice(4), [200, 250], '78');
}
