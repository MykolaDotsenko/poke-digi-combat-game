import { D, DASH, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U, type Fighter, type Form, type State, type World } from './types';
import { rage, backOf, def, defends, denned, hush, rim, slick, stuck, waits } from './fighter';
import { knotsOf } from './strings';
import { set } from './state';
import { wyrmOf } from './wyrm';
import { AIM, ASCEND, BUFFER, BURST, CHAIN, EVOLVE, FREE, FREEZE, METER, PARRY, PRESS, SHAKE, SUPER, SURGE_TICKS } from './constants';

/** From buttons to moves: strings typed ahead, directions, jumps and dashes. */

export function start(w: World, i: 0 | 1, id: string, path?: string) {
  const f = w.f[i],
    m = def(f).moves[id];
  // The first blow of a string may come from any stance; the ones after it are named by the caller.
  if (path === undefined) {
    const key = keyOf(f.buf, id === 'low');
    path = f.bufT && knotsOf(f)[key]?.move === id ? key : '';
    if (f.state !== 'attack') f.queue = [];
  }
  f.path = path;
  set(f, 'attack');
  f.move = id;
  f.touched = false;
  f.nth = 0;
  f.lastHit = -99;
  f.armor = m.armor ? 1 : 0;
  if (m.rouse) w.events.push({ type: 'rouse', by: i, x: f.x, y: f.y + 1000, n: f.lair });
  else f.lair = 0;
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
    w.freeze = hush(m);
    w.freezeBy = i;
    if (f.y > 0) f.vx = 0;
    w.events.push({ type: 'super', by: i, move: id }, { type: 'swing', by: i, heavy: true, move: id });
  } else w.events.push({ type: 'swing', by: i, heavy: !!m.heavy, move: id });
}

const keyOf = (btn: number, down = false) => (btn === LIGHT ? (down ? 'dL' : 'L') : btn === HEAVY ? 'H' : '');

/** Remembers a press together with the direction it was meant for, even if the stick let go a moment earlier. */
export function remember(f: Fighter, input: number, buttons: number[]) {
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

/** Towards the opponent with a full meter: whoever is grown up has one strike like that. */
const epic = (f: Fighter, aim: number) =>
  f.y === 0 && f.form >= 0 && f.meter >= METER && !!(aim & (f.facing > 0 ? R : L)) && !(aim & D) && !!def(f).moves.epic;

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
      // The whole meter and a step towards him: the greatest of his own.
      if (epic(f, aim)) return 'epic';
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

export function control(w: World, i: 0 | 1, input: number) {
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
  // Asleep: every press and every pull of the stick shakes a little of it off.
  if (f.asleep && pressed & (PRESS | L | R | U | D)) f.stun = Math.max(f.t + 1, f.stun - SHAKE);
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
    if (
      f.bufT &&
      f.buf === SURGE &&
      f.form < 2 &&
      !f.mods.fixed &&
      f.meter >= METER &&
      !((f.bufDir | input) & D) &&
      !epic(f, f.bufDir | input)
    ) {
      // A second full meter while evolved climbs one stage higher.
      f.meter = 0;
      f.form = (f.form + 1) as Form;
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
    if (id === 'shot' && (f.shotCooldown > 0 || w.shots.some((s) => s.owner === i && !waits(s)))) {
      /* one shot at a time */
    } else if (id) return start(w, i, id);
    if (tapDash || (f.bufT && f.buf === DASH)) {
      const dd = tapDash || dir || f.facing;
      f.bufT = 0;
      f.tapT = 0;
      set(f, dd === f.facing ? 'dash' : 'backdash');
      f.vx = stuck(f, Math.trunc((dd * d.dash * f.mods.speed * (100 + (rage(f) >> 1))) / 10000));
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
      f.vx = stuck(f, Math.trunc((dir * (s === 'walk' ? d.walk : d.back) * boost * f.mods.speed * (100 + rage(f))) / 50000));
    }
    if (f.state !== s) set(f, s);
  } else if (f.state === 'air' && f.airActions > 0) {
    const id = wanted(f, input);
    if (id) {
      if (id === 'dive' || id === 'comet') f.airActions = 0;
      start(w, i, id);
    } else if (d.kick && pressed & U && Math.abs(f.x) >= rim(w) - 160) {
      // Off the edge as off the trunk of a pine. The next edge is too far away for a second one.
      const away = f.x > 0 ? -1 : 1;
      f.vx = away * d.kick[0];
      f.vy = d.kick[1];
      f.facing = away;
      w.events.push({ type: 'kick', by: i, x: f.x, y: f.y + 700 });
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
  } else if (denned(f)) {
    // Any button wakes him before his time.
    if (f.bufT && f.t > d.moves[f.move].startup + 5) start(w, i, 'wake');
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
    const goes = (x: string) => !!m.cancel?.includes(x === 'epic' ? 'super' : x);
    // A learned string goes first, unless a direction asks for a blow that is possible here.
    const path = `${f.path} ${keyOf(f.buf)}`,
      // without songs nothing keeps time: the next blow of a string does not come by itself
      knot = f.path && id && !(i === 0 && wyrmOf(w)?.mute) ? knotsOf(f)[path] : undefined,
      asked = (f.bufDir & (D | L | R)) !== 0 && goes(id);
    if (knot && !asked) return start(w, i, knot.move, path);
    if (id && f.buf === LIGHT && !goes(id)) id = CHAIN[f.move] ?? id;
    if (id === 'rush' && f.buf === LIGHT && !foe.combo) id = ''; // tapping stops on a guard
    if (id && goes(id) && !(id === 'shot' && w.shots.some((s) => s.owner === i && !waits(s)))) start(w, i, id);
  }
}
