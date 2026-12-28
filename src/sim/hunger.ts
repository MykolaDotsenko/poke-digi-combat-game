import type { Fighter, Move, World } from './types';
import { FORM_POWER } from './constants';
import { charge, def, maxHp, moveOf } from './fighter';
import { start } from './control';
import { set } from './state';
import { chance, tell } from './giant';
import {
  AWAY,
  BLANK,
  CHOKE,
  GLOOM,
  GOB,
  HOVER,
  HUSH,
  LETTERS,
  NIGHT,
  OUT,
  PATIENCE,
  POUND,
  REST,
  SCALES,
  SHADOW,
  SILENT,
  SORE,
  TURNS,
  UP,
  bared,
  berth,
  coil,
  gulping,
  reach,
  temper,
  type Wyrm,
} from './wyrm';

/** The mind of the three-headed one: whose turn it is, what they do, and what a blow does to them. What he is stands in wyrm.ts. */

/** When the shadow of a falling head stops following somebody: sooner over those whose leap is short, so that they too can get out of it. */
export const settles = (p: Fighter) => 42 - Math.max(0, Math.min(11, Math.trunc((140 - def(p).dash) / 2)));
/** One tick of a neck, instead of everything that happens to a body with feet. */
export const drift = (f: Fighter) => {
  const m = moveOf(f);
  coil(f, m ? m.startup + m.active + m.recovery : 1);
};

export function hunt(w: World, b: Wyrm, live: boolean) {
  const f = w.f[1],
    p = w.f[0];
  f.meter = 0;
  f.guard = 100;
  if (!live) {
    if (f.state === 'idle' || f.state === 'taunt') reach(f, berth(b.side * AWAY), HOVER + 250, 12);
    if (w.phase === 'ko') b.mute = b.dark = 0;
    return;
  }
  if (f.state === 'taunt') set(f, 'idle');
  if (b.mute && --b.mute === 0) tell(w, 'song', p.x, 1500);
  if (b.dark) {
    // strength runs out of whoever fights in the dark
    if (w.tick % 2) p.meter = Math.max(0, p.meter - 1);
    if (--b.dark === 0) tell(w, 'dawn', 0, 3000);
  }
  if (b.stage === 2) return last(w, b, f);
  if (f.state === 'attack') return act(w, b, f);
  if (f.state !== 'idle') return;
  f.facing = p.x >= f.x ? 1 : -1;
  // the head sways while it thinks
  reach(f, berth(p.x + b.side * AWAY), HOVER + (Math.abs((w.tick % 80) - 40) - 20) * 9, 14);
  if (b.wait-- > 0) return;
  decide(w, b, f);
}

/** There is nothing left that he could bite. Somebody touches him, or nobody does, and he finds two letters he does not need. */
function last(w: World, b: Wyrm, f: Fighter) {
  f.combo = f.comboDamage = 0;
  if (f.state !== 'attack') {
    if (++b.nap > PATIENCE) start(w, 1, 'unname', '');
    return;
  }
  const m = moveOf(f)!;
  if (f.t === 60) tell(w, 'unname', f.x, 1500);
  if (f.t === m.startup) {
    tell(w, 'doze', f.x, 500);
    f.hp = 0;
    set(f, 'ko');
  }
}

/** What each of them has that the others have not. */
const OWN = [['gasp'], ['lick', 'gobs'], ['dusk', 'ray']] as const;
function decide(w: World, b: Wyrm, f: Fighter) {
  const all = maxHp(f);
  // twice, when it has become too much, he tries to go home
  if (b.stage === 1 && b.dives < 2 && f.hp * 3 < all * (2 - b.dives)) {
    b.dives++;
    return go(w, b, 'flee');
  }
  if (b.turns <= 0) return go(w, b, 'leave');
  const first = b.turns === TURNS[b.level],
    own = OWN[b.head].filter((id) => !(id === 'gasp' && b.mute) && !(id === 'dusk' && b.dark));
  // the first thing one learns about a head is what it is hungry for
  if (first && own.length && b.stage === 0) return go(w, b, own[chance(b) % own.length]);
  const list: (readonly [string, number])[] = [['lunge', 4], ['slam', 4], ['sweep', 3], ...own.map((id) => [id, 3] as const)];
  if (b.stage === 1) list.push(['twin', 4], ['triple', 4], ['tide', 3]);
  const can = list.filter(([id]) => id !== b.last);
  let n = chance(b) % can.reduce((s, [, k]) => s + k, 0);
  go(w, b, can.find(([, k]) => (n -= k) < 0)![0]);
}
function go(w: World, b: Wyrm, id: string) {
  b.last = id;
  b.turns--;
  b.wait = Math.max(10, REST[b.level] - 6 * b.might);
  b.sore = 0;
  start(w, 1, id, '');
}
/** Out of sight, and the next one looks in from the other side. */
function relieve(w: World, b: Wyrm, f: Fighter) {
  const free = ([1, 2, 0] as const).map((n) => ((b.head + n) % 3) as 0 | 1 | 2).filter((n) => b.stage === 1 || !b.heads[n].held);
  b.head = free[0];
  f.form = b.head;
  b.side = w.f[0].x > 0 ? -1 : 1;
  b.turns = TURNS[b.level];
  b.last = '';
  f.x = b.side * OUT;
  f.y = UP;
  f.combo = f.comboDamage = 0;
  f.facing = -b.side as 1 | -1;
  start(w, 1, 'come', '');
  tell(w, 'come', f.x, f.y, b.head);
}

/** A place on the floor grows dark or wet, and a moment later something lands there. */
function mark(w: World, move: 'pound' | 'gobs', x: number, wait: number) {
  const f = w.f[1],
    m = def(f).moves[move];
  w.shots.push({
    owner: 1,
    x: Math.trunc(x),
    y: 240,
    vx: 0,
    vy: 0,
    r: move === 'pound' ? POUND : GOB,
    life: wait + 6,
    damage: m.damage,
    element: def(f).element,
    move,
    hits: 1,
    wait,
  });
  tell(w, 'shade', Math.trunc(x), 0, wait);
}
const wave = (w: World, move: string, x: number, vx: number, r: number) =>
  w.shots.push({
    owner: 1,
    x,
    y: r - 20,
    vx,
    vy: 0,
    r,
    life: 150,
    damage: def(w.f[1]).moves[move].damage,
    element: def(w.f[1]).element,
    move,
    hits: 1,
    wait: 0,
  });

function act(w: World, b: Wyrm, f: Fighter) {
  const m = moveOf(f)!,
    { t } = f,
    p = w.f[0],
    s = b.side,
    end = m.startup + m.active;
  switch (f.move) {
    case 'come':
      reach(f, berth(p.x + s * AWAY), HOVER, 10);
      break;
    case 'leave':
      reach(f, s * OUT, UP, 9, 320);
      if (t === m.startup) relieve(w, b, f);
      break;
    // Draws back, opens, and is there. What misses hangs in the air for a while.
    case 'twin':
    case 'lunge':
      if (t < 27) {
        f.facing = p.x >= f.x ? 1 : -1;
        reach(f, berth(p.x - f.facing * 3500), 1500, 8);
      }
      if (t === 27) b.mark = p.x;
      if (f.move === 'twin' && t === 6) {
        mark(w, 'pound', p.x + (p.x > 0 ? -1 : 1) * 1700, SHADOW + 6);
        if (b.level) mark(w, 'pound', p.x, SHADOW + 26);
      }
      if (t >= m.startup - 3 && t < end) reach(f, b.mark - f.facing * 500, 130, 3, 640);
      else if (t >= end) reach(f, f.x, 60, 6);
      break;
    // Hangs over the player, and the shadow stops a moment before the teeth do.
    case 'slam':
      if (t < settles(p)) reach(f, p.x, 3300, 6, 330);
      if (t === settles(p)) {
        b.mark = p.x;
        tell(w, 'shade', p.x, 0, m.startup - t);
      }
      if (t > settles(p) && t < m.startup - 5) reach(f, b.mark, 3650, 4);
      if (t >= m.startup - 5) reach(f, b.mark, 0, 2, 1200);
      if (t === m.startup) tell(w, 'land', f.x);
      if (t === end && !f.touched) {
        start(w, 1, 'stuck', '');
        tell(w, 'crash', f.x, 300);
      }
      break;
    // The whole neck lies down and comes along the floor.
    case 'sweep': {
      if (t < m.startup) {
        f.facing = -s as 1 | -1;
        reach(f, s * (OUT - 700), 40, 8, 330);
        break;
      }
      f.y = 0;
      if (t < end) f.x = s * (OUT - 700) - s * Math.trunc(((t - m.startup + 1) * 2 * (OUT - 700)) / m.active);
      if (t === end - 1) {
        b.side = -s as 1 | -1;
        f.facing = s;
      }
      break;
    }
    // Everything that sounds goes into him, and so does whoever stands on the way.
    case 'gasp': {
      if (t < m.startup) {
        reach(f, s * 3300, 420, 10);
        f.facing = -s as 1 | -1;
        const way = f.x - p.x;
        if (t > 14 && p.y === 0 && Math.abs(way) > 1500) p.x += Math.sign(way) * 21;
      }
      if (t === m.startup) {
        b.mute = SILENT;
        tell(w, 'mute', f.x, 1000);
      }
      const n = t - m.startup;
      if (n >= 0 && n % 27 === 0 && n / 27 < 1 + b.level + b.stage) wave(w, 'gasp', f.x, f.facing * 98, 270);
      break;
    }
    case 'lick':
      if (t < m.startup) {
        f.facing = p.x >= f.x ? 1 : -1;
        reach(f, berth(p.x + s * 2900), 800, 8);
      }
      break;
    case 'gobs':
      if (t < m.startup) reach(f, berth(p.x + s * 3300), 2100, 10);
      if (t === 24) [0, 1500, -1500, 3000, -3000].slice(0, 3 + b.level).forEach((x, i) => mark(w, 'gobs', p.x + x, 44 + i * 5));
      break;
    // Up to the light with an open mouth, and it goes out.
    case 'dusk':
      if (t < m.startup) reach(f, berth(p.x + s * 2300), 2050, 12);
      if (t === m.startup) {
        b.dark = NIGHT;
        tell(w, 'dusk', f.x, f.y + 900);
      }
      break;
    case 'ray':
      if (t < 34) {
        f.facing = -s as 1 | -1;
        reach(f, s * 4300, 1100, 8, 330);
      } else reach(f, f.x, 1100, 4);
      break;
    // One, two, and the third of them is this one.
    case 'triple':
      reach(f, berth(p.x + s * 3300), 2600, 10);
      if (t === 6 || t === 40) mark(w, 'pound', p.x, SHADOW);
      if (t === m.startup) start(w, 1, 'slam', '');
      break;
    case 'tide':
      reach(f, s * OUT, 0, 9, 330);
      if (t === m.startup) wave(w, 'tide', s * (OUT - 300), -s * 84, 330);
      if (t === m.startup + 46 && b.level) wave(w, 'tide', -s * (OUT - 300), s * 84, 330);
      break;
    // Home. But somebody has him by the tail.
    case 'flee':
      reach(f, s * OUT, t < 40 ? 2600 : 0, 10, 300);
      if (t === 34) tell(w, 'flee', f.x, 800);
      if (t === m.startup) {
        tell(w, 'held', s * 5200, 200, b.dives);
        start(w, 1, 'yank', '');
      }
      break;
    case 'yank':
      if (t < 16) reach(f, Math.max(-3600, Math.min(3600, p.x + s * 1600)), 0, 4, 700);
      if (t === 16) {
        f.facing = p.x >= f.x ? 1 : -1;
        tell(w, 'land', f.x);
      }
      break;
    case 'bound':
      reach(f, s * 4600, t < 24 ? 2400 : 300, 9);
      if (t === 24) tell(w, 'bound', f.x, 1500, b.head);
      if (t === m.startup) {
        if (b.heads.every((h) => h.held)) {
          f.hp = 0;
          set(f, 'ko');
        } else relieve(w, b, f);
      }
      break;
    case 'yield':
      if (t < 60) reach(f, Math.max(-3400, Math.min(3400, p.x + s * 2300)), t < 24 ? 2200 : 0, 8);
      if (t === m.startup) {
        b.stage = 2;
        set(f, 'idle');
        f.form = -1;
        f.facing = p.x >= f.x ? 1 : -1;
      }
      break;
  }
}

/** A blow of the player's. Answers whether it was one. */
export function bruise(w: World, b: Wyrm, m: Move, base: number, x: number, y: number, dir: number, shot: boolean): boolean {
  const [a, f] = w.f,
    great = m.id === 'finale',
    rich = shot || great || !!m.cost || ['rush', 'rise', 'dive', 'crater', 'trick', 'reply'].includes(m.id);
  if (b.stage === 2) {
    if (m.id === 'throw') set(a, 'idle');
    start(w, 1, 'unname', '');
    w.shots = [];
    w.hitstop = Math.max(w.hitstop, 10);
    return false;
  }
  if (m.id === 'throw') {
    // nobody can throw what has no end
    set(a, 'hit');
    a.stun = 16;
    a.vx = -dir * 56;
    w.hitstop = 6;
    tell(w, 'shrug', x, y);
    return false;
  }
  const open = bared(f),
    throat = gulping(f);
  let dmg = Math.trunc(((great ? 300 : base) * a.mods.power) / 100);
  if (a.form > 0) dmg = Math.trunc((dmg * FORM_POWER[a.form as 1 | 2]) / 100);
  dmg = Math.max(
    1,
    Math.trunc((dmg * (open ? SORE : throat ? 70 : rich ? SCALES + 14 : SCALES) * Math.max(40, 100 - 5 * f.combo)) / 10000),
  );
  const left = b.stage === 0 ? b.heads[b.head] : undefined,
    hurt = Math.min(dmg, left ? left.hp : f.hp);
  if (left) left.hp -= hurt;
  f.hp -= hurt;
  f.combo++;
  f.comboDamage += hurt;
  if (a.mods.leech) a.hp = Math.min(maxHp(a), a.hp + Math.trunc((hurt * a.mods.leech) / 100));
  if (!great) charge(a, 14 + Math.trunc(dmg / 2));
  w.hitstop = Math.max(w.hitstop, open || throat ? m.hitstop : (m.hitstop * 2) / 3) | 0;
  w.events.push({
    type: 'hit',
    x,
    y,
    by: 0,
    heavy: !!m.heavy || (shot && m.id !== 'echo'),
    damage: hurt,
    element: def(a).element,
    special: rich,
    dir,
    counter: false,
  });
  if (!open && !throat) tell(w, 'scale', x, y);
  // what he has eaten can be knocked out of him again: letters by a heavy blow, light by anything that shines
  if (open && b.lost && (m.heavy || rich)) {
    b.lost--;
    tell(w, 'letter', x, y, b.lost);
  }
  if (b.dark && rich) b.dark = Math.max(1, b.dark - 150);
  if (left ? left.hp <= 0 : f.hp <= 0) return beaten(w, b, f);
  if (throat && (b.sore += hurt) >= CHOKE) {
    const was = f.move;
    gag(w, b, f, 105);
    tell(w, 'choke', x, y, was === 'gasp' ? HUSH : GLOOM);
  }
  return true;
}
function beaten(w: World, b: Wyrm, f: Fighter) {
  f.combo = f.comboDamage = 0;
  w.shots = [];
  w.hitstop = 20;
  if (b.stage === 1) {
    f.hp = 1;
    b.mute = b.dark = b.lost = 0;
    start(w, 1, 'yield', '');
    tell(w, 'yield', f.x, 900);
    return false;
  }
  const h = b.heads[b.head];
  h.held = true;
  f.hp = Math.max(1, f.hp);
  // what this one has eaten comes back
  if (b.head === HUSH) b.mute = Math.min(b.mute, 1);
  if (b.head === GLOOM) b.dark = Math.min(b.dark, 1);
  if (b.head === BLANK && b.lost) {
    b.lost = 0;
    tell(w, 'letter', f.x, 1200, 0);
  }
  b.might++;
  temper(b, f);
  start(w, 1, 'bound', '');
  return false;
}
/** His own blow came back to him: he hangs there and sees stars. */
export function gag(w: World, b: Wyrm, f: Fighter, ticks: number) {
  if (moveOf(f)?.invuln) return;
  w.shots = w.shots.filter((s) => !s.owner);
  set(f, 'hit');
  f.stun = ticks;
  b.wait = 18;
}
/** One of his has landed: what it was hungry for is gone. */
export function taste(w: World, b: Wyrm, m: Move) {
  const p = w.f[0];
  if ((m.id !== 'lick' && m.id !== 'gobs') || b.lost >= LETTERS) return;
  b.lost++;
  tell(w, b.lost === LETTERS ? 'nameless' : 'nibble', p.x, 1300, b.lost);
}
