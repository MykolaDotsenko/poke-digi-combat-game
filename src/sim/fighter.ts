import { GUARD, L, R, type CharDef, type CharId, type Fighter, type Mods, type Move, type Shot, type World } from './types';
import { CHARS, CUBS } from './chars';
import { DEN, EPIC, FREE, GUARD_MAX, HUSH, METER, STAGE, STICKY, SURGE_TICKS } from './constants';
import { inStrip } from './hazard';

/** One fighter: how it is born, what it is doing and where it can be hurt. */

/** A cub that has grown up fights with the body and the moves of its elder. */
export const def = (f: Pick<Fighter, 'char' | 'form'>): CharDef => (f.form < 0 ? CUBS : CHARS)[f.char];
/** The stage a fighter falls back to when its form burns out. */
export const own = (m: Mods) => (m.cub ? -1 : m.fixed);
export const moveOf = (f: Fighter): Move | undefined => (f.state === 'attack' ? def(f).moves[f.move] : undefined);
/** 0 startup, 1 active, 2 recovery */
export const stageOf = (m: Move, t: number): 0 | 1 | 2 => (t < m.startup ? 0 : t < m.startup + m.active ? 1 : 2);
/** How long the world stands still before a strike that is paid for with the meter. */
export const hush = (m: Move) => (m.id === 'epic' ? EPIC : HUSH);
export const maxHp = (f: Pick<Fighter, 'char' | 'mods'>) => Math.trunc(((f.mods.cub ? CUBS : CHARS)[f.char].hp * f.mods.hp) / 100);
/** What despair adds to his blows, per cent. */
export const rage = (f: Fighter) => {
  const { fury } = def(f),
    all = maxHp(f);
  return fury ? Math.trunc((fury * Math.max(0, all - f.hp)) / all) : 0;
};
/** What is left of a speed while resin clings to the feet. */
export const stuck = (f: Fighter, v: number, share = STICKY) => (f.gum ? Math.trunc((v * share) / 100) : v);
export const charge = (f: Fighter, n: number) => {
  f.meter = Math.min(METER, f.meter + Math.trunc((n * f.mods.charge) / 100));
};

export function fighter(char: CharId, side: 0 | 1, mods: Mods, rounds = 0, meter = 0): Fighter {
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
    form: own(mods),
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
    tied: 0,
    heat: 0,
    heatT: 0,
    pack: 0,
    packT: 0,
    drowse: 0,
    asleep: false,
    gum: 0,
    lair: 0,
    mark: 0,
    bounced: false,
  };
}

/** Things that wait instead of flying: an echo on its way back, a knock left in the floor. */
export const waits = (s: Shot) => s.vx === 0;

/** How far from the middle the ring reaches. He who digs has a smaller one, so that both stay in sight. */
export const rim = (w: World) => (w.open ? 1e9 : w.boss ? DEN : STAGE);

/** Feet on the clear ice near the edge. */
export const slick = (w: World, f: Fighter) => w.hazard?.ground === 'mere' && f.y === 0 && inStrip(w.hazard, f.x, STAGE);
/** Friction: how much of its speed a body keeps, in tenths. On ice almost everything. */
export const drag = (w: World, f: Fighter, tenths: number) => Math.trunc((f.vx * (slick(w, f) ? 93 : tenths * 10)) / 100);
/** Curled up asleep this very moment: the blow that he sleeps in. */
export const denned = (f: Fighter): Move | undefined => {
  const m = moveOf(f);
  return m?.den && stageOf(m, f.t) === 1 ? m : undefined;
};
export const backOf = (f: Fighter) => (f.facing > 0 ? L : R);
/** Holding away from the opponent guards as well as the guard button does; only the button can parry. */
export const defends = (f: Fighter) =>
  f.state === 'guard' || f.state === 'blockstun' || (FREE.has(f.state) && !!(f.prev & (GUARD | backOf(f))));

export function invulnerable(f: Fighter) {
  if (f.state === 'down' || f.state === 'getup' || f.state === 'surging' || f.state === 'ko' || f.state === 'win') return true;
  if (f.state === 'backdash' && f.t < 7) return true;
  const m = moveOf(f);
  return !!m?.invuln && f.t >= m.invuln[0] && f.t < m.invuln[1];
}

export function hurtbox(f: Fighter): [number, number, number, number] {
  const d = def(f),
    w = d.width / 2;
  const low =
    f.state === 'crouch' ||
    (f.crouching && (f.state === 'guard' || f.state === 'blockstun')) ||
    (f.state === 'attack' && (f.move === 'low' || f.move === 'sweep'));
  const h =
    f.state === 'launched' ? 1300 : moveOf(f)?.flat ? Math.min(900, d.height >> 1) : low ? Math.trunc((d.height * 62) / 100) : d.height;
  return [f.x - w, f.y, f.x + w, f.y + h];
}

export const overlap = (a: readonly number[], b: readonly number[]) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
