import type { Full } from './pose';
import { Spring } from './spring';

type Aim = (bone: string, z: number, y: number, x: number) => void;
const between = (lo: number, hi: number, v: number) => Math.max(lo, Math.min(hi, v));

/** One wooden arm or one small wing: shoulder, elbow, fingers. What is further from the shoulder comes later and swings longer. */
class Arm {
  private up = new Spring();
  private out = new Spring();
  private tip = new Spring();
  rest() {
    this.up.rest();
    this.out.rest();
    this.tip.rest();
  }
  /** `y` = 1 for its left side. An arm that has gone up ahead opens to the side with a negative `up`. `up` 0..1, `out`, `elbow` in degrees, `fist` 0..1, `fall` = degrees the wind lifts it by, `quick` = a blow, which does not wait. */
  pose(aim: Aim, s: string, y: number, up: number, out: number, elbow: number, fist: number, fall: number, ticks: number, quick: boolean) {
    const [stiff, damp] = quick ? [0.86, 0.9] : [0.24, 0.42],
      high = between(-0.4, 1.5, up) * 98,
      u = this.up.to(high, stiff, damp, ticks),
      o = this.out.to(out, stiff, damp, ticks),
      lag = between(-46, 46, high - u) + between(-30, 30, fall),
      late = this.tip.to(lag + between(-40, 40, out - o), 0.2, 0.3, ticks);
    aim('wing' + s, up * 24 + o, 0, y * Math.max(out > 100 ? -40 : -8, u));
    aim('palm' + s, elbow - 0.5 * between(-40, 40, out - o), 0, -y * (lag * 0.7 + elbow * 0.12));
    aim('fing' + s, 0, 0, -y * (fist * 118 + late * 0.8));
  }
}
/** Both of them. They belong to the picture: the near one is on the side of those who watch. */
export class Arms {
  private near = new Arm();
  private far = new Arm();
  rest() {
    this.near.rest();
    this.far.rest();
  }
  pose(aim: Aim, now: Full, facing: number, fall: number, ticks: number, quick: boolean) {
    const near = facing > 0 ? -1 : 1,
      side = (y: number) => (y > 0 ? 'L' : 'R');
    this.near.pose(aim, side(near), near, now.wing + now.nearUp, now.nearOut, now.elbow, now.fist, fall, ticks, quick);
    this.far.pose(aim, side(-near), -near, now.wing + now.farUp, now.farOut, now.elbow, now.fist, fall, ticks, quick);
  }
}
