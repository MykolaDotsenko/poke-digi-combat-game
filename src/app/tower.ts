import { cfg } from './settings';
import { live } from './desk';
import { chapter } from './match';
import { foeOf } from '../tale';
import { wave } from '../journey';
import { KIND, NAME } from './words';
import type { CharId, Mods } from '../sim/types';
import { face } from './faces';

/** The way ahead as a tower: the first foe at its foot, the last one on top. */

interface Floor {
  foe: CharId;
  title: string;
  name: string;
  stage: number;
}
const floor = (foe: CharId, title: string, name?: string, mods?: Partial<Mods>): Floor => ({
  foe,
  title,
  name: name ?? (foe === cfg.me && !mods?.fixed ? 'Відлуння' : NAME[foe]),
  stage: 1 + (mods?.fixed ?? 0),
});
export function tower() {
  const t = live.trip!,
    endless = t.kind === 'waves',
    from = endless ? Math.max(0, t.at - 1) : 0,
    all = endless
      ? Array.from({ length: 6 }, (_, k) => {
          const v = wave(from + k, cfg.me, cfg.level);
          return floor(v.foe, `Хвиля ${from + k + 1}`, v.name, v.mods);
        })
      : chapter().trials.map((r) => floor(foeOf(cfg.me, r), r.title, r.name, r.boss ? undefined : r.mods));
  return `<ol class="tower${endless ? ' endless' : ''}">${all
    .map((f, i) => {
      const at = from + i,
        now = at === t.at;
      return `<li class="${at < t.at ? 'done' : now ? 'now' : ''}${!endless && i === all.length - 1 ? ' boss' : ''}"${now ? ' aria-current="step"' : ''}>${face(f.foe, f.stage, f.foe === cfg.me ? 'echo' : '')}<div><b>${f.name}</b><span>${f.title}</span></div>${at < t.at ? '<em class="sr">пройдено</em>' : f.stage > 1 ? `<small>${KIND[f.stage]}</small>` : ''}</li>`;
    })
    .join('')}</ol>`;
}
/** Brings the present floor into the middle of the tower. */
export function climb(box: HTMLElement) {
  const t = box.querySelector<HTMLElement>('.tower'),
    now = t?.querySelector<HTMLElement>('.now');
  if (t && now) t.scrollTop += now.getBoundingClientRect().top - t.getBoundingClientRect().top - (t.clientHeight - now.offsetHeight) / 2;
}
