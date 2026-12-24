import { input, live, menu } from './desk';
import { pause } from './pause';
import { show } from './match';
import { D, HEAVY, L, LIGHT, R, U } from '../sim/types';

/** A gamepad walks the menus too: nearest control in the pressed direction, A to choose, B to go back. */
export function padMenu(knock: (all: boolean) => boolean) {
  const p = input.padPressed();
  if (!p || knock(!!(p & (1024 | HEAVY)))) return;
  if (p & 1024) {
    if (live.screen === 'play') return pause();
    if (live.screen === 'pause') {
      input.clear();
      return show('play');
    }
  }
  if (live.screen === 'play') return;
  // of the two sides of the roster only the one that is being chosen answers
  const all = [...menu.querySelectorAll<HTMLElement>('button,input')].filter(
      (e) => e.checkVisibility() && !(e.matches('[name=me],[name=foe]') && (e as HTMLInputElement).name !== menu.dataset.side),
    ),
    now = all.includes(document.activeElement as HTMLElement) ? (document.activeElement as HTMLElement) : undefined;
  if (p & HEAVY) return void (menu.querySelector<HTMLElement>('#back') ?? menu.querySelector<HTMLElement>('#on'))?.click();
  if (!now) return void (menu.querySelector<HTMLElement>('.go') ?? all[0])?.focus();
  if (p & LIGHT) return now.click();
  const dx = p & R ? 1 : p & L ? -1 : 0,
    dy = p & D ? 1 : p & U ? -1 : 0;
  if (!dx && !dy) return;
  const mid = (e: HTMLElement) => {
      const q = (e.closest('label') ?? e).getBoundingClientRect();
      return [q.left + q.width / 2, q.top + q.height / 2];
    },
    [x, y] = mid(now);
  let best: HTMLElement | undefined,
    cost = 1e9;
  for (const e of all) {
    if (e === now) continue;
    const [ex, ey] = mid(e),
      along = (ex - x) * dx + (ey - y) * dy,
      off = Math.abs((ex - x) * dy) + Math.abs((ey - y) * dx);
    if (along > 4 && along + off * 2.2 < cost) {
      cost = along + off * 2.2;
      best = e;
    }
  }
  best?.focus();
}
