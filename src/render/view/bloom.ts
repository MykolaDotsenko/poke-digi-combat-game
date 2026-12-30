import { GATHER, PROUD, type Quest, type QuestEvent } from '../../quest';
import { ASCEND, BREAK } from '../../sim/constants';
import { CHARS } from '../../sim/chars';
import { PALETTE } from '../fx/pool';
import { MM } from '../units';
import type { Aim } from './camera';
import { Wayside } from './wayside';

const clamp = (v: number) => Math.max(0, Math.min(1, v)),
  ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));

/** Growing up on the way: the country darkens, light runs together from everywhere, and somebody else stands where he has stood. */
export abstract class Bloom extends Wayside {
  private risen = -1;
  /** How far the day has given way to him, 0..1. */
  protected eclipse(q: Quest) {
    if (q.phase !== 'grow') return 0;
    if (!q.w.grand) return 0.9 * ease(q.phaseT / 70);
    return q.w.freeze > ASCEND - BREAK ? 0.95 : q.w.freeze > 0 ? 0.5 : 0.15;
  }
  /** What the light does before the shape gives way, tick by tick. */
  protected ripen(q: Quest) {
    if (q.phase !== 'grow' || q.w.freeze || q.phaseT === this.risen) return;
    this.risen = q.phaseT;
    const f = q.w.f[0],
      { fx } = this,
      x = f.x * MM,
      el = CHARS[f.char].element,
      p = PALETTE[el],
      { core } = this.rigs[0],
      t = q.phaseT;
    if (q.w.grand) {
      if (t < PROUD - 20 && t % 3 === 0) fx.plume(x, core.y, el);
      return;
    }
    const k = clamp(t / GATHER);
    if (t > 24) fx.gather(core, el, k * 0.85);
    // the ground answers, each time sooner than the last
    const beat = t < 60 ? 30 : t < 105 ? 15 : 8;
    if (t > 20 && t % beat === 0) {
      fx.shock(x, 0.05, k > 0.6 ? p.core : p.mid, 1.4 + k * 2.6, 0.45, true);
      this.shake = Math.max(this.shake, 0.03 + k * 0.09);
    }
    // whatever lies about begins to rise
    if (t > 40 && t % 2)
      fx.fleck({ x: x + (Math.random() - 0.5) * 7, y: 0.1, z: (Math.random() - 0.5) * 2 }, 1, p.mid, 0.3, -2.6 - k * 3, 0.04);
  }
  /** The camera goes round him: his eyes first, then from below into the pillar of light, and slowly out from the new face. */
  protected unveil(q: Quest, holy: number, low: number): Aim {
    const f = q.w.f[0],
      d = f.facing,
      x = f.x * MM,
      tall = this.cam.aspect < 1,
      far = Math.max(1, 1.3 / this.cam.aspect),
      big = f.form === 2 ? 1.18 : f.form < 0 ? 0.72 : 1,
      // the name stands on the left, so he makes room for it
      aside = tall ? 0 : -0.9;
    if (!q.w.grand) {
      // a cub is small, so everything goes on lower and nearer
      const k = ease(q.phaseT / GATHER),
        near = f.form < 0 ? 3.3 : 4.5;
      return {
        x: x + d * 0.25 * (1 - k),
        y: low + (f.form < 0 ? 0.72 : 1.5) - k * 0.15,
        z: (near + k * 1.5) * (tall ? 1.5 : 1),
        turn: d * (-0.62 + k * 0.5),
        up: 0.1 - k * 0.6,
        rate: 4.5,
      };
    }
    if (holy && holy < BREAK) return { x, y: low + 1.7, z: 6 * far, turn: d * (-0.12 + holy * 0.004), up: -1.1, rate: 5 };
    if (holy) {
      const k = (holy - BREAK) / (ASCEND - BREAK);
      return {
        x: x + aside * Math.min(1, k * 2),
        y: low + 2.1 - k * 0.45,
        z: (7.6 + k * 0.4) * far,
        turn: d * (0.12 + k * 0.42),
        up: -1.1 + k * 0.6,
        rate: 9,
      };
    }
    const k = ease(q.phaseT / PROUD);
    return {
      x: x + aside,
      y: low + 1.5 * big + k * 0.15,
      z: (5.4 + k * 2.6) * big * (tall ? 1.55 : 1),
      turn: d * (0.5 - k * 0.72),
      up: -0.45 + k * 0.5,
      rate: 5,
    };
  }
  protected sight(e: QuestEvent) {
    if (e.type !== 'growth') return super.sight(e);
    const { fx } = this,
      f = this.quest!.w.f[0],
      p = PALETTE[CHARS[f.char].element],
      x = e.x * MM;
    if (e.what === 'crowd') {
      for (const s of [-1, 1]) fx.powder(x + s * 4.6, 0.2, 0, 14, 1.4, '#8d97b8');
      this.shake = Math.max(this.shake, 0.08);
    } else if (e.what === 'call') {
      this.risen = -1;
      fx.shock(x, 0.05, p.mid, 3, 0.6, true);
      this.punch = Math.max(this.punch, 0.3);
    } else if (e.what === 'stand') {
      fx.dust(x, 14, 1.5);
    } else {
      // over the whole country, as far as one can see
      for (let i = 0; i < 3; i++) fx.shock(x, 0.05 + i * 0.5, i ? p.core : p.mid, 16 - i * 3, 0.9 + i * 0.15, true);
      fx.shock(x, 1.3, p.core, 7, 0.5);
      fx.spray(x, 0.6, 50, p.mid, 14, 3, 0.7);
      for (let i = 0; i < 10; i++) fx.plume(x, 1.4, CHARS[f.char].element, 3);
      this.punch = 1;
      this.shake = Math.max(this.shake, 0.3);
      this.hop(2.4);
    }
  }
}
