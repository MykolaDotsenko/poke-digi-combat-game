import { D, DASH, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U } from '../sim/types';
import { $, input, menu, sound } from './desk';
import { cfg, save } from './settings';
import { stageName } from './words';
import { STRINGS, stringsOf, type Str } from '../sim/strings';
import { stages } from './match';
import { BEASTS } from '../cast';
import { DEFAULTS, keyName } from '../ui/input';

/** The page about the controls, with keys that can be changed. */

export let binding: ((e: KeyboardEvent) => void) | null = null;
const ACTIONS: [number, string][] = [
  [L, 'Вліво'],
  [R, 'Вправо'],
  [U, 'Стрибок'],
  [D, 'Присід'],
  [LIGHT, 'Удар'],
  [HEAVY, 'Сильний удар'],
  [SPECIAL, 'Стихія'],
  [GUARD, 'Блок'],
  [SURGE, 'Сплеск'],
  [DASH, 'Ривок'],
];
/** Whose strings to show: a cub has its own, all later stages share theirs. */
const both = () => {
  const [a, b] = stages(),
    all = [[cfg.me, Math.min(1, a)] as const, [cfg.foe, Math.min(1, b)] as const];
  return all.filter(([c, s], i) => !i || c !== all[0][0] || s !== all[0][1]);
};
export function help(back: () => void) {
  menu.className = 'panel full';
  const r = (a: string, b: string) => `<div><span>${a}</span><b>${b}</b></div>`,
    touchOnly = input.device === 'touch';
  menu.innerHTML = `<h2>Керування</h2>
  <p>${touchOnly ? 'Стик з’являється під лівим пальцем, де б він не торкнувся. Правим можна ковзати з кнопки на кнопку.' : 'Проти комп’ютера працюють обидві половини клавіатури одразу: наприклад, рух на WASD, удари на J K L. Стрибок ще й на пробілі. Геймпад теж працює, і в меню також.'}</p>
  <div class="keys"><h3>Найпростіше</h3>${r('Серія', 'Удар кілька разів')}${r('Блок', 'назад або Блок')}${r('Кидок того, хто в блоці', 'вперед + Удар')}${r('Встати швидше', 'будь-яка кнопка')}</div>
  ${touchOnly ? '' : `<div class="binds"><h3></h3><h3>Гравець 1</h3><h3>Гравець 2</h3>${ACTIONS.map(([b, t]) => `<span>${t}</span>${[0, 1].map((p) => `<button class="btn" data-p="${p}" data-k="${b}" aria-label="${t}, гравець ${p + 1}"></button>`).join('')}`).join('')}</div><button class="btn" id="reset">Повернути звичні клавіші</button>`}
  <div class="keys"><h3>Прийоми</h3>${r('Підкид, далі бий у повітрі', 'вперед + Сильний')}${r('Підсічка', 'вниз + Сильний')}${r('Снаряд', 'Стихія')}${r('Таран', 'вперед + Стихія')}${r('Удар угору / розлом', 'вниз + Стихія')}${r('Піке', 'Стихія в повітрі')}${r('Удар згори, пробиває присід', 'назад + Сильний')}${r('Крок крізь суперника / подих', 'назад + Стихія')}${r('Ковзання / удар плечем', 'Ривок, тоді Сильний')}${r('Ривок', 'двічі вбік або Ривок')}${r('Кидок будь-коли', 'Блок + Удар')}${r('Відбиття, повертає снаряд', 'Блок у мить удару')}${r('Зрив чужого комбо, 60% шкали', 'Сплеск, поки б’ють')}${r('Супер-удар, 50% шкали', 'вниз + Сплеск')}${r('Супер-удар із неба, 50% шкали', 'Сплеск у повітрі')}${r('Еволюція', 'Сплеск із повною шкалою')}${r('Епічний удар, уся шкала', 'вперед + Сплеск')}${r('Фінал', 'Сплеск під час еволюції')}</div>
  ${both()
    .map(
      ([c, s]) =>
        `<div class="keys rows"><h3>Серії: ${stageName(c, s ? 1 : 0)}</h3>${stringsOf({ char: c, form: s ? 0 : -1 })
          .map((s) => `<div><span>${s.name}</span>${keysOf(s)}</div>`)
          .join('')}</div>`,
    )
    .join('')}
  <p>Кнопки серії тисни підряд, не чекаючи на удар: звір запам’ятає їх і проведе сам. Після «${STRINGS[cfg.me][1].name}» суперник у повітрі: стрибай і бий далі.</p>
  ${[...new Set([cfg.me, cfg.foe])]
    .filter((c) => BEASTS[c].hint)
    .map((c) => `<p>${BEASTS[c].hint}</p>`)
    .join('')}
  <p>Повна шкала дає вибір: ${input.name(SURGE)} без напрямку підносить звіра на стадію вище, а вперед + ${input.name(SURGE)} віддає все одному епічному удару${BEASTS[cfg.me].great.epic ? `: «${BEASTS[cfg.me].great.epic}»` : ''}. Хвилю й молот можна перестрибнути, від удару з неба відійти, решту прийняти на блок.</p>
  <p>Присуд: після останнього раунду переможений ще раз встає й хитається. ${input.name(SURGE)} покаже власний присуд твого героя, ${input.name(GUARD)} відпустить суперника. Ніхто не гине: переможений розлітається на іскри, і вони вертаються додому.</p>
  <p>Низькі удари блокуй у присіді, стрибкові стоячи. Блок не вічний: смужка під здоров’ям тане, і порожній блок пробивають. Повна шкала внизу піднімає звіра до нанотехнологічної стадії на десять секунд. Набереш шкалу ще раз, поки вона триває, і Сплеск відкриє божественну.</p>
  <p>Три арени мають пастки біля країв. На Терасах край тріщить і вивергається: відійди або тримай блок. У Розломі краями біжить розряд: підстрибни або відійди. На Плесі біля країв слизько. Пастки однакові для обох, не добивають і вимикаються в меню.</p>
  <button class="btn go" id="back">Зрозуміло</button>`;
  const slots = [...menu.querySelectorAll<HTMLElement>('[data-k]')];
  const paint = () =>
    slots.forEach((b) => {
      const k = input.keys[Number(b.dataset.p)];
      b.classList.remove('wait');
      b.textContent = keyName(Object.keys(k).find((c) => k[c] === Number(b.dataset.k)) ?? '');
    });
  const stop = () => {
    if (binding) removeEventListener('keydown', binding, true);
    binding = null;
    paint();
  };
  paint();
  for (const b of slots)
    b.onclick = () => {
      stop();
      b.classList.add('wait');
      b.textContent = 'Натисни…';
      binding = (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.code && e.code !== 'Escape' && e.code !== 'KeyP') {
          input.bind(Number(b.dataset.p), Number(b.dataset.k), e.code);
          cfg.keys = input.keys;
          save();
          sound.ui();
        }
        setTimeout(stop);
      };
      addEventListener('keydown', binding, true);
    };
  if (slots.length)
    $('#reset').onclick = () => {
      stop();
      input.keys = structuredClone(DEFAULTS);
      cfg.keys = null;
      save();
      paint();
    };
  $('#back').onclick = () => {
    stop();
    back();
  };
  $('#back').focus({ preventScroll: true });
  menu.scrollTop = 0;
}
/** A string as a row of buttons, the way the player reaches them right now. */
export const keysOf = (s: Str, lit = 0) =>
  `<i class="dial">${s.keys
    .map((k, i) => {
      const b = k.endsWith('L') ? LIGHT : HEAVY,
        t = `${k[0] === 'd' ? input.name(D) + '+' : ''}${input.name(b)}`;
      return `<kbd class="${b === LIGHT ? 'l' : 'h'}${i < lit ? ' on' : ''}"></kbd>`.replace(
        '></',
        `>${t.replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;'))}</`,
      );
    })
    .join('')}</i>`;
