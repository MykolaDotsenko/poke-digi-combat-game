import type { Fighter, Move, Shot, World } from './types';
import {
  AWAKE,
  BOUND,
  CLOUD,
  CRACK,
  DROWSE,
  ECHO,
  ECHOES,
  FIXED,
  FORM_POWER,
  GUARD_MAX,
  HAUL,
  METER,
  PARRY,
  RED,
  RIME,
  RUDE,
  SHED,
  STAGE,
  TREAD,
} from './constants';
import { charge, def, defends, denned, hurtbox, invulnerable, maxHp, moveOf, overlap, rage, stageOf, waits } from './fighter';
import { BITTEN, BLAZE, LOOSE, MILD, THUNDER, cloud, doze, heave, snatch, stoke, vent } from './calls';
import { set } from './state';
import { start } from './control';
import { rulesOf } from './rules';
import { drink, feed, rebuff, tasted } from './boss';
import { depth, knotsOf } from './strings';

/** Blows and missiles: who is hit, what it costs, and how it is answered. */

/** One more layer of hoarfrost. It melts if no other follows in time. */
function frost(w: World, v: Fighter, by: 0 | 1, x: number, y: number) {
  if (v.rimeT < 0) return;
  if (v.rime < 3 && ++v.rime === 3) w.events.push({ type: 'rimed', by, x, y });
  v.rimeT = RIME;
}

/** A blow that repeats itself: it hangs on the opponent and lands again, weaker. One at a time, and never late in a combo. */
function resound(w: World, v: Fighter, by: 0 | 1, m: Move, damage: number, y: number) {
  if (m.thunder && v.combo <= ECHOES && v.hp > 0 && !w.shots.some((s) => s.owner === by && s.lock))
    cloud(w, by, v.x, CLOUD, Math.trunc((damage * m.thunder) / 100), FIXED);
  if (w.f[by].pack && !MILD.has(m.id) && m.id !== 'hound' && !m.multi && !m.projectile && v.combo <= ECHOES + 1 && v.hp > 0)
    snatch(w, by, v.x, y + v.y);
  if (!m.echo || v.combo > ECHOES || v.hp <= 0 || w.shots.some((s) => s.owner === by && s.move === 'echo')) return;
  const { element } = def(w.f[by]);
  w.shots.push({
    owner: by,
    x: v.x,
    y: Math.max(200, y),
    vx: 0,
    vy: 0,
    r: 420,
    life: ECHO + 3,
    damage: Math.trunc((damage * m.echo) / 100),
    element,
    move: 'echo',
    hits: 1,
    wait: ECHO,
  });
  w.events.push({ type: 'echo', by, x: v.x, y });
}

/** A lullaby that got through: the measure fills, and sleep comes when he next stands free. */
function lull(w: World, v: Fighter, by: 0 | 1, n: number, x: number, y: number) {
  if (!n || v.drowse < 0 || w.boss) return;
  v.drowse = Math.min(DROWSE, v.drowse + n);
  w.events.push({ type: 'lull', by, x, y, n: v.drowse });
}

/** Resin sticks. A new drop only renews the old one. */
function smear(w: World, v: Fighter, by: 0 | 1, n: number, x: number, y: number) {
  if (!n || w.boss) return;
  if (!v.gum) w.events.push({ type: 'gum', by, x, y });
  v.gum = Math.max(v.gum, n);
}

function strike(w: World, by: 0 | 1, m: Move, baseDamage: number, x: number, y: number, dir: number, isShot: boolean) {
  const a = w.f[by],
    v = w.f[1 - by],
    el = def(a).element,
    solid = !!m.heavy || (isShot && !MILD.has(m.id));
  if (!isShot) a.nth++;
  const glass = moveOf(v);
  if (glass?.mirror && stageOf(glass, v.t) === 1 && !m.unblockable && m.id !== 'finale') {
    // Still water gives the blow back; whatever flies simply goes under.
    w.events.push({ type: 'mirror', by: (1 - by) as 0 | 1, x, y });
    w.hitstop = Math.max(w.hitstop, isShot ? 8 : 15);
    charge(v, 60);
    if (!isShot) {
      if (w.boss && by) rebuff(w, 54);
      else if (a.y > 0) {
        set(a, 'launched');
        a.vx = 0;
        a.vy = 24;
      } else {
        set(a, 'hit');
        a.stun = 30;
        a.vx = 0;
      }
      a.armor = 0;
      if (!w.boss) frost(w, a, by, x, y);
      v.facing = a.x >= v.x ? 1 : -1;
      v.bufT = 0;
      start(w, (1 - by) as 0 | 1, glass.mirror, '');
    }
    return;
  }
  if (w.boss && !by) {
    if (!isShot) a.touched = true;
    if (!feed(w, m, baseDamage, x, y, dir, isShot)) return;
    resound(w, v, by, m, baseDamage, y - v.y);
    return praise(w, by, m, x, y, isShot);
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
    stoke(w, (1 - by) as 0 | 1, 2);
    if (!isShot) {
      if (w.boss && by) rebuff(w, m.id === 'rush' ? 90 : 60);
      else if (a.y > 0) {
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
  if (isShot && m.projectile?.speed && !m.multi && !m.cost && (blocked ? def(v).ward : fends(v, dir))) {
    // The shield is a mirror: the missile goes home, a little weaker for the trip.
    charge(v, 30);
    if (blocked) {
      set(v, 'blockstun');
      v.stun = 7;
      v.vx = dir * 20;
    }
    w.hitstop = Math.max(w.hitstop, 5);
    w.events.push({ type: 'glance', x, y, by: (1 - by) as 0 | 1 });
    return;
  }
  if (blocked) {
    v.guard -= Math.trunc(((m.id === 'finale' ? 200 : solid && !m.multi ? 24 : 10) * 100) / v.mods.guard);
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
    v.hp = Math.max(1, v.hp - (solid ? Math.trunc(baseDamage / 10) : 0));
    set(v, 'blockstun');
    v.stun = m.blockstun;
    v.vx = dir * m.push;
    if (!isShot && Math.abs(v.x) > STAGE - 400) a.vx = -dir * m.push;
    charge(a, 12);
    charge(v, 16);
    w.hitstop = Math.max(w.hitstop, m.hitstop >> 1);
    w.events.push({ type: 'block', x, y, by });
    if (!MILD.has(m.id) && (!m.multi || a.nth === 1)) stoke(w, (1 - by) as 0 | 1, 1);
    lull(w, v, by, m.lull ? m.lull >> 1 : 0, x, y);
    smear(w, v, by, m.gum ? m.gum >> 1 : 0, x, y);
    resound(w, v, by, m, baseDamage, y - v.y);
    return;
  }
  const scale = Math.max(35, 100 - 9 * v.combo);
  const counter = v.state === 'attack' && stageOf(def(v).moves[v.move], v.t) === 0;
  let dmg = Math.trunc((baseDamage * scale * a.mods.power) / 10000);
  if (a.form === 2 || (a.form === 1 && m.id !== 'finale')) dmg = Math.trunc((dmg * FORM_POWER[a.form]) / 100);
  if (counter) dmg = Math.trunc((dmg * 12) / 10);
  dmg = Math.trunc((dmg * (100 + rage(a))) / 100);
  if (v.gum && el === 'resin' && solid && !m.multi && m.id !== 'finale' && m.id !== 'throw') {
    // Resin that is struck hard enough is amber: it cracks, and it cuts.
    dmg = Math.trunc((dmg * CRACK) / 100);
    v.gum = 0;
    w.events.push({ type: 'crack', by, x, y });
  }
  const slept = v.asleep;
  if (slept) {
    // Woken by a blow: it is worth more, and for a while no lullaby will hold him.
    dmg = Math.trunc((dmg * RUDE) / 100);
    v.drowse = -AWAKE;
    w.events.push({ type: 'wake', by: (1 - by) as 0 | 1, x: v.x, y: v.y + 1500, n: 1 });
  }
  // Whoever strikes is wide awake for it.
  if (a.drowse > 0 && !isShot) a.drowse = Math.max(0, a.drowse - SHED);
  const den = !m.unblockable && m.id !== 'finale' && denned(v);
  if (den) {
    // Nobody at home. That is, somebody; and he will remember it.
    doze(w, (1 - by) as 0 | 1, den, dmg, x, y);
    charge(a, 10);
    charge(v, 14);
    w.hitstop = Math.max(w.hitstop, Math.min(8, m.hitstop));
    return;
  }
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
  const calm = v.hp * 100 > maxHp(v) * RED;
  v.hp = Math.max(0, v.hp - dmg);
  if (calm && def(v).fury && v.hp > 0 && v.hp * 100 <= maxHp(v) * RED)
    w.events.push({ type: 'fury', by: (1 - by) as 0 | 1, x: v.x, y: v.y + 1900, n: 0 });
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
  if (m.steal && !opens) {
    const n = Math.min(v.meter, m.steal);
    v.meter -= n;
    a.meter = Math.min(METER, a.meter + n);
    if (n > 20) w.events.push({ type: 'steal', by, x, y, n });
  }
  if (a.tied && solid && !isShot) {
    // The tied one has struck back with all his weight: the thread is gone.
    a.tied = 0;
    w.events.push({ type: 'snap', by: (1 - by) as 0 | 1, x: a.x, y: a.y + 1000 });
  }
  if (m.tie && !opens && v.hp > 0 && !w.boss) {
    if (!v.tied) w.events.push({ type: 'tie', by, x, y });
    v.tied = Math.max(v.tied, m.tie);
  }
  if (opens) v.tied = 0;
  else if (v.hp > 0) {
    lull(w, v, by, m.lull ?? 0, x, y);
    smear(w, v, by, m.gum ?? 0, x, y);
  }
  if (opens) v.gum = 0;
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
    heavy: solid,
    damage: dmg,
    element: el,
    special: (isShot && solid) || !!m.cost || ['rush', 'rise', 'dive', 'finale', 'trick', 'crater', 'reply', 'wake'].includes(m.id),
    dir,
    counter,
  });
  if (w.boss && by) tasted(w, m);
  resound(w, v, by, m, baseDamage, y - v.y);
  praise(w, by, m, x, y, isShot);
}
/** The last blow of a whole string. */
function praise(w: World, by: 0 | 1, m: Move, x: number, y: number, isShot: boolean) {
  const a = w.f[by],
    v = w.f[1 - by],
    knot = isShot ? undefined : knotsOf(a)[a.path],
    long = depth(a.path);
  if (knot && knot.ends >= 0 && knot.move === m.id && v.combo >= long) {
    charge(a, 40);
    w.events.push({ type: 'string', by, n: knot.ends, x, y });
  }
}

/** A move that goes behind the shield, and the missile comes from ahead. */
function fends(v: Fighter, dir: number) {
  const m = moveOf(v);
  return !!m?.ward && stageOf(m, v.t) < 2 && v.facing !== dir;
}

export function attacks(w: World) {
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
      haul = !!m.reel && v.tied > 0,
      at = m.seek ? a.mark : a.x,
      box = a.facing > 0 ? [at + b[0], a.y + b[1], at + b[2], a.y + b[3]] : [at - b[2], a.y + b[1], at - b[0], a.y + b[3]];
    if (haul) box[a.facing > 0 ? 2 : 0] = a.x + a.facing * 2 * STAGE;
    const h = hurtbox(v);
    if (!overlap(box, h)) continue;
    const x = Math.trunc((Math.max(box[0], h[0]) + Math.min(box[2], h[2])) / 2);
    const y = Math.trunc((Math.max(box[1], h[1]) + Math.min(box[3], h[3])) / 2);
    a.lastHit = a.t;
    // a kick with the hind legs shoves the other way
    const dir = b[2] < 0 ? (-a.facing as 1 | -1) : a.facing;
    const blow =
      m.multi && m.last && a.nth === m.multi[0] - 1
        ? { ...m, ...m.last, multi: undefined }
        : haul // friction takes a tenth of the speed every tick
          ? { ...m, push: -Math.max(0, Math.trunc((Math.abs(v.x - a.x) - HAUL) / 9)) }
          : m;
    pending.push(() => {
      const hot = heave(w, i, vent(w, i, blow, x, y));
      strike(w, i, hot, hot.damage, x, y, dir, false);
      if (w.boss && i) drink(w, blow);
    });
  }
  for (const p of pending) p();
}

/** Does it reach the opponent? A knock in the floor rings only under the feet, so a jump carries over it. */
const meets = (s: Shot, v: Fighter) => (s.move === 'thunder' ? Math.abs(v.x - s.x) < s.r + (def(v).width >> 1) : flies(s, v));
/** what comes from above does not care how high one jumps */ const FALLS = new Set(['quake', 'pound']);
const flies = (s: Shot, v: Fighter) =>
  waits(s) && s.move !== 'echo' && s.move !== 'nip'
    ? (v.y < TREAD || FALLS.has(s.move)) && Math.abs(v.x - s.x) < s.r + 40
    : overlap([s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r], hurtbox(v));
export function shots(w: World) {
  const keep: Shot[] = [];
  for (const s of w.shots) {
    if (s.wait > 0) s.wait--;
    s.x += s.wait ? s.vx >> 2 : s.vx;
    s.y -= s.vy;
    if (s.move === 'echo' || s.move === 'nip' || (s.lock && s.wait > s.lock)) s.x = w.f[1 - s.owner].x;
    if (s.move === 'thunder' && s.wait === 0 && s.life > 2) w.events.push({ type: 'thunder', by: s.owner, x: s.x, y: 0 });
    s.life--; // a great fire slows down inside the one it burns
    const v = w.f[1 - s.owner];
    const other = w.shots.find(
      (o) =>
        o.owner !== s.owner &&
        !o.spent &&
        !s.spent &&
        !waits(o) &&
        !waits(s) &&
        Math.abs(o.x - s.x) < o.r + s.r &&
        Math.abs(o.y - s.y) < o.r + s.r + 200 &&
        o.life > 0 &&
        s.life > 0,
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
      if (!waits(s) && !LOOSE[s.move]) w.events.push({ type: 'shotEnd', by: s.owner, x: s.x, y: s.y });
      continue;
    }
    if (!s.wait && !s.spent && !invulnerable(v) && meets(s, v)) {
      const n = w.events.length;
      const src =
          s.move === 'thunder'
            ? THUNDER
            : s.move === 'blaze'
              ? BLAZE
              : s.move === 'nip'
                ? BITTEN
                : (LOOSE[s.move] ?? def(w.f[s.owner]).moves[s.move] ?? def(w.f[s.owner]).moves.shot),
        end = s.hits <= 1,
        m = end && src.last ? { ...src, ...src.last, multi: undefined } : src;
      strike(
        w,
        s.owner,
        m,
        end && src.last?.damage ? src.last.damage : s.damage,
        Math.trunc((s.x + v.x) / 2),
        Math.min(s.y, v.y + 1500),
        (waits(s) ? v.x >= w.f[s.owner].x : s.vx > 0) ? 1 : -1,
        true,
      );
      if (waits(s)) {
        // One fire at a time: the next one waits until the feet have been pulled out of this one.
        if (s.move === 'blaze') for (const o of w.shots) if (o.move === 'blaze' && o.owner === s.owner) o.wait = Math.max(o.wait, 26);
        if (!MILD.has(s.move) && !(w.boss && s.owner)) w.events.push({ type: 'rung', by: s.owner, x: s.x, y: s.y });
        continue;
      }
      const back = w.events[n]?.type;
      if ((back === 'parry' || back === 'glance') && !LOOSE[s.move]) {
        if (back === 'glance') s.damage = Math.trunc((s.damage * 7) / 10);
        s.owner = (1 - s.owner) as 0 | 1;
        s.vx = -Math.trunc((s.vx * 5) / 4);
        s.vy = -s.vy;
        s.life = 90;
        s.move = 'shot';
        keep.push(s);
        continue;
      } // sent back to its maker
      if (LOOSE[s.move]) {
        s.spent = true;
        keep.push(s);
        continue;
      }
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
