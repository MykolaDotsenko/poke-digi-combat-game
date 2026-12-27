import type { CharId } from '../sim/types';
import { face, type Tint } from './faces';

/** Large portraits for the two pages around a fight: one sheet per beast and stage, three feelings in a row (tools/faces.mjs … busts). */

const SHEETS = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/busts/*.webp', { eager: true, query: '?url', import: 'default' })).map(([f, url]) => [
    f.replace(/^.*\/|\.webp$/g, ''),
    url as string,
  ]),
);
/** Before a fight, after a victory, after a defeat. */
const FEEL = { calm: 0, proud: 1, weary: 2 } as const;
export type Feel = keyof typeof FEEL;
const asked = new Map<string, Promise<boolean>>();
/** Fetches one sheet; answers whether it has come. */
export function carve(c: CharId, stage: number): Promise<boolean> {
  const key = `${c}-${stage}`,
    url = SHEETS[key];
  if (!url) return Promise.resolve(false);
  let p = asked.get(key);
  if (!p) {
    const i = new Image();
    i.src = url;
    p = i.decode().then(
      () => true,
      () => (asked.delete(key), false),
    );
    asked.set(key, p);
  }
  return p;
}
/** The small portrait at once, the large one as soon as it is here: `finish` puts it in. */
export const bust = (c: CharId, stage: number, feel: Feel = 'calm', tint: Tint = '') =>
  `<span class="bust ${feel}" data-bust="${c}-${stage}">${face(c, stage, tint)}</span>`;
export function finish(box: ParentNode) {
  for (const b of box.querySelectorAll<HTMLElement>('[data-bust]')) {
    const [c, stage] = b.dataset.bust!.split('-') as [CharId, string],
      i = b.querySelector<HTMLElement>('.face')!,
      feel = (Object.keys(FEEL) as Feel[]).find((f) => b.classList.contains(f))!;
    void carve(c, Number(stage)).then((ok) => {
      if (!ok || !i.isConnected) return;
      i.classList.add('fine');
      i.style.backgroundImage = `url('${SHEETS[`${c}-${stage}`]}')`;
      i.style.setProperty('--m', String(FEEL[feel]));
    });
  }
}
