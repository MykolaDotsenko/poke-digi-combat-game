import { $, call, cut, live } from './desk';
import { COLOR } from './words';

/** Words on the screen: calls, praise, names. */

export const again = (el: HTMLElement, cls: string) => {
  el.classList.remove('on', 'long');
  void el.offsetWidth;
  el.classList.add(...cls.split(' '));
};
export const say = (t: string, long = false) => {
  call.textContent = t;
  again(call, long ? 'on long' : 'on');
};

/** Short praise on the side of the fighter who earned it. */
export const note = (by: number, text: string, hot = false, row = false) => {
  const n = $(`.note.p${by + 1}`);
  n.textContent = text;
  n.classList.toggle('hot', hot);
  n.classList.toggle('row', row);
  again(n, 'on');
};
export function banner(by: number, text: string, sub = '') {
  cut.style.setProperty('--c', COLOR[live.world.f[by].char]);
  cut.classList.toggle('r', by === 1);
  const el = $('span', cut);
  el.textContent = text;
  if (sub) {
    const sm = document.createElement('small');
    sm.textContent = sub;
    el.append(sm);
  }
  again(cut, 'on');
}
