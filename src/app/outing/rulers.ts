import type { QuestEvent } from '../../quest';
import type { HeroId } from '../../quest';
import type { Script } from '../../tale/quest';
import { TONGUE } from '../../tale/quest/tell';
import { flash, live, opt, sound } from '../desk';
import { say } from '../calls';
import { mutter, riddle } from './panel';

/** What those who rule the chapters say while they fight, and what one is told about them. */

let now: Script,
  call = '';
export function reign(s: Script, me: HeroId) {
  now = s;
  call = TONGUE[me].call;
}
const script = () => now;

/** Until when whoever rules here is speaking about the one who has just grown: what he always says has to wait. */
let awed = 0;
export const regard = (text: string, head = 0) => void (awed = mutter({ who: 'she', text, head }, 4));
const free = () => performance.now() > awed;

/** What the master of the forest says to all this. */
let sought = false;
export function master(e: Extract<QuestEvent, { type: 'leshy' }>) {
  sound.way(`leshy ${e.what}`, e.x);
  if (e.what === 'rise') {
    sought = false;
    say(script().boss, true);
  } else if (e.what === 'small') {
    if (!sought) mutter({ text: `Він під одним із трьох горбів. {special} ${call} покаже, під котрим. Тоді бий`, hint: true }, 8);
    else mutter({ who: 'she', text: 'Нема мене. Самий мох.' }, 3);
    sought = true;
  } else if (e.what === 'found' || e.what === 'wrong')
    mutter({ who: 'she', text: e.what === 'found' ? script().right : script().wrong }, 3);
  else if (e.what === 'kneel') bow();
}
/** The one under the bridge, and which of his heads has the word. */
let warned = false;
const HEADS = ['', 'Жар стомився. Тепер Дим!', 'Що? Де? Я не спала!'];
export function worm(e: Extract<QuestEvent, { type: 'serpent' }>) {
  sound.way(`serpent ${e.what}`, e.x);
  if (e.what === 'rise') {
    warned = false;
    say(script().boss, true);
  } else if (e.what === 'inhale' && !warned && free()) {
    warned = true;
    mutter({ text: `Вдихає! На сковороди, або {special} ${call}, і він удавиться`, hint: true }, 3.4);
  } else if (e.what === 'choke') mutter({ who: 'she', text: 'Кха! Кха-кха! Стукніть хтось по спині!' }, 3);
  else if (e.what === 'head') {
    if (free()) mutter({ who: 'she', text: HEADS[e.n], head: e.n }, 3.5);
  } else if (e.what === 'kneel') bow();
}
/** The one who has no face of its own, and those who answer. */
let told = 0;
const LIES = ['', 'Не вий! Вони сплять!', 'Лишайся. Будь ласка, лишайся.'];
export function gloom(e: Extract<QuestEvent, { type: 'shadow' }>) {
  sound.way(`shadow ${e.what}`, e.x);
  if (e.what === 'rise') {
    told = 0;
    say(script().boss, true);
    mutter({ text: `У темряві вона міцна. {special} ${call} дає їй тіло`, hint: true }, 6);
  } else if (e.what === 'gather') {
    if (told < 2) mutter({ text: `Вона втягує світло! {special} ${call}, зараз`, hint: true }, 3);
  } else if (e.what === 'answer') {
    if (!told++) mutter({ who: '', text: 'З темряви відповіли. Семеро. Далеко, але відповіли.' }, 5);
  } else if (e.what === 'choke') mutter({ who: 'she', text: 'Світло! Прибери!' }, 3);
  else if (e.what === 'grow') mutter({ who: 'she', text: LIES[e.n] }, 3.5);
  else if (e.what === 'kneel') bow();
}
/** The fire on the bridge. */
export function flee(what: Extract<QuestEvent, { type: 'chase' }>['what'], x: number) {
  sound.way(`chase ${what}`, x);
  if (what === 'start')
    mutter({ text: script().level.dusk ? `{special} ${call} притримає темряву` : `{special} ${call} притримає вогонь`, hint: true }, 4);
  else if (what === 'over') mutter({ who: 'me', text: 'Відстав. Хвіст цілий.' }, 3.5);
}
/** The last blow of the chapter goes by slowly. */
export function bow() {
  riddle(null);
  live.slowmo = 1.6;
  if (opt.flash) flash.animate([{ opacity: 0.7 }, { opacity: 0 }], 700);
}

/** The one nobody made room for. */
let cold = false,
  sang = false;
const GRIEF = ['', 'Не буде вогню нікому. Так справедливо.', 'Ви завжди казали, що я великий. То дивіться.'];
export function night(e: Extract<QuestEvent, { type: 'cloak' }>) {
  sound.way(`cloak ${e.what}`, e.x);
  if (e.what === 'rise') {
    cold = sang = false;
    say(script().boss, true);
  } else if (e.what === 'breath') {
    if (!sang && free()) mutter({ text: `Він задує вогонь! {special} ${call} покличе птахів, зараз`, hint: true }, 3.2);
  } else if (e.what === 'birds') {
    if (!sang) mutter({ who: 'she', text: 'Знову ці птахи! Чому вони ніколи не співають мені?' }, 4);
    sang = true;
  } else if (e.what === 'choke') mutter({ who: 'she', text: 'Очі… Я відвик від світла.' }, 3);
  else if (e.what === 'grow') {
    if (free()) mutter({ who: 'she', text: GRIEF[e.n] }, 4);
  } else if (e.what === 'kneel') bow();
}
/** The first wave: he does not want to be alone, and does not know how to say it any better. */
let answered = 0;
const PLEAS = ['', 'Тихо! Вона спить! Вона нарешті спить!', 'Я ж був поруч! Я завжди був поруч!'];
export function swell(e: Extract<QuestEvent, { type: 'vyr' }>) {
  sound.way(`vyr ${e.what}`, e.x);
  if (e.what === 'rise') {
    answered = 0;
    say(script().boss, true);
  } else if (e.what === 'whirl') {
    if (!answered) mutter({ text: `Вир тягне до нього! {special} ${call} розбудить ту, що внизу, або біжи геть`, hint: true }, 4);
  } else if (e.what === 'gather') {
    if (!answered) mutter({ text: `Він піднімає море! {special} ${call}, поки хвиля росте`, hint: true }, 4);
  } else if (e.what === 'choke') {
    mutter(
      answered++
        ? { who: 'she', text: 'Не стукай. Прошу. Я не знаю, що їй казати.' }
        : { text: 'Під ногами вдарило тричі. Він затулив вуха. Бий!', hint: true },
      4,
    );
  } else if (e.what === 'grow') mutter({ who: 'she', text: PLEAS[e.n] }, 4);
  else if (e.what === 'kneel') bow();
}
export function dusk(dark: () => boolean) {
  sound.way('snuffed');
  if (cold) return;
  cold = true;
  // by the time he has finished speaking, it may burn again, or nobody be there any more
  const hint = () => void (dark() && mutter({ text: 'Вогонь згас. Бий у жар, доки не займеться', hint: true }, 6));
  if (free()) hint();
  else setTimeout(hint, awed - performance.now());
}
