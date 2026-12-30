import { clamp } from './body';

/** How far somebody's body belongs to what he says. Letters are too quick for a body: it follows the words, softly. */
export class Words {
  on = false;
  /** degrees the head turns away from the other one, to those who watch */ aside = 0;
  /** how much of the body belongs to the words, 0..1 */ k = 0;
  /** how loud the word is now, and the same a moment later, for the ends of the limbs; 0..1 */ stress = 0;
  late = 0;
  protected turned = 0;
  private since = 0;
  rest() {
    this.on = false;
    this.k = this.since = this.stress = this.late = this.aside = this.turned = 0;
  }
  /** `after` = ticks of a gesture before the words get the body, `open` = how wide the lips are now. */
  follow(ticks: number, after: number, open: number) {
    this.since = this.on ? this.since + ticks : 0;
    this.k = clamp(this.k + (this.on && this.since > after ? 0.075 : -0.075) * ticks);
    this.turned += (this.aside - this.turned) * (1 - 0.93 ** ticks);
    this.stress += (Math.min(1, open * 1.7) - this.stress) * (1 - 0.88 ** ticks);
    this.late += (this.stress - this.late) * (1 - 0.8 ** ticks);
  }
}
