import { Camera } from './camera';
import { Rig } from '../rig';
import * as THREE from 'three/webgpu';
import type { Element, Fighter, World } from '../../sim/types';
import { rite } from '../../sim/scene';
import { inStrip } from '../../sim/hazard';
import { ASCEND, BOUND, BREAK, DROWSE, LEASH, STAGE } from '../../sim/constants';
import { MM } from '../units';
import { weight } from '../../weight';
import { deeds as below } from '../../kin/mole/show';
import { deeds as abroad } from '../../kin/wyrm/show';
import { Hydra } from '../hydra';
import { Brute } from '../brute';
import { LANDS } from '../lands';
import { showFor, showOf, type Beat } from '../show';
import { PALETTE } from '../fx/pool';
import { CHARS } from '../../sim/chars';
import { def, denned, hush, moveOf, stageOf } from '../../sim/fighter';

/** Height and tilt of the light that a heavy blow leaves in the air. */
const ARCS: Record<string, readonly [number, number]> = {
  heavy: [1.4, 0],
  airHeavy: [1.4, 0],
  wing: [1.4, 0],
  whirl: [1.4, 0],
  reply: [1.4, 0],
  sweep: [0.3, -0.3],
  lift: [1.7, 1],
  crown: [1.6, -1.1],
  butt: [1.6, -1.1],
  tail: [0.95, -0.12],
  hook: [1.5, 0.25],
  rake: [1.2, 0.9],
};

/** How far a thread between two hands hangs: never across the face that is just about to speak, but under the chin. */
export function slack(a: Point, b: Point, mouth: Point) {
  const least = 0.1,
    k = (mouth.x - a.x) / (b.x - a.x || 1e-6);
  if (k <= 0.04 || k >= 0.96) return least;
  const line = a.y + (b.y - a.y) * k,
    over = line - mouth.y,
    // a thread high above the head bothers nobody
    near = Math.max(0, Math.min(1, (0.62 - over) / 0.2));
  return Math.max(least, Math.min(0.75, ((over + 0.2) / (4 * k * (1 - k))) * near));
}
interface Point {
  x: number;
  y: number;
}

/** Turns what the rules report into effects, sounds of the camera and small dances of the young. */
export class Report extends Camera {
  protected root = new THREE.Vector3();
  protected tip = new THREE.Vector3();
  bolt = 0;
  night = 0;
  protected memo = [{ x: 0 }, { x: 0 }];
  protected acted = 0;
  /** Called once for every tick of the simulation, so that a slow screen misses no effect. */
  events(w: World) {
    this.happen(w);
    this.epics.tick(w, this);
    this.play(w);
    const holy = rite(w);
    if (holy) this.ascend(w, holy);
  }
  private landed: { by: 0 | 1; x: number; y: number; element: Element; power: number; dir: number; mid: number }[] = [];
  /** Sparks fly from where the fist really is, and that is known only once the bodies have taken their places. */
  protected sparks() {
    for (const s of this.landed) {
      const r = this.rigs[s.by];
      let { x, y } = s;
      if (r instanceof Rig && r.blade(this.root, this.tip)) {
        const way = this.tip.x + s.dir * r.beyond,
          far = s.dir > 0 ? Math.min(way, s.mid) : Math.max(way, s.mid); // never behind the back of the one who is struck
        if (Math.abs(far - x) < 1.3 && Math.abs(this.tip.y - y) < 1) {
          x = far;
          y = this.tip.y;
        }
      }
      this.fx.impact(x, y, s.element, s.power, s.dir);
    }
    this.landed.length = 0;
  }
  /** Turns this tick's simulation events into pictures. */
  protected happen(w: World) {
    const { fx } = this;
    this.peril.show(w.hazard?.ground);
    if (w.hazard?.ground === 'mere' && w.tick % 3 === 0)
      for (const f of w.f)
        if (
          f.y === 0 &&
          Math.abs(f.vx) > 9 &&
          ['idle', 'crouch', 'guard', 'hit', 'blockstun', 'down', 'attack', 'back'].includes(f.state) &&
          inStrip(w.hazard, f.x, STAGE)
        )
          fx.skid(f.x * MM, f.vx);
    for (const f of w.f) {
      // sleep is seen before it comes: sand in the eyes first, then breath in rings
      const x = f.x * MM,
        y = (f.y + (def(f).height * 9) / 10) * MM;
      if (denned(f)) fx.slumber(x, f.lair / 220, f.facing, f.t);
      if (f.asleep) fx.slept(x + f.facing * 0.25, y - 0.25, f.t, f.facing);
      else if (f.drowse > 25 && w.tick % 2 === 0 && f.state !== 'ko') fx.drowsy(x, y, f.drowse / DROWSE);
    }
    for (const e of w.events) {
      if (e.type === 'boss') {
        const giant = this.rigs[1];
        (giant instanceof Hydra ? abroad : below)[e.what]?.(this, e.x * MM, e.y * MM, e.k);
        if (giant instanceof Hydra && e.what === 'bound') giant.forge(e.k);
        if (giant instanceof Brute) {
          if (e.what === 'gulp') giant.swallow(e.k);
          if (/rap|sip|sated/.test(e.what)) giant.strike(e.what === 'sip' ? 0.3 : e.k);
        }
      }
      const [at, hard] = weight(w, e);
      if (hard) {
        this.stage.strike(at * MM, hard);
        LANDS[this.stage.place!].struck(fx, at * MM, hard);
        if (hard > 0.7) for (const c of this.cubs) if (Math.abs(c.group.position.x - at * MM) < 1.5) c.duck();
      }
      if (e.type === 'hit' && w.f[e.by].move === 'super' && w.f[e.by].state === 'attack') showFor(w.f[e.by]).chain?.(this, e, w.f[e.by]);
      else if (e.type === 'rimed') {
        fx.shock(e.x * MM, e.y * MM, PALETTE.frost.core, 1.5, 0.3);
        fx.splinters(e.x * MM, e.y * MM, 10, 0, 4);
      } else if (e.type === 'laid') {
        fx.knock(e.x * MM, 0.7);
        this.shake = Math.max(this.shake, 0.08);
      } else if (e.type === 'rung') {
        fx.splash(e.x * MM, 1.2);
        fx.bell(e.x * MM, 1, 0.7);
        this.punch = Math.max(this.punch, 0.5);
        this.shake = Math.max(this.shake, 0.16);
      } else if (e.type === 'thunder') {
        fx.thunder(e.x * MM, 1);
        this.bolt = Math.max(this.bolt, 0.6);
        this.shake = Math.max(this.shake, 0.17);
        this.punch = Math.max(this.punch, 0.22);
      } else if (e.type === 'lull') {
        fx.sand(e.x * MM, e.y * MM, 5, 0.8);
      } else if (e.type === 'nod') {
        fx.shock(e.x * MM, e.y * MM, PALETTE.hush.mid, 1.6, 0.5);
        fx.down(e.x * MM, e.y * MM, 7, 2);
        this.night = Math.max(this.night, 0.5);
      } else if (e.type === 'wake') {
        fx.woken(e.x * MM, e.y * MM, !!e.n);
        if (e.n) this.punch = Math.max(this.punch, 0.6);
      } else if (e.type === 'glance') {
        fx.glance(e.x * MM, e.y * MM, w.f[e.by].facing);
        this.punch = Math.max(this.punch, 0.35);
        this.shake = Math.max(this.shake, 0.06);
      } else if (e.type === 'kindle') {
        fx.hoof(e.x * MM, w.f[e.by].facing);
      } else if (e.type === 'tie') {
        fx.stitch(e.x * MM, e.y * MM, 0.6, 0.45);
        fx.fluff(e.x * MM, e.y * MM, 10, 3);
      } else if (e.type === 'snap') {
        fx.snap(e.x * MM, e.y * MM);
      } else if (e.type === 'ewe') {
        this.shake = Math.max(this.shake, 0.09);
      } else if (e.type === 'howl') {
        const m = this.rigs[e.by].mouth;
        fx.howl(m.x, m.y + 0.1, w.f[e.by].facing, 4, 1.4);
        fx.shock(e.x * MM, 0.05, PALETTE.pack.mid, 3.4, 0.7, true);
        this.night = Math.max(this.night, 0.55);
      } else if (e.type === 'fury') {
        const m = this.rigs[e.by].mouth;
        fx.fury(m.x - w.f[e.by].facing * 0.2, m.y + 0.12, w.f[e.by].facing);
        this.punch = Math.max(this.punch, 0.4);
        this.shake = Math.max(this.shake, 0.08);
      } else if (e.type === 'hound') {
        this.shake = Math.max(this.shake, 0.05);
      } else if (e.type === 'gum') {
        fx.drip(e.x * MM, e.y * MM, 14, 1.8);
        fx.shock(w.f[1 - e.by].x * MM, 0.05, PALETTE.resin.mid, 1.3, 0.3, true);
      } else if (e.type === 'crack') {
        fx.amber(e.x * MM, e.y * MM, 22, w.f[e.by].facing, 8);
        fx.shock(e.x * MM, e.y * MM, PALETTE.resin.core, 1.9, 0.3);
        this.punch = Math.max(this.punch, 0.55);
        this.shake = Math.max(this.shake, 0.14);
      } else if (e.type === 'dry') {
        fx.amber(e.x * MM, 0.3, 5, 0, 2);
      } else if (e.type === 'kick') {
        const x = e.x * MM;
        fx.shock(x, e.y * MM, PALETTE.resin.mid, 1.2, 0.24);
        fx.needles(x, e.y * MM, 10, 4, w.f[e.by].move === 'super' ? w.f[e.by].facing : -Math.sign(x));
        this.shake = Math.max(this.shake, 0.06);
      } else if (e.type === 'doze') {
        fx.cell(e.x * MM, e.y * MM, 0.3 + e.n / 900, 0.34, e.n > 150);
        fx.spill(e.x * MM, e.y * MM, 5 + Math.round(e.n / 24), 1.2);
        this.shake = Math.max(this.shake, 0.05);
      } else if (e.type === 'rouse') {
        const k = Math.min(1, e.n / 220);
        fx.shock(e.x * MM, 0.05, PALETTE.honey.mid, 2 + 2.4 * k, 0.5, true);
        fx.dust(e.x * MM, 10 + Math.round(12 * k), 1.4 + k);
        if (k > 0.3) {
          fx.cell(e.x * MM, e.y * MM + 0.2, 0.5 + 0.3 * k, 0.5, true);
          fx.debris(e.x * MM, Math.round(8 * k));
        }
        this.shake = Math.max(this.shake, 0.08 + 0.16 * k);
        this.punch = Math.max(this.punch, 0.3 + 0.6 * k);
      } else if (e.type === 'heat') {
        const t = this.rigs[e.by].hand;
        fx.clang(t.x, t.y, 0.45 + 0.18 * e.n);
        this.punch = Math.max(this.punch, 0.2);
      } else if (e.type === 'vent') {
        fx.vented(e.x * MM, e.y * MM, e.n, w.f[e.by].facing);
        this.punch = Math.max(this.punch, 0.35 * e.n);
        this.shake = Math.max(this.shake, 0.08 * e.n);
        if (e.n > 2) this.hop(2.4);
      } else if (e.type === 'steal') {
        const a = w.f[e.by];
        fx.drain(e.x * MM, e.y * MM, a.x * MM, (a.y + (def(a).height * 6) / 10) * MM, 6 + Math.round(e.n / 12));
      } else if (e.type === 'bind') {
        const v = w.f[1 - e.by];
        fx.shackle(v.x * MM, v.y * MM, (BOUND + 8) / 60);
        this.punch = Math.max(this.punch, 0.7);
        this.shake = Math.max(this.shake, 0.18);
      } else if (e.type === 'mirror') {
        fx.pane(e.x * MM, e.y * MM, w.f[e.by].facing);
        this.punch = Math.max(this.punch, 1);
        this.bolt = Math.max(this.bolt, 0.6);
        this.shake = Math.max(this.shake, 0.12);
      }
      if (e.type === 'hit') {
        const pw = e.heavy ? Math.min(1.25, 0.55 + e.damage / 160) : 0.22;
        const v = w.f[1 - e.by],
          up = (e.y - v.y) / def(v).height;
        const b = this.rigs[1 - e.by].blow;
        b.zone = w.f[e.by].move === 'throw' ? 3 : up > 0.54 ? 0 : up > 0.34 ? 1 : 2;
        b.hard = e.heavy;
        b.side = -b.side;
        this.landed.push({ by: e.by, x: e.x * MM, y: e.y * MM, element: e.element, power: pw, dir: e.dir, mid: v.x * MM });
        // the light of the blow itself does most of it now, and it has a side it comes from
        this.rigs[1 - e.by].hitFlash(this.opt.flash ? 0.3 : 0.16, e.heavy ? 0.12 : 0.07);
        if (e.heavy) this.cheer(w, e.by);
        this.shake = Math.max(this.shake, pw * 0.24);
        if (e.heavy) {
          this.punch = Math.max(this.punch, pw * 0.5);
          if (e.damage > 90) {
            if (e.element === 'frost') fx.splinters(e.x * MM, e.y * MM, 14, e.dir, 7);
            else fx.debris(e.x * MM, 9);
          }
        }
      } else if (e.type === 'block' || e.type === 'armor') {
        fx.block(e.x * MM, e.y * MM);
        this.shake = Math.max(this.shake, 0.05);
      } else if (e.type === 'parry') {
        fx.parry(e.x * MM, e.y * MM);
        this.punch = Math.max(this.punch, 0.9);
        this.shake = Math.max(this.shake, 0.08);
      } else if (e.type === 'break') {
        fx.shatter(e.x * MM, e.y * MM, '#ff8a4a');
        this.shake = 0.3;
        this.punch = 0.7;
      } else if (e.type === 'string') {
        const q = PALETTE[CHARS[w.f[e.by].char].element];
        fx.shatter(e.x * MM, e.y * MM, q.mid);
        fx.shock(e.x * MM, e.y * MM, q.core, 3.1, 0.42);
        fx.shock(e.x * MM, 0.05, q.mid, 3, 0.5, true);
        this.punch = Math.max(this.punch, 1);
        this.shake = Math.max(this.shake, 0.26);
        showFor(w.f[e.by]).cues.string?.(this, e.x * MM, e.y * MM, w, { ...e, type: 'beat', id: 'string' });
        this.hop(2.4);
      } else if (e.type === 'burst') {
        fx.shatter(e.x * MM, e.y * MM, PALETTE[CHARS[w.f[e.by].char].element].mid);
        this.shake = 0.24;
        this.punch = 0.6;
      } else if (e.type === 'wall') {
        const x = e.x * MM;
        fx.shatter(x, e.y * MM, '#8fd0ff');
        fx.debris(x, 14);
        fx.dust(x, 10);
        this.shake = 0.36;
        this.rigs[e.by].hitFlash(0.3, 0.12);
      } else if (e.type === 'land') {
        const f = w.f[e.by],
          x = f.x * MM;
        if (f.state === 'attack' && f.move === 'dive') {
          const el = CHARS[f.char].element;
          fx.crater(x + (el !== 'ember' ? f.facing * 0.4 : 0), el);
          this.shake = Math.max(this.shake, el === 'ember' || el === 'honey' ? 0.34 : el === 'hum' ? 0.26 : 0.16);
          if (el === 'ember' || el === 'honey') this.punch = Math.max(this.punch, 0.35);
        } else showFor(f).land(this, x);
      } else if (e.type === 'jump') fx.dust(w.f[e.by].x * MM, showFor(w.f[e.by]).jump, 0.8);
      else if (e.type === 'dash') fx.dust(w.f[e.by].x * MM, 7, 1.3);
      else if (e.type === 'fall') showFor(w.f[e.by]).fall(this, w.f[e.by].x * MM);
      else if (e.type === 'shotEnd') {
        fx.impact(e.x * MM, e.y * MM, CHARS[w.f[e.by].char].element, 0.3, 1);
        if (e.y < 120) {
          const c = PALETTE[CHARS[w.f[e.by].char].element].mid;
          fx.shock(e.x * MM, 0.05, c, 1.5, 0.3, true);
          fx.scar(e.x * MM, 0.1, 0.9, 0.2, c, 0.8);
          fx.debris(e.x * MM, 4);
        }
      } else if (e.type === 'surge' && (w.f[e.by].form === 2 || w.grand)) {
        this.stage.dramaColor.value.set(this.gleam(w.f[e.by]));
        this.shake = 0.12;
        this.told = 0;
        fx.dust(w.f[e.by].x * MM, 10, 1.4);
      } else if (e.type === 'surge') {
        this.stage.dramaColor.value.set(PALETTE[CHARS[w.f[e.by].char].element].deep);
        const f = w.f[e.by],
          p = PALETTE[CHARS[f.char].element];
        this.shake = 0.2;
        fx.shock(f.x * MM, 0.05, p.mid, 4.5, 0.6, true);
        fx.shock(f.x * MM, 1.4, p.core, 3, 0.4);
        fx.debris(f.x * MM, 16);
        fx.dust(f.x * MM, 16, 2);
      } else if (e.type === 'roar') {
        const f = w.f[e.by],
          p = PALETTE[CHARS[f.char].element];
        this.shake = 0.1;
        fx.shock(f.x * MM, 0.06, p.mid, 3.2, 0.7, true);
        fx.dust(f.x * MM, 12, 1.6);
      } else if (e.type === 'beat') this.beat(w, e);
      else if (e.type === 'omen' || e.type === 'erupt' || e.type === 'scald') {
        const q = this.peril.event(e, fx);
        this.shake = Math.max(this.shake, q.shake);
        this.punch = Math.max(this.punch, q.punch);
        this.bolt = Math.max(this.bolt, q.bolt);
        if (e.type === 'scald' && !e.blocked) this.rigs[e.on].hitFlash(this.opt.flash ? 0.5 : 0.2, 0.12);
        if (e.type === 'erupt') this.hop(2.6);
      } else if (e.type === 'super') {
        const f = w.f[e.by],
          q = PALETTE[CHARS[f.char].element];
        this.stage.dramaColor.value.set(q.deep);
        this.shake = Math.max(this.shake, 0.12);
        this.punch = Math.max(this.punch, 0.4);
        fx.shock(f.x * MM, f.y * MM + 1.2, q.mid, 2.6, 0.45);
        if (!f.y) {
          fx.shock(f.x * MM, 0.05, q.mid, 3.6, 0.5, true);
          fx.dust(f.x * MM, 10, 1.4);
        }
      } else if (e.type === 'finale' || e.type === 'doom') this.stage.dramaColor.value.set(PALETTE[CHARS[w.f[e.by].char].element].deep);
      else if (e.type === 'ko') {
        this.verdict(w);
        this.punch = 1;
        this.shake = 0.4;
      }
    }
    for (const i of [0, 1] as const) {
      const f = w.f[i],
        m = moveOf(f),
        el = CHARS[f.char].element,
        x = f.x * MM,
        y = f.y * MM,
        d = f.facing,
        show = showFor(f),
        big = show.size;
      if (f.state === 'taunt' && f.t > 12 && w.tick % 2 === 0) fx.aura(x, y, 2 * big, el, false);
      // a statue does not burn
      const cold = w.doom && ['play', 'done'].includes(w.doom.stage) && w.f[w.doom.by] !== f;
      if (f.surge > 0 && !cold && w.tick % 2 === 0) fx.aura(x, y, 2.2 * big, el, f.state === 'surging');
      if (f.tied && !w.sceneOn) {
        // From her hand to his chest; it hangs while he is near and hums when he pulls.
        const far = Math.abs(w.f[1 - i].x - f.x),
          tight = Math.min(1, far / LEASH);
        fx.strand(
          `tie${i}`,
          { ...this.rigs[1 - i].hand },
          { ...this.rigs[i].core, z: 0.3 },
          0.7 * (1 - tight) + 0.03,
          far > LEASH ? 0.035 : 0.008,
          0.015,
        );
      }
      if (f.rime && !w.sceneOn && w.tick % (22 - f.rime * 6) === 0) fx.aura(x, y, 1.9, 'frost', f.rime > 2);
      if (f.gum && !w.sceneOn) fx.gummed(i, x, y, Math.min(1, f.gum / 90));
      const own = this.rigs[i];
      if (own instanceof Rig && own.yarn && !own.small) {
        const [a, b] = own.ends;
        fx.strand(
          `yarn${i}`,
          { ...a },
          { ...b },
          own.yarn === 1 ? slack(a, b, own.mouth) : 0.02,
          own.yarn === 1 ? 0.004 : 0.02,
          own.yarn === 1 ? 0.006 : 0.011,
        );
      }
      const still = { k: this, w, f, x, y, d, rig: this.rigs[i], tip: this.tip, memo: this.memo[i] };
      show.always?.(still);
      if (!m) continue;
      const act = { ...still, m, st: stageOf(m, f.t), n: f.t - m.startup };
      // The world is still before a super strike; only the element moves.
      if (m.cost && w.freeze && w.freezeBy === i) {
        const k = 1 - w.freeze / hush(m);
        // an epic strike gathers in a way of its own, see src/cast/<name>/epic.ts
        if (m.id === 'epic') fx.gather(this.rigs[i].core, el, k);
        else show.hush(act, k);
      }
      if (w.hitstop || w.freeze) continue;
      const arc = m.heavy && f.t === m.startup && ARCS[m.id];
      if (arc) fx.arc(x + d * 0.35 * big, y + arc[0] * big, d, 1.3 * big, arc[1], el);
      if (m.id !== 'finale' || !w.sceneOn) show.moves[m.id]?.(act);
    }
  }
  /** Every cub has its own kind in the ring: it is glad with it and winces with it. The others enjoy every heavy blow. */
  private cheer(w: World, by: number) {
    const [mine, foe] = [w.f[by].char, w.f[1 - by].char];
    for (const c of this.cubs)
      if (c.char === foe && mine !== foe) c.feel('pain', 0.45);
      else c.hop();
  }
  private verdict(w: World) {
    const { winner: n } = w;
    for (const c of this.cubs)
      if (n >= 0 && c.char === w.f[1 - n].char && c.char !== w.f[n].char) c.feel('weary', 3.2);
      else {
        c.hop(3.6);
        if (n >= 0 && c.char === w.f[n].char) c.rejoice(2.6);
      }
  }
  hop(v?: number) {
    for (const c of this.cubs) c.hop(v);
  }
  /** Pictures for the cues of a throw or a finale. */
  protected beat(w: World, e: Beat) {
    const x = e.x * MM,
      { char } = w.f[e.by];
    showFor(w.f[e.by]).cues[e.id]?.(this, x, e.y * MM, w, e);
    if (e.id === 'crash') {
      this.fx.crash(x, CHARS[char].element);
      this.shake = 0.62;
      this.punch = 1.2;
      this.bolt = 1;
      this.hop(3.4);
    }
  }
  /** Steady effects of a finale, once per tick of its score. */
  protected play(w: World) {
    const t = w.sceneOn && w.sceneMove === 'finale' ? w.scene : 0;
    if (!t || t === this.acted) {
      if (!t) this.acted = 0;
      return;
    }
    this.acted = t;
    const a = w.f[w.sceneBy],
      v = w.f[1 - w.sceneBy];
    showOf(a.char).finale({ k: this, t, a, v, ax: a.x * MM, ay: a.y * MM, vx: v.x * MM, rig: this.rigs[w.sceneBy] });
  }
  protected told = 0;
  /** What the light of an ascension looks like: his own element, then cold steel, and gold for the last one. */
  protected gleam(f: Fighter) {
    return f.form === 2 ? '#ffd98a' : f.form === 1 ? '#a8ecff' : PALETTE[CHARS[f.char].element].mid;
  }
  /** The ascension, moment by moment. */
  protected ascend(w: World, t: number) {
    const { fx } = this,
      f = w.f[w.freezeBy],
      rig = this.rigs[w.freezeBy],
      el = CHARS[f.char].element,
      { rite } = showOf(f.char),
      x = f.x * MM;
    if (t < this.told) this.told = 0;
    for (let i = this.told + 1; i <= t; i++) {
      if (i === 24) fx.beam(x, (BREAK - 24) / 60, ((ASCEND - BREAK) / 60) * 0.7, f.form === 2 ? rite.light : this.gleam(f));
      if (i > 4 && i < BREAK - 4) fx.gather(rig.core, el, i / BREAK);
      // plates are fitted from the feet up, one ring of light after another
      if (f.form === 1 && i > 10 && i < BREAK && i % 7 === 0)
        fx.shock(x, 0.15 + ((i - 10) / (BREAK - 10)) * 2.3, '#a8ecff', 1.5, 0.3, true);
      if (i === 16 || i === 32 || i === 46 || i === 55) {
        const s = i === 32 ? 1 : i === 46 ? -1.5 : i === 16 ? -1 : 1.4;
        rite.sign(this, x + s * 1.1, i);
        this.bolt = Math.max(this.bolt, 0.6);
        this.shake = Math.max(this.shake, 0.1);
      }
      if (i === BREAK) {
        fx.unfold(x, rig.core.y, el);
        this.bolt = 1;
        this.punch = 1.1;
        this.shake = 0.4;
        this.hop(3.8);
      }
      if (i > BREAK && i < ASCEND - 8 && i % 2) fx.plume(x, rig.core.y, el);
      if (i === ASCEND - 3) {
        fx.shock(x, 0.05, this.gleam(f), 3.4, 0.45, true);
        rite.down(this, x);
      }
    }
    this.told = t;
  }
}
