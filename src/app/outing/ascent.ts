import type { HeroId, Quest, QuestEvent } from '../../quest';
import { BREAK } from '../../sim/constants';
import { rite } from '../../sim/scene';
import { DEX } from '../../story';
import { CROWD, CROWD_SHE, TURNS } from '../../tale/quest/growth';
import { $, flash, input, opt, sound } from '../desk';
import { again } from '../calls';
import { COLOR, KIND, SHE } from '../words';
import { hush, mutter } from './panel';
import '../../ui/ascent.css';

/** Growing up as one reads and hears it: his own words before and after, and his new name over the whole picture. */

const turn = (hero: HeroId, to: number) => TURNS[hero][to - 1];

export function grow(e: Extract<QuestEvent, { type: 'growth' }>, hero: HeroId) {
  sound.way(`growth ${e.what}`, e.x);
  if (e.what === 'crowd') mutter({ text: SHE.has(hero) ? CROWD_SHE : CROWD }, 3.6);
  else if (e.what === 'call') {
    mutter({ who: 'me', text: turn(hero, e.to).cry }, 2.6);
    input.buzz(40, 0.4);
  } else if (e.what === 'done') {
    calm();
    input.buzz(90, 0.8);
  }
}
/** What belongs to a single tick of it. */
export function open(q: Quest) {
  const { w } = q,
    [f] = w.f;
  if (q.phase !== 'grow' || !w.grand) return;
  const n = f.form + 1;
  if (w.freeze && rite(w) === 1) hush();
  if (w.freeze && rite(w) === BREAK) {
    const { stages } = DEX[f.char],
      el = document.createElement('p'),
      line = (tag: string, text: string) => {
        const o = document.createElement(tag);
        o.textContent = text;
        el.append(o);
      };
    line('small', `${KIND[n]}${n > 1 ? ' стадія' : ''}`);
    line('b', stages[n].name);
    line('span', `${stages[n - 1].name} виростає`);
    const box = $('#trek .ascent');
    box.style.setProperty('--c', n === 3 ? '#ffd98a' : n === 2 ? '#a8ecff' : COLOR[f.char]);
    box.classList.toggle('wide', stages[n].name.length > 11);
    box.replaceChildren(el);
    again(box, 'on');
    sound.hail('grown', stages[n].name, { good: n === 3 });
    if (opt.flash) flash.animate([{ opacity: 0.6 }, { opacity: 0 }], 460);
    input.buzz(140, 1);
  }
  if (!w.freeze && f.state === 'win' && q.phaseT === 24) mutter({ who: 'me', text: turn(f.char as HeroId, n).vow }, 2.6);
}
/** Takes the name off the picture again. */
export const calm = () => document.querySelector('#trek .ascent')?.classList.remove('on');
