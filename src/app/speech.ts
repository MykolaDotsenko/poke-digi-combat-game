import { $, game, input, live, sound, view } from './desk';
import { crow, mutter, spell, type Script } from '../banter';
import { utter as plan, type Phrase } from '../utter';
import { ruling, telling } from '../telling';
import { cfg } from './settings';
import type { BossKind } from '../quest/types';
import { COLOR, stageName } from './words';
import { LIGHT, type Entry } from '../sim/types';
import { ENTRY } from '../sim/constants';
import { maxHp } from '../sim/fighter';
import type { CharId, World } from '../sim/types';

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
  view.speak(0, null);
  view.speak(1, null);
  sound.mum();
}
/** Every word appears as it is spoken. */
function words(text: string, { words }: Phrase, wait: number) {
  const p = document.createElement('p');
  text.split(/\s+/).forEach((w, i) => {
    const e = document.createElement('span');
    e.textContent = w;
    e.style.animationDelay = `${(wait + words[i]).toFixed(2)}s`;
    p.append(e, ' ');
  });
  return p;
}
const voice = (by: number, p: Phrase, wait: number) => {
  const f = live.world.f[by];
  view.speak(by, p, wait, sound.murmur(f.char, f.form + 1, p, wait));
};
sound.onCry = (by, cry) => view.cry(by, cry);
/** The one who walks through the adventure speaks for himself; whoever else has a throat of the ring is only heard. */
export function aloud(c: CharId, text: string, seen: boolean, stage = 1) {
  const p = plan(text),
    clock = sound.murmur(c, stage, p, 0.08);
  view.speak(0, seen ? p : null, 0.08, clock);
  view.decree(null);
  return 0.08 + p.dur;
}
/** The teller reads something, or one of the stones does. Answers how many seconds it takes; 0 = nobody wants to hear him. */
export function recount(text: string, by: 'teller' | 'stone' = 'teller', within?: number, wait = 0.08) {
  view.speak(0, null);
  if (!cfg.teller) {
    sound.mum();
    return 0;
  }
  const { parts, p } = telling(text, by, within);
  sound.recount(parts, wait);
  return wait + p.dur;
}
/** Whoever rules the country speaks, and moves with his words; `on` = which head of the serpent is awake. */
export function decree(boss: BossKind, text: string, on?: number) {
  const { parts, p } = ruling(boss, text, on);
  view.speak(0, null);
  view.decree(p, parts, 0.08, sound.recount(parts, 0.08));
  return 0.08 + p.dur;
}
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
  utter(by, mutter({ c: f[by].char, stage: f[by].form + 1 }, [f[by].rounds, f[1 - by].rounds]), 0.12, PAUSE);
}
/** `ticks` = how long the fight waits for it. */
function utter(by: 0 | 1, text: string, wait = 0.3, ticks = spell(text)) {
  const f = live.world.f[by],
    b = document.createElement('b'),
    p = plan(text, ticks / 60 - wait - 0.1);
  view.speak(1 - by, null);
  b.textContent = (by && live.guest) || stageName(f.char, f.form + 1);
  box.className = by ? 'r' : '';
  box.style.setProperty('--c', COLOR[f.char]);
  box.replaceChildren(b, words(text, p, wait));
  box.hidden = false;
  voice(by, p, wait);
}
/** The words of the winner, drawn once for a match: first he says them, then they stand on the page. */
let vaunt: { w: World; text: string; said: boolean } | undefined;
function winning(by: 0 | 1) {
  const w = live.world;
  if (vaunt?.w === w) return vaunt;
  const f = w.f[by],
    o = w.f[1 - by],
    as = (x: typeof f): { c: CharId; stage: number } => ({ c: x.char, stage: x.form + 1 }),
    left = f.hp / maxHp(f);
  return (vaunt = { w, text: crow(as(f), as(o), left, left >= 1 && w.wins === 1), said: false });
}
/** The winner says it himself, face to face with the one who watches. Answers with its length in ticks; 0 = he has no words, or no face. */
export function boast(by: 0 | 1) {
  const words = winning(by),
    ticks = spell(words.text) + 40;
  if ((live.world.boss && by) || !view.acclaim(live.world, ticks)) return 0;
  words.said = true;
  utter(by, words.text, 0.5, ticks - 24);
  return ticks;
}
/** What the winner has to say, as a piece of the page after the match. */
export function quote(by: 0 | 1, name: string): string {
  const f = live.world.f[by],
    { text, said } = winning(by);
  // He has no words, only knocks.
  if (live.world.boss?.kind === 'wyrm' && by)
    return `<blockquote class="quote" style="--c:${COLOR[f.char]}"><p>Ще. Ще. Ще.</p><cite>${name}</cite></blockquote>`;
  if (live.world.boss && by)
    return `<blockquote class="quote" style="--c:${COLOR[f.char]}"><p>${f.mods.fixed === 1 ? 'Стук.' : f.mods.fixed ? 'СТУК. СТУК. СТУК.' : 'Стук. Стук. Стук.'}</p><cite>${name}</cite></blockquote>`;
  if (!said) voice(by, plan(text), 0.35);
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
