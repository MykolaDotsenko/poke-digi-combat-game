import { U, type Move, type State, type World } from './types';
import { def, drag, moveOf, own, rim, slick, stageOf, stuck } from './fighter';
import {
  AIM,
  AWAKE,
  BUFFER,
  DROWSE,
  FREE,
  GUARD_MAX,
  HEAVYFOOT,
  HOWLS,
  LEASH,
  LISTEN,
  METER,
  PRESS,
  PULL,
  SLEEP,
  SPACE,
  STAGE,
} from './constants';
import { set } from './state';
import { start } from './control';
import { chase, cloud, drive, howl, kindle, stoke } from './calls';

/** What a tick does to a body: moves run on, falls end, gravity pulls. */

/** The flight of a super strike: up over the opponent, a breath there, and down on the place where he was at the end of that breath. */
function soar(w: World, i: 0 | 1, s: NonNullable<Move['soar']>, k: number) {
  const f = w.f[i],
    foe = w.f[1 - i],
    top = s.up + s.hang,
    // gravity is taken off again below, so this is the way of the tick itself
    way = (dy: number) => (f.vy = dy + def(f).gravity);
  if (!f.y) f.y = 1;
  if (k < s.up) way(Math.trunc((s.height * (2 * (s.up - k) - 1)) / (s.up * s.up)));
  else way(k < top ? 0 : -Math.trunc(s.height / s.down) - 1);
  if (k <= top) f.mark = foe.x;
  if (k < top) {
    const side = foe.x >= f.x ? 1 : -1;
    f.facing = side;
    f.vx = Math.max(-150, Math.min(150, Math.trunc((foe.x - side * 1500 - f.x) / 6)));
  } else f.vx = Math.trunc((f.mark - f.facing * 500 - f.x) / Math.max(1, s.down - (k - top)));
}

/** A thread on the body: no farther than it is long, unless somebody cuts it. */
function tether(w: World, i: 0 | 1) {
  const f = w.f[i],
    way = w.f[1 - i].x - f.x;
  if (--f.tied === 0 || f.state === 'ko' || f.state === 'surging') {
    f.tied = 0;
    w.events.push({ type: 'snap', by: (1 - i) as 0 | 1, x: f.x, y: f.y + 1000 });
  } else if (Math.abs(way) > LEASH && f.state !== 'down') f.x += Math.sign(way) * PULL;
}

/** Where drowsiness stays: whoever stands, sits or hides behind a guard is not shaking anything off. */
const STILL = new Set<State>(['idle', 'crouch', 'guard', 'blockstun']);
const RESTS = new Set<State>(['idle', 'crouch', 'guard', 'blockstun', 'hit', 'down', 'getup', 'taunt', 'win', 'ko']);

export function advance(w: World, i: 0 | 1) {
  const f = w.f[i];
  let d = def(f);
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
  if (f.tied) tether(w, i);
  if (f.gum && (--f.gum === 0 || f.state === 'ko' || f.state === 'surging')) {
    f.gum = 0;
    w.events.push({ type: 'dry', by: (1 - i) as 0 | 1, x: f.x, y: f.y + 600 });
  }
  if (f.heatT && --f.heatT === 0) f.heat = 0;
  if (f.packT && --f.packT === 0) f.pack = 0;
  if (f.drowse < 0) f.drowse++;
  else if (f.drowse >= DROWSE && FREE.has(f.state) && f.y === 0 && w.phase === 'fight') {
    // The measure is full, and he has stopped for a moment: that is all sleep needs.
    set(f, 'hit');
    f.asleep = true;
    f.stun = SLEEP;
    f.vx = 0;
    f.combo = 0;
    f.comboDamage = 0;
    w.events.push({ type: 'nod', by: i, x: f.x, y: 1500, n: 0 });
  } else if (w.f[1 - i].mods.night && f.drowse < DROWSE && STILL.has(f.state) && w.phase === 'fight') {
    // The night itself sings to those who stand and wait.
    if (w.tick % w.f[1 - i].mods.night! === 0) f.drowse++;
  } else if (f.drowse > 0 && !RESTS.has(f.state) && w.tick % 3 === 0) f.drowse--;
  if (f.state !== 'guard' && f.state !== 'blockstun' && w.tick % 6 === 0) f.guard = Math.min(GUARD_MAX, f.guard + 2);
  // The woken Core keeps charging on its own.
  if (f.form === 1 && f.state !== 'surging' && f.move !== 'finale') f.meter = Math.min(METER, f.meter + 1);
  if (f.surge && !f.mods.fixed && f.state !== 'surging' && --f.surge === 0) {
    f.form = own(f.mods);
    // small again in the middle of a blow: the blow is over
    if (f.mods.cub && (f.state === 'attack' || f.state === 'dash')) set(f, f.y > 0 ? 'air' : 'idle');
    if (f.mods.cub) f.path = '';
    d = def(f);
    w.events.push({ type: 'surgeEnd', by: i });
  }

  switch (f.state) {
    case 'prejump':
      if (f.t >= 4) {
        f.vy = stuck(f, d.jump, HEAVYFOOT);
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
        if (f.asleep) {
          f.drowse = -AWAKE;
          w.events.push({ type: 'wake', by: i, x: f.x, y: 1500, n: 0 });
        }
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
      if (m.under && st === 0) {
        // Under the floor nobody is in the way; it only has to stop in time to come up in front of the opponent.
        const foe = w.f[1 - i],
          room = (foe.x - f.x) * f.facing - ((d.width + def(foe).width) >> 1) - SPACE;
        f.vx = f.t < m.invuln![0] ? 0 : f.facing * Math.max(0, Math.min(m.drive![0], room));
      } else if (m.drive && st !== 2) f.vx = f.facing * (m.brace && f.touched ? 0 : m.drive[st]);
      else if (f.y === 0) f.vx = drag(w, f, 7);
      if (m.rise && f.t < m.startup && (f.move === 'dive' || f.move === 'comet')) {
        f.vy = f.move === 'comet' ? 26 : 12;
        f.vx = 0;
      }
      if (m.round && st === 1 && Math.abs(f.x) >= rim(w) && Math.sign(f.x) === f.facing) {
        // Once round and back; the second time there is nowhere to go any more.
        if (f.mark) f.t = m.startup + m.active;
        else {
          f.mark = 1;
          f.facing = -f.facing as 1 | -1;
          f.vx = -f.vx;
        }
      }
      if (m.weave && st === 1) {
        const [times, beyond] = m.weave,
          out = (f.x - w.f[1 - i].x) * f.facing >= beyond;
        if (out || (Math.abs(f.x) >= rim(w) && Math.sign(f.x) === f.facing)) {
          // at the edge there is less room behind him: that turn is for nothing
          if (out) f.mark++;
          if (f.mark >= times || (m.multi && f.nth >= m.multi[0])) f.t = m.startup + m.active;
          else {
            w.events.push({ type: 'kick', by: i, x: f.x, y: f.y + 900 });
            f.facing = -f.facing as 1 | -1;
            f.vx = -f.vx;
          }
        }
      }
      if (m.den && f.lair && (f.t >= m.startup + m.active || f.lair >= m.den[1])) {
        // He has had enough of it, one way or the other.
        start(w, i, 'wake');
        break;
      }
      if (m.trail && st === 1) {
        // The run ends where the ring does; one step is left to turn round in.
        if (Math.abs(f.x) >= rim(w) && Math.sign(f.x) === f.facing) f.t = m.startup + m.active;
        else if ((f.t - m.startup) % m.trail[0] === 0) kindle(w, i, f.x - f.facing * 500, m.trail);
      }
      if (m.flock) {
        const n = f.t - m.startup,
          [many, gap] = m.flock;
        if (n >= 0 && n % gap === 0 && n / gap < many) drive(w, i, n / gap, m.flock);
      }
      if (m.hunt) {
        const n = f.t - HOWLS,
          [many, gap] = m.hunt;
        if (n >= 0 && n % gap === 0 && n / gap < many) chase(w, i, n / gap, m.hunt);
      }
      if (m.soar && f.t >= m.startup) soar(w, i, m.soar, f.t - m.startup);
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
        if (m.round || m.weave) f.mark = 0;
        if (m.stoke) stoke(w, i, m.stoke);
        if (m.call) howl(w, i, m.call);
        if (m.rise) {
          f.vy = m.rise;
          if (f.y === 0 && m.rise > 0) f.y = 1;
        }
        if (m.march) {
          // It walks away from him, one cloud after another.
          const [n, first, step, wait, gap] = m.march;
          for (let k = 0; k < n; k++) {
            const x = f.x + f.facing * (first + step * k);
            if (w.open || Math.abs(x) <= STAGE + 200) cloud(w, i, x, wait + gap * k, m.damage);
          }
        }
        if (m.projectile) {
          // A knock is left in the floor, one at a time.
          if (!m.projectile.speed) w.shots = w.shots.filter((s) => s.owner !== i || s.move !== f.move);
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
            wait: p.speed ? 0 : LISTEN,
          });
          if (f.move === 'shot') f.shotCooldown = 34;
          w.events.push({ type: p.speed ? 'shot' : 'laid', by: i, x, y: p.y });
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
  if (f.state === 'launched' && !f.bounced && Math.abs(f.x) >= rim(w) && Math.abs(f.vx) >= 45) {
    // The barrier at the edge throws a flying body back into reach.
    f.bounced = true;
    f.vx = -Math.trunc((f.vx * 4) / 10);
    f.vy = 105;
    f.x = Math.sign(f.x) * rim(w);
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
