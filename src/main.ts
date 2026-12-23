import { Sound } from './audio/sound';
import { View } from './render/view';
import { Ai, type Level } from './sim/ai';
import { CHARS } from './sim/chars';
import type { CharId, World } from './sim/types';
import { METER, SURGE_TICKS, WINS, createWorld, step, GUARD_MAX } from './sim/world';
import { DEX, ECHO, ECHO_END, ENDING, TALE, VOW } from './story';
import { Input } from './ui/input';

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
const cfg = { me: 'zivra' as CharId, foe: 'kordrak' as CharId, mode: 'cpu' as Mode, level: 1 as Level, music: true, sfx: true, shake: !matchMedia('(prefers-reduced-motion:reduce)').matches };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('riftfang') ?? '{}')); } catch { /* storage may be blocked */ }
const save = () => { try { localStorage.setItem('riftfang', JSON.stringify(cfg)); } catch { /* fine without it */ } };

const game = $('#game'), menu = $('#menu'), hud = $('#hud'), touch = $('#touch'), call = $('#call'), cut = $('#cut'), flash = $('#flash');
const sound = new Sound(cfg.sfx, cfg.music), input = new Input(game), opt = { shake: cfg.shake, flash: cfg.shake, menu: true, dex: null as CharId | null, focus: 1 };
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
  ai = demo ? [idle, idle] : [undefined, cfg.mode === 'cpu' ? new Ai(1, cfg.level, seed) : undefined];
  input.solo = cfg.mode !== 'duo'; input.clear();
  await view.fighters(a, b, !dex && a === b);
  acc = 0; lag = [1, 1]; loading = false;
  [cfg.me, cfg.foe].forEach((c, i) => {
    $(`.side.p${i + 1} .name`).textContent = NAME[c]; $(`.meter.p${i + 1}`).style.setProperty('--c', COLOR[c]);
  });
}
function show(s: typeof screen) {
  screen = s; opt.menu = s === 'menu'; menu.hidden = s === 'play'; hud.hidden = s !== 'play'; touch.hidden = s !== 'play' || !matchMedia('(pointer:coarse)').matches;
  if (s === 'play') game.dataset.playing = '1'; else delete game.dataset.playing;
  sound.pause(s === 'pause');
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
  $('#snd').onclick = toggleSound;
}
const soundLabel = () => (cfg.music && cfg.sfx ? 'Звук: увесь' : cfg.sfx ? 'Звук: без музики' : 'Звук: вимкнено');
function toggleSound(e: Event) {
  if (cfg.music && cfg.sfx) cfg.music = false; else if (cfg.sfx) cfg.sfx = false; else cfg.music = cfg.sfx = true;
  Object.assign(sound, { musicOn: cfg.music, sfxOn: cfg.sfx }); sound.unlock(); sound.apply(); (e.target as HTMLElement).textContent = soundLabel(); save();
}
function help(back: () => void) {
  menu.className = 'panel full';
  const r = (a: string, b: string) => `<div><span>${a}</span><b>${b}</b></div>`;
  menu.innerHTML = `<h2>Керування</h2><div class="keys"><h3>Кнопки (гравець 1 / гравець 2)</h3>${r('Рух, стрибок, присід', 'WASD / стрілки')}${r('Удар', 'F / J')}${r('Сильний удар', 'G / K')}${r('Стихія', 'H / L')}${r('Блок', 'R / U')}${r('Сплеск', 'T / I')}${r('Ривок', 'двічі вбік, Shift / O')}
  <h3>Прийоми</h3>${r('Серія', 'Удар, Удар, Сильний')}${r('Підкид', 'вперед + Сильний')}${r('Підсічка', 'вниз + Сильний')}${r('Кидок, пробиває блок', 'Блок + Удар')}${r('Відбиття, повертає снаряд', 'Блок у мить удару')}${r('Зрив чужого комбо, 60% шкали', 'Сплеск, поки б’ють')}${r('Снаряд', 'Стихія')}${r('Таран', 'вперед + Стихія')}${r('Удар угору / розлом', 'вниз + Стихія')}${r('Піке', 'Стихія в повітрі')}${r('Комбо в повітрі', 'після підкиду вгору')}${r('Еволюція', 'Сплеск із повною шкалою')}${r('Фінал', 'Сплеск під час еволюції')}</div>
  <p>Низькі удари блокуй у присіді, стрибкові стоячи. Блок не вічний: смужка під здоров’ям тане, і порожній блок пробивають. Хто летить об край арени, відскакує назад під новий удар. Повна шкала внизу дає еволюцію: Сплеск піднімає звіра до нанотехнологічної стадії на десять секунд. Набереш шкалу ще раз, поки вона триває, і Сплеск відкриє божественну. Сплеск без повної шкали витрачає форму на фінал. Геймпад теж працює.</p><button class="btn go" id="back">Зрозуміло</button>`;
  $('#back').onclick = back; $('#back').focus();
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
  menu.innerHTML = `<h2>Пауза</h2><button class="btn go" id="on">Продовжити</button><div class="row"><button class="btn" id="how">Керування</button><button class="btn" id="snd">${soundLabel()}</button><button class="btn" id="shk">${cfg.shake ? 'Тряска: є' : 'Тряска: нема'}</button><button class="btn" id="quit">До меню</button></div>`;
  $('#on').onclick = () => { input.clear(); show('play'); }; $('#on').focus();
  $('#how').onclick = () => help(pause); $('#snd').onclick = toggleSound;
  $('#shk').onclick = (e) => { cfg.shake = opt.shake = opt.flash = !cfg.shake; (e.target as HTMLElement).textContent = cfg.shake ? 'Тряска: є' : 'Тряска: нема'; save(); };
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
  Object.assign(cfg, { [t.name]: t.name === 'level' ? Number(t.value) : t.value }); save();
  if (t.name === 'me' || t.name === 'foe') { home(); $('#' + t.id).focus(); void begin(true); }
});
addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'play') pause(); else if (screen === 'pause') { input.clear(); show('play'); } } });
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
    else if (e.type === 'hit') { comboT[1 - e.by] = 55; if (e.counter) note(e.by, 'Контрудар', true); }
    else if (e.type === 'parry') note(e.by, 'Відбито');
    else if (e.type === 'break') note(e.by, 'Блок пробито', true);
    else if (e.type === 'burst') note(e.by, 'Зрив');
    else if (e.type === 'wall') note(1 - e.by, 'Об край', true);
  }
}
function tick() {
  const a = ai[0] ? ai[0].think(world) : input.read(0), b = ai[1] ? ai[1].think(world) : cfg.mode === 'duo' ? input.read(1) : 0;
  step(world, a, b);
  if (screen === 'play' && cfg.mode === 'train' && world.phase === 'fight') {
    world.clock = 3599; world.f[0].meter = METER;
    for (const f of world.f) if (f.state === 'idle' && f.t > 40) f.hp = CHARS[f.char].hp;
    if (world.f[1].hp < 90 && !world.f[1].combo) world.f[1].hp = CHARS[world.f[1].char].hp;
  }
  if (screen === 'menu') world.clock = 3600;
  react();
}
const hits = (n: number) => (n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? 'удари' : n % 10 === 1 && n !== 11 ? 'удар' : 'ударів');
function drawHud(dt: number) {
  world.f.forEach((f, i) => {
    const p = `p${i + 1}`, v = f.hp / CHARS[f.char].hp, box = $(`.side.${p} .hp`);
    const nm = DEX[f.char].stages[f.form + 1].name, ne = $(`.side.${p} .name`); if (ne.textContent !== nm) ne.textContent = nm;
    if (!f.combo) lag[i] += (v - lag[i]) * Math.min(1, dt * 5); lag[i] = Math.max(v, lag[i]);
    $('.now', box).style.transform = `scaleX(${v})`; $('.lag', box).style.transform = `scaleX(${lag[i]})`; box.classList.toggle('low', v < .28);
    const g = $(`.side.${p} .grd`); g.classList.toggle('on', f.guard < GUARD_MAX); g.classList.toggle('weak', f.guard < 40); $('i', g).style.transform = `scaleX(${f.guard / GUARD_MAX})`;
    const pips = $(`.side.${p} .pips`), html = Array.from({ length: WINS }, (_, k) => `<i class="${k < f.rounds ? 'on' : ''}"></i>`).join(''); if (pips.innerHTML !== html) pips.innerHTML = html;
    const m = $(`.meter.${p}`), full = f.form > 0 || f.meter >= METER; m.classList.toggle('full', full); m.classList.toggle('divine', f.form === 2);
    $('i', m).style.transform = `scaleX(${f.form === 2 ? 1 : f.meter / METER})`; $('u', m).style.transform = `scaleX(${f.surge / SURGE_TICKS})`; const lbl = f.state === 'attack' && f.move === 'finale' ? '' : f.form === 2 ? 'Божественний фінал готовий' : f.meter >= METER ? (f.form ? 'Божественна форма готова' : 'Еволюція готова') : f.form ? 'Фінал готовий' : ''; if ($('b', m).textContent !== lbl) $('b', m).textContent = lbl;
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
    step(world, a, ai[1] ? ai[1].think(world) : b); react(); clock += 1 / 60; view.frame(world, 1, 1 / 60, clock, false); drawHud(1 / 60);
    if (until?.(world)) return true;
  }
  return !until;
};
Object.assign(window, { riftfang: { view, run, draw: () => view.frame(world, 0, 0, clock), moves: (i: number) => CHARS[world.f[i].char].moves, auto: () => { manual = false; }, get world() { return world; }, set: (fn: (w: World) => void) => fn(world), get screen() { return screen; } } });

view.ready.then(() => begin(true)).then(() => { home(); requestAnimationFrame(frame); $('#load').classList.add('off'); })
  .catch((e) => { console.error(e); $('#load p').textContent = 'Не вдалося запустити 3D-графіку. Відкрий гру в свіжому Chrome, Edge, Firefox або Safari.'; });
