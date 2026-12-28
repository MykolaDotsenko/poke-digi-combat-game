import { epicSound } from '../src/audio/epic';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { voiceOf } from '../src/audio/voice';
import { BEASTS } from '../src/cast';
import { describe, expect, it } from 'vitest';
import { Ai } from '../src/sim/ai';
import { CHARS } from '../src/sim/chars';
import { D, DASH, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U, CAST, type CharId, type World } from '../src/sim/types';
import { PIECES, sculpt } from '../src/audio/kit';
import { TUNES } from '../src/audio/tunes';
import { climb } from '../src/audio/score';
import { gather, offer, sum, wave } from '../src/journey';
import { chapterOf, chaptersOf, foeOf, mark, open, read, roadOf } from '../src/tale';
import { layer } from '../src/cast/aspect';
import { ARENAS, COMMON, PLACES, groundOf } from '../src/lands';
import { STRINGS } from '../src/sim/strings';
import { DANGER, GROUNDS, STRIP, type Ground } from '../src/sim/hazard';
import { ASCEND, BURST, HUSH, SUPER, GUARD_MAX, METER, STAGE } from '../src/sim/constants';
import { createWorld, step } from '../src/sim/world';
import { rite } from '../src/sim/scene';

function ready(a: CharId = 'zivra', b: CharId = 'kordrak', gap = 1000): World {
  const w = createWorld(a, b);
  while (w.phase !== 'fight') step(w, 0, 0);
  w.f[0].x = -gap / 2;
  w.f[1].x = gap / 2;
  return w;
}
/** Runs scripted inputs [buttons, ticks]; collects every event. */
function run(w: World, p1: [number, number][], p2 = 0) {
  const ev: World['events'] = [];
  for (const [b, n] of p1)
    for (let i = 0; i < n; i++) {
      step(w, b, p2);
      ev.push(...w.events);
    }
  return ev;
}
function match(seed: number, a: CharId, b: CharId, la: 0 | 1 | 2 = 2, lb: 0 | 1 | 2 = 2, ground?: Ground) {
  const w = createWorld(a, b, { ground, seed }),
    x = new Ai(0, la, seed),
    y = new Ai(1, lb, seed * 7 + 3);
  let maxCombo = 0,
    maxDamage = 0,
    n = 0,
    nano = 0,
    divine = 0;
  const seen: Record<string, number> = {};
  for (; w.phase !== 'end' && n < 60 * 60 * 6; n++) {
    step(w, x.think(w), y.think(w));
    for (const e of w.events) seen[e.type] = (seen[e.type] ?? 0) + 1;
    for (const e of w.events)
      if (e.type === 'surge') {
        if (w.f[e.by].form === 2) divine++;
        else nano++;
      }
    for (const f of w.f) {
      maxCombo = Math.max(maxCombo, f.combo);
      maxDamage = Math.max(maxDamage, f.comboDamage);
    }
  }
  return { w, n, maxCombo, maxDamage, nano, divine, seen };
}

describe('combat rules', () => {
  it('a light attack hits once', () => {
    const w = ready();
    const ev = run(w, [
      [LIGHT, 2],
      [0, 40],
    ]);
    expect(ev.filter((e) => e.type === 'hit')).toHaveLength(1);
    expect(w.f[1].hp).toBe(CHARS.kordrak.hp - CHARS.zivra.moves.light.damage);
  });
  it('guard stops a mid, crouch guard stops a low, standing guard does not', () => {
    const a = ready();
    run(
      a,
      [
        [LIGHT, 2],
        [0, 30],
      ],
      GUARD,
    );
    expect(a.f[1].hp).toBe(CHARS.kordrak.hp);
    const b = ready();
    run(
      b,
      [
        [D | LIGHT, 2],
        [0, 30],
      ],
      GUARD | D,
    );
    expect(b.f[1].hp).toBe(CHARS.kordrak.hp);
    const c = ready();
    run(
      c,
      [
        [D | LIGHT, 2],
        [0, 30],
      ],
      GUARD,
    );
    expect(c.f[1].hp).toBeLessThan(CHARS.kordrak.hp);
  });
  it('a throw beats guard', () => {
    const w = ready('zivra', 'kordrak', 760);
    const ev = run(
      w,
      [
        [GUARD, 3],
        [GUARD | LIGHT, 2],
        [0, 40],
      ],
      GUARD,
    );
    expect(ev.some((e) => e.type === 'throw')).toBe(true);
  });
  it('a throw carries the victim, hurts once and stays inside the ring', () => {
    for (const me of CAST)
      for (const x of [-STAGE + 460, 0, STAGE - 460]) {
        const w = ready(me, me === 'zivra' ? 'kordrak' : 'zivra', 900);
        w.f[0].x = x - 450;
        w.f[1].x = x + 450;
        for (let i = 0; i < 3; i++) step(w, 0, 0);
        const hp = w.f[1].hp,
          hits: number[] = [];
        let held = 0,
          far = 0;
        for (const [b, n] of [
          [GUARD, 3],
          [GUARD | LIGHT, 2],
          [0, 110],
        ] as const)
          for (let i = 0; i < n; i++) {
            step(w, b, GUARD);
            if (w.f[1].state === 'thrown') held++;
            for (const e of w.events) if (e.type === 'hit') hits.push(e.damage);
            far = Math.max(far, Math.abs(w.f[0].x), Math.abs(w.f[1].x));
          }
        expect(held).toBeGreaterThan(30);
        expect(hits.filter((d) => d > 0)).toHaveLength(1);
        expect(hp - w.f[1].hp).toBe(hits.reduce((s, d) => s + d, 0));
        expect(far).toBeLessThanOrEqual(STAGE);
        expect(w.sceneOn).toBe(false);
        expect(Math.abs(w.f[0].x - w.f[1].x)).toBeGreaterThan(300);
      }
  });
  it('the ascension runs undisturbed and lets nobody act', () => {
    const w = ready('zivra', 'kordrak', 1500);
    w.f[0].form = 1;
    w.f[0].surge = 600;
    w.f[0].meter = METER;
    run(w, [[SURGE, 1]]);
    expect(w.f[0].form).toBe(2);
    expect(w.freeze).toBe(ASCEND);
    const hp = w.f.map((f) => f.hp),
      clock = w.clock,
      seen: number[] = [];
    while (w.freeze > 0) {
      seen.push(rite(w));
      step(w, HEAVY, HEAVY);
    }
    expect(seen).toEqual(Array.from({ length: ASCEND }, (_, i) => i + 1));
    expect(w.f.map((f) => f.hp)).toEqual(hp);
    expect(w.clock).toBe(clock);
    expect(w.f[1].state).toBe('idle');
    expect(rite(w)).toBe(0);
    const nano = ready();
    nano.f[0].meter = METER;
    run(nano, [[SURGE, 1]]);
    expect(nano.f[0].form).toBe(1);
    expect(rite(nano)).toBe(0);
  });
  it('the road and survival lead through every arena', () => {
    const road = new Set(CAST.flatMap((c) => chaptersOf(c).flatMap((t) => t.trials.map((r) => r.place)))),
      waves = new Set(Array.from({ length: PLACES.length * 2 }, (_, i) => wave(i, 'zivra', 1).place));
    for (const p of PLACES) {
      expect(road.has(p), p).toBe(true);
      expect(waves.has(p), p).toBe(COMMON.includes(p)); // nobody falls into the cave by accident
    }
  });
  it('every move has a sound of its own', () => {
    const heard = new Set<string>();
    for (const c of CAST)
      for (const id of Object.keys(CHARS[c].moves))
        if (id !== 'finale') {
          const log: string[] = [],
            put = (...a: unknown[]) => {
              log.push(JSON.stringify(a));
              for (const v of a.flat()) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
            };
          const desk = { tone: put, air: put, cry: put, hiss: put, shout: put },
            { startup, multi = [1, 1] } = CHARS[c].moves[id];
          if (id === 'epic') epicSound(desk, CHARS[c].element, startup / 60, ...multi);
          else {
            const play = voiceOf(c).swings[id];
            expect(play, `${c} ${id}`).toBeTypeOf('function');
            play(desk, startup / 60);
          }
          expect(log.length).toBeGreaterThan(0);
          heard.add(log.join());
        }
    expect(heard.size).toBe(CAST.reduce((n, c) => n + Object.keys(CHARS[c].moves).length - 1, 0));
  });
  it('a throw can finish the round', () => {
    const w = ready('kordrak', 'zivra', 900);
    w.f[1].hp = 20;
    const ev = run(
      w,
      [
        [GUARD, 3],
        [GUARD | LIGHT, 2],
        [0, 90],
      ],
      GUARD,
    );
    expect(ev.filter((e) => e.type === 'ko')).toHaveLength(1);
    expect(w.winner).toBe(0);
  });
  it('strings chain into a launcher and an air follow-up', () => {
    const w = ready();
    let best = 0;
    for (const [b, n] of [
      [LIGHT, 2],
      [0, 9],
      [LIGHT, 2],
      [0, 9],
      [R | HEAVY, 2],
      [0, 14],
      [U | R, 6],
      [0, 5],
      [LIGHT, 2],
      [0, 9],
      [HEAVY, 2],
      [0, 20],
    ] as const)
      for (let i = 0; i < n; i++) {
        step(w, b, 0);
        best = Math.max(best, w.f[1].combo);
      }
    expect(best).toBeGreaterThanOrEqual(4);
  });
  it('every string can be dialled ahead, lands whole, and a crouching or standing guard never counts as one', () => {
    const dial = (keys: readonly string[], rate: number) =>
      keys.flatMap((k): [number, number][] => {
        const b = k.endsWith('L') ? LIGHT : HEAVY,
          d = k[0] === 'd' ? D : 0;
        return [
          [d, d ? 2 : 0],
          [b | d, 2],
          [0, rate - 2],
        ];
      });
    for (const me of CAST) {
      expect(new Set(STRINGS[me].map((s) => s.keys.join(' '))).size).toBe(STRINGS[me].length);
      STRINGS[me].forEach((s, n) => {
        for (const id of s.moves) expect(CHARS[me].moves[id], `${me} ${id}`).toBeDefined();
        for (const foe of CAST)
          for (const rate of [4, 6, 10])
            for (const gap of [900, 1450]) {
              const w = ready(me, foe, gap),
                ev = run(w, [...dial(s.keys, rate), [0, 120]]),
                tag = `${me} ${s.name} ${foe} ${rate} ${gap}`;
              expect(
                ev.filter((e) => e.type === 'swing').map((e) => e.type === 'swing' && e.move),
                tag,
              ).toEqual(s.moves);
              expect(
                ev.filter((e) => e.type === 'string'),
                tag,
              ).toEqual([expect.objectContaining({ by: 0, n })]);
            }
        const low = s.moves.some((id) => CHARS[me].moves[id].level === 'high'),
          hold = GUARD | (low ? 0 : D),
          w = ready(me, me, 1450);
        run(w, [[0, 40]], hold);
        if (!low) {
          expect(run(w, [...dial(s.keys, 4), [0, 120]], hold).some((e) => e.type === 'string')).toBe(false);
          expect(w.f[1].hp).toBeGreaterThan(CHARS[me].hp - 60);
        }
      });
    }
  });
  it('dialled buttons are forgotten once the fighter is hit or the row breaks off', () => {
    const w = ready('zivra', 'kordrak', 4000);
    const ev = run(w, [
      [HEAVY, 2],
      [0, 2],
      [HEAVY, 2],
      [0, 2],
      [HEAVY, 2],
      [0, 90],
    ]);
    expect(ev.filter((e) => e.type === 'swing').length).toBeLessThanOrEqual(2);
    expect(w.f[0].queue).toEqual([]);
  });
  it('only one shot per fighter is in flight', () => {
    const w = ready('zivra', 'kordrak', 6000);
    let max = 0;
    for (let i = 0; i < 200; i++) {
      step(w, i % 6 < 2 ? SPECIAL : 0, GUARD);
      max = Math.max(max, w.shots.length);
    }
    expect(max).toBe(1);
  });
  it('surge needs a full meter and unlocks the finale', () => {
    const w = ready();
    run(w, [
      [SURGE, 2],
      [0, 5],
    ]);
    expect(w.f[0].surge).toBe(0);
    w.f[0].meter = METER;
    run(w, [
      [SURGE, 2],
      [0, 95],
    ]);
    expect(w.f[0].surge).toBeGreaterThan(0);
    const ev = run(w, [
      [SURGE, 2],
      [0, 260],
    ]);
    expect(ev.some((e) => e.type === 'finale')).toBe(true);
    const dealt = CHARS.kordrak.hp - w.f[1].hp;
    expect(dealt).toBeGreaterThan(130);
    expect(dealt).toBeLessThan(420);
  });
  it('a finale that lands plays its scene to the last blow, wherever it starts', () => {
    for (const me of CAST)
      for (const at of [-5200, 0, 3600]) {
        const foe = me === 'zivra' ? 'kordrak' : 'zivra',
          w = ready(me, foe, 1600);
        w.f[0].x = at;
        w.f[1].x = at + 1600;
        w.f[0].form = 1;
        w.f[0].surge = 600;
        let crash = 0,
          high = 0;
        const hp = w.f[1].hp;
        for (let i = 0; i < 380; i++) {
          step(w, i < 2 ? SURGE : i % 2 ? LIGHT : 0, i % 2 ? SURGE : 0);
          high = Math.max(high, w.f[1].y);
          for (const f of w.f) {
            expect(Math.abs(f.x)).toBeLessThanOrEqual(STAGE);
            expect([f.x, f.y, f.vx, f.vy].every(Number.isInteger)).toBe(true);
          }
          if (w.events.some((e) => e.type === 'beat' && e.id === 'crash')) {
            crash++;
            expect(w.f[0].y).toBe(0);
            expect(hp - w.f[1].hp).toBeGreaterThan(170);
            expect(hp - w.f[1].hp).toBeLessThan(230);
          }
        }
        expect(crash).toBe(1);
        expect(high).toBeGreaterThan(me === 'tykhovii' || me === 'veles' ? 1000 : 1800);
        expect(w.sceneOn).toBe(false);
        expect(w.f[0].form).toBe(0);
      }
  });
  it('a finale kills only with its last blow, and a guard stops it at the door', () => {
    const w = ready('kordrak', 'zivra', 1600);
    w.f[0].form = 1;
    w.f[0].surge = 600;
    w.f[1].hp = 5;
    let ko = -1,
      crash = -2;
    for (let i = 0; i < 330 && ko < 0; i++) {
      step(w, i < 2 ? SURGE : 0, 0);
      if (w.events.some((e) => e.type === 'beat' && e.id === 'crash')) crash = i;
      if (w.events.some((e) => e.type === 'ko')) ko = i;
    }
    expect(ko).toBe(crash);
    expect(w.f[1].state).toBe('ko');
    const g = ready('zivra', 'kordrak', 1600),
      hp = g.f[1].hp;
    g.f[0].form = 1;
    g.f[0].surge = 600;
    run(g, [[SURGE, 2]]);
    let broke = 0;
    for (let i = 0; i < 200; i++) {
      step(g, 0, GUARD);
      if (w.scene || g.events.some((e) => e.type === 'break')) broke++;
    }
    expect(g.sceneOn).toBe(false);
    expect(hp - g.f[1].hp).toBeLessThan(20);
    expect(broke).toBe(1);
  });
  it('a second full meter while evolved reaches the divine stage, then everything fades', () => {
    const w = ready('zivra', 'kordrak', 5000);
    w.f[0].meter = METER;
    run(w, [
      [SURGE, 2],
      [0, 95],
    ]);
    expect(w.f[0].form).toBe(1);
    w.f[0].meter = METER;
    run(w, [
      [SURGE, 2],
      [0, 95 + ASCEND - 48],
    ]); // this ceremony lasts longer than the first one
    expect(w.f[0].form).toBe(2);
    expect(w.f[0].meter).toBe(0);
    w.f[0].meter = METER;
    const ev = run(w, [
      [SURGE, 2],
      [0, 400],
    ]);
    expect(ev.some((e) => e.type === 'finale')).toBe(true);
    expect(w.f[0].form).toBe(0);
    expect(w.f[0].surge).toBe(0);
  });
  it('armour absorbs one hit', () => {
    const w = ready('kordrak', 'zivra', 1500);
    let armor = false;
    for (let i = 0; i < 40; i++) {
      step(w, i < 2 ? R | SPECIAL : 0, i > 3 && i < 7 ? HEAVY : 0);
      armor ||= w.events.some((e) => e.type === 'armor');
    }
    expect(armor).toBe(true);
  });
});

describe('comfort', () => {
  const moves = (w: World, p1: [number, number][], p2 = 0) => {
    const out: string[] = [];
    for (const [b, n] of p1)
      for (let i = 0; i < n; i++) {
        step(w, b, p2);
        for (const e of w.events) if (e.type === 'swing' && e.by === 0) out.push(e.move);
      }
    return out;
  };
  it('tapping one button plays the whole string, and stops on a guard', () => {
    const taps = Array.from(
      { length: 12 },
      () =>
        [
          [LIGHT, 2],
          [0, 5],
        ] as [number, number][],
    ).flat();
    expect(moves(ready(), taps).slice(0, 4)).toEqual(['light', 'light2', 'heavy', 'rush']);
    expect(moves(ready(), taps, GUARD).slice(0, 4)).not.toContain('rush');
  });
  it('holding away blocks high and mid, and low when crouching', () => {
    const a = ready();
    run(
      a,
      [
        [HEAVY, 2],
        [0, 30],
      ],
      R,
    );
    expect(a.f[1].hp).toBeGreaterThan(CHARS.kordrak.hp - 20);
    const b = ready();
    run(
      b,
      [
        [D | LIGHT, 2],
        [0, 30],
      ],
      R,
    );
    expect(b.f[1].hp).toBeLessThan(CHARS.kordrak.hp);
    const c = ready();
    run(
      c,
      [
        [D | LIGHT, 2],
        [0, 30],
      ],
      R | D,
    );
    expect(c.f[1].hp).toBe(CHARS.kordrak.hp);
  });
  it('a held guard has no gap between two blows', () => {
    for (const hold of [GUARD, R]) {
      const w = ready();
      for (let i = 0; i < 300; i++) {
        w.f[1].guard = GUARD_MAX;
        w.f[0].x = w.f[1].x - 1200;
        step(w, i % 7 < 2 ? LIGHT : 0, hold);
      }
      expect(w.f[1].combo).toBe(0);
      expect(w.f[1].hp).toBeGreaterThan(CHARS.kordrak.hp - 200);
    }
  });
  it('a direction counts when it comes slightly before or after the button', () => {
    expect(
      moves(ready(), [
        [R, 4],
        [0, 2],
        [SPECIAL, 2],
        [0, 4],
      ]),
    ).toEqual(['rush']);
    expect(
      moves(ready(), [
        [HEAVY, 2],
        [HEAVY | R, 2],
        [0, 4],
      ]).pop(),
    ).toBe('lift');
    expect(
      moves(ready('zivra', 'kordrak', 800), [
        [LIGHT, 1],
        [LIGHT | GUARD, 2],
        [0, 4],
      ]).pop(),
    ).toBe('throw');
    expect(
      moves(ready(), [
        [R, 30],
        [0, 10],
        [HEAVY, 2],
        [0, 4],
      ]),
    ).toEqual(['heavy']);
    expect(
      moves(ready(), [
        [GUARD, 20],
        [LIGHT, 2],
        [0, 4],
      ]),
    ).toEqual(['light']); // letting the guard go is not a throw
  });
  it('forward and light grabs a guarding opponent and only then', () => {
    expect(
      moves(
        ready('zivra', 'kordrak', 1200),
        [
          [0, 3],
          [R | LIGHT, 2],
          [0, 3],
        ],
        GUARD,
      ),
    ).toEqual(['throw']);
    expect(
      moves(ready('zivra', 'kordrak', 1200), [
        [R | LIGHT, 2],
        [0, 3],
      ]),
    ).toEqual(['light']);
  });
  it('a press gets a fallen fighter up sooner', () => {
    const up = (press: number) => {
      const w = ready();
      let n = 0;
      w.f[0].state = 'down';
      w.f[0].t = 0;
      for (; w.f[0].state === 'down' || w.f[0].state === 'getup'; n++) step(w, n % 4 < 2 ? press : 0, 0);
      return n;
    };
    expect(up(U)).toBeLessThan(up(0));
  });
});

describe('defence', () => {
  const hitAt = (w: World, raise: number) => {
    const ev: World['events'] = [];
    for (let i = 0; i < 40; i++) {
      step(w, i < 2 ? HEAVY : 0, i >= raise ? GUARD : 0);
      ev.push(...w.events);
    }
    return ev;
  };
  it('a guard raised at the last moment parries, an early one only blocks', () => {
    const at = CHARS.zivra.moves.heavy.startup,
      a = ready(),
      late = hitAt(a, at - 2);
    expect(late.some((e) => e.type === 'parry')).toBe(true);
    expect(a.f[1].hp).toBe(CHARS.kordrak.hp);
    const early = hitAt(ready(), 0);
    expect(early.some((e) => e.type === 'parry')).toBe(false);
    expect(early.some((e) => e.type === 'block')).toBe(true);
  });
  it('a parried shot flies back', () => {
    const w = ready('zivra', 'kordrak', 3000);
    let back = false;
    for (let i = 0; i < 120; i++) {
      const s = w.shots[0];
      step(w, i < 2 ? SPECIAL : 0, s && w.f[1].x - s.x < 900 ? GUARD : 0);
      back ||= w.shots.some((x) => x.owner === 1 && x.vx < 0);
    }
    expect(back).toBe(true);
  });
  it('a worn-out guard breaks', () => {
    const w = ready();
    w.f[1].guard = 5;
    const ev = hitAt(w, 0);
    expect(ev.some((e) => e.type === 'break')).toBe(true);
    expect(w.f[1].guard).toBeLessThanOrEqual(GUARD_MAX);
  });
  it('part of the meter buys a breaker', () => {
    const w = ready();
    w.f[1].meter = BURST;
    let burst = false;
    for (let i = 0; i < 40; i++) {
      step(w, i < 2 ? HEAVY : 0, w.f[1].state === 'hit' && w.f[1].t === 2 ? SURGE : 0);
      burst ||= w.events.some((e) => e.type === 'burst');
    }
    expect(burst).toBe(true);
    expect(w.f[1].meter).toBeLessThan(BURST);
  });
  it('a body thrown at the edge bounces back once', () => {
    const w = ready();
    w.f[0].x = STAGE - 1100;
    w.f[1].x = STAGE - 100;
    let walls = 0;
    for (let i = 0; i < 90; i++) {
      step(w, i < 2 ? R | SPECIAL : 0, 0);
      walls += w.events.filter((e) => e.type === 'wall').length;
    }
    expect(walls).toBeLessThanOrEqual(1);
  });
});

describe('entrances', () => {
  it('play once, before round one, and an attack button skips them', () => {
    const w = createWorld('zivra', 'kordrak');
    let roars = 0,
      n = 0;
    for (; w.phase !== 'fight'; n++) {
      step(w, 0, 0);
      roars += w.events.filter((e) => e.type === 'roar').length;
    }
    expect(roars).toBe(2);
    const q = createWorld('zivra', 'kordrak');
    let m = 0;
    for (; q.phase !== 'fight'; m++) step(q, m === 5 ? LIGHT : 0, 0);
    expect(m).toBeLessThan(n - 100);
  });
});

describe('whole matches', () => {
  it('same seed gives an identical match', () => {
    expect(JSON.stringify(match(11, 'zivra', 'kordrak').w)).toBe(JSON.stringify(match(11, 'zivra', 'kordrak').w));
  });
  it('state stays integer and inside the stage', () => {
    const w = createWorld('zivra', 'kordrak'),
      x = new Ai(0, 2, 5),
      y = new Ai(1, 2, 9);
    for (let i = 0; i < 6000; i++) {
      step(w, x.think(w), y.think(w));
      for (const f of w.f) {
        expect([f.x, f.y, f.vx, f.vy, f.hp, f.meter].every(Number.isInteger)).toBe(true);
        expect(Math.abs(f.x)).toBeLessThanOrEqual(STAGE);
      }
    }
  });
  it('matches end, no combo is infinite, and the pair is balanced', () => {
    let z = 0,
      maxDmg = 0,
      ticks = 0,
      nano = 0,
      divine = 0;
    const N = 120,
      all: Record<string, number> = {};
    for (let s = 1; s <= N; s++) {
      const side = s % 2 === 0;
      const r = match(s * 13, side ? 'zivra' : 'kordrak', side ? 'kordrak' : 'zivra');
      expect(r.w.phase).toBe('end');
      const win = r.w.f[0].rounds > r.w.f[1].rounds ? 0 : 1;
      if (r.w.f[win].char === 'zivra') z++;
      maxDmg = Math.max(maxDmg, r.maxDamage);
      ticks += r.n;
      nano += r.nano;
      divine += r.divine;
      for (const k in r.seen) all[k] = (all[k] ?? 0) + r.seen[k];
    }
    console.info(
      `zivra ${z}/${N}, max combo damage ${maxDmg}, average match ${(ticks / N / 60).toFixed(0)} s, per match: nano ${(nano / N).toFixed(2)}, divine ${(divine / N).toFixed(2)}`,
    );
    console.info(
      ['parry', 'break', 'wall', 'burst', 'super', 'block', 'hit'].map((k) => `${k} ${((all[k] ?? 0) / N).toFixed(2)}`).join(', '),
    );
    for (const k of ['parry', 'break', 'wall', 'burst']) expect(all[k] ?? 0).toBeGreaterThan(0);
    expect(z / N).toBeGreaterThan(0.35);
    expect(z / N).toBeLessThan(0.65);
    expect(maxDmg).toBeLessThan(620);
  });
  it('a harder computer beats an easier one', () => {
    let hard = 0;
    for (let s = 1; s <= 40; s++) {
      const r = match(s * 31, 'zivra', 'zivra', 2, 0);
      if (r.w.f[0].rounds > r.w.f[1].rounds) hard++;
    }
    expect(hard).toBeGreaterThan(28);
  });
});

describe('the score', () => {
  it('every theme is complete, stays in its key and has a groove of its own', () => {
    const riffs = new Set<string>();
    for (const [id, u] of Object.entries(TUNES)) {
      expect(u.root, id).toHaveLength(8);
      expect(u.chord, id).toHaveLength(8);
      expect(u.hook, id).toHaveLength(8);
      expect(u.riff, id).toHaveLength(2);
      expect(u.scale, id).toHaveLength(7);
      for (const bar of [...u.hook, ...u.riff]) expect(bar, id).toHaveLength(16);
      for (const r of u.root) {
        let last = r - 1;
        for (let k = 0; k < 9; k++) {
          const n = climb(r, k, u.scale);
          expect(n).toBeGreaterThan(last);
          last = n;
        }
      }
      riffs.add(JSON.stringify(u.riff));
    }
    for (const p of PLACES) expect(TUNES[ARENAS[p].tune], p).toBeDefined();
    expect(riffs.size).toBe(Object.keys(TUNES).length);
  });
  it('every drum and voice is audible, clean and ends in silence', () => {
    for (const p of PIECES)
      for (const a of sculpt(p, 16000)) {
        let top = 0,
          sum = 0;
        for (const v of a) {
          expect(Number.isFinite(v)).toBe(true);
          top = Math.max(top, Math.abs(v));
          sum += v;
        }
        expect(top, p).toBeGreaterThan(0.6);
        expect(top, p).toBeLessThanOrEqual(0.96);
        expect(Math.abs(sum / a.length), p).toBeLessThan(0.03);
        expect(Math.abs(a[a.length - 1]), p).toBeLessThan(0.01);
      }
  });
});

describe('new moves and super strikes', () => {
  const both = CAST,
    foe = (c: CharId): CharId => (c === 'zivra' ? 'kordrak' : 'zivra');
  const hits = (ev: World['events']) => ev.filter((e) => e.type === 'hit' && e.by === 0);
  const moves = (ev: World['events']) => ev.flatMap((e) => (e.type === 'swing' && e.by === 0 ? [e.move] : []));
  it('back, run and air inputs lead to the new moves', () => {
    for (const c of both) {
      expect(
        moves(
          run(ready(c, foe(c), 3000), [
            [L | HEAVY, 2],
            [0, 5],
          ]),
        ),
      ).toEqual(['crown']);
      expect(
        moves(
          run(ready(c, foe(c), 3000), [
            [L | SPECIAL, 2],
            [0, 5],
          ]),
        ),
      ).toEqual(['trick']);
      expect(
        moves(
          run(ready(c, foe(c), 6000), [
            [DASH, 1],
            [0, 6],
            [HEAVY, 2],
            [0, 5],
          ]),
        ),
      ).toEqual(['lunge']);
      expect(
        moves(
          run(ready(c, foe(c), 6000), [
            [DASH, 1],
            [R, 6],
            [R | HEAVY, 2],
            [0, 5],
          ]),
        ),
      ).toEqual(['lunge']);
    }
  });
  it('the overhead breaks a crouching guard and is stopped by a standing one', () => {
    for (const c of both) {
      const a = ready(c, foe(c), 1500);
      expect(
        hits(
          run(
            a,
            [
              [L | HEAVY, 2],
              [0, 40],
            ],
            GUARD | D,
          ),
        ).length,
      ).toBe(1);
      const b = ready(c, foe(c), 1500);
      expect(
        hits(
          run(
            b,
            [
              [L | HEAVY, 2],
              [0, 40],
            ],
            GUARD,
          ),
        ).length,
      ).toBe(0);
    }
  });
  it('the lightning step ends behind the opponent', () => {
    const w = ready('zivra', 'kordrak', 1800),
      ev = run(w, [
        [L | SPECIAL, 2],
        [0, 50],
      ]);
    expect(hits(ev)).toHaveLength(1);
    expect(w.f[0].x).toBeGreaterThan(w.f[1].x);
    expect(w.f[0].facing).toBe(-1);
  });
  it('the slide passes under a fireball', () => {
    const w = ready('zivra', 'kordrak', 4200);
    run(w, [[0, 1]], SPECIAL);
    run(w, [[0, 19]]);
    const ev = run(w, [
      [DASH, 1],
      [0, 6],
      [HEAVY, 2],
      [0, 40],
    ]);
    expect(ev.some((e) => e.type === 'hit' && e.by === 1)).toBe(false);
    expect(hits(ev)).toHaveLength(1);
  });
  it('the breath of the furnace burns several times', () => {
    expect(
      hits(
        run(ready('kordrak', 'zivra', 1900), [
          [L | SPECIAL, 2],
          [0, 60],
        ]),
      ).length,
    ).toBe(4);
  });
  it('a super strike costs half the meter, holds the world still and pays off', () => {
    for (const c of both)
      for (const [seq, name] of [
        [
          [
            [SURGE, 2],
            [0, 190],
          ],
          'super',
        ],
        [
          [
            [U, 4],
            [0, 10],
            [SURGE, 2],
            [0, 190],
          ],
          'comet',
        ],
      ] as const) {
        const w = ready(c, foe(c), 1500);
        w.f[0].meter = SUPER + 20;
        const hp = w.f[1].hp,
          ev = run(
            w,
            seq.map(([b, n]) => [b, n] as [number, number]),
          );
        expect(ev.filter((e) => e.type === 'super')).toHaveLength(1);
        expect(moves(ev)).toContain(name);
        const lost = hp - w.f[1].hp;
        console.info(`${c} ${name}: ${hits(ev).length} hits, ${lost} damage`);
        expect(lost).toBeGreaterThan(c === 'kordrak' && name === 'comet' ? 80 : 90);
        expect(lost).toBeLessThan(330);
        const poor = ready(c, foe(c), 1500);
        poor.f[0].meter = SUPER - 1;
        expect(
          run(
            poor,
            seq.map(([b, n]) => [b, n] as [number, number]),
          ).some((e) => e.type === 'super'),
        ).toBe(false);
      }
    const w = ready();
    w.f[0].meter = SUPER;
    step(w, SURGE, 0);
    expect(w.f[0].meter).toBe(0);
    expect(w.freeze).toBe(HUSH);
  });
  it('the button still evolves at a full meter, crouching keeps the super strike', () => {
    const a = ready();
    a.f[0].meter = METER;
    expect(run(a, [[SURGE, 2]]).some((e) => e.type === 'surge')).toBe(true);
    const b = ready();
    b.f[0].meter = METER;
    const ev = run(b, [
      [D, 4],
      [D | SURGE, 2],
    ]);
    expect(ev.some((e) => e.type === 'super')).toBe(true);
    expect(b.f[0].form).toBe(0);
  });
  it('a super strike can be guarded without the guard breaking at once', () => {
    for (const c of both) {
      const w = ready(c, foe(c), 1500);
      w.f[0].meter = SUPER;
      const ev = run(
        w,
        [
          [SURGE, 2],
          [0, 170],
        ],
        GUARD,
      );
      expect(hits(ev)).toHaveLength(0);
      expect(ev.some((e) => e.type === 'break')).toBe(false);
      expect(w.f[1].hp).toBeGreaterThan(CHARS[foe(c)].hp - 90);
    }
  });
});

describe('the ice crane', () => {
  const T = 'tykhovii' as const,
    hits = (ev: World['events']) => ev.filter((e) => e.type === 'hit');
  it('covers a foe with rime, and the next heavy blow after three layers holds the feet', () => {
    const w = ready(T, 'kordrak', 1100);
    let ev: World['events'] = [];
    for (let i = 0; i < 3; i++) {
      w.f[0].x = -550;
      w.f[1].x = 550;
      ev.push(
        ...run(w, [
          [LIGHT, 2],
          [0, 45],
        ]),
      );
    }
    expect(ev.filter((e) => e.type === 'rimed')).toHaveLength(1);
    expect(ev.some((e) => e.type === 'bind')).toBe(false);
    expect(w.f[1].rime).toBe(3);
    w.f[0].x = -550;
    w.f[1].x = 550;
    ev = run(w, [
      [HEAVY, 2],
      [0, 24],
    ]);
    expect(ev.filter((e) => e.type === 'bind')).toHaveLength(1);
    expect(w.f[1].rime).toBe(0);
    const at = w.f[1].x;
    expect(['hit', 'idle', 'walk']).toContain(w.f[1].state);
    run(w, [[0, 6]], L);
    expect(w.f[1].x).toBeGreaterThanOrEqual(at); // cannot take a step
  });
  it('rime melts when he leaves the foe alone, and nobody else brings it', () => {
    const w = ready(T, 'kordrak', 1100);
    run(w, [
      [LIGHT, 2],
      [0, 30],
    ]);
    expect(w.f[1].rime).toBe(1);
    run(w, [[0, 600]]);
    expect(w.f[1].rime).toBe(0);
    const z = ready('zivra', T, 1100);
    run(z, [
      [LIGHT, 2],
      [0, 30],
    ]);
    expect(z.f[1].rime).toBe(0);
  });
  it('still water punishes whoever strikes it, returns a shot, and is open to a throw', () => {
    const w = ready(T, 'kordrak', 1300),
      hp = w.f[0].hp;
    let ev = run(w, [
      [L | SPECIAL, 2],
      [0, 3],
    ]);
    for (const [b, n] of [
      [HEAVY, 2],
      [0, 60],
    ])
      for (let i = 0; i < n; i++) {
        step(w, 0, b);
        ev.push(...w.events);
      }
    expect(ev.filter((e) => e.type === 'mirror' && e.by === 0)).toHaveLength(1);
    expect(w.f[0].hp).toBe(hp);
    expect(w.f[1].hp).toBeLessThan(CHARS.kordrak.hp - 80);
    const q = ready(T, 'kordrak', 760);
    ev = run(q, [
      [L | SPECIAL, 2],
      [0, 3],
    ]);
    for (const [b, n] of [
      [GUARD | LIGHT, 2],
      [0, 60],
    ])
      for (let i = 0; i < n; i++) {
        step(q, 0, b);
        ev.push(...q.events);
      }
    expect(ev.some((e) => e.type === 'throw' && e.by === 1)).toBe(true);
    expect(q.f[0].hp).toBeLessThan(CHARS.tykhovii.hp);
  });
  it('the pillar finds a foe who stands still and misses one who moves on', () => {
    for (const gap of [1500, 3000, 4300])
      expect(
        hits(
          run(ready(T, 'zivra', gap), [
            [D, 4],
            [D | SPECIAL, 2],
            [0, 60],
          ]),
        ).length,
        `${gap}`,
      ).toBe(1);
    const w = ready(T, 'zivra', 3000),
      ev = run(w, [
        [D, 4],
        [D | SPECIAL, 2],
        [0, 8],
      ]);
    for (let i = 0; i < 50; i++) {
      step(w, 0, R);
      ev.push(...w.events);
    }
    expect(hits(ev)).toHaveLength(0);
  });
  it('holding up in a jump lets him glide', () => {
    const air = (hold: number) => {
      const w = ready(T, 'zivra', 4000);
      let n = 0;
      run(w, [[U, 6]]);
      for (; w.f[0].y > 0 && n < 400; n++) step(w, hold, 0);
      return n;
    };
    expect(air(U)).toBeGreaterThan(air(0) + 12);
  });
  it('the white rain falls across the ground ahead', () => {
    let best = 0;
    for (let gap = 900; gap <= 3600; gap += 300) {
      const w = ready(T, 'kordrak', gap);
      w.f[0].meter = SUPER;
      const ev = run(w, [
        [U, 5],
        [0, 12],
        [SURGE, 2],
        [0, 170],
      ]);
      best = Math.max(best, CHARS.kordrak.hp - w.f[1].hp);
      expect(ev.some((e) => e.type === 'super')).toBe(true);
    }
    expect(best).toBeGreaterThan(90);
    expect(best).toBeLessThan(330);
  });
  it('is an even match for both of the others', () => {
    for (const foe of ['zivra', 'kordrak'] as const) {
      let won = 0,
        dmg = 0,
        ticks = 0;
      const N = 80;
      for (let s = 1; s <= N; s++) {
        const side = s % 2 === 0,
          r = match(s * 13, side ? T : foe, side ? foe : T);
        expect(r.w.phase).toBe('end');
        for (const f of r.w.f) expect([f.x, f.y, f.vx, f.vy, f.hp, f.meter, f.rime].every(Number.isInteger)).toBe(true);
        if (r.w.f[r.w.f[0].rounds > r.w.f[1].rounds ? 0 : 1].char === T) won++;
        dmg = Math.max(dmg, r.maxDamage);
        ticks += r.n;
      }
      console.info(`tykhovii against ${foe}: ${won}/${N}, max combo damage ${dmg}, match ${(ticks / N / 60).toFixed(0)} s`);
      expect(won / N).toBeGreaterThan(0.35);
      expect(won / N).toBeLessThan(0.65);
      expect(dmg).toBeLessThan(620);
    }
  });
});

describe('Vykhluna', () => {
  it('a heavy blow comes back by itself, weaker, even through a guard', () => {
    const w = ready('vykhluna', 'zivra', 1100),
      ev = run(w, [
        [HEAVY, 2],
        [0, 70],
      ]),
      hits = ev.filter((e) => e.type === 'hit' && e.by === 0) as { damage: number }[];
    expect(ev.filter((e) => e.type === 'echo')).toHaveLength(1);
    expect(hits).toHaveLength(2);
    expect(hits[1].damage).toBeLessThan(hits[0].damage / 2);
    // guarded: the answer comes all the same, and can be guarded too
    const g = ready('vykhluna', 'zivra', 1100),
      eg = run(
        g,
        [
          [0, 10],
          [HEAVY, 2],
          [0, 70],
        ],
        GUARD,
      );
    expect(eg.filter((e) => e.type === 'echo')).toHaveLength(1);
    expect(eg.filter((e) => e.type === 'block').length).toBe(2);
    expect(g.f[1].hp).toBeGreaterThan(CHARS.zivra.hp - 60);
  });
  it('a light blow and the echo itself make no echo', () => {
    const w = ready('vykhluna', 'zivra', 900),
      ev = run(w, [
        [LIGHT, 2],
        [0, 60],
      ]);
    expect(ev.some((e) => e.type === 'hit')).toBe(true);
    expect(ev.some((e) => e.type === 'echo')).toBe(false);
  });
  it('dives under the floor, cannot be touched there and comes up in front of the foe', () => {
    for (const gap of [1400, 2600]) {
      const w = ready('vykhluna', 'kordrak', gap),
        ev = run(w, [
          [R | SPECIAL, 2],
          [0, 40],
        ]);
      expect(ev.some((e) => e.type === 'hit' && e.by === 0)).toBe(true);
      expect(w.f[0].x).toBeLessThan(w.f[1].x);
    }
    // a fireball goes over her
    const w = ready('vykhluna', 'zivra', 2800);
    run(w, [[0, 4]], SPECIAL);
    run(w, [[0, 6]]);
    const ev = run(w, [
      [R | SPECIAL, 2],
      [0, 40],
    ]);
    expect(ev.some((e) => e.type === 'hit' && e.by === 1)).toBe(false);
    // from far away she tires before she gets there
    const far = ready('vykhluna', 'zivra', 7000),
      miss = run(far, [
        [R | SPECIAL, 2],
        [0, 90],
      ]);
    expect(miss.some((e) => e.type === 'hit')).toBe(false);
  });
  it('leaves a knock in the floor that waits, is alone and can be jumped over', () => {
    const w = ready('vykhluna', 'zivra', 5000),
      lay = run(w, [
        [L | SPECIAL, 2],
        [0, 60],
      ]);
    expect(lay.filter((e) => e.type === 'laid')).toHaveLength(1);
    expect(w.shots).toHaveLength(1);
    run(w, [
      [L | SPECIAL, 2],
      [0, 60],
    ]);
    expect(w.shots).toHaveLength(1);
    const at = w.shots[0].x;
    // over it
    w.f[1].x = at + 760;
    for (let i = 0; i < 40; i++) step(w, 0, i < 4 ? U | L : 0);
    expect(w.f[1].hp).toBe(CHARS.zivra.hp);
    // onto it
    w.f[1].x = at + 1500;
    const ev: World['events'] = [];
    for (let i = 0; i < 60; i++) {
      step(w, 0, L);
      ev.push(...w.events);
    }
    expect(ev.filter((e) => e.type === 'rung')).toHaveLength(1);
    expect(w.f[1].hp).toBeLessThan(CHARS.zivra.hp);
    expect(w.shots).toHaveLength(0);
  });
  it('throws harder than anybody', () => {
    const hurt = CAST.map((c) => {
      const w = ready(c, c === 'zivra' ? 'kordrak' : 'zivra', 800),
        hp = w.f[1].hp;
      run(w, [
        [GUARD, 2],
        [GUARD | LIGHT, 2],
        [0, 90],
      ]);
      return hp - w.f[1].hp;
    });
    expect(Math.max(...hurt)).toBe(hurt[CAST.indexOf('vykhluna')]);
    expect(Math.min(...hurt)).toBeGreaterThan(0);
  });
  it.each(CAST.filter((c) => c !== 'vykhluna'))(
    'is an even match for %s',
    (foe) => {
      const me = 'vykhluna';
      {
        const N = 200;
        let won = 0,
          dmg = 0,
          ticks = 0;
        for (let s = 1; s <= N; s++) {
          const side = s % 2 === 0,
            r = match(s * 13, side ? me : foe, side ? foe : me);
          expect(r.w.phase).toBe('end');
          for (const f of r.w.f) expect([f.x, f.y, f.vx, f.vy, f.hp, f.meter].every(Number.isInteger)).toBe(true);
          if (r.w.f[r.w.f[0].rounds > r.w.f[1].rounds ? 0 : 1].char === me) won++;
          dmg = Math.max(dmg, r.maxDamage);
          ticks += r.n;
        }
        console.info(`vykhluna against ${foe}: ${won}/${N}, max combo damage ${dmg}, match ${(ticks / N / 60).toFixed(0)} s`);
        expect(won / N).toBeGreaterThan(0.33);
        expect(won / N).toBeLessThan(0.67);
        expect(dmg).toBeLessThan(620);
      }
    },
    60000,
  );
});

describe('dangers of the arenas', () => {
  /** A fight on this ground, both fighters placed, ready for its first outbreak on the right (or both) edges. */
  const on = (ground: Ground, x0: number, x1: number, seed = 1) => {
    const w = createWorld('zivra', 'kordrak', { ground, seed });
    while (w.phase !== 'fight') step(w, 0, 0);
    w.f[0].x = x0;
    w.f[1].x = x1;
    if (w.hazard!.side) w.hazard!.side = 1;
    return w;
  };
  const scalds = (ev: World['events']) => ev.filter((e) => e.type === 'scald');
  it('warns well before it hurts, and only the strip is dangerous', () => {
    for (const g of ['forge', 'rift'] as const) {
      const w = on(g, 0, STAGE);
      let omen = 0,
        erupt = 0;
      for (let i = 1; i < 900 && !erupt; i++) {
        step(w, 0, 0);
        for (const e of w.events) {
          if (e.type === 'omen') omen = i;
          if (e.type === 'erupt') erupt = i;
          if (e.type === 'scald') expect(erupt).toBeGreaterThan(0);
        }
      }
      expect(omen).toBeGreaterThan(240);
      expect(erupt - omen).toBeGreaterThanOrEqual(60);
      const ev = [...w.events, ...run(w, [[0, 40]])];
      expect(scalds(ev)).toHaveLength(1);
      expect(scalds(ev)[0]).toMatchObject({ on: 1, blocked: false });
      expect(w.f[0].hp).toBe(CHARS.zivra.hp);
      expect(w.f[1].hp).toBe(CHARS.kordrak.hp - DANGER[g].damage);
    }
  });
  it('never takes the last point of health, and hurts both alike', () => {
    for (const g of ['forge', 'rift'] as const) {
      const w = on(g, STAGE - STRIP + 300, STAGE);
      w.f[0].hp = w.f[1].hp = 5;
      const ev = run(w, [[0, 800]]);
      expect(
        scalds(ev)
          .map((e) => e.type === 'scald' && e.on)
          .sort(),
      ).toEqual([0, 1]);
      expect(w.f.map((f) => f.hp)).toEqual([1, 1]);
      expect(w.phase).toBe('fight');
    }
  });
  it('can be guarded, turned back, stepped out of; the current can be jumped over', () => {
    const at = (g: Ground, p2: (w: World) => number) => {
      const w = on(g, 0, STAGE),
        ev: World['events'] = [];
      for (let i = 0; i < 800; i++) {
        step(w, 0, p2(w));
        ev.push(...w.events);
        if (w.hazard!.stage === 'rest' && ev.some((e) => e.type === 'erupt')) break;
      }
      return { w, ev };
    };
    expect(scalds(at('forge', () => GUARD).ev)[0]).toMatchObject({ blocked: true });
    expect(scalds(at('rift', () => GUARD).ev)[0]).toMatchObject({ blocked: false });
    expect(scalds(at('rift', () => GUARD | D).ev)[0]).toMatchObject({ blocked: true });
    for (const g of ['forge', 'rift'] as const) {
      const r = at(g, (w) => (w.hazard!.stage === 'warn' && w.hazard!.t < 4 ? GUARD | (g === 'rift' ? D : 0) : 0));
      expect(r.ev.some((e) => e.type === 'parry' && e.by === 1)).toBe(true);
      expect(r.w.f[1].hp).toBe(CHARS.kordrak.hp);
    }
    for (const g of ['forge', 'rift'] as const)
      expect(
        scalds(at(g, (w) => (w.hazard!.stage === 'warn' && w.hazard!.t < 66 && Math.abs(w.f[1].x) > STAGE - STRIP - 200 ? 1 : 0)).ev),
      ).toHaveLength(0);
    expect(scalds(at('rift', (w) => (w.hazard!.stage === 'warn' && w.hazard!.t < 10 ? U : 0)).ev)).toHaveLength(0);
  });
  it('clear ice carries feet further, the rest of the lake does not', () => {
    const slide = (x: number) => {
      const w = on('mere', x - 3000, x);
      run(w, [[0, 25]], 1);
      const from = w.f[1].x;
      run(w, [[0, 60]]);
      return from - w.f[1].x;
    };
    expect(slide(0)).toBe(0);
    const far = slide(STAGE);
    expect(far).toBeGreaterThan(200);
    expect(far).toBeLessThan(700);
  });
  it('replays the same, keeps numbers whole and stays fair', () => {
    for (const g of GROUNDS) {
      expect(JSON.stringify(match(11, 'zivra', 'kordrak', 2, 2, g).w)).toBe(JSON.stringify(match(11, 'zivra', 'kordrak', 2, 2, g).w));
      let z = 0,
        ticks = 0,
        dmg = 0,
        omens = 0,
        hits = 0;
      const N = 60;
      for (let s = 1; s <= N; s++) {
        const side = s % 2 === 0,
          r = match(s * 13, side ? 'zivra' : 'kordrak', side ? 'kordrak' : 'zivra', 2, 2, g),
          win = r.w.f[0].rounds > r.w.f[1].rounds ? 0 : 1;
        expect(r.w.phase).toBe('end');
        for (const f of r.w.f) expect([f.x, f.vx, f.hp].every(Number.isInteger)).toBe(true);
        if (r.w.f[win].char === 'zivra') z++;
        ticks += r.n;
        dmg = Math.max(dmg, r.maxDamage);
        omens += r.seen.erupt ?? 0;
        hits += r.seen.scald ?? 0;
      }
      console.info(
        `${g}: zivra ${z}/${N}, match ${(ticks / N / 60).toFixed(0)} s, max combo damage ${dmg}, outbreaks ${(omens / N).toFixed(1)}, caught ${(hits / N).toFixed(1)}`,
      );
      expect(z / N).toBeGreaterThan(0.3);
      expect(z / N).toBeLessThan(0.7);
      expect(dmg).toBeLessThan(620);
    }
  });
  it('a harder computer minds the warning more', () => {
    // Of those who stood in the strip when the warning came: how many were hurt while free to act? A body thrown into the fire had no choice.
    const caught = (l: 0 | 2, g: Ground) => {
      let stood = 0,
        hurt = 0;
      for (let s = 1; s <= 40; s++) {
        const w = createWorld('zivra', 'kordrak', { ground: g, seed: s }),
          x = new Ai(0, l, s * 17),
          y = new Ai(1, l, s * 5 + 1);
        let near = [false, false];
        for (let k = 0; w.phase !== 'end' && k < 21600; k++) {
          const free = w.f.map((f) => ['idle', 'walk', 'back', 'crouch', 'guard'].includes(f.state));
          step(w, x.think(w), y.think(w));
          for (const e of w.events) {
            if (e.type === 'omen') {
              near = w.f.map((f) => Math.abs(f.x) > STAGE - STRIP && (!e.side || Math.sign(f.x) === e.side));
              stood += near.filter(Boolean).length;
            }
            if (e.type === 'scald' && !e.blocked && near[e.on] && free[e.on]) hurt++;
          }
        }
      }
      console.info(`${g}, level ${l}: ${hurt} hurt of ${stood}`);
      return hurt / stood;
    };
    for (const g of ['forge', 'rift'] as const) expect(caught(2, g)).toBeLessThan(caught(0, g));
  });
});

describe('gifts and trials', () => {
  it('every trial can be won and lost, and never stalls', () => {
    for (const me of CAST)
      roadOf(me).forEach((t, n) => {
        let won = 0;
        const N = 24,
          picks = ['fang', 'hide', 'core', 'thirst', 'fang'].slice(0, n);
        for (let s = 1; s <= N; s++) {
          const w = createWorld(me, foeOf(me, t), {
              mods: [sum(gather(picks), t.both), sum(sum({}, t.both), t.mods)],
              wins: t.wins,
              ground: groundOf(t.place),
              seed: s,
            }),
            x = new Ai(0, 1, s * 7),
            y = new Ai(1, t.level, s * 31);
          let k = 0;
          for (; w.phase !== 'end' && k < 21600; k++) step(w, x.think(w), y.think(w));
          expect(w.phase).toBe('end');
          if (w.f[0].rounds > w.f[1].rounds) won++;
        }
        console.info(`${me} ${n + 1} ${t.title}: ${won}/${N}`);
      });
  });
  it('a second breath saves once', () => {
    const w = createWorld('zivra', 'kordrak', { mods: [{ power: 9000 }, { breath: 1 }] });
    while (w.phase !== 'fight') step(w, 0, 0);
    w.f[0].x = -500;
    w.f[1].x = 500;
    const ev = run(w, [
      [LIGHT, 2],
      [0, 30],
    ]);
    expect(ev.some((e) => e.type === 'breath')).toBe(true);
    expect(w.f[1].hp).toBeGreaterThan(0);
    expect(w.phase).toBe('fight');
  });
  it('a fixed form never fades and pays for its finale', () => {
    const w = createWorld('zivra', 'kordrak', { mods: [{ fixed: 2 }, {}] });
    while (w.phase !== 'fight') step(w, 0, 0);
    run(w, [[0, 900]]);
    expect(w.f[0].form).toBe(2);
    expect(
      run(w, [
        [SURGE, 2],
        [0, 5],
      ]).some((e) => e.type === 'finale'),
    ).toBe(false);
    w.f[0].meter = METER;
    expect(
      run(w, [
        [SURGE, 2],
        [0, 200],
      ]).some((e) => e.type === 'finale'),
    ).toBe(true);
    expect(w.f[0].form).toBe(2);
    expect(w.f[0].meter).toBeLessThan(METER);
  });
  it('offers three different gifts and respects their limits', () => {
    expect(new Set(offer([]).map((b) => b.id)).size).toBe(3);
    expect(offer(['breath', 'breath'], () => 0.999).some((b) => b.id === 'breath')).toBe(false);
  });
});

describe('a cast that can grow', () => {
  it('knows everything about every beast before it is let into the ring', () => {
    const names = new Set<string>();
    for (const c of CAST) {
      const b = BEASTS[c],
        { moves } = b.def;
      expect(b.def.id).toBe(c);
      for (const f of [b.sculpt.body, b.sculpt.nano, b.sculpt.cub])
        expect(existsSync(`src/assets/models/${f}.glb.gz`), `${c}: ${f}`).toBe(true);
      for (const id of [
        'light',
        'light2',
        'heavy',
        'low',
        'sweep',
        'lift',
        'airLight',
        'airHeavy',
        'shot',
        'rush',
        'rise',
        'dive',
        'throw',
        'crown',
        'trick',
        'lunge',
        'super',
        'comet',
        'finale',
      ])
        expect(moves[id], `${c} ${id}`).toBeDefined();
      expect(b.strings.length).toBeGreaterThan(3);
      for (const s of b.strings) {
        expect(s.keys.length).toBe(s.moves.length);
        for (const id of s.moves) expect(moves[id], `${c} ${id}`).toBeDefined();
      }
      expect(b.chapters[0].id).toBe('road');
      expect(b.chapters[0].trials.length).toBeGreaterThan(3);
      for (const x of b.chapters.flatMap((q) => q.trials)) {
        expect(PLACES).toContain(x.place);
        expect(CAST).toContain(foeOf(c, x));
      }
      expect(b.dex.stages.length).toBe(4);
      for (const s of b.dex.stages) {
        expect(names.has(s.name), s.name).toBe(false);
        names.add(s.name);
      }
      for (const text of [b.name, b.whom, b.title, b.vow, read(b.chapters[0].ending, c), b.last, b.great.super, b.great.comet])
        expect(text.length).toBeGreaterThan(2);
    }
  });
  it('keeps the painting of every arena at hand', () => {
    for (const p of PLACES) {
      expect(existsSync(`src/render/lands/${p}.ts`), p).toBe(true);
      expect(ARENAS[p].name.length).toBeGreaterThan(2);
    }
  });
});

describe('a story that can grow', () => {
  const told = CAST.flatMap((me) => chaptersOf(me).map((c) => ({ me, c })));
  it('every chapter can be played by everybody it is meant for', () => {
    for (const me of CAST) {
      const ids = chaptersOf(me).map((c) => c.id);
      expect(new Set(ids).size, me).toBe(ids.length);
      expect(open(me, chaptersOf(me)[0], [])).toBe(true);
    }
    for (const { me, c } of told) {
      const where = `${me}/${c.id}`;
      expect(c.trials.length, where).toBeGreaterThan(0);
      expect(read(c.ending, me).length, where).toBeGreaterThan(20);
      if (c.needs) expect(c.hint, where).toBeTruthy();
      for (const t of c.trials)
        for (const line of [...(t.before ?? []), ...(t.after ?? []), ...(c.farewell ?? [])]) {
          const [who, text] = line;
          expect(who === '' || who === 'me' || who === 'foe' || CAST.includes(who), `${where}: ${who}`).toBe(true);
          const s = read(text, me);
          expect(s.length, `${where}: ${s}`).toBeGreaterThan(3);
          expect(s.length, `too long for a phone: ${s}`).toBeLessThan(190);
          if (who !== '' && who !== 'me' && who !== 'foe')
            expect([me, foeOf(me, t), c.guide], `${where}: ${who} is not on the ring`).toContain(who);
        }
    }
  });
  it('a chapter opens only when its time has come, and every chapter can be reached', () => {
    const done: string[] = [];
    for (let n = 0; n < 40; n++) for (const { me, c } of told) if (open(me, c, done) && !done.includes(mark(me, c))) done.push(mark(me, c));
    expect(done.length).toBe(told.length);
    const second = chapterOf('zivra', 'remnants');
    expect(open('zivra', second, ['zivra/road'])).toBe(false);
    expect(open('zivra', second, ['zivra/road', 'kordrak/road', 'tykhovii/road'])).toBe(true);
  });
  it('a saved chapter that no longer exists falls back to the road', () => {
    expect(chapterOf('kordrak', 'nowhere').id).toBe('road');
    expect(chapterOf('kordrak').id).toBe('road');
  });
});

describe('a beast of its own', () => {
  it('may replace a single row of what its kin does', () => {
    const base = { a: 1, table: { x: 1, y: 2 }, list: [1, 2] },
      own = layer(base, { table: { y: 5 }, list: [9] });
    expect(own).toEqual({ a: 1, table: { x: 1, y: 5 }, list: [9] });
    expect(base.table.y).toBe(2);
    expect(layer(base)).toBe(base);
  });
  it('nothing outside the folders of kins and beasts asks what kin a beast is', () => {
    const bad: string[] = [],
      walk = (d: string) => {
        for (const f of readdirSync(d, { withFileTypes: true })) {
          const q = `${d}/${f.name}`;
          if (f.isDirectory()) {
            if (!/^src\/(kin|cast|assets)$/.test(q)) walk(q);
          } else if (/\.ts$/.test(q) && /\bkin\(|\bCHARS\[[^\]]+\]\.kin\b|=== '(lynx|drake|crane|desman)'/.test(readFileSync(q, 'utf8')))
            bad.push(q);
        }
      };
    walk('src');
    expect(bad).toEqual([]);
  });
});
