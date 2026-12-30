import type { Fighter } from '../sim/types';
import { Words } from './words';
import { Shape, bend, blend, ease, grounded, twist, under } from './body';
import { footed } from './moves';
import { mannerOf, type Speaks } from './manner';
import { EASE } from './poses';

/** One hand, a little, as everybody does it: the far one (4 to 6), because the near one (7 to 9) holds the weapon. */
const PLAIN: Speaks = {
  beat: [
    [4, 14],
    [5, 26],
  ],
};

/** Words need a face. While somebody speaks before a fight, his guard waits. */
export class Parley extends Words {
  /** `open` = how wide the lips are now. */
  tick(ticks: number, f: Fighter, open: number) {
    this.follow(ticks, mannerOf(f.char).speaks?.after ?? 15, open);
  }
  shape(f: Fighter, time: number, aim: Shape) {
    const k = ease(this.k);
    if (k < 0.004) return;
    const m = mannerOf(f.char),
      { beat, hold = [], head = [0, 0, 0], nod = 5, feet = [0.24, -0.2] } = m.speaks ?? PLAIN;
    const out = this.own;
    out.copy(grounded(m.poses.ease ?? EASE));
    const sway = Math.sin(time * 1.3);
    bend(out, 1, 0.8 * sway, 1.4 * sway);
    for (const [j, a, b = 0] of hold) bend(out, j, a, b);
    beat.forEach(([j, a, b = 0]) => {
      const w = j !== 4 && j !== 7 ? this.late : this.stress;
      bend(out, j, a * w, b * w);
    });
    bend(out, 2, 2.5 * this.late);
    bend(out, 3, head[0] + nod * this.stress, head[2] + 2 * sway);
    twist(out, 3, head[1] + this.turned + 3 * Math.sin(time * 0.8));
    footed([feet[0], feet[1], 0], out);
    out.look = 0.45;
    under.copy(aim);
    blend(under, out, k, aim);
    aim.look = under.look + (0.45 - under.look) * k;
    aim.jaw = under.jaw * (1 - k);
    aim.squint = under.squint * (1 - k);
    if (k > 0.5 || under.captured) aim.captured = true;
  }
  private own = new Shape();
}
