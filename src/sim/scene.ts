import type { Fighter, World } from './types';
import { WALL, below } from './giant';
import { bared } from './wyrm';
import { ASCEND, DEN_GAP, FORM_POWER, MAX_GAP, PARRY, SPACE, STAGE } from './constants';
import { carry, grabScore, grabSide } from './grip';
import { SCORE, place } from './finale';
import { rulesOf } from './rules';
import { set } from './state';
import { charge, def, defends, invulnerable, maxHp, moveOf, rim, stageOf } from './fighter';
import { DANGER, brew, inStrip } from './hazard';

/** What happens to both at once: throws and finales, the ascension, bodies that must not overlap. */

/** How far the ascension has come: 0 = none is under way. */
export const rite = (w: World) => {
  const f = w.f[w.freezeBy];
  return w.freeze > 0 && f.state === 'surging' && (f.form === 2 || w.grand) ? Math.max(1, ASCEND - w.freeze + 1) : 0;
};

/** One tick of a finale that has landed. The last blow hands both fighters back to the ordinary rules. */
export function scene(w: World) {
  const by = w.sceneBy,
    a = w.f[by],
    v = w.f[1 - by],
    dir = w.sceneDir,
    thrown = w.sceneMove === 'throw',
    s = thrown ? grabScore(a) : SCORE[a.char],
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
      [side, vx, vy] = thrown ? [grabSide(a), 44, 62] : rules.finale.away;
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

export function separate(w: World) {
  if (w.boss?.kind === 'wyrm') {
    // Heads come and go over the floor; one that lies on it can only be walked up to.
    const [p, h] = w.f,
      way = p.x - h.x;
    if (h.y < 500 && bared(h) && h.move !== 'sweep' && p.y < 900 && Math.abs(way) < 1150)
      p.x += (way < 0 ? -1 : 1) * Math.min(60, 1150 - Math.abs(way));
    p.x = Math.max(-rim(w), Math.min(rim(w), p.x));
    return;
  }
  const [a, b] = w.f,
    through = (f: Fighter) => {
      const m = moveOf(f);
      return !!m?.pass && stageOf(m, f.t) === 1;
    };
  // The giant is a hill even when he sleeps.
  const solid = (f: Fighter) => (w.boss && f === w.f[1]) || (f.state !== 'down' && f.state !== 'ko' && f.state !== 'launched');
  if (solid(a) && solid(b) && !through(a) && !through(b) && Math.abs(a.y - b.y) < 1500) {
    // the little one may be stood over
    const need = ((def(a).width + def(b).width) >> 1) + (w.boss?.kind === 'mole' && w.boss.stage === 3 ? 150 : SPACE),
      gap = b.x - a.x,
      dist = Math.abs(gap);
    if (dist < need && !(w.boss && below(b))) {
      const push = (need - dist + 1) >> 1,
        dir = gap > 0 || (gap === 0 && a.facing > 0) ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
    }
  }
  const most = w.boss ? DEN_GAP : MAX_GAP,
    edge = rim(w);
  a.x = Math.max(-edge, Math.min(edge, a.x));
  const far = w.boss ? edge - WALL : edge;
  b.x = Math.max(-far, Math.min(far, b.x));
  // Keep both on screen.
  if (Math.abs(a.x - b.x) > most) {
    const mid = (a.x + b.x) >> 1,
      h = most >> 1;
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
export function outbreak(w: World) {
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
