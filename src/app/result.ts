import { $, live, menu, sound, go } from './desk';
import { COUNT, MARK, advice, countdown } from './parts';
import { cfg } from './settings';
import { grade } from '../journey';
import { chapter, fight, last, show } from './match';
import { afterTrial, hear } from './trip';
import { stageName } from './words';
import { quote } from './speech';
import { part } from './parting';

/** The page after a match. */

/** First the two of them, then the numbers. In survival the next wave is waiting: there they do it behind the page. */
export const over = () => part(results, live.trip?.kind === 'waves');
function results() {
  if (go.duel) return go.duel(live.world.f[0].rounds > live.world.f[1].rounds);
  const i = live.world.f[0].rounds >= live.world.f[1].rounds ? 0 : 1,
    f = live.world.f[i],
    who = stageName(f.char, f.form + 1),
    alone = cfg.mode !== 'duo',
    g = grade(live.tally, live.world.f[0].rounds + live.world.f[1].rounds);
  const sheet = `<div class="sheet">${alone && !i ? `<b class="mark m${g}">${g}</b>` : ''}<dl><div><dt>Найдовша серія</dt><dd>${live.tally.best}</dd></div><div><dt>Відбито ударів</dt><dd>${live.tally.parries}</dd></div><div><dt>Завдано шкоди</dt><dd>${live.tally.dealt}</dd></div><div><dt>Час</dt><dd>${Math.floor(live.tally.ticks / 3600)}:${String(Math.floor(live.tally.ticks / 60) % 60).padStart(2, '0')}</dd></div></dl></div>`;
  const lost = cfg.mode === 'cpu' && !live.trip && i === 1;
  if (!live.trip) {
    live.row[i]++;
    live.row[1 - i] = 0;
  }
  live.fell = (1 - i) as 0 | 1;
  show('over');
  menu.className = 'panel over';
  if (live.trip) {
    // What is said after a victory comes before the gifts; the last trial ends with a farewell.
    const r = live.trip.kind === 'road' && !i ? chapter().trials[live.trip.at] : undefined,
      words = [...(r?.after ?? []), ...(r && last() ? (chapter().farewell ?? []) : [])];
    return void hear(words, () => {
      menu.className = 'panel over';
      afterTrial(i === 0, g, words.length || live.guest ? sheet : quote(i, who) + sheet);
    });
  }
  menu.innerHTML = `<h1>${cfg.mode === 'cpu' ? (i ? 'Поразка' : 'Перемога!') : `Гравець ${i + 1} переміг`}</h1><p>${cfg.mode === 'cpu' && !i ? `${MARK[g]}. ` : ''}${who} виграє матч ${live.world.f[0].rounds}:${live.world.f[1].rounds}.</p>${quote(i, i && live.guest ? live.guest : who)}${lost ? advice() + COUNT : sheet}<button class="btn go" id="re">Реванш</button><button class="btn" id="quit">До меню</button>`;
  $('#re').onclick = async () => {
    sound.ui(true);
    await fight(true);
  };
  $('#re').focus();
  $('#quit').onclick = go.menu;
  if (lost) countdown();
}
