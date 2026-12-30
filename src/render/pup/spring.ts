/** A light thing on a spring: ears, tail, down. */
export class Spring {
  at = 0;
  private v = 0;
  to(goal: number, stiff: number, damp: number, ticks: number) {
    for (let i = 0; i < Math.min(4, ticks); i++) {
      this.v += (goal - this.at) * stiff - this.v * damp;
      this.at += this.v;
    }
    return this.at;
  }
  rest() {
    this.at = this.v = 0;
  }
}
