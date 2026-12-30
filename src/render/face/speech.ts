import { lipsAt, type Lips, type Phrase } from '../../utter';

/** Seconds since something began, as the ear hears it; nothing while there is no sound to follow. */
type Clock = () => number | undefined;
/** A call without letters: how long, how loud. */
export interface Cry {
  /** seconds from now */ at: number;
  dur: number;
  vol: number;
  clock?: Clock;
}

/** Anything that is heard, and how far it has got. The ear leads; without sound the ticks of the picture do. */
class Track<T> {
  private t: number;
  constructor(
    readonly what: T,
    wait: number,
    readonly end: number,
    private clock?: Clock,
  ) {
    this.t = -wait;
  }
  step(ticks: number) {
    return (this.t = this.clock?.() ?? this.t + ticks / 60);
  }
  get at() {
    return this.t;
  }
  get over() {
    return this.t > this.end;
  }
}

/** How a call opens the mouth: at once, for half of its length, and then it closes with the voice. */
export function cryAt({ at, dur, vol }: Cry, t: number) {
  const u = t - at + 0.03,
    rise = Math.min(0.08, dur * 0.25);
  if (u <= 0 || u >= dur) return 0;
  const k = Math.min(1, u / rise, (dur - u) / (dur * 0.45));
  return k * k * (3 - 2 * k) * Math.min(1, 0.42 + vol * 0.8);
}

/** The mouth of one beast as its voice moves it. */
export class Speech {
  /** what is being said */ readonly lips: Lips = { open: 0, round: 0, weight: 0 };
  /** how wide a call tears the jaw open, 0..1 */ cry = 0;
  /** it has something to say, or has just said it */ told = false;
  private line?: Track<Phrase>;
  private cries: Track<Cry>[] = [];
  /** seconds since the first letter; below nought = not yet */
  get at() {
    return this.line?.at ?? -1;
  }
  get talks() {
    return !!this.line;
  }
  /** `wait` = seconds until the first letter, `clock` counts from there. */
  say(p: Phrase | null, wait = 0, clock?: Clock) {
    this.line = p ? new Track(p, wait, p.dur, clock) : undefined;
    this.told = !!p;
  }
  /** `null` = the call breaks off. */
  call(c: Cry | null) {
    if (c) this.cries.push(new Track(c, 0, c.at + c.dur, c.clock));
    else this.cries.length = 0;
  }
  hush() {
    this.line = undefined;
    this.told = false;
    this.cries.length = this.cry = 0;
    this.lips.open = this.lips.round = this.lips.weight = 0;
  }
  tick(ticks: number) {
    const { line, lips } = this;
    if (line) lipsAt(line.what, line.step(ticks), lips);
    if (line?.over) this.line = undefined;
    if (!this.line) {
      const k = 0.6 ** ticks;
      lips.open *= k;
      lips.round *= k;
      lips.weight *= k;
    }
    this.cry = 0;
    for (const c of this.cries) this.cry = Math.max(this.cry, cryAt(c.what, c.step(ticks)));
    if (this.cries.some((c) => c.over)) this.cries = this.cries.filter((c) => !c.over);
  }
}
