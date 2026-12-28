import { $, game, input, live, sound, view } from './desk';
import { breath, crow, mutter, spell, type Script } from '../banter';
import { COLOR, stageName } from './words';
import { LIGHT, type Entry } from '../sim/types';
import { ENTRY } from '../sim/constants';
import { maxHp } from '../sim/fighter';
import type { CharId } from '../sim/types';

/** Beasts talking inside the fight itself: a line under the speaker, its mouth, its voice. */

const box = $('#speech');
let script: Script | undefined;

/** Ticks for each of the two between two rounds. */
const PAUSE = 100;
/** The words of the coming fight; answers how long the two entrances have to be, and the pauses after them. */
export function rehearse(s: Script | undefined, pause: boolean): Entry | undefined {
  script = s;
  sound.words = !!s;
  hush();
  const entry = s ? { first: s.first, t: [spell(s.lines[0]), spell(s.lines[1])] as const } : pause ? ENTRY : undefined;
  return entry && { ...entry, ...(pause && { pause: PAUSE }) };
}
export function hush() {
  box.hidden = true;
  box.replaceChildren();
  view.speak(0, 0);
  view.speak(1, 0);
}
/** Words come one after another, at the pace of the mouth. */
function words(text: string) {
  const p = document.createElement('p');
  let at = 0;
  for (const w of text.split(' ')) {
    const e = document.createElement('span');
    e.textContent = w;
    e.style.animationDelay = `${(0.3 + at / 60).toFixed(2)}s`;
    at += (w.length + 1) * 1.7;
    p.append(e, ' ');
  }
  return p;
}
const voice = (by: number, text: string, wait: number) => {
  const f = live.world.f[by];
  view.speak(by, breath(text) + wait * 60);
  sound.murmur(f.char, f.form + 1, text, wait);
};
/** The entrance of one of the two; `false` = nothing to say, the old vow will do. */
export function speak(by: 0 | 1): boolean {
  if (!script) return false;
  utter(by, script.lines[by === script.first ? 0 : 1]);
  return true;
}
/** Between two rounds. Echoes and guardians have no words, they only show how they feel. */
export function rest(by: 0 | 1) {
  hush();
  const { f, boss } = live.world;
  if (by && (live.guest || boss)) return;
  utter(by, mutter({ c: f[by].char, stage: f[by].form + 1 }, [f[by].rounds, f[1 - by].rounds]), 0.12);
}
function utter(by: 0 | 1, text: string, wait = 0.3) {
  const f = live.world.f[by],
    b = document.createElement('b');
  view.speak(1 - by, 0);
  b.textContent = (by && live.guest) || stageName(f.char, f.form + 1);
  box.className = by ? 'r' : '';
  box.style.setProperty('--c', COLOR[f.char]);
  box.replaceChildren(b, words(text));
  box.hidden = false;
  voice(by, text, wait);
}
/** What the winner has to say, as a piece of the page after the match. */
export function quote(by: 0 | 1, name: string): string {
  const f = live.world.f[by],
    o = live.world.f[1 - by],
    as = (x: typeof f): { c: CharId; stage: number } => ({ c: x.char, stage: x.form + 1 }),
    left = f.hp / maxHp(f),
    text = crow(as(f), as(o), left, left >= 1 && live.world.wins === 1);
  // He has no words, only knocks.
  if (live.world.boss?.kind === 'wyrm' && by)
    return `<blockquote class="quote" style="--c:${COLOR[f.char]}"><p>Ще. Ще. Ще.</p><cite>${name}</cite></blockquote>`;
  if (live.world.boss && by)
    return `<blockquote class="quote" style="--c:${COLOR[f.char]}"><p>${f.mods.fixed === 1 ? 'Стук.' : f.mods.fixed ? 'СТУК. СТУК. СТУК.' : 'Стук. Стук. Стук.'}</p><cite>${name}</cite></blockquote>`;
  voice(by, text, 0.35);
  return `<blockquote class="quote" style="--c:${COLOR[f.char]}"><p>${text}</p><cite>${name}</cite></blockquote>`;
}
/** A tap on the picture hurries the entrance on, like any button of attack. */
let hurry = false;
game.addEventListener('pointerdown', (e) => {
  if (live.screen === 'play' && live.world.phase === 'intro' && !(e.target as Element).closest('button')) hurry = true;
});
export const hurried = (bits: number) => {
  if (!hurry) return bits;
  hurry = false;
  input.clear();
  return live.world.phase === 'intro' ? bits | LIGHT : bits;
};
