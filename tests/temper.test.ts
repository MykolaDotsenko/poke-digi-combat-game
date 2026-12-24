import { describe, expect, it } from 'vitest';
import { Ai, type Level } from '../src/sim/ai';
import { PLOYS } from '../src/sim/ploys';
import { temperOf } from '../src/sim/temper';
import { CAST, type CharId } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';

interface Ways {
  /** mean distance */ far: number;
  /** share of ticks spent on the way back */ back: number;
  /** per minute */ hops: number;
  dashes: number;
  grabs: number;
  traps: number;
  shots: number;
  /** ticks on the feet without a move */ still: number;
}
/** How a beast fights against each of the others. */
function watch(c: CharId, level: Level, n = 14): Ways {
  const s = { far: 0, back: 0, hops: 0, dashes: 0, grabs: 0, traps: 0, shots: 0, still: 0 };
  let ticks = 0;
  for (const foe of CAST) {
    if (foe === c) continue;
    for (let seed = 1; seed <= n; seed++) {
      const w = createWorld(c, foe, { seed }),
        a = new Ai(0, level, seed * 31),
        b = new Ai(1, level, seed * 77);
      for (let k = 0; w.phase !== 'end' && k < 30000; k++) {
        step(w, a.think(w), b.think(w));
        if (w.phase !== 'fight') continue;
        const f = w.f[0];
        ticks++;
        s.far += Math.abs(f.x - w.f[1].x);
        if (f.state === 'back') s.back++;
        if (f.state === 'idle') s.still++;
        for (const e of w.events) {
          if (!('by' in e) || e.by) continue;
          if (e.type === 'dash') s[f.state === 'backdash' ? 'hops' : 'dashes']++;
          if (e.type === 'swing') {
            if (e.move === 'throw') s.grabs++;
            if (e.move === 'shot') s.shots++;
          }
          if (e.type === 'laid') s.traps++;
        }
      }
      expect(w.phase, `${c} - ${foe}, seed ${seed}`).toBe('end'); // patience is not a reason to stall
    }
  }
  const min = ticks / 3600;
  return {
    far: s.far / ticks,
    back: s.back / ticks,
    still: s.still / ticks,
    hops: s.hops / min,
    dashes: s.dashes / min,
    grabs: s.grabs / min,
    traps: s.traps / min,
    shots: s.shots / min,
  };
}
describe('tempers', () => {
  it.each([0, 1, 2] as const)('each beast is recognised by the way it fights, level %i', (level) => {
    const [zivra, kordrak, tykhovii, vykhluna] = CAST.map((c) => watch(c, level));
    // the lynx darts in and out more than anybody
    for (const o of [kordrak, tykhovii, vykhluna]) expect(zivra.dashes).toBeGreaterThan(o.dashes * 1.5);
    // two of them hop away: the lynx after a sting, the crane from whoever has come close; the others do not
    for (const o of [kordrak, vykhluna]) expect(Math.min(zivra.hops, tykhovii.hops)).toBeGreaterThan(o.hops + 1);
    // the lizard does not step back, and nobody grabs as often except the one who lives by it
    for (const o of [zivra, tykhovii, vykhluna]) expect(kordrak.back).toBeLessThan(o.back / 3);
    expect(kordrak.hops).toBe(0);
    expect(kordrak.grabs).toBeGreaterThan(zivra.grabs);
    // the crane keeps the longest distance and stands still
    for (const o of [zivra, kordrak]) {
      expect(tykhovii.far).toBeGreaterThan(o.far + 150);
      expect(tykhovii.still).toBeGreaterThan(o.still);
    }
    // only one of them leaves knocks in the floor, and does it all the time
    expect(vykhluna.traps).toBeGreaterThan(1.5);
    expect(zivra.traps + kordrak.traps + tykhovii.traps).toBe(0);
    expect(vykhluna.grabs).toBeGreaterThan(Math.max(zivra.grabs, tykhovii.grabs));
  });
  it('nobody is a match for nobody, and nobody beats everybody', () => {
    const won = Object.fromEntries(CAST.map((c) => [c, 0])),
      N = 30;
    for (const a of CAST)
      for (const b of CAST)
        if (a !== b)
          for (let s = 1; s <= N; s++) {
            const w = createWorld(a, b, { seed: s * 13 }),
              x = new Ai(0, 2, s * 31 + 1),
              y = new Ai(1, 2, s * 77 + 5);
            for (let k = 0; w.phase !== 'end' && k < 30000; k++) step(w, x.think(w), y.think(w));
            won[w.f[0].rounds > w.f[1].rounds ? a : b]++;
          }
    for (const c of CAST) {
      const share = won[c] / (N * (CAST.length - 1) * 2);
      expect(share, c).toBeGreaterThan(0.38);
      expect(share, c).toBeLessThan(0.62);
    }
  });
  it.each(CAST)('%s knows only ploys that exist, and says how it fights', (c) => {
    const t = temperOf(c),
      w = createWorld(c, 'zivra'),
      base = { w, f: w.f[0], e: w.f[1], dist: 1000, reach: 1700, fwd: 2, back: 1, snare: false, trap: false, roll: () => 0 };
    for (const cornered of [false, true])
      for (const shut of [false, true])
        for (const restless of [false, true])
          for (const dist of [900, 2000, 2600, 4000])
            for (const table of [t.near, t.mid, t.far, t.down, t.stopped]) {
              const all = Object.entries(table({ ...base, cornered, shut, restless, dist, pinned: cornered }));
              expect(all.length).toBeGreaterThan(1);
              for (const [ploy, share] of all) {
                expect(Object.keys(PLOYS)).toContain(ploy);
                expect(share).toBeGreaterThanOrEqual(0);
              }
            }
    expect(t.way.length).toBeGreaterThan(40);
    expect(t.answer.length).toBeGreaterThan(40);
  });
});
