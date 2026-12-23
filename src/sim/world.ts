import { rulesOf } from './rules';
import { set } from './state';
import { CHARS } from './chars';
import { SCORE, place } from './finale';
import { GRAB, carry } from './grip';
import { KNOTS, depth } from './strings';
import { DANGER, brew, calm, glide, hazard, inStrip, type Ground } from './hazard';
import {
  DASH,
  D,
  GUARD,
  HEAVY,
  L,
  LIGHT,
  R,
  SPECIAL,
  SURGE,
  U,
  type CharDef,
  type CharId,
  type Fighter,
  type Mods,
  type Move,
  type Shot,
  type State,
  type World,
} from './types';

export const STAGE = 5600,
  METER = 1000,
  SURGE_TICKS = 600,
  ROUND_TICKS = 60 * 60,
  WINS = 2;
/** A guard raised this many ticks before contact turns the blow back. */
export const PARRY = 8,
  GUARD_MAX = 100,
  BURST = 600;
/** A super strike costs half the meter, and the world holds its breath for this long. */
export const SUPER = 500,
  HUSH = 30;
/** Hoarfrost lasts this long after the last touch; a bound body stands still for so many ticks. */
export const RIME = 420,
  BOUND = 46;
/** Damage in per cent for each form. */
export const FORM_POWER = [100, 115, 130] as const;
/** Fighters stand at arm's length, so a blow has room to straighten. */
const SPACE = 700;
const MAX_GAP = 7600,
  BUFFER = 12,
  AIM = L | R | D | GUARD,
  FREEZE = 46,
  EVOLVE = 48;
/** Length of the ascension to the divine stage, and the moment in it when the new body breaks out. Nobody can act or be hurt meanwhile. */
export const ASCEND = 114,
  BREAK = 62;
/** How far the ascension has come: 0 = none is under way. */
export const rite = (w: World) => {
  const f = w.f[w.freezeBy];
  return w.freeze > 0 && f.state === 'surging' && f.form === 2 ? Math.max(1, ASCEND - w.freeze + 1) : 0;
};
export const ENTRANCE = 146;
const PRESS = LIGHT | HEAVY | SPECIAL | SURGE | DASH;
/** Tapping the light button alone walks through a whole string. */
const CHAIN: Record<string, string> = {
  light: 'light2',
  light2: 'heavy',
  heavy: 'rush',
  low: 'sweep',
  airLight: 'airHeavy',
  airHeavy: 'dive',
};
const FREE = new Set<State>(['idle', 'walk', 'back', 'crouch', 'guard']);

export const def = (f: Fighter): CharDef => CHARS[f.char];
export const moveOf = (f: Fighter): Move | undefined => (f.state === 'attack' ? def(f).moves[f.move] : undefined);
/** 0 startup, 1 active, 2 recovery */
export const stageOf = (m: Move, t: number): 0 | 1 | 2 => (t < m.startup ? 0 : t < m.startup + m.active ? 1 : 2);

export const PLAIN: Readonly<Mods> = {
  hp: 100,
  power: 100,
  speed: 100,
  charge: 100,
  form: 100,
  leech: 0,
  riposte: 0,
  guard: 100,
  breath: 0,
  fixed: 0,
};
export const maxHp = (f: Pick<Fighter, 'char' | 'mods'>) => Math.trunc((CHARS[f.char].hp * f.mods.hp) / 100);
const charge = (f: Fighter, n: number) => {
  f.meter = Math.min(METER, f.meter + Math.trunc((n * f.mods.charge) / 100));
};

function fighter(char: CharId, side: 0 | 1, mods: Mods, rounds = 0, meter = 0): Fighter {
  return {
    char,
    mods,
    x: side ? 1700 : -1700,
    y: 0,
    vx: 0,
    vy: 0,
    facing: side ? -1 : 1,
    hp: maxHp({ char, mods }),
    meter,
    surge: mods.fixed ? SURGE_TICKS : 0,
    form: mods.fixed,
    state: 'idle',
    t: 0,
    move: '',
    touched: false,
    lastHit: 0,
    armor: 0,
    nth: 0,
    stun: 0,
    crouching: false,
    airActions: 1,
    combo: 0,
    comboDamage: 0,
    prev: 0,
    buf: 0,
    bufT: 0,
    bufDir: 0,
    dir: 0,
    dirT: 0,
    btn: 0,
    path: '',
    queue: [],
    tapDir: 0,
    tapT: 0,
    rounds,
    shotCooldown: 0,
    guard: GUARD_MAX,
    raised: 0,
    parryWait: 0,
    rime: 0,
    rimeT: 0,
    mark: 0,
    bounced: false,
  };
}

export interface Setup {
  mods?: [Partial<Mods>, Partial<Mods>];
  wins?: number;
  hp?: number;
  /** arena with a danger of its own, and the number that decides when it strikes */ ground?: Ground;
  seed?: number;
}
export function createWorld(a: CharId, b: CharId, o: Setup = {}): World {
  const m = (i: 0 | 1): Mods => ({ ...PLAIN, ...o.mods?.[i] }),
    p = fighter(a, 0, m(0)),
    q = fighter(b, 1, m(1));
  if (o.hp) p.hp = Math.min(p.hp, o.hp);
  return {
    tick: 0,
    phase: 'intro',
    phaseT: 0,
    round: 1,
    clock: ROUND_TICKS,
    hitstop: 0,
    freeze: 0,
    freezeBy: 0,
    sceneOn: false,
    sceneMove: 'finale',
    scene: 0,
    sceneBy: 0,
    sceneDir: 1,
    sceneFrom: 0,
    scenePower: 100,
    winner: -1,
    wins: o.wins ?? WINS,
    f: [p, q],
    shots: [],
    events: [],
    ...(o.ground && { hazard: hazard(o.ground, o.seed) }),
  };
}

/** Feet on the clear ice near the edge. */
const slick = (w: World, f: Fighter) => w.hazard?.ground === 'mere' && f.y === 0 && inStrip(w.hazard, f.x, STAGE);
/** Friction: how much of its speed a body keeps, in tenths. On ice almost everything. */
const drag = (w: World, f: Fighter, tenths: number) => Math.trunc((f.vx * (slick(w, f) ? 93 : tenths * 10)) / 100);

function start(w: World, i: 0 | 1, id: string, path?: string) {
  const f = w.f[i],
    m = def(f).moves[id];
  // The first blow of a string may come from any stance; the ones after it are named by the caller.
  if (path === undefined) {
    const key = keyOf(f.buf, id === 'low');
    path = f.bufT && KNOTS[f.char][key]?.move === id ? key : '';
    if (f.state !== 'attack') f.queue = [];
  }
  f.path = path;
  set(f, 'attack');
  f.move = id;
  f.touched = false;
  f.nth = 0;
  f.lastHit = -99;
  f.armor = m.armor ? 1 : 0;
  f.bufT = 0;
  f.btn = f.buf;
  if (f.y === 0 && !slick(w, f)) f.vx = 0;
  if (id === 'finale') {
    if (f.mods.fixed) f.meter = 0;
    else f.surge = m.startup + m.active + m.recovery; // the form burns out together with the finale
    w.freeze = FREEZE;
    w.freezeBy = i;
    w.events.push({ type: 'finale', by: i });
  } else if (m.cost) {
    f.meter -= m.cost;
    w.freeze = HUSH;
    w.freezeBy = i;
    if (f.y > 0) f.vx = 0;
    w.events.push({ type: 'super', by: i, move: id }, { type: 'swing', by: i, heavy: true, move: id });
  } else w.events.push({ type: 'swing', by: i, heavy: !!m.heavy, move: id });
}

const keyOf = (btn: number, down = false) => (btn === LIGHT ? (down ? 'dL' : 'L') : btn === HEAVY ? 'H' : '');
const backOf = (f: Fighter) => (f.facing > 0 ? L : R);
/** Holding away from the opponent guards as well as the guard button does; only the button can parry. */
export const defends = (f: Fighter) =>
  f.state === 'guard' || f.state === 'blockstun' || (FREE.has(f.state) && !!(f.prev & (GUARD | backOf(f))));

/** Remembers a press together with the direction it was meant for, even if the stick let go a moment earlier. */
function remember(f: Fighter, input: number, buttons: number[]) {
  const pressed = input & ~f.prev;
  for (const b of buttons)
    if (pressed & b) {
      const aim = input & AIM || (f.dirT ? f.dir : 0);
      // Dialled ahead: while a blow is still on its way the next buttons wait in line. The great ones never wait.
      if (f.state === 'attack' && f.bufT && b & (LIGHT | HEAVY | SPECIAL) && f.buf & (LIGHT | HEAVY)) {
        if (f.queue.length < 3) f.queue.push(b | aim);
      } else {
        f.buf = b;
        f.bufT = BUFFER;
        f.bufDir = aim;
        if (b & (SURGE | DASH)) f.queue = [];
      }
      break;
    }
  if (input & AIM & ~GUARD) {
    f.dir = input & AIM & ~GUARD;
    f.dirT = 3;
  } else if (f.dirT) f.dirT--;
}

/** Which move the buffered button means in the current stance. */
function wanted(f: Fighter, input: number): string {
  if (!f.bufT) return '';
  // A direction that lands just after the button still counts.
  const aim = f.bufDir | (f.bufT > BUFFER - 4 ? input : 0),
    air = f.y > 0,
    down = !!(aim & D),
    fwd = !!(aim & (f.facing > 0 ? R : L)),
    away = !!(aim & backOf(f));
  switch (f.buf) {
    case LIGHT:
      return air ? 'airLight' : aim & GUARD ? 'throw' : down ? 'low' : 'light';
    case HEAVY:
      return air ? 'airHeavy' : down ? 'sweep' : fwd ? 'lift' : away ? 'crown' : 'heavy';
    case SPECIAL:
      return air ? 'dive' : down ? 'rise' : fwd ? 'rush' : away ? 'trick' : 'shot';
    case SURGE: {
      // In the air or crouching the button always means the super strike; standing it does only while nothing greater is ready.
      const able = f.meter >= SUPER;
      if (air) return able ? 'comet' : '';
      if (down && able) return 'super';
      if (f.surge > 0 && (!f.mods.fixed || f.meter >= METER)) return 'finale';
      return able && (f.meter < METER || f.form === 2) ? 'super' : '';
    }
  }
  return '';
}

function jump(w: World, i: 0 | 1, input: number) {
  const f = w.f[i];
  set(f, 'prejump');
  f.vx = input & R ? def(f).jumpX : input & L ? -def(f).jumpX : 0;
  w.events.push({ type: 'jump', by: i });
}

function control(w: World, i: 0 | 1, input: number) {
  const f = w.f[i],
    foe = w.f[1 - i],
    d = def(f);
  const pressed = input & ~f.prev;
  remember(f, input, [SURGE, SPECIAL, HEAVY, LIGHT, DASH]);
  let tapDash = 0;
  if (pressed & (L | R)) {
    const dir = pressed & R ? 1 : -1;
    if (f.tapDir === dir && f.tapT > 0) tapDash = dir;
    f.tapDir = dir;
    f.tapT = 13;
  }
  if (pressed & GUARD) {
    f.raised = f.parryWait ? PARRY : 0;
    f.parryWait = 26;
  }
  f.prev = input;
  // Breaker: part of the meter buys a way out of any combo.
  if ((f.state === 'hit' || (f.state === 'launched' && f.combo > 1)) && f.bufT && f.buf === SURGE && f.meter >= BURST) {
    f.meter -= BURST;
    f.bufT = 0;
    f.combo = 0;
    f.comboDamage = 0;
    f.bounced = false;
    f.vx = 0;
    if (f.y > 0) {
      f.vy = 40;
      f.airActions = 1;
      set(f, 'air');
    } else set(f, 'idle');
    const away = foe.x >= f.x ? 1 : -1;
    if (Math.abs(foe.x - f.x) < 2400 && foe.state !== 'surging') {
      set(foe, 'hit');
      foe.stun = 22;
      foe.vx = away * 190;
      foe.move = '';
    }
    w.hitstop = Math.max(w.hitstop, 12);
    w.events.push({ type: 'burst', by: i, x: f.x, y: f.y + 1000 });
    return;
  }
  // Any press gets a fallen fighter up sooner.
  if (f.state === 'down' && f.t >= 12 && pressed) {
    f.combo = 0;
    f.comboDamage = 0;
    f.bounced = false;
    f.bufT = 0;
    set(f, 'getup');
    return;
  }
  const boost = f.surge > 0 ? 6 : 5;

  if (FREE.has(f.state)) {
    f.facing = foe.x >= f.x ? 1 : -1;
    const dir = input & R ? 1 : input & L ? -1 : 0;
    if (f.bufT && f.buf === SURGE && f.form < 2 && !f.mods.fixed && f.meter >= METER && !((f.bufDir | input) & D)) {
      // A second full meter while evolved climbs one stage higher.
      f.meter = 0;
      f.form = (f.form + 1) as 1 | 2;
      f.surge = Math.trunc((SURGE_TICKS * f.mods.form) / 100);
      f.bufT = 0;
      f.vx = 0;
      set(f, 'surging');
      w.freeze = f.form === 2 ? ASCEND : EVOLVE;
      w.freezeBy = i;
      w.events.push({ type: 'surge', by: i });
      return;
    }
    let id = wanted(f, input);
    // Forward and light next to a guarding opponent grabs instead of hitting the guard.
    if (
      id === 'light' &&
      f.bufDir & (f.facing > 0 ? R : L) &&
      foe.y === 0 &&
      foe.state !== 'blockstun' &&
      defends(foe) &&
      Math.abs(foe.x - f.x) < d.moves.throw.box[2] + def(foe).width / 2
    )
      id = 'throw';
    if (id === 'shot' && (f.shotCooldown > 0 || w.shots.some((s) => s.owner === i))) {
      /* one shot at a time */
    } else if (id) return start(w, i, id);
    if (tapDash || (f.bufT && f.buf === DASH)) {
      const dd = tapDash || dir || f.facing;
      f.bufT = 0;
      f.tapT = 0;
      set(f, dd === f.facing ? 'dash' : 'backdash');
      f.vx = Math.trunc((dd * d.dash * f.mods.speed) / 100);
      w.events.push({ type: 'dash', by: i });
      return;
    }
    if (input & U) return jump(w, i, input);
    f.crouching = !!(input & D);
    let s: State = 'idle';
    f.vx = 0;
    if (input & GUARD) s = 'guard';
    else if (f.crouching) s = 'crouch';
    else if (dir) {
      s = dir === f.facing ? 'walk' : 'back';
      f.vx = Math.trunc((dir * (s === 'walk' ? d.walk : d.back) * boost * f.mods.speed) / 500);
    }
    if (f.state !== s) set(f, s);
  } else if (f.state === 'air' && f.airActions > 0) {
    const id = wanted(f, input);
    if (id) {
      if (id === 'dive' || id === 'comet') f.airActions = 0;
      start(w, i, id);
    }
  } else if (f.state === 'dash' && f.t > 5) {
    let id = wanted(f, input);
    if (id === 'heavy' || id === 'lift') id = 'lunge'; // a run turns the heavy blow into something else
    if (id && id !== 'shot') start(w, i, id);
    else if (input & U) jump(w, i, input);
    else if (input & GUARD) {
      f.vx = 0;
      set(f, 'guard');
    }
  } else if (
    f.state === 'attack' &&
    !f.touched &&
    f.t <= 3 &&
    f.y === 0 &&
    ['light', 'heavy', 'shot'].includes(f.move) &&
    input & f.btn &&
    pressed & AIM
  ) {
    // Two buttons meant together rarely land on the same tick: the late one corrects the move.
    const kept = f.bufT;
    f.buf = f.btn;
    f.bufT = BUFFER;
    f.bufDir = input & AIM;
    const id = wanted(f, input);
    if (id && id !== f.move) start(w, i, id);
    else f.bufT = kept;
  } else if (f.state === 'attack' && f.touched) {
    const m = d.moves[f.move];
    if (m.jumpCancel && input & U && f.y === 0) return jump(w, i, input | (f.facing > 0 ? R : L));
    let id = wanted(f, input);
    // A learned string goes first, unless a direction asks for a blow that is possible here.
    const path = `${f.path} ${keyOf(f.buf)}`,
      knot = f.path && id ? KNOTS[f.char][path] : undefined,
      asked = (f.bufDir & (D | L | R)) !== 0 && m.cancel?.includes(id);
    if (knot && !asked) return start(w, i, knot.move, path);
    if (id && f.buf === LIGHT && !m.cancel?.includes(id)) id = CHAIN[f.move] ?? id;
    if (id === 'rush' && f.buf === LIGHT && !foe.combo) id = ''; // tapping stops on a guard
    if (id && m.cancel?.includes(id) && !(id === 'shot' && w.shots.some((s) => s.owner === i))) start(w, i, id);
  }
}

function advance(w: World, i: 0 | 1) {
  const f = w.f[i],
    d = def(f);
  f.t++;
  // Before contact a dialled button does not grow old; after it the line moves up.
  const waits = f.state === 'attack' && !f.touched && f.path !== '' && f.t < def(f).moves[f.move].startup + def(f).moves[f.move].active;
  if (f.bufT && !waits) f.bufT--;
  if (f.state !== 'attack') f.queue.length = 0;
  else if (!f.bufT && f.queue.length) {
    const q = f.queue.shift()!;
    f.buf = q & PRESS;
    f.bufDir = q & AIM;
    f.bufT = BUFFER;
  }
  if (f.tapT) f.tapT--;
  if (f.shotCooldown) f.shotCooldown--;
  if (f.parryWait) f.parryWait--;
  if (f.raised < 99) f.raised++;
  if (f.rimeT > 0) {
    if (--f.rimeT === 0) f.rime = 0;
  } else if (f.rimeT < 0) f.rimeT++;
  if (f.state !== 'guard' && f.state !== 'blockstun' && w.tick % 6 === 0) f.guard = Math.min(GUARD_MAX, f.guard + 2);
  // The woken Core keeps charging on its own.
  if (f.form === 1 && f.state !== 'surging' && f.move !== 'finale') f.meter = Math.min(METER, f.meter + 1);
  if (f.surge && !f.mods.fixed && f.state !== 'surging' && --f.surge === 0) {
    f.form = 0;
    w.events.push({ type: 'surgeEnd', by: i });
  }

  switch (f.state) {
    case 'prejump':
      if (f.t >= 4) {
        f.vy = d.jump;
        f.y = 1;
        f.airActions = 1;
        set(f, 'air');
      }
      break;
    case 'dash':
      if (f.t > 9) f.vx = Math.trunc((f.vx * 3) / 4);
      if (f.t >= 15) set(f, 'idle');
      break;
    case 'backdash':
      if (f.t > 8) f.vx = Math.trunc((f.vx * 3) / 4);
      if (f.t >= 19) set(f, 'idle');
      break;
    case 'surging':
      if (f.t >= 34) set(f, 'idle');
      break;
    case 'blockstun':
    case 'hit':
      f.vx = drag(w, f, 9);
      if (f.t >= f.stun) {
        f.combo = 0;
        f.comboDamage = 0;
        f.bounced = false;
        set(f, 'idle');
      }
      break;
    case 'down':
      f.vx = drag(w, f, 8);
      if (f.t >= 26) {
        f.combo = 0;
        f.comboDamage = 0;
        f.bounced = false;
        set(f, 'getup');
      }
      break;
    case 'getup':
      f.vx = 0;
      if (f.t >= 18) set(f, 'idle');
      break;
    case 'ko':
      if (f.y === 0) f.vx = Math.trunc((f.vx * 8) / 10);
      break;
    case 'attack': {
      const m = d.moves[f.move],
        st = stageOf(m, f.t);
      if (m.drive && st !== 2) f.vx = f.facing * (m.brace && f.touched ? 0 : m.drive[st]);
      else if (f.y === 0) f.vx = drag(w, f, 7);
      if (m.rise && f.t < m.startup && (f.move === 'dive' || f.move === 'comet')) {
        f.vy = f.move === 'comet' ? 26 : 12;
        f.vx = 0;
      }
      if (m.volley) {
        // Hanging among her own lightning.
        f.vx = 0;
        f.vy = st === 2 ? f.vy : 9;
        for (const [t, vx, vy] of m.volley)
          if (f.t === t) {
            const x = f.x + f.facing * 420,
              y = f.y + 900;
            w.shots.push({
              owner: i,
              x,
              y,
              vx: f.facing * vx,
              vy,
              r: 230,
              life: 90,
              damage: m.damage,
              element: d.element,
              move: f.move,
              hits: 1,
              wait: 0,
            });
            w.events.push({ type: 'shot', by: i, x, y });
          }
      }
      if (m.seek && f.t === m.startup - m.seek[0]) {
        const foe = w.f[1 - i];
        f.mark = Math.max(-STAGE, Math.min(STAGE, f.x + f.facing * Math.max(m.seek[1], Math.min(m.seek[2], (foe.x - f.x) * f.facing))));
        w.events.push({ type: 'mark', by: i, x: f.mark, y: 0 });
      }
      if (f.t === m.startup) {
        if (m.rise) {
          f.vy = m.rise;
          if (f.y === 0 && m.rise > 0) f.y = 1;
        }
        if (m.projectile) {
          const p = m.projectile,
            x = f.x + f.facing * 950;
          w.shots.push({
            owner: i,
            x,
            y: p.y,
            vx: f.facing * p.speed,
            vy: 0,
            r: p.r,
            life: p.life,
            damage: m.damage,
            element: d.element,
            move: f.move,
            hits: p.hits ?? 1,
            wait: 0,
          });
          if (f.move === 'shot') f.shotCooldown = 34;
          w.events.push({ type: 'shot', by: i, x, y: p.y });
        }
      }
      if (f.t >= m.startup + m.active + m.recovery) {
        if (f.y > 0) {
          f.airActions = 0;
          set(f, 'air');
        } else {
          if (!slick(w, f)) f.vx = 0;
          set(f, 'idle');
        }
      }
      break;
    }
  }

  f.x += f.vx;
  if (f.state === 'launched' && !f.bounced && Math.abs(f.x) >= STAGE && Math.abs(f.vx) >= 45) {
    // The barrier at the edge throws a flying body back into reach.
    f.bounced = true;
    f.vx = -Math.trunc((f.vx * 4) / 10);
    f.vy = 105;
    f.x = Math.sign(f.x) * STAGE;
    w.hitstop = Math.max(w.hitstop, 9);
    w.events.push({ type: 'wall', x: f.x, y: f.y + 700, by: i });
  }
  if (f.y > 0) {
    // Long juggles fall faster and faster, which caps every combo.
    f.vy -= d.gravity + (f.state === 'launched' ? Math.min(Math.max(0, f.combo - 3), 14) - 1 : 0);
    if (d.glide && f.state === 'air' && f.prev & U) f.vy = Math.max(-d.glide, f.vy);
    f.y += f.vy;
    if (f.y <= 0) {
      f.y = 0;
      f.vy = 0;
      if (f.state === 'launched') {
        set(f, 'down');
        w.events.push({ type: 'fall', by: i });
      } else if (f.state === 'ko') w.events.push({ type: 'fall', by: i });
      else {
        w.events.push({ type: 'land', by: i });
        const then = moveOf(f)?.then;
        if (then) {
          f.vx = 0;
          start(w, i, then);
        } else if (f.state === 'attack' && f.move === 'dive') {
          f.t = def(f).moves.dive.startup + def(f).moves.dive.active;
          f.vx = 0;
        } else if (f.state === 'attack' && f.move === 'rise') {
          f.t = Math.max(f.t, def(f).moves.rise.startup + def(f).moves.rise.active + 8);
          f.vx = 0;
        } else {
          if (!slick(w, f)) f.vx = 0;
          set(f, 'idle');
        }
      }
    }
  }
}

function invulnerable(f: Fighter) {
  if (f.state === 'down' || f.state === 'getup' || f.state === 'surging' || f.state === 'ko' || f.state === 'win') return true;
  if (f.state === 'backdash' && f.t < 7) return true;
  const m = moveOf(f);
  return !!m?.invuln && f.t >= m.invuln[0] && f.t < m.invuln[1];
}

function hurtbox(f: Fighter): [number, number, number, number] {
  const d = def(f),
    w = d.width / 2;
  const low =
    f.state === 'crouch' ||
    (f.crouching && (f.state === 'guard' || f.state === 'blockstun')) ||
    (f.state === 'attack' && (f.move === 'low' || f.move === 'sweep'));
  const h = f.state === 'launched' ? 1300 : moveOf(f)?.flat ? 900 : low ? Math.trunc((d.height * 62) / 100) : d.height;
  return [f.x - w, f.y, f.x + w, f.y + h];
}

const overlap = (a: readonly number[], b: readonly number[]) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** One more layer of hoarfrost. It melts if no other follows in time. */
function frost(w: World, v: Fighter, by: 0 | 1, x: number, y: number) {
  if (v.rimeT < 0) return;
  if (v.rime < 3 && ++v.rime === 3) w.events.push({ type: 'rimed', by, x, y });
  v.rimeT = RIME;
}

function strike(w: World, by: 0 | 1, m: Move, baseDamage: number, x: number, y: number, dir: number, isShot: boolean) {
  const a = w.f[by],
    v = w.f[1 - by],
    el = def(a).element;
  if (!isShot) a.nth++;
  const glass = moveOf(v);
  if (glass?.mirror && stageOf(glass, v.t) === 1 && !m.unblockable && m.id !== 'finale') {
    // Still water gives the blow back; whatever flies simply goes under.
    w.events.push({ type: 'mirror', by: (1 - by) as 0 | 1, x, y });
    w.hitstop = Math.max(w.hitstop, isShot ? 8 : 15);
    charge(v, 60);
    if (!isShot) {
      if (a.y > 0) {
        set(a, 'launched');
        a.vx = 0;
        a.vy = 24;
      } else {
        set(a, 'hit');
        a.stun = 30;
        a.vx = 0;
      }
      a.armor = 0;
      frost(w, a, by, x, y);
      v.facing = a.x >= v.x ? 1 : -1;
      v.bufT = 0;
      start(w, (1 - by) as 0 | 1, glass.mirror, '');
    }
    return;
  }
  const guarding = defends(v);
  const blocked = guarding && !m.unblockable && !(m.level === 'low' && !v.crouching) && !(m.level === 'high' && v.crouching);
  if (!isShot) a.touched = true;
  if (guarding && v.state === 'guard' && v.raised <= PARRY && blocked && m.id !== 'finale') {
    // Parry: no damage, the attacker reels, the defender may answer at once.
    set(v, 'idle');
    v.raised = 99;
    v.parryWait = 0;
    charge(v, 90);
    a.hp = Math.max(1, a.hp - (isShot ? 0 : v.mods.riposte));
    v.guard = Math.min(GUARD_MAX, v.guard + 25);
    if (!isShot) {
      if (a.y > 0) {
        set(a, 'launched');
        a.vx = -dir * 40;
        a.vy = 60;
      } else {
        set(a, 'hit');
        a.stun = 26;
        a.vx = -dir * 70;
      }
      a.armor = 0;
      a.combo = 0;
    }
    w.hitstop = Math.max(w.hitstop, 14);
    w.events.push({ type: 'parry', x, y, by: (1 - by) as 0 | 1 });
    return;
  }
  if (blocked) {
    v.guard -= Math.trunc(((m.id === 'finale' ? 200 : (m.heavy || isShot) && !m.multi ? 24 : 10) * 100) / v.mods.guard);
    if (v.guard <= 0) {
      v.guard = GUARD_MAX;
      set(v, 'hit');
      v.stun = 52;
      v.vx = dir * 60;
      v.combo = 0;
      w.hitstop = Math.max(w.hitstop, 16);
      w.events.push({ type: 'break', x, y, by });
      return;
    }
    v.hp = Math.max(1, v.hp - (m.heavy || isShot ? Math.trunc(baseDamage / 10) : 0));
    set(v, 'blockstun');
    v.stun = m.blockstun;
    v.vx = dir * m.push;
    if (!isShot && Math.abs(v.x) > STAGE - 400) a.vx = -dir * m.push;
    charge(a, 12);
    charge(v, 16);
    w.hitstop = Math.max(w.hitstop, m.hitstop >> 1);
    w.events.push({ type: 'block', x, y, by });
    return;
  }
  const scale = Math.max(35, 100 - 9 * v.combo);
  const counter = v.state === 'attack' && stageOf(def(v).moves[v.move], v.t) === 0;
  let dmg = Math.trunc((baseDamage * scale * a.mods.power) / 10000);
  if (a.form === 2 || (a.form && m.id !== 'finale')) dmg = Math.trunc((dmg * FORM_POWER[a.form]) / 100);
  if (counter) dmg = Math.trunc((dmg * 12) / 10);
  if (v.armor > 0 && v.state === 'attack' && !m.unblockable) {
    v.armor--;
    v.hp = Math.max(1, v.hp - (dmg >> 1));
    w.hitstop = Math.max(w.hitstop, 8);
    w.events.push({ type: 'armor', x, y, by });
    return;
  }
  // The first touch of a finale or a throw only opens the scene; it never ends the round by itself.
  const grabs = m.id === 'throw',
    opens = grabs || m.id === 'finale';
  if (opens) dmg = grabs ? 0 : Math.min(dmg, v.hp - 1);
  v.hp = Math.max(0, v.hp - dmg);
  if (a.mods.leech) a.hp = Math.min(maxHp(a), a.hp + Math.trunc((dmg * a.mods.leech) / 100));
  if (v.hp === 0 && v.mods.breath > 0) {
    v.mods.breath--;
    v.hp = Math.trunc(maxHp(v) / 4);
    w.events.push({ type: 'breath', by: (1 - by) as 0 | 1 });
  }
  if (!grabs) v.combo++;
  v.comboDamage += dmg;
  if (!opens) charge(a, (22 + Math.trunc(dmg / 2)) * (a.form === 1 && !a.mods.fixed ? 2 : 1));
  charge(v, Math.trunc((dmg * 2) / 3));
  v.facing = dir > 0 ? -1 : 1;
  v.armor = 0;
  const airborne = v.y > 0 || v.state === 'launched';
  const bound = el === 'frost' && !opens && v.rime >= 3 && !!(m.heavy || m.cost) && v.hp > 0;
  if (opens) {
    w.scene = 0;
    w.sceneOn = true;
    w.sceneMove = grabs ? 'throw' : 'finale';
    w.sceneBy = by;
    w.sceneDir = dir as 1 | -1;
    w.sceneFrom = Math.abs(v.x - a.x);
    w.scenePower = Math.max(60, 100 - 5 * (v.combo - 1));
    v.rime = 0;
    v.rimeT = 0;
    a.facing = w.sceneDir;
    a.vx = 0;
    w.shots = [];
    v.vx = 0;
    v.vy = 0;
    set(v, 'hit');
    v.stun = 99;
    if (grabs) {
      v.y = 0;
      set(v, 'thrown');
      w.hitstop = 5;
      return;
    }
    rulesOf(a.char).finale.open(v);
    w.hitstop = Math.max(w.hitstop, m.hitstop);
    w.events.push({ type: 'hit', x, y, by, heavy: true, damage: dmg, element: el, special: true, dir, counter: false });
    return;
  }
  if (v.hp === 0) {
    set(v, 'ko');
    v.vx = dir * 70;
    v.vy = 120;
    v.y = Math.max(1, v.y);
  } else if (bound && !airborne) {
    // Three layers of frost and one heavy blow: the ice closes for a moment.
    set(v, 'hit');
    v.vx = dir * 12;
    v.stun = BOUND;
  } else if (m.launch) {
    set(v, 'launched');
    v.vx = dir * m.launch[0];
    v.vy = m.launch[1];
    v.y = Math.max(1, v.y);
  } else if (airborne || m.knockdown) {
    set(v, 'launched');
    v.vx = dir * (m.multi ? Math.min(26, m.push) : Math.max(26, m.push >> 1));
    v.vy = m.multi ? 52 : airborne ? 92 : 74;
    v.y = Math.max(1, v.y);
  } else {
    set(v, 'hit');
    v.vx = dir * m.push;
    // Stun decays through a string so that nothing loops on the ground.
    v.stun = Math.max(6, m.hitstun + (counter ? 4 : 0) - Math.max(0, v.combo - 4) * 2);
    if (!isShot && Math.abs(v.x) > STAGE - 400) a.vx = -dir * m.push;
  }
  if (bound) {
    v.rime = 0;
    v.rimeT = -360;
    w.events.push({ type: 'bind', by, x: v.x, y: v.y + 1100 });
  } else if (el === 'frost' && v.hp > 0) frost(w, v, by, x, y);
  w.hitstop = Math.max(w.hitstop, m.hitstop + (counter ? 3 : 0) + (bound ? 6 : 0));
  w.events.push({
    type: 'hit',
    x,
    y,
    by,
    heavy: !!m.heavy || isShot,
    damage: dmg,
    element: el,
    special: isShot || !!m.cost || ['rush', 'rise', 'dive', 'finale', 'trick', 'crater', 'reply'].includes(m.id),
    dir,
    counter,
  });
  const knot = isShot ? undefined : KNOTS[a.char][a.path],
    long = depth(a.path);
  if (knot && knot.ends >= 0 && knot.move === m.id && v.combo >= long) {
    charge(a, 40);
    w.events.push({ type: 'string', by, n: knot.ends, x, y });
  }
}

/** One tick of a finale that has landed. The last blow hands both fighters back to the ordinary rules. */
function scene(w: World) {
  const by = w.sceneBy,
    a = w.f[by],
    v = w.f[1 - by],
    dir = w.sceneDir,
    thrown = w.sceneMove === 'throw',
    s = (thrown ? GRAB : SCORE)[a.char],
    rules = rulesOf(a.char);
  // Nothing may happen beyond the edge: the victim is eased far enough inside for both.
  const room = STAGE - 1500;
  if (!thrown && Math.abs(v.x) > room) v.x -= Math.sign(v.x) * Math.min(90, Math.abs(v.x) - room);
  w.scene++;
  v.t++;
  if (thrown) carry(w, a, v, w.scene, dir, w.sceneFrom, STAGE);
  else
    place(w, a, v, w.scene, dir, w.sceneFrom, (f) => {
      set(f, 'down');
      w.events.push({ type: 'fall', by: (1 - by) as 0 | 1 });
    });
  a.x = Math.max(-STAGE, Math.min(STAGE, a.x));
  const b = s.blows.find((o) => o.t === w.scene);
  if (!b) return;
  const last = w.scene === s.end;
  let dmg = Math.trunc((b.damage * w.scenePower * a.mods.power) / 10000);
  if (a.form === 2) dmg = Math.trunc((dmg * FORM_POWER[2]) / 100);
  v.hp = Math.max(last ? 0 : 1, v.hp - dmg);
  v.combo++;
  v.comboDamage += dmg;
  charge(v, Math.trunc((dmg * 2) / 3));
  if (a.mods.leech) a.hp = Math.min(maxHp(a), a.hp + Math.trunc((dmg * a.mods.leech) / 100));
  w.events.push({
    type: 'hit',
    x: v.x,
    y: v.y + b.at,
    by,
    heavy: !!b.heavy,
    damage: dmg,
    element: def(a).element,
    special: !thrown,
    dir: a.facing,
    counter: false,
  });
  if (thrown) charge(a, 22 + Math.trunc(dmg / 2));
  w.hitstop = last ? (thrown ? 12 : 20) : b.heavy ? 9 : rules.finale.stop;
  if (last) {
    if (v.hp === 0 && v.mods.breath > 0) {
      v.mods.breath--;
      v.hp = Math.trunc(maxHp(v) / 4);
      w.events.push({ type: 'breath', by: (1 - by) as 0 | 1 });
    }
    w.events.push({ type: 'beat', by, id: thrown ? 'slam' : 'crash', x: v.x, y: 0 });
    const m = def(a).moves[w.sceneMove],
      [side, vx, vy] = thrown ? [rules.grab.side, 44, 62] : rules.finale.away;
    set(v, v.hp ? 'launched' : 'ko');
    v.vx = side * dir * vx;
    v.vy = vy;
    v.y = Math.max(1, v.y);
    a.y = 0;
    a.vx = 0;
    a.t = m.startup + m.active;
    a.touched = true;
    w.scene = 0;
    w.sceneOn = false;
    return;
  }
  if (!thrown) rules.finale.blow(v, b, dir);
}

function attacks(w: World) {
  // Decide first, apply after: simultaneous hits trade instead of favouring player one.
  const pending: (() => void)[] = [];
  for (const i of [0, 1] as const) {
    const a = w.f[i],
      v = w.f[1 - i],
      m = moveOf(a);
    if (!m || m.projectile || m.mirror || stageOf(m, a.t) !== 1) continue;
    if (a.touched && !(m.multi && a.nth < m.multi[0] && a.t - a.lastHit >= m.multi[1])) continue;
    if (invulnerable(v)) continue;
    if (m.id === 'throw' && (v.y > 0 || v.state === 'hit' || v.state === 'blockstun')) continue;
    const b = m.wave ? [m.box[0], m.box[1], m.box[2] + m.wave * (a.t - m.startup), m.box[3]] : m.box,
      at = m.seek ? a.mark : a.x,
      box = a.facing > 0 ? [at + b[0], a.y + b[1], at + b[2], a.y + b[3]] : [at - b[2], a.y + b[1], at - b[0], a.y + b[3]];
    const h = hurtbox(v);
    if (!overlap(box, h)) continue;
    const x = Math.trunc((Math.max(box[0], h[0]) + Math.min(box[2], h[2])) / 2);
    const y = Math.trunc((Math.max(box[1], h[1]) + Math.min(box[3], h[3])) / 2);
    a.lastHit = a.t;
    const dir = a.facing;
    const blow = m.multi && m.last && a.nth === m.multi[0] - 1 ? { ...m, ...m.last, multi: undefined } : m;
    pending.push(() => strike(w, i, blow, blow.damage, x, y, dir, false));
  }
  for (const p of pending) p();
}

function shots(w: World) {
  const keep: Shot[] = [];
  for (const s of w.shots) {
    if (s.wait > 0) s.wait--;
    s.x += s.wait ? s.vx >> 2 : s.vx;
    s.y -= s.vy;
    s.life--; // a great fire slows down inside the one it burns
    const v = w.f[1 - s.owner];
    const other = w.shots.find(
      (o) => o.owner !== s.owner && Math.abs(o.x - s.x) < o.r + s.r && Math.abs(o.y - s.y) < o.r + s.r + 200 && o.life > 0 && s.life > 0,
    );
    if (other && other.r !== s.r && (other.hits > 1 || s.hits > 1)) {
      // The small one is swallowed, the great one burns on.
      const small = other.hits > s.hits ? s : other;
      small.life = 0;
      w.events.push({ type: 'shotEnd', by: small.owner, x: small.x, y: small.y });
      if (small === s) continue;
    } else if (other) {
      s.life = 0;
      other.life = 0;
      w.events.push({ type: 'shotEnd', by: s.owner, x: s.x, y: s.y }, { type: 'shotEnd', by: other.owner, x: other.x, y: other.y });
      continue;
    }
    if (s.life <= 0 || Math.abs(s.x) > STAGE + 900 || s.y < 60) {
      w.events.push({ type: 'shotEnd', by: s.owner, x: s.x, y: s.y });
      continue;
    }
    if (!s.wait && !invulnerable(v) && overlap([s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r], hurtbox(v))) {
      const n = w.events.length;
      const src = def(w.f[s.owner]).moves[s.move] ?? def(w.f[s.owner]).moves.shot,
        end = s.hits <= 1,
        m = end && src.last ? { ...src, ...src.last, multi: undefined } : src;
      strike(
        w,
        s.owner,
        m,
        end && src.last?.damage ? src.last.damage : s.damage,
        Math.trunc((s.x + v.x) / 2),
        Math.min(s.y, v.y + 1500),
        s.vx > 0 ? 1 : -1,
        true,
      );
      if (w.events[n]?.type === 'parry') {
        s.owner = (1 - s.owner) as 0 | 1;
        s.vx = -Math.trunc((s.vx * 5) / 4);
        s.vy = -s.vy;
        s.life = 90;
        s.move = 'shot';
        keep.push(s);
        continue;
      } // sent back to its maker
      if (--s.hits > 0) {
        s.wait = src.multi?.[1] ?? 6;
        keep.push(s);
        continue;
      }
      s.life = 0;
      w.events.push({ type: 'shotEnd', by: s.owner, x: s.x, y: s.y });
      continue;
    }
    keep.push(s);
  }
  w.shots = keep.filter((s) => s.life > 0);
}

function separate(w: World) {
  const [a, b] = w.f,
    through = (f: Fighter) => {
      const m = moveOf(f);
      return !!m?.pass && stageOf(m, f.t) === 1;
    };
  const solid = (f: Fighter) => f.state !== 'down' && f.state !== 'ko' && f.state !== 'launched';
  if (solid(a) && solid(b) && !through(a) && !through(b) && Math.abs(a.y - b.y) < 1500) {
    const need = ((def(a).width + def(b).width) >> 1) + SPACE,
      gap = b.x - a.x,
      dist = Math.abs(gap);
    if (dist < need) {
      const push = (need - dist + 1) >> 1,
        dir = gap > 0 || (gap === 0 && a.facing > 0) ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
    }
  }
  for (const f of w.f) f.x = Math.max(-STAGE, Math.min(STAGE, f.x));
  // Keep both on screen.
  if (Math.abs(a.x - b.x) > MAX_GAP) {
    const mid = (a.x + b.x) >> 1,
      h = MAX_GAP >> 1;
    if (a.x < b.x) {
      a.x = mid - h;
      b.x = mid + h;
    } else {
      a.x = mid + h;
      b.x = mid - h;
    }
  }
}

/** The arena strikes whoever stayed at the edge. It can be guarded, turned back or, if it runs along the floor, jumped over. */
function outbreak(w: World) {
  const h = w.hazard;
  if (!h || h.ground === 'mere') return;
  const ground = h.ground,
    cue = brew(h);
  if (cue) w.events.push({ type: cue, ground, side: h.side });
  if (h.stage !== 'burst') return;
  const d = DANGER[ground],
    lava = ground === 'forge';
  for (const i of [0, 1] as const) {
    const v = w.f[i];
    if (h.hit[i] || invulnerable(v) || v.state === 'thrown' || v.y > d.top || !inStrip(h, v.x, STAGE)) continue;
    h.hit[i] = true;
    const inward = v.x > 0 ? -1 : 1,
      x = v.x,
      y = lava ? v.y + 1000 : 260;
    if (defends(v) && (lava || v.crouching)) {
      if (v.state === 'guard' && v.raised <= PARRY) {
        set(v, 'idle');
        v.raised = 99;
        v.parryWait = 0;
        charge(v, 90);
        w.hitstop = Math.max(w.hitstop, 10);
        w.events.push({ type: 'parry', x, y, by: i });
        continue;
      }
      v.guard = Math.max(1, v.guard - 20);
      v.hp = Math.max(1, v.hp - Math.trunc(d.damage / 8));
      set(v, 'blockstun');
      v.stun = 14;
      v.vx = inward * (lava ? 80 : 30);
      w.events.push({ type: 'scald', ground, on: i, x, y, damage: Math.trunc(d.damage / 8), blocked: true });
      continue;
    }
    const dmg = Math.min(v.hp - 1, Math.trunc((d.damage * Math.max(35, 100 - 9 * v.combo)) / 100));
    v.hp -= dmg;
    v.combo++;
    v.comboDamage += dmg;
    v.armor = 0;
    charge(v, dmg);
    if (lava) {
      set(v, 'launched');
      v.vx = inward * 74;
      v.vy = 128;
      v.y = Math.max(1, v.y);
    } else if (v.y > 0) {
      set(v, 'launched');
      v.vx = inward * 30;
      v.vy = 70;
    } else {
      set(v, 'hit');
      v.stun = 26;
      v.vx = inward * 26;
    }
    w.hitstop = Math.max(w.hitstop, lava ? 9 : 6);
    w.events.push({ type: 'scald', ground, on: i, x, y, damage: dmg, blocked: false });
  }
}

function endRound(w: World, winner: number) {
  w.phase = 'ko';
  w.phaseT = 0;
  w.winner = winner;
  if (w.hazard) calm(w.hazard);
  if (winner >= 0) w.f[winner].rounds++;
  else for (const f of w.f) f.rounds = Math.min(w.wins - 1, f.rounds + 1);
}

/** Advances the match by 1/60 s. Mutates and returns the world. */
export function step(w: World, a: number, b: number): World {
  w.events = [];
  w.tick++;
  w.phaseT++;
  const input = [a, b] as const;

  if (w.phase === 'intro') {
    // Round one opens with both entrances; any attack button skips them.
    const show = w.round === 1 ? ENTRANCE : 0;
    for (const i of [0, 1] as const) {
      const f = w.f[i];
      f.t++;
      if (w.phaseT < show && input[i] & ~f.prev & PRESS) w.phaseT = show;
      f.prev = input[i];
    }
    for (const i of [0, 1] as const) {
      const f = w.f[i],
        at = 10 + i * 70;
      if (show && w.phaseT === at) {
        set(f, 'taunt');
        w.events.push({ type: 'roar', by: i });
      }
      if (f.state === 'taunt' && (f.t > 58 || w.phaseT >= show)) set(f, 'idle');
    }
    if (w.phaseT === show + 1 || (!show && w.phaseT === 1)) w.events.push({ type: 'round' });
    if (w.phaseT >= show + 80) {
      w.phase = 'fight';
      w.phaseT = 0;
      w.events.push({ type: 'fight' });
    }
    return w;
  }
  if (w.phase === 'end') {
    for (const f of w.f) f.t++;
    return w;
  }

  if (w.freeze > 0) {
    w.freeze--;
    return w;
  }
  if (w.hitstop > 0) {
    w.hitstop--;
    // Presses made during the impact freeze are remembered, not lost.
    for (const i of [0, 1] as const) {
      const f = w.f[i];
      remember(f, input[i], [SURGE, SPECIAL, HEAVY, LIGHT]);
      f.prev = input[i];
    }
    return w;
  }

  if (w.sceneOn) {
    for (const i of [0, 1] as const) w.f[i].prev = input[i];
    scene(w);
    if (!w.sceneOn && w.f[1 - w.sceneBy].hp <= 0) {
      w.events.push({ type: 'ko' });
      w.hitstop = 26;
      endRound(w, w.sceneBy);
    }
    return w;
  }
  const live = w.phase === 'fight';
  for (const i of [0, 1] as const) {
    const f = w.f[i],
      ice = slick(w, f),
      was = f.vx;
    control(w, i, live ? input[i] : 0);
    // Clear ice: feet pick up speed and lose it slowly.
    if (ice && FREE.has(f.state))
      f.vx =
        Math.abs(f.x) >= STAGE && Math.sign(was) === Math.sign(f.x)
          ? 0
          : glide(was, f.vx, f.state === 'guard' || f.state === 'crouch' ? 3 : 2);
  }
  for (const i of [0, 1] as const) advance(w, i);
  separate(w);
  if (live) {
    attacks(w);
    shots(w);
    if (!w.sceneOn) outbreak(w);
    w.clock--;
    const [p, q] = w.f;
    if (p.hp <= 0 || q.hp <= 0) {
      w.events.push({ type: 'ko' });
      w.hitstop = 26;
      endRound(w, p.hp <= 0 && q.hp <= 0 ? -1 : p.hp <= 0 ? 1 : 0);
    } else if (w.clock <= 0) {
      w.events.push({ type: 'timeup' });
      const pp = p.hp * maxHp(q),
        qq = q.hp * maxHp(p);
      endRound(w, pp === qq ? -1 : pp > qq ? 0 : 1);
    }
  } else {
    w.shots = [];
    const win = w.winner >= 0 ? w.f[w.winner] : undefined;
    if (win && w.phaseT > 70 && win.y === 0 && win.state !== 'win') {
      win.vx = 0;
      set(win, 'win');
    }
    if (w.phaseT >= 210) {
      if (w.f.some((f) => f.rounds >= w.wins)) {
        w.phase = 'end';
        w.phaseT = 0;
        w.events.push({ type: 'matchEnd' });
      } else {
        const [x, y] = w.f;
        w.f = [fighter(x.char, 0, x.mods, x.rounds, x.meter), fighter(y.char, 1, y.mods, y.rounds, y.meter)];
        w.phase = 'intro';
        w.phaseT = 0;
        w.round++;
        w.clock = ROUND_TICKS;
        w.winner = -1;
      }
    }
  }
  return w;
}
