import { D, DASH, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U, type GameEvent, type World } from '../sim/types';
import { STRINGS, depth, type Str } from '../sim/strings';
import { METER, SUPER } from '../sim/constants';

type Name = (bit: number) => string;
type Dummy = 'still' | 'hits' | 'guards';
interface Lesson {
  task: string;
  how: (n: Name) => string;
  dummy?: Dummy;
  meter?: 'full' | 'once' | 'half';
  times?: number;
  done: (w: World, e: GameEvent[]) => boolean;
}
const by0 = (e: GameEvent[], type: GameEvent['type']) => e.some((x) => x.type === type && 'by' in x && x.by === 0);
const used = (e: GameEvent[], move: string) => e.some((x) => x.type === 'swing' && x.by === 0 && x.move === move);

export const LESSONS: Lesson[] = [
  { task: 'Підійди до суперника', how: (n) => `${n(L)} ${n(R)}`, done: (w) => Math.abs(w.f[0].x - w.f[1].x) < 1700 },
  { task: 'Стрибни', how: (n) => n(U), done: (_, e) => by0(e, 'jump') },
  { task: 'Зроби ривок', how: (n) => `двічі вбік або ${n(DASH)}`, done: (_, e) => by0(e, 'dash') },
  { task: 'Проведи серію', how: (n) => `зблизька натискай ${n(LIGHT)} чотири рази`, done: (w) => w.f[1].combo >= 4 },
  { task: 'Підкинь суперника', how: (n) => `вперед + ${n(HEAVY)}`, done: (w, e) => w.f[0].move === 'lift' && by0(e, 'hit') },
  { task: 'Збий підсічкою', how: (n) => `${n(D)} + ${n(HEAVY)}`, done: (w, e) => w.f[0].move === 'sweep' && by0(e, 'hit') },
  {
    task: 'Заблокуй два удари',
    how: (n) => `тримай від суперника або ${n(GUARD)}`,
    dummy: 'hits',
    times: 2,
    done: (_, e) => e.some((x) => x.type === 'block' && x.by === 1),
  },
  { task: 'Відбий удар', how: (n) => `${n(GUARD)} у мить удару`, dummy: 'hits', done: (_, e) => by0(e, 'parry') },
  { task: 'Кинь того, хто в блоці', how: (n) => `зблизька вперед + ${n(LIGHT)}`, dummy: 'guards', done: (_, e) => by0(e, 'throw') },
  { task: 'Випусти снаряд', how: (n) => n(SPECIAL), done: (_, e) => by0(e, 'shot') },
  {
    task: 'Піди на таран',
    how: (n) => `вперед + ${n(SPECIAL)}`,
    done: (w, e) => e.some((x) => x.type === 'swing' && x.by === 0 && x.move === 'rush') && !!w,
  },
  { task: 'Удар згори', how: (n) => `назад + ${n(HEAVY)}: пробиває блок у присіді`, done: (_, e) => used(e, 'crown') },
  { task: 'Удар із розгону', how: (n) => `${n(DASH)}, а тоді ${n(HEAVY)}`, done: (_, e) => used(e, 'lunge') },
  { task: 'Таємний прийом', how: (n) => `назад + ${n(SPECIAL)}`, done: (_, e) => used(e, 'trick') },
  {
    task: 'Супер-удар',
    how: (n) => `пів шкали: ${n(D)} + ${n(SURGE)}`,
    meter: 'half',
    done: (_, e) => e.some((x) => x.type === 'super' && x.by === 0 && x.move !== 'epic'),
  },
  {
    task: 'Епічний удар',
    how: (n) => `шкала повна: вперед + ${n(SURGE)}`,
    meter: 'full',
    done: (_, e) => e.some((x) => x.type === 'super' && x.by === 0 && x.move === 'epic'),
  },
  { task: 'Еволюціонуй', how: (n) => `шкала повна: ${n(SURGE)} без напрямку`, meter: 'full', done: (_, e) => by0(e, 'surge') },
  { task: 'Заверши фіналом', how: (n) => `${n(SURGE)}, поки триває форма`, meter: 'once', done: (_, e) => by0(e, 'finale') },
];

/** Walks a newcomer through the controls one task at a time; afterwards training is free. */
export class Coach {
  i = 0;
  /** the string being learned */ s = 0;
  private lit = 0;
  private n = 0;
  private rest = 0;
  private t = 0;
  get lesson(): Lesson | undefined {
    return LESSONS[this.i];
  }
  get resting() {
    return this.rest > 0;
  }
  start(on: boolean) {
    this.i = on ? 0 : LESSONS.length;
    this.s = this.lit = this.n = this.rest = this.t = 0;
  }
  skip() {
    this.n = this.rest = this.lit = 0;
    if (this.lesson) this.i++;
    else this.s++;
  }
  /** After the lessons: the fighter's own strings, one after another. */
  string(w: World): Str | undefined {
    return this.lesson ? undefined : STRINGS[w.f[0].char][this.s];
  }
  /** Keys of the string that have already gone through. */
  get done() {
    return this.lit;
  }
  /** Returns true on the tick a string has landed whole. */
  drill(w: World): boolean {
    const s = this.string(w),
      f = w.f[0];
    if (!s || w.phase !== 'fight') return false;
    if (this.rest) {
      if (--this.rest === 0) {
        this.lit = 0;
        this.s++;
      }
      return false;
    }
    if (w.events.some((e) => e.type === 'string' && e.by === 0 && e.n === this.s)) {
      this.lit = s.keys.length;
      this.rest = 70;
      return true;
    }
    const n = depth(f.path);
    this.lit =
      f.state === 'attack' && f.path && f.touched && s.keys.slice(0, n).join(' ') === f.path
        ? n
        : f.state === 'attack' && f.path
          ? Math.min(this.lit, n)
          : 0;
    return false;
  }
  progress() {
    const k = this.lesson?.times ?? 1;
    return k > 1 ? ` (${this.n} з ${k})` : '';
  }
  /** Returns true on the tick a task is finished. */
  tick(w: World): boolean {
    const l = this.lesson;
    if (!l || w.phase !== 'fight') return false;
    const f = w.f[0];
    f.meter = l.meter === 'full' || (l.meter === 'once' && !f.surge && f.state !== 'surging') ? METER : l.meter === 'half' ? SUPER : 0;
    if (this.rest) {
      if (--this.rest === 0) {
        this.n = 0;
        this.i++;
      }
      return false;
    }
    if (l.done(w, w.events) && ++this.n >= (l.times ?? 1)) {
      this.rest = 60;
      return true;
    }
    return false;
  }
  /** The sparring partner: stands, strikes in an even rhythm or hides behind its guard. */
  think(w: World): number {
    const l = this.lesson,
      f = w.f[1],
      e = w.f[0];
    if (!l?.dummy || this.rest || w.phase !== 'fight') return 0;
    if (l.dummy === 'guards') return GUARD;
    const fwd = e.x > f.x ? R : L,
      dist = Math.abs(e.x - f.x);
    this.t++;
    if (dist > 1700) return fwd;
    return this.t % 100 < 2 ? HEAVY : 0;
  }
}
