import { $, live, sound } from './desk';
import { COLOR, EMBLEM, KIND, stageName, titleOf } from './words';
import '../ui/versus.css';
import { BEASTS } from '../cast';
import { ARENAS, type Place } from '../lands';
import { isBoss, type CharId } from '../sim/types';
import { bust, finish } from './busts';
import { sight, type Tint } from './faces';

/** The two who are about to fight, face to face across the rift, while their arena is being made ready. */

export interface Pair {
  a: CharId;
  b: CharId;
  /** stage of growth of the first */ grown?: number;
  /** stage of growth the foe comes in */ stage?: number;
  /** when both are the same beast */ tint?: Tint;
  /** a name of his own */ name?: string;
  place: Place;
  /** what this fight is: a trial, a wave */ title?: string;
  /** matches won against each other so far */ score?: readonly [number, number];
}
/** Long enough for both names. */
const LEAST = 2200;
export async function versus(p: Pair, work: () => Promise<boolean>): Promise<boolean> {
  const box = $('#versus'),
    half = (c: CharId, side: string, stage: number, name: string, tint: Tint) => {
      const epic = !isBoss(c) && stage > 0 && BEASTS[c].great.epic;
      return `<div class="rival ${side}" style="--c:${COLOR[c]}">${EMBLEM[c]}${bust(c, stage, 'calm', tint)}<div class="tag"><b${name.length > 10 ? ' class="long"' : name.length > 8 ? ' class="wide"' : ''}>${name.replace(' ', '<br />')}</b><span>${titleOf(c, stage)}</span>${isBoss(c) ? '' : `<em class="grown">${KIND.map((_, i) => `<i${i <= stage ? ' class="on"' : ''}></i>`).join('')}${KIND[stage]}</em>`}${epic ? `<small>Епічний удар: ${epic.replace(/!$/, '')}</small>` : ''}</div></div>`;
    },
    [x, y] = p.score ?? [0, 0];
  box.innerHTML = `<div class="land" style="${sight(p.place)}"></div>${half(p.a, 'l', p.grown ?? 1, stageName(p.a, p.grown), '')}${half(p.b, 'r', p.stage ?? 1, p.name ?? stageName(p.b, p.stage), p.tint ?? '')}
  <svg class="crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M59 0 54 17 57 20 50 39 54 43 46 60 49 64 43 82 45 85 41 100"/></svg>
  <div class="clash"><strong>Проти</strong>${x + y ? `<span class="score" aria-label="Рахунок боїв">${x}<i>:</i>${y}</span>` : ''}</div><p>${p.title ? `<b>${p.title}</b>` : ''}<span>${ARENAS[p.place].name}</span></p><div class="ready" style="--t:${LEAST}ms"><span>Торкнись, щоб почати</span><i></i></div>`;
  delete box.dataset.ready;
  finish(box);
  box.hidden = false;
  box.className = 'on';
  (document.activeElement as HTMLElement | null)?.blur();
  sound.hail('versus', stageName(p.a, p.grown), { foe: p.name ?? stageName(p.b, p.stage) });
  let open = () => {};
  const born = performance.now(),
    seen = new Promise<void>((ok) => (open = ok)),
    // the very press that began the fight is still on its way up through the page
    press = (e: Event) => e.timeStamp > born + 120 && open();
  addEventListener('pointerdown', press);
  addEventListener('keydown', press);
  const timer = setTimeout(open, LEAST);
  try {
    const ok = await work();
    if (ok) {
      live.loading = true; // the world waits behind the curtain
      box.dataset.ready = '1';
      await seen;
      live.loading = false;
      sound.ui(true);
    }
    return ok;
  } finally {
    clearTimeout(timer);
    removeEventListener('pointerdown', press);
    removeEventListener('keydown', press);
    sound.hush();
    box.className = 'gone';
    setTimeout(() => box.className === 'gone' && (box.hidden = true), 320);
  }
}
