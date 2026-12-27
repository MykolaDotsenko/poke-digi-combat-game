import { HEROES, type HeroId } from '../quest';
import { SCRIPTS } from '../tale/quest/book';
import type { Script } from '../tale/quest';
import { $, go, menu, sound } from './desk';
import { face } from './faces';
import { show } from './match';
import { setOut } from './outing';
import { cfg } from './settings';
import { COLOR, NAME, TITLE } from './words';
import { CAST } from '../sim/types';
import '../ui/heroes.css';

/** Who goes on a mission: a wall of portraits, and on every one how far he has come. */

/** What each of them can do out there that the others cannot. */
const KNACK: Record<HeroId, { call: string; way: string }> = {
  siroman: { call: 'Виття', way: 'Біжить найдовше, і зграя кусає разом із ним' },
  mys: { call: 'Свист', way: 'Ще раз стрибок у польоті: ширяє на хвості. На свист збігаються зерна' },
  zivra: { call: 'Грозовий крик', way: 'Два ривки в одному польоті. Крик б’є іскрами всіх поруч' },
  perun: { call: 'Грім', way: 'Другий стрибок із неба, міцне тіло і хмари з блискавками' },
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
  if (!whole(s, c)) return 'Ще не ходив туди'.replace('ходив', c === 'mys' || c === 'zivra' ? 'ходила' : 'ходив');
  return ways ? `Пройдено. Фіналів: ${seen.length} з ${ways.length}` : 'Пройдено';
};
/** `back` = the page he has come from. */
export function heroes(n: number, back: () => void) {
  const s = SCRIPTS[n],
    rest = CAST.length - HEROES.length;
  show('menu');
  menu.className = 'panel gates heroes';
  menu.innerHTML = `<header><p>Місія ${s.n}</p><h1>${s.name}</h1><p>${s.about}</p></header><div class="cards" role="group" aria-label="Хто піде">${HEROES.map(
    (c) =>
      `<div class="slot" style="--c:${COLOR[c]}"><button type="button" class="hero" id="h-${c}">${face(c)}<b>${NAME[c]}${whole(s, c) ? ' <i class="star">★</i>' : ''}</b><small>${TITLE[c]}</small><em>${KNACK[c].call}</em><span>${KNACK[c].way}</span><u>${news(s, c)}</u></button>${halfway(s, c) ? `<button type="button" class="btn anew" id="a-${c}">Спочатку</button>` : ''}</div>`,
  ).join(
    '',
  )}</div><div class="row"><button class="btn" id="back">Назад</button><p>Ще ${rest === 7 ? 'семеро' : rest} збираються в дорогу</p></div>`;
  const out = (c: HeroId, fresh: boolean) => () => {
    sound.unlock();
    sound.ui(true);
    void setOut(n, c, fresh);
  };
  for (const c of HEROES) {
    $(`#h-${c}`).onclick = out(c, !halfway(s, c));
    if (halfway(s, c)) $(`#a-${c}`).onclick = out(c, true);
  }
  $('#back').onclick = () => {
    sound.ui();
    back();
  };
  if (matchMedia('(pointer:fine)').matches) $(`#h-${cfg.hero}`).focus({ preventScroll: true });
}
go.heroes = (n) => heroes(n, () => void go.doors());
