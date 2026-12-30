import '../ui/verdict.css';
import { $, live, menu, sound, go } from './desk';
import { MARK, advice, countdown } from './parts';
import { bust, finish } from './busts';
import { cfg } from './settings';
import { grade } from '../journey';
import { isBoss } from '../sim/types';
import { tame } from '../sim/giant';
import { chapter, fight, last, show } from './match';
import { between, count } from './score';
import { afterTrial, hear } from './trip';
import { COLOR, stageName } from './words';
import { sight, type Tint } from './faces';
import { quote } from './speech';
import { part } from './parting';
import { arrow, nearest } from './steer';

/** The page after a match. */

/** First the two of them, then the numbers. */
export const over = () => part(results, !go.duel && !live.guest && live.world.winner >= 0 && !after().length);
/** What the road has to say after this fight. */
function after() {
  const { f } = live.world,
    r = live.trip?.kind === 'road' && f[0].rounds >= f[1].rounds ? chapter().trials[live.trip.at] : undefined;
  return [...(r?.after ?? []), ...(r && last() ? (chapter().farewell ?? []) : [])];
}
/** Both of them at the edges of the page: whoever has won is proud and stands in front, the other one has had enough. */
function pair(winner: 0 | 1) {
  const { f, boss } = live.world;
  return `<div class="ground" style="${sight(live.place)}"></div>${f
    .map(({ char, form, mods, rounds }, i) => {
      // the giant falls asleep as the little one who was inside him all the time
      const stage = isBoss(char)
          ? tame(live.world)
            ? 0
            : boss?.kind === 'wyrm'
              ? 1 + (boss.stage ? 1 : boss.head)
              : 1 + mods.fixed
          : form + 1,
        tint: Tint = i && f[0].char === char ? (cfg.mode === 'duo' ? 'twin' : 'echo') : '',
        name = i && live.guest ? live.guest : boss?.kind === 'wyrm' && i ? (winner ? 'Ненаїд' : 'Наїд') : stageName(char, form + 1);
      return `<figure class="end ${i ? 'r' : 'l'} ${i === winner ? 'won' : 'lost'}" style="--c:${COLOR[char]}">${bust(char, stage, i === winner ? 'proud' : 'weary', tint)}<figcaption><b>${name}</b><i role="img" aria-label="Виграно раундів: ${rounds}">${'<u></u>'.repeat(Math.max(0, rounds))}</i></figcaption></figure>`;
    })
    .join('')}`;
}
/** What each of them has done, side by side; the better number shines. */
function table() {
  const { best, parries, dealt, taken, theirs, ticks } = live.tally,
    row = (name: string, a: number, b: number) =>
      `<tr><td${a > b ? ' class="more"' : ''}>${a}</td><th scope="row">${name}</th><td${b > a ? ' class="more"' : ''}>${b}</td></tr>`;
  return `<table><tbody>${row('Завдано шкоди', dealt, taken)}${row('Найдовша серія', best, theirs.best)}${row('Відбито ударів', parries, theirs.parries)}</tbody></table><p class="time">Час бою ${Math.floor(ticks / 3600)}:${String(Math.floor(ticks / 60) % 60).padStart(2, '0')}</p>`;
}
function results() {
  const { f } = live.world;
  if (go.duel) return go.duel(f[0].rounds > f[1].rounds);
  const i = f[0].rounds >= f[1].rounds ? 0 : 1,
    who = i && live.guest ? live.guest : stageName(f[i].char, f[i].form + 1),
    g = grade(live.tally, f[0].rounds + f[1].rounds),
    mark = cfg.mode !== 'duo' && !i ? `<div class="mark m${g}"><b>${g}</b><span>${MARK[g]}</span></div>` : '',
    sheet = `<div class="sheet">${mark}${table()}</div>`,
    lost = cfg.mode === 'cpu' && !live.trip && i === 1;
  if (!live.trip) count(i);
  live.fell = (1 - i) as 0 | 1;
  show('over');
  menu.className = 'panel over';
  if (live.trip) {
    // What is said after a victory comes before the gifts; the last trial ends with a farewell.
    const words = after(),
      two = pair(i);
    return void hear(words, () => {
      menu.className = 'panel over verdict';
      afterTrial(i === 0, two, words.length || live.guest ? sheet : quote(i, who) + sheet);
      finish(menu);
    });
  }
  const [x, y] = between();
  menu.className = 'panel over verdict';
  menu.innerHTML = `${pair(i)}<h1>${cfg.mode === 'cpu' ? (i ? 'Поразка' : 'Перемога!') : `Гравець ${i + 1} переміг`}</h1>${quote(i, who)}${lost ? advice() : ''}${sheet}<p class="tally">Рахунок боїв <b>${x}<i>:</i>${y}</b></p><nav class="ways"><button class="btn go" id="re">Ще бій${lost ? '<span id="count" role="timer" aria-label="Секунд на роздуми">9</span>' : ''}</button><button class="btn" id="quit">Інший боєць</button><button class="btn" id="place">Інша арена</button></nav>`;
  finish(menu);
  $('#re').onclick = async () => {
    sound.ui(true);
    await fight(true);
  };
  $('#re').focus({ preventScroll: true });
  $('#quit').onclick = go.menu;
  $('#place').onclick = () => {
    sound.ui();
    void go.arenas();
  };
  if (lost) countdown();
}
/** The arrows walk between the ways on and the gifts, as they do in the menus. */
menu.addEventListener('keydown', (e) => {
  const way = arrow(e.key),
    all = [...menu.querySelectorAll<HTMLElement>('button')],
    now = document.activeElement as HTMLElement;
  if (!way || !menu.classList.contains('verdict') || !all.includes(now)) return;
  e.preventDefault();
  nearest(all, now, ...way)?.focus();
});
