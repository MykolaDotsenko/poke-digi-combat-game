import { Sound } from './audio/sound';
import { View } from './render/view';
import { Ai, type Level } from './sim/ai';
import { CHARS } from './sim/chars';
import type { CharId, World } from './sim/types';
import { BURST, METER, SURGE_TICKS, WINS, createWorld, step, GUARD_MAX } from './sim/world';
import { DASH, D, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U } from './sim/types';
import { Coach, LESSONS } from './ui/coach';
import { DEX, ECHO, ECHO_END, ENDING, TALE, VOW } from './story';
import { DEFAULTS, Input, keyName, type Keys } from './ui/input';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const NAME: Record<CharId, string> = { zivra: 'Зівра', kordrak: 'Кордрак' };
const COLOR: Record<CharId, string> = { zivra: '#3fe8b8', kordrak: '#ff7a22' };
const TITLE: Record<CharId, string> = { zivra: 'Грозова рись', kordrak: 'Жаровий ящер' };
/** Speed, strength, toughness out of ten. */
const STATS: Record<CharId, number[]> = { zivra: [9, 6, 6], kordrak: [5, 9, 8] };
const EMBLEM: Record<CharId, string> = {
  zivra: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M5 4l12 11h14L43 4l-3 21-9 7 3 3-10 11-10-11 3-3-9-7zM15 21l2 5 6 1zM33 21l-2 5-6 1z" fill-rule="evenodd"/></svg>',
  kordrak: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M3 8c1 9 6 12 12 12l4-12 5 7 5-7 4 12c6 0 11-3 12-12 2 12-2 18-9 20l-4 12-8 6-8-6-4-12C5 26 1 20 3 8zM15 25l3 5 5 0zM33 25l-3 5-5 0z" fill-rule="evenodd"/></svg>',
};
const KIND = ['Дитинча', 'Боєць', 'Нанотехнологічна', 'Божественна'];
const FINALE: Record<CharId, string> = { zivra: 'Небо в іклах!', kordrak: 'Горно світанку!' };
type Mode = 'cpu' | 'duo' | 'train';
const cfg = { me: 'zivra' as CharId, foe: 'kordrak' as CharId, mode: 'cpu' as Mode, level: 1 as Level, music: true, sfx: true, shake: !matchMedia('(prefers-reduced-motion:reduce)').matches, keys: null as Keys | null, taught: false, fights: 0 };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('riftfang') ?? '{}')); } catch { /* storage may be blocked */ }
const save = () => { try { localStorage.setItem('riftfang', JSON.stringify(cfg)); } catch { /* fine without it */ } };

const game = $('#game'), menu = $('#menu'), hud = $('#hud'), touch = $('#touch'), call = $('#call'), cut = $('#cut'), flash = $('#flash');
const sound = new Sound(cfg.sfx, cfg.music), input = new Input(game), opt = { shake: cfg.shake, flash: cfg.shake, menu: true, dex: null as CharId | null, focus: 1 };
if (cfg.keys) input.keys = cfg.keys; input.shake = cfg.shake;
const coach = new Coach(), tip = $('#coach'); let hint = 0;
const view = new View($<HTMLCanvasElement>('#view'), opt);
/** Behind the menu the chosen fighters simply stand ready. */
const idle = { think: () => 0 };
let world: World = createWorld(cfg.me, cfg.foe), ai: ({ think(w: World): number } | undefined)[] = [], screen: 'menu' | 'play' | 'pause' | 'over' = 'menu';
let acc = 0, last = 0, clock = 0, lag = [1, 1], comboT = [0, 0], slowmo = 0, loading = true;

const again = (el: HTMLElement, cls: string) => { el.classList.remove('on', 'long'); void el.offsetWidth; el.classList.add(...cls.split(' ')); };
const say = (t: string, long = false) => { call.textContent = t; again(call, long ? 'on long' : 'on'); };

/** Short praise on the side of the fighter who earned it. */
const note = (by: number, text: string, hot = false) => { const n = $(`.note.p${by + 1}`); n.textContent = text; n.classList.toggle('hot', hot); again(n, 'on'); };
function banner(by: number, text: string, sub = '') {
  cut.style.setProperty('--c', COLOR[world.f[by].char]); cut.classList.toggle('r', by === 1); const el = $('span', cut); el.textContent = text;
  if (sub) { const sm = document.createElement('small'); sm.textContent = sub; el.append(sm); }
  again(cut, 'on');
}
async function begin(demo: boolean, dex: CharId | null = null) {
  loading = true; opt.dex = dex; const a = dex ?? cfg.me, b = dex ?? cfg.foe;
  world = createWorld(a, b);
  if (demo) { world.phase = 'fight'; world.f[0].x = -1550; world.f[1].x = 1550; }
  if (dex) { world.f[0].x = -2050; world.f[1].x = 1000; }
  const seed = Math.floor(Math.random() * 1e9);
  ai = demo ? [idle, idle] : [undefined, cfg.mode === 'cpu' ? new Ai(1, cfg.level, seed) : cfg.mode === 'train' ? coach : undefined];
  coach.start(!demo && cfg.mode === 'train' && !cfg.taught); hint = 0;
  if (!demo && cfg.mode === 'cpu' && cfg.fights < 3) { cfg.fights++; hint = 60 * 14; save(); }
  input.solo = cfg.mode !== 'duo'; input.clear();
  await view.fighters(a, b, !dex && a === b);
  acc = 0; lag = [1, 1]; loading = false;
  world.f[0].prev = 1023;   // the press that chose “fight” must not skip the entrance
  [cfg.me, cfg.foe].forEach((c, i) => {
    $(`.side.p${i + 1} .name`).textContent = NAME[c]; $(`.meter.p${i + 1}`).style.setProperty('--c', COLOR[c]);
  });
}
function show(s: typeof screen) {
  screen = s; opt.menu = s === 'menu'; menu.hidden = s === 'play'; hud.hidden = s !== 'play'; touch.hidden = s !== 'play' || !matchMedia('(pointer:coarse)').matches;
  if (s === 'play') game.dataset.playing = '1'; else delete game.dataset.playing;
  sound.pause(s === 'pause'); if (s !== 'play') tip.hidden = true;
}
const radio = (name: keyof typeof cfg, legend: string, o: [string, string][]) =>
  `<fieldset><legend>${legend}</legend>${o.map(([v, t]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${String(cfg[name]) === v ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>`;

const fighterCard = (side: 'me' | 'foe', legend: string) => `<div class="${side === 'me' ? 'a' : 'b'} sel" style="--c:${COLOR[cfg[side]]}"><fieldset><legend>${legend}</legend>${(['zivra', 'kordrak'] as const).map((c) =>
  `<label class="tile" style="--c:${COLOR[c]}"><input type="radio" name="${side}" id="${side}-${c}" value="${c}" ${cfg[side] === c ? 'checked' : ''}>${EMBLEM[c]}${NAME[c]}</label>`).join('')}</fieldset>
  <div class="stats">${['Швидкість', 'Сила', 'Міцність'].map((n, i) => `<span>${n}</span><u><i style="width:${STATS[cfg[side]][i] * 10}%"></i></u>`).join('')}</div></div>`;
function home() {
  show('menu'); menu.className = 'panel';
  menu.innerHTML = `<h1>Ікла Розлому</h1><div class="deck">${fighterCard('me', 'Твій боєць')}<div class="mid">
  ${radio('mode', 'Режим', [['cpu', 'Комп’ютер'], ['duo', 'Удвох'], ['train', 'Тренування']])}${radio('level', 'Складність', [['0', 'Легка'], ['1', 'Середня'], ['2', 'Важка']])}
  <button class="btn go" id="go">До бою!</button><div class="row"><button class="btn" id="dex">Звірі</button><button class="btn" id="tale">Історія</button><button class="btn" id="how">Керування</button><button class="btn" id="snd">${soundLabel()}</button></div></div>${fighterCard('foe', 'Суперник')}</div>`;
  $('#go').onclick = async () => { sound.unlock(); sound.ui(true); await begin(false); show('play'); };
  $('#how').onclick = () => help(home); $('#tale').onclick = tale; $('#dex').onclick = () => { sound.ui(); beasts(cfg.me); };
  $('#snd').onclick = toggleSound; if (matchMedia('(pointer:fine)').matches) $('#go').focus({ preventScroll: true });
}
const soundLabel = () => (cfg.music && cfg.sfx ? 'Звук: увесь' : cfg.sfx ? 'Звук: без музики' : 'Звук: вимкнено');
function toggleSound(e: Event) {
  if (cfg.music && cfg.sfx) cfg.music = false; else if (cfg.sfx) cfg.sfx = false; else cfg.music = cfg.sfx = true;
  Object.assign(sound, { musicOn: cfg.music, sfxOn: cfg.sfx }); sound.unlock(); sound.apply(); (e.target as HTMLElement).textContent = soundLabel(); save();
}
let binding: ((e: KeyboardEvent) => void) | null = null;
const ACTIONS: [number, string][] = [[L, 'Вліво'], [R, 'Вправо'], [U, 'Стрибок'], [D, 'Присід'], [LIGHT, 'Удар'], [HEAVY, 'Сильний удар'], [SPECIAL, 'Стихія'], [GUARD, 'Блок'], [SURGE, 'Сплеск'], [DASH, 'Ривок']];
function help(back: () => void) {
  menu.className = 'panel full';
  const r = (a: string, b: string) => `<div><span>${a}</span><b>${b}</b></div>`, touchOnly = input.device === 'touch';
  menu.innerHTML = `<h2>Керування</h2>
  <p>${touchOnly ? 'Стик з’являється під лівим пальцем, де б він не торкнувся. Правим можна ковзати з кнопки на кнопку.' : 'Проти комп’ютера працюють обидві половини клавіатури одразу: наприклад, рух на WASD, удари на J K L. Стрибок ще й на пробілі. Геймпад теж працює, і в меню також.'}</p>
  <div class="keys"><h3>Найпростіше</h3>${r('Серія', 'Удар кілька разів')}${r('Блок', 'назад або Блок')}${r('Кидок того, хто в блоці', 'вперед + Удар')}${r('Встати швидше', 'будь-яка кнопка')}</div>
  ${touchOnly ? '' : `<div class="binds"><h3></h3><h3>Гравець 1</h3><h3>Гравець 2</h3>${ACTIONS.map(([b, t]) => `<span>${t}</span>${[0, 1].map((p) => `<button class="btn" data-p="${p}" data-k="${b}" aria-label="${t}, гравець ${p + 1}"></button>`).join('')}`).join('')}</div><button class="btn" id="reset">Повернути звичні клавіші</button>`}
  <div class="keys"><h3>Прийоми</h3>${r('Підкид, далі бий у повітрі', 'вперед + Сильний')}${r('Підсічка', 'вниз + Сильний')}${r('Снаряд', 'Стихія')}${r('Таран', 'вперед + Стихія')}${r('Удар угору / розлом', 'вниз + Стихія')}${r('Піке', 'Стихія в повітрі')}${r('Ривок', 'двічі вбік або Ривок')}${r('Кидок будь-коли', 'Блок + Удар')}${r('Відбиття, повертає снаряд', 'Блок у мить удару')}${r('Зрив чужого комбо, 60% шкали', 'Сплеск, поки б’ють')}${r('Еволюція', 'Сплеск із повною шкалою')}${r('Фінал', 'Сплеск під час еволюції')}</div>
  <p>Низькі удари блокуй у присіді, стрибкові стоячи. Блок не вічний: смужка під здоров’ям тане, і порожній блок пробивають. Повна шкала внизу піднімає звіра до нанотехнологічної стадії на десять секунд. Набереш шкалу ще раз, поки вона триває, і Сплеск відкриє божественну.</p>
  <button class="btn go" id="back">Зрозуміло</button>`;
  const slots = [...menu.querySelectorAll<HTMLElement>('[data-k]')];
  const paint = () => slots.forEach((b) => { const k = input.keys[Number(b.dataset.p)]; b.classList.remove('wait'); b.textContent = keyName(Object.keys(k).find((c) => k[c] === Number(b.dataset.k)) ?? ''); });
  const stop = () => { if (binding) removeEventListener('keydown', binding, true); binding = null; paint(); };
  paint();
  for (const b of slots) b.onclick = () => {
    stop(); b.classList.add('wait'); b.textContent = 'Натисни…';
    binding = (e) => { e.preventDefault(); e.stopImmediatePropagation(); if (e.code && e.code !== 'Escape' && e.code !== 'KeyP') { input.bind(Number(b.dataset.p), Number(b.dataset.k), e.code); cfg.keys = input.keys; save(); sound.ui(); } setTimeout(stop); };
    addEventListener('keydown', binding, true);
  };
  if (slots.length) $('#reset').onclick = () => { stop(); input.keys = structuredClone(DEFAULTS); cfg.keys = null; save(); paint(); };
  $('#back').onclick = () => { stop(); back(); }; $('#back').focus({ preventScroll: true }); menu.scrollTop = 0;
}
/** A gamepad walks the menus too: nearest control in the pressed direction, A to choose, B to go back. */
function padMenu() {
  const p = input.padPressed(); if (!p) return;
  if (p & 1024) { if (screen === 'play') return pause(); if (screen === 'pause') { input.clear(); return show('play'); } }
  if (screen === 'play') return;
  const all = [...menu.querySelectorAll<HTMLElement>('button,input')], now = all.includes(document.activeElement as HTMLElement) ? document.activeElement as HTMLElement : undefined;
  if (p & HEAVY) return void (menu.querySelector<HTMLElement>('#back') ?? menu.querySelector<HTMLElement>('#on'))?.click();
  if (!now) return void (menu.querySelector<HTMLElement>('.go') ?? all[0])?.focus();
  if (p & LIGHT) return now.click();
  const dx = p & R ? 1 : p & L ? -1 : 0, dy = p & D ? 1 : p & U ? -1 : 0; if (!dx && !dy) return;
  const mid = (e: HTMLElement) => { const q = (e.closest('label') ?? e).getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, [x, y] = mid(now); let best: HTMLElement | undefined, cost = 1e9;
  for (const e of all) { if (e === now) continue; const [ex, ey] = mid(e), along = (ex - x) * dx + (ey - y) * dy, off = Math.abs((ex - x) * dy) + Math.abs((ey - y) * dx); if (along > 4 && along + off * 2.2 < cost) { cost = along + off * 2.2; best = e; } }
  best?.focus();
}
function tale() {
  menu.className = 'panel full';
  menu.innerHTML = `<h2>Дві половини</h2>${TALE.map((t) => `<p>${t}</p>`).join('')}<button class="btn go" id="back">Назад</button>`;
  $('#back').onclick = home; $('#back').focus({ preventScroll: true }); menu.scrollTop = 0;
}
function beasts(c: CharId) {
  menu.className = 'panel dex'; menu.style.setProperty('--c', COLOR[c]); const d = DEX[c];
  menu.innerHTML = `<div class="row tabs">${(['zivra', 'kordrak'] as const).map((k) => `<button class="btn" id="dex-${k}" aria-pressed="${k === c}">${NAME[k]}, ${TITLE[k].toLowerCase()}</button>`).join('')}<button class="btn" id="back">Назад</button></div>
  <div class="low"><ol class="line">${d.stages.map((s, i) => `<li><button type="button" data-i="${i}" aria-pressed="${i === opt.focus}"><small>${KIND[i]}</small><b>${s.name}</b><span>${s.when}</span></button></li>`).join('')}</ol><dl><div><dt>Де живе</dt><dd>${d.home}</dd></div><div><dt>Характер</dt><dd>${d.mind}</dd></div><div><dt>Звички</dt><dd>${d.habit}</dd></div></dl></div>`;
  for (const k of ['zivra', 'kordrak'] as const) $(`#dex-${k}`).onclick = () => { sound.ui(); beasts(k); };
  for (const b of menu.querySelectorAll<HTMLElement>('.line button')) b.onclick = () => { sound.ui(); opt.focus = Number(b.dataset.i); for (const o of menu.querySelectorAll('.line button')) o.setAttribute('aria-pressed', String(o === b)); };
  $('#back').onclick = () => void toHome(); $(`#dex-${c}`).focus(); void begin(true, c);
}
function pause() {
  show('pause'); menu.className = 'panel full';
  menu.innerHTML = `<h2>Пауза</h2><button class="btn go" id="on">Продовжити</button><div class="row"><button class="btn" id="how">Керування</button><button class="btn" id="snd">${soundLabel()}</button><button class="btn" id="shk">${cfg.shake ? 'Тряска: є' : 'Тряска: нема'}</button><button class="btn" id="re">Спочатку</button>${cfg.mode === 'train' ? '<button class="btn" id="teach">Уроки</button>' : ''}<button class="btn" id="quit">До меню</button></div>`;
  $('#re').onclick = async () => { await begin(false); show('play'); };
  if (cfg.mode === 'train') $('#teach').onclick = () => { cfg.taught = false; coach.start(true); input.clear(); show('play'); };
  $('#on').onclick = () => { input.clear(); show('play'); }; $('#on').focus();
  $('#how').onclick = () => help(pause); $('#snd').onclick = toggleSound;
  $('#shk').onclick = (e) => { cfg.shake = opt.shake = opt.flash = input.shake = !cfg.shake; (e.target as HTMLElement).textContent = cfg.shake ? 'Тряска: є' : 'Тряска: нема'; save(); };
  $('#quit').onclick = toHome;
}
async function toHome() { sound.pause(false); home(); await begin(true); }
function over() {
  const i = world.f[0].rounds >= world.f[1].rounds ? 0 : 1, f = world.f[i];
  show('over'); menu.className = 'panel over';
  menu.innerHTML = `<h1>${cfg.mode === 'cpu' ? (i ? 'Поразка' : 'Перемога!') : `Гравець ${i + 1} переміг`}</h1><p>${NAME[f.char]} виграє матч ${world.f[0].rounds}:${world.f[1].rounds}.</p><p>${cfg.me === cfg.foe ? ECHO_END : ENDING[f.char]}</p><button class="btn go" id="re">Реванш</button><button class="btn" id="quit">До меню</button>`;
  $('#re').onclick = async () => { sound.ui(true); await begin(false); show('play'); }; $('#re').focus(); $('#quit').onclick = toHome;
}
menu.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement; sound.unlock(); sound.ui();
  if (!(t.name in cfg)) return;
  Object.assign(cfg, { [t.name]: t.name === 'level' ? Number(t.value) : t.value }); save();
  if (t.name === 'me' || t.name === 'foe') { home(); $('#' + t.id).focus(); void begin(true); }
});
$('#skip').onclick = () => { coach.skip(); if (!coach.lesson) finishLessons(); };
addEventListener('keydown', (e) => { if (binding) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'play') pause(); else if (screen === 'pause') { input.clear(); show('play'); } } });
$('#pause').onclick = pause;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play') pause(); });
addEventListener('resize', () => view.resize());

function react() {
  // The bestiary holds the right-hand figures in their evolved stages.
  if (screen === 'menu' && opt.dex) { world.f[1].surge = 300; world.f[1].form = 1; world.f[1].facing = 1; }
  view.events(world);
  if (screen !== 'play') return;
  sound.events(world);
  for (const e of world.events) {
    if (e.type === 'round') say(world.f.every((f) => f.rounds === WINS - 1) ? 'Вирішальний раунд' : `Раунд ${world.round}`, true);
    else if (e.type === 'fight') say('Бій!');
    else if (e.type === 'ko') { say(world.winner < 0 ? 'Нічия!' : 'Нокаут!', true); slowmo = .9; if (opt.flash) flash.animate([{ opacity: .75 }, { opacity: 0 }], 260); }
    else if (e.type === 'timeup') say('Час!', true);
    else if (e.type === 'finale') { const c = world.f[e.by].char; banner(e.by, FINALE[c]); }
    else if (e.type === 'surge') { const f = world.f[e.by], n = f.form + 1; banner(e.by, DEX[f.char].stages[n].name, `${KIND[n]} стадія`); }
    else if (e.type === 'roar') { const c = world.f[e.by].char; banner(e.by, NAME[c], cfg.me === cfg.foe && e.by ? ECHO : VOW[c]); }
    else if (e.type === 'matchEnd') over();
    else if (e.type === 'hit') { comboT[1 - e.by] = 55; if (cfg.mode === 'duo') { /* one phone, two players: no trembling */ } else if (e.by) input.buzz(e.heavy ? 45 : 25, e.heavy ? .9 : .5); else if (e.heavy) input.buzz(14, .35); if (e.counter) note(e.by, 'Контрудар', true); }
    else if (e.type === 'parry') note(e.by, 'Відбито');
    else if (e.type === 'break') note(e.by, 'Блок пробито', true);
    else if (e.type === 'burst') note(e.by, 'Зрив');
    else if (e.type === 'wall') note(1 - e.by, 'Об край', true);
  }
}
/** Endless clock, refilled health and, for newcomers, the lessons. */
function train() {
  if (screen === 'play' && cfg.mode === 'train' && world.phase === 'fight') {
    world.clock = 3599; if (!coach.lesson) world.f[0].meter = METER;
    else if (coach.tick(world)) { sound.ui(true); again(tip, 'ok'); setTimeout(() => tip.classList.remove('ok'), 950); if (coach.i === LESSONS.length - 1) finishLessons(); }
    for (const f of world.f) if (f.state === 'idle' && f.t > 40) f.hp = CHARS[f.char].hp;
    if (world.f[1].hp < 90 && !world.f[1].combo) world.f[1].hp = CHARS[world.f[1].char].hp;
  }
}
function tick() {
  const a = ai[0] ? ai[0].think(world) : input.read(0), b = ai[1] ? ai[1].think(world) : cfg.mode === 'duo' ? input.read(1) : 0;
  step(world, a, b);
  train();
  if (screen === 'menu') world.clock = 3600;
  react();
}
const hits = (n: number) => (n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? 'удари' : n % 10 === 1 && n !== 11 ? 'удар' : 'ударів');
function finishLessons() { cfg.taught = true; hint = 60 * 6; save(); }
/** The line under the clock: the current lesson, or a reminder of the buttons in the first fights. */
function drawTip() {
  const l = cfg.mode === 'train' ? coach.lesson : undefined, n = (b: number) => input.name(b); let head = '', text = '';
  if (l && world.phase === 'fight') { head = coach.resting ? 'Є!' : `${coach.i + 1}/${LESSONS.length}. ${l.task}${coach.progress()}`; text = coach.resting ? l.task : l.how(n); }
  else if (hint > 0 && world.phase !== 'end') {
    if (world.phase === 'fight') hint--;
    if (cfg.mode === 'train') { head = 'Готово!'; text = 'Тепер тренуйся вільно. Уроки можна повторити з паузи.'; }
    else if (world.phase === 'fight') { head = `Тисни ${n(LIGHT)} кілька разів: вийде серія`; text = input.device === 'touch' ? 'Сила б’є важче, Стихія пускає снаряд, стик назад блокує' : `${n(HEAVY)} б’є важче, ${n(SPECIAL)} пускає снаряд, рух назад або ${n(GUARD)} блокує`; }
  }
  tip.hidden = !head; if (!head) return; tip.classList.toggle('hint', !l);
  const [b, s] = [$('b', tip), $('span', tip)]; if (b.textContent !== head) b.textContent = head; if (s.textContent !== text) s.textContent = text;
}
function drawHud(dt: number) {
  if (screen === 'play') drawTip();
  $('#pad [data-b=surge]').classList.toggle('ready', world.f[0].meter >= METER || world.f[0].surge > 0 || (world.f[0].combo > 1 && world.f[0].meter >= BURST));
  world.f.forEach((f, i) => {
    const p = `p${i + 1}`, v = f.hp / CHARS[f.char].hp, box = $(`.side.${p} .hp`);
    const nm = DEX[f.char].stages[f.form + 1].name, ne = $(`.side.${p} .name`); if (ne.textContent !== nm) ne.textContent = nm;
    if (!f.combo) lag[i] += (v - lag[i]) * Math.min(1, dt * 5); lag[i] = Math.max(v, lag[i]);
    $('.now', box).style.transform = `scaleX(${v})`; $('.lag', box).style.transform = `scaleX(${lag[i]})`; box.classList.toggle('low', v < .28);
    const g = $(`.side.${p} .grd`); g.classList.toggle('on', f.guard < GUARD_MAX); g.classList.toggle('weak', f.guard < 40); $('i', g).style.transform = `scaleX(${f.guard / GUARD_MAX})`;
    const pips = $(`.side.${p} .pips`), html = Array.from({ length: WINS }, (_, k) => `<i class="${k < f.rounds ? 'on' : ''}"></i>`).join(''); if (pips.innerHTML !== html) pips.innerHTML = html;
    const m = $(`.meter.${p}`), full = f.form > 0 || f.meter >= METER; m.classList.toggle('full', full); m.classList.toggle('divine', f.form === 2);
    $('i', m).style.transform = `scaleX(${f.form === 2 ? 1 : f.meter / METER})`; $('u', m).style.transform = `scaleX(${f.surge / SURGE_TICKS})`; const lbl = f.state === 'attack' && f.move === 'finale' ? '' : f.form === 2 ? 'Божественний фінал готовий' : f.meter >= METER ? (f.form ? 'Божественна форма готова' : 'Еволюція готова') : f.form ? 'Фінал готовий' : ''; const who = !lbl || (i && cfg.mode !== 'duo') ? lbl : `${lbl}: ${input.name(SURGE, i)}`; if ($('b', m).textContent !== who) $('b', m).textContent = who;
    const c = $(`.combo.p${2 - i}`); comboT[i] -= dt * 60;
    if (f.combo > 1) { const t = `${f.combo} ${hits(f.combo)}<small>${f.comboDamage} шкоди</small>`; if (c.dataset.n !== t) { c.dataset.n = t; c.innerHTML = t; again(c, 'on'); } } else if (comboT[i] < 0) { c.classList.remove('on'); }
    if (!f.combo) c.dataset.n = '';
  });
  const s = cfg.mode === 'train' ? '∞' : String(Math.max(0, Math.ceil(world.clock / 60))); if ($('#clock').textContent !== s) $('#clock').textContent = s;
  sound.intense = world.f.some((f) => f.surge > 0 || f.hp < CHARS[f.char].hp * .28);
}
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (loading || manual) return;
  padMenu();
  let n = 0;
  if (screen !== 'pause') {
    slowmo = Math.max(0, slowmo - dt); clock += dt;
    acc += dt * 60 * (slowmo > 0 ? .3 : 1);
    while (acc >= 1 && n < 4) { acc--; n++; tick(); if (loading) return; }
    if (n === 4) acc = 0;
  }
  view.frame(world, n, screen === 'pause' ? 0 : dt, clock);
  if (screen !== 'menu') drawHud(dt);
}
/** Hooks for the automated browser check: `run` plays exact inputs tick by tick, `draw` paints the result. */
let manual = location.hash === '#manual';
const run = (seq: [number, number, number?][], until?: (w: World) => boolean) => {
  manual = true;
  for (const [a, n, b = 0] of seq) for (let i = 0; i < n; i++) {
    step(world, a, ai[1] ? ai[1].think(world) : b); train(); react(); clock += 1 / 60; view.frame(world, 1, 1 / 60, clock, false); drawHud(1 / 60);
    if (until?.(world)) return true;
  }
  return !until;
};
Object.assign(window, { riftfang: { view, run, draw: () => view.frame(world, 0, 0, clock), moves: (i: number) => CHARS[world.f[i].char].moves, auto: () => { manual = false; }, get world() { return world; }, set: (fn: (w: World) => void) => fn(world), get screen() { return screen; } } });

view.ready.then(() => begin(true)).then(() => { home(); requestAnimationFrame(frame); $('#load').classList.add('off'); })
  .catch((e) => { console.error(e); $('#load p').textContent = 'Не вдалося запустити 3D-графіку. Відкрий гру в свіжому Chrome, Edge, Firefox або Safari.'; });
