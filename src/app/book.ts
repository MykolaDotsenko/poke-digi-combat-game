import { $, go, menu } from './desk';
import { TALE } from '../story';
import { CAST, type CharId } from '../sim/types';
import { COLOR, NAME } from './words';
import { legend, play, screen } from './film';
import { chapterOf, early, mark } from '../tale';
import { LEAVES, MYTHS } from '../tale/legend';
import { BELIEFS, YEAR, season } from '../tale/year';
import { cfg } from './settings';
import { face } from './faces';
import '../ui/weave.css';
import '../ui/book.css';

/** The story: the legend of the Oak leaf by leaf, a tale about each hero, how the Core broke, and the shelf of films. */

const PICTURES = import.meta.glob('../assets/leaves/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const picture = (id: string) => PICTURES[`../assets/leaves/${id}.webp`];

/** `back` = the page one came from. */
export function tale(back: () => void = go.home) {
  menu.className = 'panel full book';
  const leaves = LEAVES.map(
      ({ id, title, shot, text }) =>
        `<article class="leaf"><button type="button" data-shot="${shot}" aria-label="Дивитися: ${title}"><img src="${picture(id)}" alt="" width="640" height="360" loading="lazy" decoding="async"></button><div><h4>${title}</h4><p>${text}</p></div></article>`,
    ).join(''),
    myths = CAST.map((c) => `<li style="--c:${COLOR[c]}">${face(c)}<div><b>${NAME[c]}</b><p>${MYTHS[c]}</p></div></li>`).join(''),
    now = season(),
    year = YEAR.map((s) => `<li${s === now ? ' class="now" aria-current="date"' : ''}><b>${s.name}</b><p>${s.about}</p></li>`).join(''),
    beliefs = BELIEFS.map(([name, text]) => `<li><b>${name}</b><p>${text}</p></li>`).join(''),
    films = CAST.map((c) => {
      const seen = early.has('finals') || cfg.done.includes(mark(c, chapterOf(c)));
      return `<button type="button" class="btn" data-c="${c}" style="--c:${COLOR[c]}"${seen ? '' : ' disabled'}>${face(c)}<b>${NAME[c]}</b><span>${seen ? 'Кінець шляху' : 'Пройди цей шлях'}</span></button>`;
    }).join('');
  menu.innerHTML = `<h2>Легенда Дуба</h2><div class="row chapters"><button type="button" class="btn go" id="saga">Дивитися легенду</button><button type="button" class="btn" data-to="myths">Перекази</button><button type="button" class="btn" data-to="beliefs">Повір’я</button><button type="button" class="btn" data-to="year">Коло року</button><button type="button" class="btn" data-to="shards">Три уламки</button><button type="button" class="btn" data-to="films">Фільми</button></div>
  ${leaves}<h3 id="myths" tabindex="-1">Перекази про богів і звірів</h3><ul class="myths">${myths}</ul>
  <h3 id="beliefs" tabindex="-1">Повір’я: кого можна зустріти в сутінках</h3><ul class="myths lore">${beliefs}</ul>
  <h3 id="year" tabindex="-1">Коло року</h3><ul class="myths lore year">${year}</ul>
  <h3 id="shards" tabindex="-1">Три уламки</h3>${TALE.map((t) => `<p>${t}</p>`).join('')}
  <h3 id="films" tabindex="-1">Подивитися знову</h3><div class="reels"><button type="button" class="btn" id="reel"><b>Вступ</b><span>Ніч, коли тріснуло небо</span></button>${films}</div><button class="btn go" id="back">Назад</button>`;
  $('#back').onclick = back;
  const over = () => void go.menu();
  $('#saga').onclick = () => legend(over);
  $('#reel').onclick = () => screen(over);
  for (const b of menu.querySelectorAll<HTMLElement>('.leaf button')) b.onclick = () => legend(over, Number(b.dataset.shot));
  for (const b of menu.querySelectorAll<HTMLElement>('[data-to]'))
    b.onclick = () => {
      const h = $(`#${b.dataset.to}`);
      h.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      h.focus({ preventScroll: true });
    };
  for (const b of menu.querySelectorAll<HTMLElement>('.reels [data-c]'))
    b.onclick = () => play(chapterOf(b.dataset.c as CharId).film!, false, over);
  $('#saga').focus({ preventScroll: true });
  menu.scrollTop = 0;
}
