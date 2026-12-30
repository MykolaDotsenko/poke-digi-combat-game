import { lore as hungers } from './hungers';
import { chapter } from './match';
import { cfg, save } from './settings';
import { $, go, live, opt, sound } from './desk';
import { temperOf } from '../sim/temper';

/** Small pieces that several pages share. */

export const radio = (name: keyof typeof cfg, legend: string, o: [string, string][]) =>
  `<fieldset class="of-${name}"><legend>${legend}</legend>${o.map(([v, t]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${String(cfg[name]) === v ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>`;
export const levels = () =>
  radio('level', 'Складність', [
    ['0', 'Легка'],
    ['1', 'Середня'],
    ['2', 'Важка'],
  ]);
/** The empty part of a page in which the two fighters are to stand: the camera follows it through every size of the screen. */
const watcher = new ResizeObserver(([e]) => {
  const { top, bottom, height } = e.target.getBoundingClientRect();
  opt.window = height > 40 ? [top / innerHeight, bottom / innerHeight] : null;
});
export function frame(page: string) {
  watcher.disconnect();
  watcher.observe($(page));
}
export const steps = (at: number) =>
  `<ol class="road">${chapter()
    .trials.map(
      (x, i) =>
        `<li class="${i < at ? 'done' : i === at ? 'now' : ''}"${i === at ? ' aria-current="step"' : ''}><span class="sr">${x.title}</span></li>`,
    )
    .join('')}</ol>`;
export const soundLabel = () => `Звук: ${!cfg.sfx ? 'вимкнено' : !cfg.music ? 'без музики' : cfg.teller ? 'увесь' : 'без оповідача'}`;
export function toggleSound(e: Event) {
  if (cfg.music && cfg.sfx && cfg.teller) cfg.teller = false;
  else if (cfg.music && cfg.sfx) cfg.music = !(cfg.teller = true);
  else if (cfg.sfx) cfg.sfx = false;
  else cfg.music = cfg.sfx = cfg.teller = true;
  Object.assign(sound, { musicOn: cfg.music, sfxOn: cfg.sfx });
  sound.unlock();
  sound.apply();
  (e.target as HTMLElement).textContent = soundLabel();
  save();
}
/** What the mark of a match says. */
export const MARK = { S: 'Бездоганно', A: 'Блискуче', B: 'Впевнено', C: 'На характері' };
/** After a defeat: what helps against the one who has just won. */
export const advice = () => `<p class="rule">${live.world.boss ? lore() : temperOf(live.world.f[1].char).answer}</p>`;
/** Vykhluna has listened to him longer than anybody: with every defeat she tells a little more. */
const LORE = [
  'Вихлуна: «Він сліпий. Не ступай, коли він слухає, і вдарить туди, де тебе вже нема».',
  'Вихлуна: «Годуй його без перерви: удар, сила, стихія. Відпочинеш, і він усе перетравить та стане дужчим».',
  'Вихлуна: «Шкребе лапою, отже побіжить. Перестрибни, і він застрягне зубами в стіні. Тоді бий!»',
  'Вихлуна: «Хвилю в підлозі перестрибуй. А коли він пірнув, завмри: вирине там, де чув останній крок».',
];
const WIRED = [
  'Вихлуна: «Дроти п’ють усе, чим ти його годуєш. Коли він пускає струм, вони натягнуті: один сильний удар, і дріт лусне».',
  'Вихлуна: «Замани його в стіну. Від такого рвуться всі дроти одразу».',
  'Вихлуна: «Підлога спершу світиться, потім б’є. Між двома світлими плямами безпечно».',
  'Вихлуна: «Дріт свистить на висоті голови. Присядь, і він пролетить повз».',
];
const FIRST = [
  'Вихлуна: «Стукає, і падає стеля. Він цілить туди, де тебе почув, тож стань біля його голови й відскоч».',
  'Вихлуна: «Коли він п’є з Ядра, рот у нього повний. Дай ще, і він переїсть».',
  'Вихлуна: «Не добивай. Коли світло вийде, там буде хтось зовсім малий».',
];
const lore = () => {
  if (live.world.boss?.kind === 'wyrm') return hungers(live.trip?.falls ?? 1);
  const all = [LORE, WIRED, FIRST][live.world.f[1].mods.fixed];
  return all[Math.max(0, (live.trip?.falls ?? 1) - 1) % all.length];
};
/** "Once more?": nine seconds to decide, then back to the menu. Whoever moves about the page has all the time in the world. */
export function countdown() {
  const el = $('#count'),
    stop = () => {
      clearInterval(timer);
      el.remove();
      for (const k of ['pointerdown', 'keydown', 'focusin'] as const) removeEventListener(k, stop);
    },
    timer = setInterval(() => {
      if (!el.isConnected) return stop();
      if (document.hidden) return;
      const n = Number(el.textContent) - 1;
      if (n < 0) {
        stop();
        return void go.menu();
      }
      el.textContent = String(n);
      sound.ui();
    }, 1100);
  for (const k of ['pointerdown', 'keydown', 'focusin'] as const) addEventListener(k, stop);
}
