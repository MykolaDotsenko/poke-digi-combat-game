import ring from '../assets/doors/ring.webp';
import road from '../assets/doors/road.webp';
import { $, live, menu, sound } from './desk';
import { cfg } from './settings';
import { show } from './match';
import { NAME } from './words';
import { soundLabel, toggleSound } from './parts';
import { first } from './film';
import { home } from './home';
import { SCRIPTS, setOut } from './outing';
import '../ui/gates.css';

/** The main page: two doors. Behind one they fight, behind the other they walk. */

const script = SCRIPTS[0];
/** How far he has come: `null` = has not set out yet, or has come back to begin anew. */
const halfway = () => {
  const s = cfg.quest[script.level.id];
  return s && s.baba >= 0 && !s.done.includes('lady') ? s : null;
};
const door = (id: string, picture: string, name: string, small: string, about: string) =>
  `<button type="button" class="door" id="${id}" style="background-image:url('${picture}')"><small>${small}</small><b>${name}</b><span>${about}</span></button>`;

export function gates() {
  const old = halfway(),
    whole = cfg.quest[script.level.id]?.whole;
  show('menu');
  menu.className = 'panel gates';
  menu.innerHTML = `<h1>Ікла Розлому</h1><div class="doors">${door('ring', ring, 'Файтинг', 'Арена', 'Бій один на один, удвох, шляхи бійців і виживання')}${door(
    'way',
    road,
    'Пригода',
    `Розділ ${script.n}${whole ? ' ★' : ''}`,
    old
      ? `${script.name}. ${NAME[script.level.hero]} чекає біля баби ${old.baba + 1} з ${script.level.babas.length}`
      : `${script.name}. За кого: ${NAME[script.level.hero]}`,
  )}</div><div class="row">${old ? '<button class="btn" id="anew">Пригода спочатку</button>' : ''}<button class="btn" id="snd">${soundLabel()}</button></div>`;
  $('#ring').onclick = () => {
    sound.unlock();
    sound.ui(true);
    // whoever has never fought says first who goes out
    if (!cfg.fights && !cfg.done.length && !cfg.trip) first();
    else home();
  };
  const out = (fresh: boolean) => () => {
    sound.unlock();
    sound.ui(true);
    void setOut(script, fresh);
  };
  $('#way').onclick = out(!old);
  if (old) $('#anew').onclick = out(true);
  $('#snd').onclick = toggleSound;
  greet();
}
/** Where the arrow keys begin. */
export const greet = () => {
  if (matchMedia('(pointer:fine)').matches)
    menu.querySelector<HTMLElement>(cfg.quest[script.level.id] ? '#way' : '#ring, #go')?.focus({ preventScroll: true });
};
/** Escape leads from the choice of fighters back to the doors; the arrows walk between the doors. */
export function hinges() {
  addEventListener('keydown', (e) => {
    if (live.screen !== 'menu' || menu.inert || e.defaultPrevented) return;
    if (e.key === 'Escape' && menu.classList.contains('pick')) {
      sound.ui();
      return gates();
    }
    if (!menu.classList.contains('gates') || !/^Arrow/.test(e.key)) return;
    const all = [...menu.querySelectorAll<HTMLElement>('button')],
      i = all.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    all[(i + (/Right|Down/.test(e.key) ? 1 : -1) + all.length) % all.length].focus();
  });
}
