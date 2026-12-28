import '../ui/hungers.css';
import { $, live } from './desk';
import type { World } from '../sim/types';
import { bared, gulping, nameless, wyrmOf, type Wyrm } from '../sim/wyrm';

/** What the page shows of the serpent: three heads on his bar, letters missing from the player's name, and Svaroh, who has held these tongs before. */

const WORDS: Record<string, readonly [string, string]> = {
  scales: ['Сварог: «По лусці не гати»', 'Чекай, поки шия витягнеться або зуби застрягнуть. Тоді бий'],
  open: ['Сварог: «Куй, поки гаряче!»', 'Він відкритий: бий усім, що маєш'],
  lunge: ['Сварог: «Блок!»', 'Відвів голову, отже кинеться. Після кидка шия лежить перед тобою'],
  slam: ['Сварог: «Геть із тіні!»', 'Відскоч, і він увіткнеться зубами в камінь'],
  sweep: ['Сварог: «Стрибай!»', 'Уся шия йде підлогою. Перестрибни її'],
  gasp: ['Сварог: «Втягує пісню! Бий у горло!»', 'Кілька ударів, і він удавиться. Не встигнеш, то стрибай через кільця'],
  lick: ['Сварог: «Пригнись!»', 'Язик летить на висоті голови'],
  gobs: ['Сварог: «Не стій у колі»', 'Краплі їдять літери з твого імені'],
  dusk: ['Сварог: «Їсть світло! Бий у горло!»', 'Стихія дістане й здалеку'],
  ray: ['Сварог: «Пригнись!»', 'Проковтнуте світло б’є прямо, понад головою'],
  twin: ['Сварог: «Їх двоє!»', 'Зійди з тіні, а від кидка закрийся'],
  triple: ['Сварог: «Раз, два, три!»', 'Тінь за тінню. Рухайся, а третя голова застрягне'],
  tide: ['Сварог: «Хвиля!»', 'Перестрибни її біля самого гребеня'],
  yank: ['Сварог: «Тримаю! Ні, не я… Бий!»', 'Його хтось тримає за хвіст. Він відкритий'],
  bare: ['Сварог: «Де твоє ім’я?»', 'Без імені стихія не чує. Влучай сильно у відкриту шию, і літери повернуться'],
  dark: ['Сварог: «Снага витікає в темряву»', 'Удар стихією повертає світло'],
  still: ['Сварог: «Стій. Він уже не б’ється»', 'Торкнися його'],
};
const told = new Map<string, number>();
let saying = '',
  till = 0;
/** The line under the clock; every thing is said a few times, then the player is trusted. */
export function counsel(w: World, falls: number): [string, string] {
  const b = wyrmOf(w)!,
    f = w.f[1],
    at = f.state === 'attack' ? f.move : '',
    now =
      b.stage === 2
        ? at
          ? ''
          : 'still'
        : bared(f)
          ? at === 'yank'
            ? 'yank'
            : 'open'
          : at in WORDS
            ? at
            : at
              ? ''
              : nameless(w)
                ? 'bare'
                : b.dark
                  ? 'dark'
                  : 'scales';
  if (w.tick < 60) told.clear();
  if (b.stage === 2 && at) saying = '';
  if (now && now !== saying && (told.get(now) ?? 0) < (falls ? 5 : 3)) {
    told.set(now, (told.get(now) ?? 0) + 1);
    saying = now;
    till = w.tick + 110;
  } else if (now !== saying && w.tick > till) saying = '';
  if (w.tick > till + 60) saying = '';
  return saying ? [...WORDS[saying]] : ['', ''];
}

const HEADS = ['Тиша', 'Безім’я', 'Пітьма'] as const;
/** Whose bar it is: the head in the ring, all three in harness, or the one who has bitten two letters off. */
export function title(b: Wyrm) {
  const f = live.world.f[1];
  if (b.stage === 2) return f.state === 'ko' || (f.state === 'attack' && f.t >= 60) ? 'Наїд' : 'Ненаїд';
  return b.stage || b.heads.every((h) => h.held) ? 'Ненаїд' : HEADS[b.head];
}
/** The bar in three parts, one for each head; a chained one has a link on it. */
export function bars(b: Wyrm) {
  const box = $('.side.p2 .hp'),
    three = b.stage === 0;
  box.classList.toggle('three', three);
  let row = box.querySelector<HTMLElement>('.heads');
  if (!row) {
    row = document.createElement('div');
    row.className = 'heads';
    row.innerHTML = '<u><i></i></u>'.repeat(3);
    box.append(row);
  }
  row.hidden = !three;
  if (three)
    row.querySelectorAll('u').forEach((u, i) => {
      const h = b.heads[i];
      u.className = h.held ? 'held' : i === b.head ? 'on' : '';
      (u.firstElementChild as HTMLElement).style.transform = `scaleX(${h.held ? 0 : h.hp / b.full})`;
    });
}
/** The lower bar says what is wrong in the world right now. */
export function state(b: Wyrm, m: HTMLElement) {
  const f = live.world.f[1],
    open = bared(f),
    throat = gulping(f),
    word =
      b.stage === 2
        ? 'Він дивиться на тебе'
        : open
          ? 'Бий зараз!'
          : throat
            ? 'Бий у горло!'
            : b.dark
              ? 'Світло всередині нього'
              : b.mute
                ? 'Пісня всередині нього'
                : b.stage
                  ? 'Три голови, один плуг'
                  : `На ланцюгу: ${b.heads.filter((h) => h.held).length} з 3`,
    full = open || throat ? 1 : b.dark ? b.dark / 480 : b.mute ? b.mute / 540 : 0;
  m.classList.remove('divine', 'half');
  m.classList.toggle('full', open || throat);
  m.classList.toggle('fed', open || throat);
  m.classList.toggle('eaten', !full || !(open || throat));
  $('i', m).style.transform = `scaleX(${full})`;
  $('u', m).style.transform = 'scaleX(0)';
  if ($('b', m).textContent !== word) $('b', m).textContent = word;
}
export function clear() {
  document.querySelector('.side.p2 .heads')?.remove();
  document.querySelector('.side.p2 .hp')?.classList.remove('three');
}

const LORE = [
  [
    'Сварог: «Луску не проб’єш, я гартував об неї молот. Чекай, поки схибить: витягнута шия м’яка».',
    'Сварог: «Вчепиться зубами в камінь, то маєш дві секунди. Мені вистачало».',
    'Сварог: «Коли він набирає повітря або тягнеться до світла, лізь у саме горло. Вдавиться».',
    'Сварог: «Язик і промінь ідуть понад головою. Присядь і не заздри».',
    'Сварог: «Літери повертаються сильним ударом у відкрите місце. Перевірено на власному імені».',
  ],
  [
    'Сварог: «У запрягу вони б’ють разом: одна цілить у тебе, друга туди, куди ти тікатимеш».',
    'Сварог: «Двічі він спробує втекти. І двічі його хтось не пустить. Не питай, просто бий».',
    'Сварог: «Хвилю перестрибуй біля гребеня. Рано стрибнеш, то на ньому й приземлишся».',
  ],
] as const;
export const lore = (falls: number) => {
  const all = LORE[live.world.f[1].mods.fixed ? 1 : 0];
  return all[Math.max(0, falls - 1) % all.length];
};
