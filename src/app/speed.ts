import { view } from './desk';

/** How fast this device really draws the fight; the pause shows it, so that a screenshot tells everything needed. */

/** Lengths of the latest frames of a fight and the work of the page in each of them, in milliseconds. */
const MOST = 1200,
  whole: number[] = [],
  work: number[] = [];
let at = 0;
export function note(frame: number, page: number) {
  if (frame <= 0 || frame > 1000) return; // the page was asleep
  whole[at] = frame;
  work[at] = page;
  at = (at + 1) % MOST;
}
export interface Speed {
  fps: number;
  /** the slowest frame of a hundred, as frames a second */ low: number;
  page: number;
}
export function speed(frames = whole, pages = work): Speed | null {
  if (frames.length < 40) return null;
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0),
    slow = [...frames].sort((a, b) => b - a).slice(0, Math.ceil(frames.length / 100));
  return { fps: 1000 / (sum(frames) / frames.length), low: 1000 / (sum(slow) / slow.length), page: sum(pages) / pages.length };
}
/** One line for the pause. */
export function speedLine() {
  const s = speed(),
    { width, height, level, card } = view.device();
  const how = s ? (s.low > 50 ? 'плавно' : s.low > 28 ? 'терпимо' : 'гальмує') : '';
  return `${s ? `Швидкість: <b>${Math.round(s.fps)}</b> кадрів/с, найгірше <b>${Math.round(s.low)}</b>, ${how}. Код ${s.page.toFixed(1)} мс` : 'Швидкість з’явиться після кількох секунд бою'}<br>${width}×${height}, якість ${level < 0 ? 'найвища' : `${5 - level} з 5`}${card ? `, ${card.replace(/[<>&]/g, '')}` : ''}`;
}
