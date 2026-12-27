import { $, call, cut, live } from './desk';
import { COLOR } from './words';
import '../ui/epic.css';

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
/** An epic strike is called by name over the whole picture, word by word. */
export function proclaim(by: number, text: string) {
  const el = $('#epic');
  el.style.setProperty('--c', COLOR[live.world.f[by].char]);
  el.classList.toggle('r', by === 1);
  const p = document.createElement('p'),
    kind = document.createElement('small');
  kind.textContent = 'Епічний удар';
  p.append(
    kind,
    ...text.split(' ').map((w, i) => {
      const b = document.createElement('b');
      b.textContent = w;
      b.style.setProperty('--i', String(i));
      return b;
    }),
  );
  el.replaceChildren(p);
  again(el, 'on');
  // only its own end counts, not that of the words inside
  el.onanimationend = (e) => e.target === el && !e.pseudoElement && el.classList.remove('on');
}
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
