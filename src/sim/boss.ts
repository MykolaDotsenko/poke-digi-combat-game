import type { Fighter, Move, World } from './types';
import { FORM_POWER, GUARD_MAX } from './constants';
import { charge, def, maxHp, moveOf, rim, stageOf } from './fighter';
import { start } from './control';
import { set } from './state';
import {
  BURST_AT,
  CORDS,
  DIGEST,
  DRAUGHT,
  DROP,
  FULL,
  HEAL,
  HIDE,
  HOLD,
  PATIENCE,
  PAUSE,
  PLAIN,
  RICH,
  SILENCE,
  SIPS,
  SOFT,
  STEP,
  STRONGER,
  TASTE,
  THIRST,
  WARN,
  below,
  chance,
  falling,
  grow,
  jar,
  lay,
  open,
  strength,
  tear,
  tell,
  WALL,
  type Mole,
} from './giant';
import { bruise, gag, hunt, taste } from './hunger';
import type { Wyrm } from './wyrm';

/** His mind: what he hears, what he decides, how he eats. What he is and what the others need to know of him is in giant.ts. */
/** How fast he swims through the ground, and how near the middle of the ring he has to come up. */
const SWIM = 118;

/** Steps, leaps, landings and blows are sounds. Whoever stands, crouches or holds a guard makes none. */
function listen(w: World, b: Mole) {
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
function digest(w: World, b: Mole, f: Fighter) {
  b.fed++;
  if (b.fed > 55 && f.combo) f.combo = f.comboDamage = 0;
  if (open(f) || b.fed < HOLD || !b.belly) return;
  const n = Math.min(DIGEST, b.belly);
  b.belly -= n;
  b.gut += n;
  if (b.gut >= STRONGER) grow(w, b, f);
}

/** One tick of his mind; it stands where a player's buttons would be. */
export function mind(w: World, live: boolean) {
  if (w.boss!.kind === 'wyrm') return hunt(w, w.boss as Wyrm, live);
  const b = w.boss as Mole,
    f = w.f[1];
  f.guard = GUARD_MAX;
  f.meter = 0;
  if (!live) {
    if (f.state === 'walk') set(f, 'idle');
    if (f.state === 'idle') f.vx = 0;
    return;
  }
  if (f.state === 'taunt') set(f, 'idle');
  if (b.stage === 3) return little(w, b, f);
  listen(w, b);
  falling(w, f);
  if (b.thirst) b.thirst--;
  if (b.stage === 1 && !b.cords && b.bare) b.bare--;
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

/** There was somebody in there. It taps, comes closer, and cannot hurt anybody. */
function little(w: World, b: Mole, f: Fighter) {
  const p = w.f[0],
    dx = p.x - f.x,
    m = moveOf(f);
  f.combo = f.comboDamage = 0;
  if (m) {
    f.vx = 0;
    if (f.move === 'yawn' && f.t === m.startup) {
      tell(w, 'doze', f.x, 300);
      f.hp = 0;
      set(f, 'ko');
      f.vx = 0;
    }
    return;
  }
  b.nap++;
  if (f.state !== 'idle' && f.state !== 'walk') set(f, 'idle');
  f.facing = dx >= 0 ? 1 : -1;
  const near = Math.abs(dx) < 1100;
  if (b.nap % 96 === 30) tell(w, 'tap', f.x + f.facing * 300);
  if (near && b.nap > PATIENCE) return start(w, 1, 'yawn', '');
  const go = !near && b.nap % 96 > 44;
  if (go !== (f.state === 'walk')) set(f, go ? 'walk' : 'idle');
  f.vx = go ? f.facing * def(f).walk : 0;
}

function decide(w: World, b: Mole, f: Fighter, dx: number) {
  const dist = Math.abs(dx),
    behind = dx * f.facing < 0,
    room = rim(w) - f.x * Math.sign(dx || f.facing);
  if (behind && dist > 500) return go(w, b, dist < 2700 && chance(b) % 3 ? 'kick' : 'turn');
  // Too long without the wires: he reaches up for new ones.
  if (b.stage === 1 && !b.cords && !b.bare) return go(w, b, 'plug');
  if (b.stage === 2 && !b.thirst && b.belly < 420) {
    b.thirst = THIRST;
    return go(w, b, 'gnaw');
  }
  // Nothing to be heard: three knocks, and the echo tells him where you are.
  if (b.since > SILENCE && b.last !== 'quake') return go(w, b, b.stage === 2 ? 'quake' : 'knock');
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
  if (b.stage === 1) list.push(['current', b.cords ? 6 : 2], ['lash', b.cords && dist < 3900 ? 4 : 0]);
  if (b.stage === 2) list.push(['quake', 6], ['lash', dist < 3900 ? 2 : 0]);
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
function go(w: World, b: Mole, id: string) {
  b.row = id === b.last ? b.row + 1 : 1;
  b.last = id;
  b.wait = PAUSE[b.level] - 6 * b.might;
  b.pulled = false;
  start(w, 1, id, '');
}

/** What his longer moves do on the way. */
function act(w: World, b: Mole, f: Fighter) {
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
        tear(w, CORDS);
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
    // Every other place in the floor lights up, the first one where you were heard.
    case 'current':
      if (t === 8)
        for (let i = 0; i < 3 + b.level * 2; i++) {
          const x = b.heard + STEP * (i % 2 ? 1 : -1) * ((i + 1) >> 1);
          if (Math.abs(x) < rim(w) + 400) lay(w, 'current', x, WARN + ((i + 1) >> 1) * 10);
        }
      break;
    case 'plug':
      if (t === m.startup) {
        b.cords = CORDS;
        tell(w, 'plug', f.x, 1500);
      }
      break;
    // Three knocks; each one looses a stone over the last sound.
    case 'quake':
      if (t === 20 || t === 38 || t === m.startup) {
        tell(w, 'rap', f.x + f.facing * 900, 0, t === m.startup ? 1 : 0.6);
        lay(w, 'quake', b.heard, DROP);
        if (b.level && t === m.startup) lay(w, 'quake', b.heard + (chance(b) % 2 ? 1 : -1) * (1500 + (chance(b) % 900)), DROP + 12);
      }
      break;
    case 'gnaw':
      if (t < 26 || t >= m.startup) {
        if (t === m.startup) {
          b.belly = 0;
          f.hp = Math.min(maxHp(f), f.hp + HEAL);
          tell(w, 'sated', f.x, 1200);
          grow(w, b, f);
        }
        break;
      }
      b.fed = 0;
      b.belly += DRAUGHT;
      if (t % 16 === 0) tell(w, 'sip', f.x, 1500);
      if (b.belly >= FULL) burst(w, b, f);
      break;
    case 'shed':
      if (t === BURST_AT) {
        b.stage = 3;
        f.form = -1;
        tell(w, 'shed', f.x, 700);
      }
      break;
  }
}

/** Too much at once: down he sits. */
function burst(w: World, b: Mole, f: Fighter) {
  b.belly = FULL;
  b.last = 'gorge';
  b.wait = 26;
  start(w, 1, 'gorge', '');
  w.shots = w.shots.filter((s) => s.owner === 0);
  w.hitstop = Math.max(w.hitstop, 16);
  tell(w, 'glut', f.x, 900);
}

/** A blow that lands on him. Answers whether it was one, or only a try to lift him. */
export function feed(w: World, m: Move, base: number, x: number, y: number, dir: number, shot: boolean): boolean {
  if (w.boss!.kind === 'wyrm') return bruise(w, w.boss as Wyrm, m, base, x, y, dir, shot);
  const b = w.boss as Mole,
    [a, f] = w.f,
    last = m.id === 'finale',
    el = def(a).element;
  b.heard = shot ? b.heard : a.x;
  if (!shot) b.since = 0;
  if (b.stage === 3) {
    // The last blow is the last mouthful.
    if (m.id === 'throw') set(a, 'idle');
    f.vx = 0;
    start(w, 1, 'yawn', '');
    w.hitstop = Math.max(w.hitstop, 10);
    w.shots = [];
    tell(w, 'fed', f.x, 350);
    return false;
  }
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
    meal = Math.trunc((dmg * (rich ? RICH : PLAIN) * (b.fed < 12 ? 6 : 10) * (TASTE[el] ?? 100) * (100 - SIPS * b.cords)) / 1000000);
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
  if (f.hp === 0 && b.stage === 2) {
    // The light he has gnawed out of the Core goes home, and leaves somebody behind.
    f.hp = 1;
    f.armor = 0;
    f.combo = f.comboDamage = 0;
    w.shots = [];
    w.hitstop = 24;
    b.belly = 0;
    start(w, 1, 'shed', '');
    return false;
  }
  if (f.hp === 0) {
    set(f, 'ko');
    f.vx = f.vy = f.y = 0;
    tell(w, 'sleep', f.x, 600);
    return true;
  }
  if (f.move === 'gorge' && f.state === 'attack') return true;
  if (!soft) tell(w, 'gulp', x, y, rich ? 1 : 0.4);
  if (f.state === 'attack' && f.move === 'current' && !b.pulled && (m.heavy || m.cost || rich)) {
    b.pulled = true;
    if (tear(w, 1)) {
      jar(w, 100);
      return true;
    }
  }
  b.belly = Math.min(FULL, b.belly + (soft ? meal >> 1 : meal));
  if (b.belly >= FULL && !below(f)) {
    burst(w, b, f);
  }
  return true;
}
/** A blow of his was turned aside, or came back to him. */
export const rebuff = (w: World, ticks: number) => (w.boss!.kind === 'wyrm' ? gag(w, w.boss as Wyrm, w.f[1], ticks) : jar(w, ticks));
/** His bite drinks the light out of whoever it closes on, even through a guard. */
export function drink(w: World, m: Move) {
  const e = w.events[w.events.length - 1];
  if (w.boss!.kind === 'wyrm' || m.id !== 'bite' || (e?.type !== 'hit' && e?.type !== 'block')) return;
  const p = w.f[0],
    n = Math.min(p.meter, e.type === 'hit' ? 320 : 110);
  p.meter -= n;
  const b = w.boss as Mole;
  b.gut += e.type === 'hit' ? 420 : 140;
  if (b.gut >= STRONGER) grow(w, b, w.f[1]);
  tell(w, 'drain', p.x, 1000, n / 320);
}
/** One of his has landed on somebody without a guard. */
export const tasted = (w: World, m: Move) => w.boss!.kind === 'wyrm' && taste(w, w.boss as Wyrm, m);
