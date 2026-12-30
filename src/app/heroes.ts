import { HEROES, type HeroId } from '../quest';
import { SCRIPTS } from '../tale/quest/book';
import type { Script } from '../tale/quest';
import { DEX } from '../story';
import { $, go, menu, sound } from './desk';
import { face } from './faces';
import { show } from './match';
import { setOut } from './outing';
import { cfg } from './settings';
import { COLOR, NAME, SHE, TITLE } from './words';
import '../ui/heroes.css';

/** Who goes on a mission: a wall of portraits, and beside it the one who is looked at, what he brings along and how far he has come. */

/** What each of them can do out there that the others cannot. */
const KNACK: Record<HeroId, { call: string; way: string }> = {
  siroman: { call: 'Виття', way: 'Біжить довго й легко, а зграя кусає разом із ним.' },
  mys: { call: 'Свист', way: 'Ще раз стрибок у польоті, і вона ширяє на хвості. На свист збігаються зерна.' },
  zivra: { call: 'Грозовий крик', way: 'Два ривки в одному польоті. Крик б’є іскрами всіх поруч.' },
  kordrak: { call: 'Рев', way: 'Ні полудень, ні розпечене залізо його не печуть. Міцний, але неквапливий.' },
  tykhovii: { call: 'Клич', way: 'Двічі змахує крилами в польоті й довго ширяє. Тендітний.' },
  vykhluna: { call: 'Стук', way: 'Її стук лунає найдовше, а під час ривка ніщо не може її зачепити.' },
  perun: { call: 'Грім', way: 'Другий стрибок із неба, міцне тіло і хмари з блискавками.' },
  veles: { call: 'Гук', way: 'Де він стоїть, там росте мох: рани гояться самі.' },
  dazhboh: { call: 'Сміх', way: 'Найшвидший. Зерна лікують його втричі краще, а сміх обпікає ворогів поруч.' },
  mokosha: { call: 'Спів', way: 'Нитка на рукаві: падіння в прірву майже не болить. На спів котяться зерна.' },
  svaroh: { call: 'Дзвін', way: 'Кожен удар важкий, і щити його не тримають. Найміцніший і найповільніший.' },
  medobir: { call: 'Гудіння', way: 'Зерна з медом лікують удвічі краще. На гудіння рій жалить усіх поруч.' },
};
/** How far somebody has come on a road: `null` = has not set out yet, or has reached its end. */
export const halfway = (s: Script, c: HeroId) => {
  const old = cfg.quest[`${c}/${s.level.id}`];
  return old && old.baba >= 0 && !old.done.includes(s.level.boss) ? old : null;
};
export const whole = (s: Script, c: HeroId) => !!cfg.quest[`${c}/${s.level.id}`]?.whole;
const news = (s: Script, c: HeroId) => {
  const old = halfway(s, c),
    ways = s.choice?.ways,
    seen = cfg.quest[`${c}/${s.level.id}`]?.ends ?? [];
  if (old) return `Чекає біля ${s.shelter ?? 'баби'} ${old.baba + 1} з ${s.level.babas.length}`;
  if (!whole(s, c)) return SHE.has(c) ? 'Ще не ходила туди' : 'Ще не ходив туди';
  return ways ? `Пройдено. Фіналів: ${seen.length} з ${ways.length}` : 'Пройдено';
};
/** The shape he sets out in, and the one he takes on the way. */
const path = ({ level }: Script, c: HeroId) => {
  const one = (n: number) => `<figure>${face(c, n)}<figcaption>${DEX[c].stages[n].name}</figcaption></figure>`;
  return `<div class="portrait" role="group" aria-label="Стадії в цій місії">${one(level.stage)}${level.growth ? `<i aria-hidden="true">➜</i>${one(level.stage + 1)}` : ''}</div>`;
};
/** `back` = the page he has come from. */
export function heroes(n: number, back: () => void) {
  const s = SCRIPTS[n];
  let who: HeroId | undefined,
    finger = false;
  show('menu');
  menu.className = 'panel gates heroes';
  menu.innerHTML = `<header><p>Місія ${s.n}</p><h1>${s.name}</h1><p>${s.about}</p></header><div class="party"><div class="lineup" role="group" aria-label="Хто піде">${HEROES.map(
    (c) =>
      `<button type="button" class="hero" id="h-${c}" style="--c:${COLOR[c]}" aria-describedby="who">${face(c)}<b>${NAME[c]}</b>${whole(s, c) ? '<i class="mark" title="Пройдено">★</i>' : halfway(s, c) ? '<i class="mark half" title="У дорозі">●</i>' : ''}</button>`,
  ).join(
    '',
  )}<button type="button" class="hero any" id="h-any" aria-label="Навмання"><span aria-hidden="true">?</span><b>Доля</b></button></div><section id="who" aria-live="polite"></section></div><div class="row"><button class="btn" id="back">Назад</button></div>`;
  const out = (c: HeroId, fresh: boolean) => {
      sound.unlock();
      sound.ui(true);
      void setOut(n, c, fresh);
    },
    look = (c: HeroId) => {
      if (c === who) return;
      if (who) $(`#h-${who}`).removeAttribute('aria-current');
      who = c;
      $(`#h-${c}`).setAttribute('aria-current', 'true');
      const box = $('#who'),
        half = halfway(s, c);
      box.style.setProperty('--c', COLOR[c]);
      box.innerHTML = `${path(s, c)}<div class="deeds"><h2>${NAME[c]}</h2><small>${TITLE[c]}</small><em>${KNACK[c].call}</em><p>${KNACK[c].way}</p><u>${news(s, c)}</u></div><div class="gear"><button type="button" class="btn big" id="off">${half ? 'Далі' : 'В дорогу'}</button>${half ? '<button type="button" class="btn" id="anew">Спочатку</button>' : ''}</div>`;
      $('#off').onclick = () => out(c, !half);
      if (half) $('#anew').onclick = () => out(c, true);
    };
  // a finger has to look first; a mouse or a key has looked already when it presses
  menu.onpointerdown = (e) => {
    finger = e.pointerType === 'touch';
  };
  for (const c of HEROES) {
    const b = $(`#h-${c}`);
    b.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') look(c);
    };
    b.onfocus = () => {
      if (!finger) look(c);
    };
    b.onclick = () => {
      if (c === who) return out(c, !halfway(s, c));
      sound.ui();
      look(c);
    };
  }
  $('#h-any').onclick = () => {
    const rest = HEROES.filter((c) => c !== who);
    sound.ui();
    look(rest[Math.floor(Math.random() * rest.length)]);
  };
  $('#back').onclick = () => {
    sound.ui();
    back();
  };
  look(cfg.hero);
  if (matchMedia('(pointer:fine)').matches) $(`#h-${cfg.hero}`).focus({ preventScroll: true });
}
go.heroes = (n) => heroes(n, () => void go.doors());
