import type { Element, Fighter, Move, World } from './types';
import { FORM_POWER, GUARD_MAX } from './constants';
import { charge, def, moveOf, rim, stageOf } from './fighter';
import { start } from './control';
import { set } from './state';

/**
 * The one who lives under the very bottom. He is no fighter: he cannot be thrown, lifted or frightened, and he plays by two
 * rules of his own. He feeds on blows: what strikes his hide fills his belly, and only when he has eaten too much at once, or
 * has run his teeth into the wall, does a blow really hurt. And he is blind: he goes for the place where he last heard you.
 */
export interface Boss {
  level: 0 | 1 | 2;
  /** How full he is, 0..FULL, and ticks since the last mouthful. What is not followed by more is digested into strength. */
  belly: number;
  fed: number;
  gut: number;
  might: number;
  /** Where he last heard the player, and how many ticks ago. */
  heard: number;
  since: number;
  /** ticks until he makes up his mind again; what he did last, and how often in a row */ wait: number;
  last: string;
  row: number;
  /** the player was off the floor a moment ago */ up: boolean;
  seed: number;
}
/** What he does, for the picture and the ear: `k` = how much of it. */
export type Deed =
  'hear' | 'gulp' | 'grow' | 'glut' | 'hiccup' | 'belch' | 'shrug' | 'drain' | 'rap' | 'crash' | 'sink' | 'crack' | 'surface' | 'sleep';

export const FULL = 1000;
/** Per cent of a blow that goes through the hide, and through the soft belly. */
const HIDE = 14,
  SOFT = 125;
/** How much a point of damage feeds: a plain blow, one made of an element. */
const PLAIN = 21,
  RICH = 34;
/** Lightning is a snack, embers lie heavy: how filling each element is, per cent. */
const TASTE: Partial<Record<Element, number>> = { storm: 78, frost: 100, hum: 122, ember: 138 };
/** Ticks he keeps a mouthful before he digests it, how fast that goes, and how much makes him stronger. */
const HOLD = 150,
  DIGEST = 3,
  STRONGER = 800,
  MOST = 3;
/** Silence after which he goes looking for a sound himself. */
const SILENCE = 170;
const PAUSE = [50, 32, 20] as const,
  POWER = [72, 92, 112] as const;
/** How fast he swims through the ground, and how near the middle of the ring he has to come up. */
const SWIM = 118;

export const boss = (level: 0 | 1 | 2, seed: number, heard: number): Boss => ({
  level,
  belly: 0,
  fed: 0,
  gut: 0,
  might: 0,
  heard,
  since: 0,
  wait: 40,
  last: '',
  row: 0,
  up: false,
  seed: (Math.abs(Math.trunc(seed)) % 2147483646) + 1,
});
const chance = (b: Boss) => (b.seed = (b.seed * 16807) % 2147483647);
const tell = (w: World, what: Deed, x: number, y = 0, k = 1) => w.events.push({ type: 'boss', what, x, y, k });

/** His belly is up, his teeth are in the wall, or he reels: now every blow counts. */
export const open = (f: Fighter) => (f.state === 'attack' && (f.move === 'gorge' || f.move === 'stuck')) || f.state === 'hit';
/** Under the floor nobody is in his way, and nobody can touch him. */
export const below = (f: Fighter) =>
  f.state === 'attack' &&
  ((f.move === 'sink' && f.t >= def(f).moves.sink.invuln![0]) || (f.move === 'surface' && f.t < def(f).moves.surface.startup));

/** Steps, leaps, landings and blows are sounds. Whoever stands, crouches or holds a guard makes none. */
function listen(w: World, b: Boss) {
  const p = w.f[0],
    landed = b.up && p.y === 0;
  b.up = p.y > 0;
  b.since++;
  const step = (p.state === 'walk' || p.state === 'back') && p.t % 14 === 6,
    loud =
      landed ||
      p.state === 'launched' ||
      (p.t <= 1 && ['prejump', 'dash', 'backdash', 'attack', 'taunt', 'surging', 'hit', 'blockstun', 'down'].includes(p.state));
  if (!step && !loud) return;
  b.heard = p.x;
  if (b.since > 8 || landed) tell(w, 'hear', p.x, p.y, loud ? 1 : 0.5);
  b.since = 0;
}
/** A few mouthfuls with pauses between them only make him stronger. */
function digest(w: World, b: Boss, f: Fighter) {
  b.fed++;
  if (b.fed > 55 && f.combo) f.combo = f.comboDamage = 0;
  if (open(f) || b.fed < HOLD || !b.belly) return;
  const n = Math.min(DIGEST, b.belly);
  b.belly -= n;
  b.gut += n;
  if (b.gut >= STRONGER) grow(w, b, f);
}
function grow(w: World, b: Boss, f: Fighter) {
  b.gut = 0;
  if (b.might >= MOST) return;
  b.might++;
  strength(b, f);
  tell(w, 'grow', f.x, 900, b.might);
}
const strength = (b: Boss, f: Fighter) => (f.mods.power = POWER[b.level] + 10 * b.might);

/** One tick of his mind; it stands where a player's buttons would be. */
export function mind(w: World, live: boolean) {
  const b = w.boss!,
    f = w.f[1];
  f.guard = GUARD_MAX;
  f.meter = 0;
  if (!live) {
    if (f.state === 'walk') set(f, 'idle');
    if (f.state === 'idle') f.vx = 0;
    return;
  }
  if (f.state === 'taunt') set(f, 'idle');
  listen(w, b);
  digest(w, b, f);
  if (f.state === 'attack') return act(w, b, f);
  if (f.state !== 'idle' && f.state !== 'walk') return;
  const dx = b.heard - f.x;
  if (f.state === 'walk') {
    // He trots towards the sound until his nose is there.
    if (Math.sign(dx) !== f.facing || Math.abs(dx) < 2350 || f.t > 80) {
      set(f, 'idle');
      f.vx = 0;
      b.wait = Math.min(b.wait, 6);
    } else f.vx = f.facing * def(f).walk;
    return;
  }
  f.vx = 0;
  if (b.wait-- > 0) return;
  decide(w, b, f, dx);
}

function decide(w: World, b: Boss, f: Fighter, dx: number) {
  const dist = Math.abs(dx),
    behind = dx * f.facing < 0,
    room = rim(w) - f.x * Math.sign(dx || f.facing);
  if (behind && dist > 500) return go(w, b, dist < 2700 && chance(b) % 3 ? 'kick' : 'turn');
  // Nothing to be heard: three knocks, and the echo tells him where you are.
  if (b.since > SILENCE) return go(w, b, 'knock');
  // Lighter after a belch, and angry: he comes back teeth first.
  if (b.last === 'gorge' && room > 2600) return go(w, b, 'rush');
  const list: (readonly [string, number])[] =
    dist < 2750
      ? [
          ['bite', 5],
          ['swipe', 4],
          ['wave', 2],
          ['sink', 3],
          ['rush', room > 3600 ? 2 : 0],
        ]
      : dist < 4300
        ? [
            ['wave', 4],
            ['sink', 3],
            ['rush', room > 2600 ? 3 : 0],
            ['walk', 3],
          ]
        : [
            ['rush', 5],
            ['sink', 4],
            ['wave', 3],
            ['walk', 1],
          ];
  // Never the same thing three times running.
  const can = list.filter(([id, n]) => n && !(id === b.last && b.row > 1));
  let n = chance(b) % can.reduce((s, [, k]) => s + k, 0);
  const [id] = can.find(([, k]) => (n -= k) < 0)!;
  if (id === 'walk') {
    set(f, 'walk');
    b.row = 0;
    b.last = id;
    return;
  }
  go(w, b, id);
}
function go(w: World, b: Boss, id: string) {
  b.row = id === b.last ? b.row + 1 : 1;
  b.last = id;
  b.wait = PAUSE[b.level] - 6 * b.might;
  start(w, 1, id, '');
}

/** What his longer moves do on the way. */
function act(w: World, b: Boss, f: Fighter) {
  const m = moveOf(f)!,
    { t } = f,
    p = w.f[0];
  switch (f.move) {
    case 'turn':
      if (t === m.startup) f.facing = f.facing > 0 ? -1 : 1;
      break;
    case 'knock':
      if (t === 20 || t === 38 || t === m.startup) tell(w, 'rap', f.x + f.facing * 900, 0, t === m.startup ? 1 : 0.6);
      if (t === m.startup) {
        for (const d of [-1, 1])
          w.shots.push({
            owner: 1,
            x: f.x + d * 900,
            y: 240,
            vx: d * 88,
            vy: 0,
            r: 260,
            life: 100,
            damage: m.damage,
            element: def(f).element,
            move: 'knock',
            hits: 1,
            wait: 0,
          });
        b.heard = p.x;
        b.since = 0;
      }
      break;
    case 'rush': {
      if (stageOf(m, t) !== 1) break;
      if (f.touched) f.t = m.startup + m.active;
      else if (f.x * f.facing >= rim(w) - WALL) {
        f.vx = 0;
        start(w, 1, 'stuck', '');
        tell(w, 'crash', f.x + f.facing * 1500, 500);
      }
      break;
    }
    case 'sink': {
      if (t === m.invuln![0]) tell(w, 'sink', f.x);
      if (t < m.startup) break;
      const far = b.heard - f.x,
        edge = rim(w) - WALL;
      f.x = Math.max(-edge, Math.min(edge, f.x + Math.max(-SWIM, Math.min(SWIM, far))));
      if ((t > m.startup + 16 && Math.abs(b.heard - f.x) < SWIM * 6) || t >= m.startup + m.active - 1) {
        f.facing = (p.x >= f.x ? 1 : -1) as 1 | -1;
        start(w, 1, 'surface', '');
        tell(w, 'crack', f.x);
      }
      break;
    }
    case 'surface':
      if (t === m.startup) tell(w, 'surface', f.x);
      break;
    case 'gorge':
      if (t % 48 === 30 && t < m.startup) tell(w, 'hiccup', f.x, 900);
      if (t === m.startup) {
        b.belly = b.gut = b.might = 0;
        strength(b, f);
        start(w, 1, 'belch', '');
      }
      break;
    case 'belch':
      if (t === m.startup) tell(w, 'belch', f.x, 900);
      break;
  }
}
/** His teeth reach this far ahead of the middle of his body. */
export const WALL = 700;

/** He is brought out of what he is doing: his bite was turned aside, or came back to him. */
export function jar(w: World, ticks: number) {
  const f = w.f[1];
  if (below(f)) return;
  set(f, 'hit');
  f.stun = ticks;
  f.vx = 0;
  f.armor = 0;
  w.boss!.wait = 16;
}

/** A blow that lands on him. Answers whether it was one, or only a try to lift him. */
export function feed(w: World, m: Move, base: number, x: number, y: number, dir: number, shot: boolean): boolean {
  const b = w.boss!,
    [a, f] = w.f,
    last = m.id === 'finale',
    el = def(a).element;
  b.heard = shot ? b.heard : a.x;
  if (!shot) b.since = 0;
  if (m.id === 'throw') {
    set(a, 'hit');
    a.stun = 16;
    a.vx = -dir * 56;
    w.hitstop = 6;
    tell(w, 'shrug', x, y);
    return false;
  }
  const soft = open(f),
    rich = shot || last || !!m.cost || ['rush', 'rise', 'dive', 'crater', 'trick', 'reply'].includes(m.id);
  let dmg = Math.trunc(((last ? 300 : base) * a.mods.power) / 100);
  if (a.form > 0) dmg = Math.trunc((dmg * FORM_POWER[a.form as 1 | 2]) / 100);
  if (soft) dmg = Math.trunc((dmg * SOFT * Math.max(45, 100 - 5 * f.combo)) / 10000);
  // What is made of an element goes down whole; a claw at least leaves a scratch.
  const hurt = soft ? dmg : rich ? 0 : Math.max(1, Math.trunc((dmg * HIDE) / 100)),
    // a hail of small bites goes down half chewed
    meal = Math.trunc((dmg * (rich ? RICH : PLAIN) * (b.fed < 12 ? 6 : 10) * (TASTE[el] ?? 100)) / 10000);
  f.hp = Math.max(0, f.hp - hurt);
  f.combo++;
  f.comboDamage += hurt;
  if (a.mods.leech) a.hp = Math.min(Math.trunc((def(a).hp * a.mods.hp) / 100), a.hp + Math.trunc((hurt * a.mods.leech) / 100));
  if (!last) charge(a, 16 + Math.trunc(dmg / 3));
  b.fed = 0;
  w.hitstop = Math.max(w.hitstop, soft ? m.hitstop : (m.hitstop * 2) / 3) | 0;
  w.events.push({
    type: 'hit',
    x,
    y,
    by: 0,
    heavy: !!m.heavy || (shot && m.id !== 'echo'),
    damage: hurt,
    element: el,
    special: rich,
    dir,
    counter: false,
  });
  if (f.hp === 0) {
    set(f, 'ko');
    f.vx = f.vy = f.y = 0;
    tell(w, 'sleep', f.x, 600);
    return true;
  }
  if (f.move === 'gorge' && f.state === 'attack') return true;
  if (!soft) tell(w, 'gulp', x, y, rich ? 1 : 0.4);
  b.belly = Math.min(FULL, b.belly + (soft ? meal >> 1 : meal));
  if (b.belly >= FULL && !below(f)) {
    b.last = 'gorge';
    b.wait = 26;
    start(w, 1, 'gorge', '');
    w.shots = w.shots.filter((s) => s.owner === 0);
    w.hitstop = Math.max(w.hitstop, 16);
    tell(w, 'glut', f.x, 900);
  }
  return true;
}
/** His bite drinks the light out of whoever it closes on, even through a guard. */
export function drink(w: World, m: Move) {
  const e = w.events[w.events.length - 1];
  if (m.id !== 'bite' || (e?.type !== 'hit' && e?.type !== 'block')) return;
  const p = w.f[0],
    n = Math.min(p.meter, e.type === 'hit' ? 320 : 110);
  p.meter -= n;
  w.boss!.gut += e.type === 'hit' ? 420 : 140;
  if (w.boss!.gut >= STRONGER) grow(w, w.boss!, w.f[1]);
  tell(w, 'drain', p.x, 1000, n / 320);
}
