import { Sound } from './audio/sound';
import { View } from './render/view';
import { Ai, type Level } from './sim/ai';
import { CHARS } from './sim/chars';
import type { CharId, World } from './sim/types';
import { METER, SURGE_TICKS, WINS, createWorld, step } from './sim/world';
import { Input } from './ui/input';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const NAME: Record<CharId, string> = { zivra: 'Зівра', kordrak: 'Кордрак' };
const COLOR: Record<CharId, string> = { zivra: '#4dffc3', kordrak: '#ff8a1f' };
const FINALE: Record<CharId, string> = { zivra: 'Небо в іклах!', kordrak: 'Горно світанку!' };
type Mode = 'cpu' | 'duo' | 'train';
const cfg = { me: 'zivra' as CharId, foe: 'kordrak' as CharId, mode: 'cpu' as Mode, level: 1 as Level, music: true, sfx: true, shake: !matchMedia('(prefers-reduced-motion:reduce)').matches };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('riftfang') ?? '{}')); } catch { /* storage may be blocked */ }
const save = () => { try { localStorage.setItem('riftfang', JSON.stringify(cfg)); } catch { /* fine without it */ } };

const game = $('#game'), menu = $('#menu'), hud = $('#hud'), touch = $('#touch'), call = $('#call'), cut = $('#cut'), flash = $('#flash');
const sound = new Sound(cfg.sfx, cfg.music), input = new Input(game), opt = { shake: cfg.shake, flash: cfg.shake, covered: .4 };
const view = new View($<HTMLCanvasElement>('#view'), opt);
let world: World = createWorld(cfg.me, cfg.foe), ai: (Ai | undefined)[] = [], screen: 'menu' | 'play' | 'pause' | 'over' = 'menu';
let acc = 0, last = 0, clock = 0, lag = [1, 1], comboT = [0, 0], slowmo = 0, loading = true;

const again = (el: HTMLElement, cls: string) => { el.classList.remove('on', 'long'); void el.offsetWidth; el.classList.add(...cls.split(' ')); };
const say = (t: string, long = false) => { call.textContent = t; again(call, long ? 'on long' : 'on'); };

async function begin(demo: boolean) {
  loading = true;
  world = createWorld(cfg.me, cfg.foe);
  const seed = Math.floor(Math.random() * 1e9);
  ai = demo ? [new Ai(0, 1, seed), new Ai(1, 1, seed + 5)] : [undefined, cfg.mode === 'cpu' ? new Ai(1, cfg.level, seed) : undefined];
  input.solo = cfg.mode !== 'duo'; input.clear();
  await view.fighters(cfg.me, cfg.foe);
  acc = 0; lag = [1, 1]; loading = false;
  [cfg.me, cfg.foe].forEach((c, i) => {
    $(`.side.p${i + 1} .name`).textContent = NAME[c]; $(`.meter.p${i + 1}`).style.setProperty('--c', COLOR[c]);
  });
}
function show(s: typeof screen) {
  screen = s; opt.covered = s === 'menu' ? .4 : 0; menu.hidden = s === 'play'; hud.hidden = s !== 'play'; touch.hidden = s !== 'play' || !matchMedia('(pointer:coarse)').matches;
  if (s === 'play') game.dataset.playing = '1'; else delete game.dataset.playing;
  sound.pause(s === 'pause');
}
const radio = (name: keyof typeof cfg, legend: string, o: [string, string][]) =>
  `<fieldset><legend>${legend}</legend>${o.map(([v, t]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${String(cfg[name]) === v ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>`;

function home() {
  show('menu'); menu.className = 'panel';
  menu.innerHTML = `<h1>Ікла Розлому</h1>${radio('me', 'Твій боєць', [['zivra', 'Зівра, гроза'], ['kordrak', 'Кордрак, полум’я']])}${radio('foe', 'Суперник', [['zivra', 'Зівра'], ['kordrak', 'Кордрак']])}
  ${radio('mode', 'Режим', [['cpu', 'Комп’ютер'], ['duo', 'Удвох'], ['train', 'Тренування']])}${radio('level', 'Складність', [['0', 'Легка'], ['1', 'Середня'], ['2', 'Важка']])}
  <button class="btn go" id="go">До бою!</button><div class="row"><button class="btn" id="how">Керування</button><button class="btn" id="snd">${soundLabel()}</button></div>`;
  $('#go').onclick = async () => { sound.unlock(); sound.ui(true); await begin(false); show('play'); };
  $('#how').onclick = () => help(home);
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
  <h3>Прийоми</h3>${r('Серія', 'Удар, Удар, Сильний')}${r('Підкид', 'вперед + Сильний')}${r('Підсічка', 'вниз + Сильний')}${r('Кидок, пробиває блок', 'Блок + Удар')}${r('Снаряд', 'Стихія')}${r('Таран', 'вперед + Стихія')}${r('Удар угору / розлом', 'вниз + Стихія')}${r('Піке', 'Стихія в повітрі')}${r('Комбо в повітрі', 'після підкиду вгору')}${r('Фінал', 'Сплеск під час сплеску')}</div>
  <p>Низькі удари блокуй у присіді, стрибкові стоячи. Повна шкала внизу дає сплеск: боєць сильніший дев’ять секунд і може один раз виконати фінал. Геймпад теж працює.</p><button class="btn go" id="back">Зрозуміло</button>`;
  $('#back').onclick = back; $('#back').focus();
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
  show('over'); menu.className = 'panel';
  menu.innerHTML = `<h1>${cfg.mode === 'cpu' ? (i ? 'Поразка' : 'Перемога!') : `Гравець ${i + 1} переміг`}</h1><p>${NAME[f.char]} виграє матч ${world.f[0].rounds}:${world.f[1].rounds}.</p><button class="btn go" id="re">Реванш</button><button class="btn" id="quit">До меню</button>`;
  $('#re').onclick = async () => { sound.ui(true); await begin(false); show('play'); }; $('#re').focus(); $('#quit').onclick = toHome;
}
menu.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement; sound.unlock(); sound.ui();
  Object.assign(cfg, { [t.name]: t.name === 'level' ? Number(t.value) : t.value }); save();
  if (t.name === 'me' || t.name === 'foe') void begin(true);
});
addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'play') pause(); else if (screen === 'pause') { input.clear(); show('play'); } } });
$('#pause').onclick = pause;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play') pause(); });
addEventListener('resize', () => view.resize());

function react() {
  view.events(world);
  if (screen !== 'play') return;
  sound.events(world);
  for (const e of world.events) {
    if (e.type === 'round') say(world.f.every((f) => f.rounds === WINS - 1) ? 'Вирішальний раунд' : `Раунд ${world.round}`, true);
    else if (e.type === 'fight') say('Бій!');
    else if (e.type === 'ko') { say(world.winner < 0 ? 'Нічия!' : 'Нокаут!', true); slowmo = .9; if (opt.flash) flash.animate([{ opacity: .75 }, { opacity: 0 }], 260); }
    else if (e.type === 'timeup') say('Час!', true);
    else if (e.type === 'finale') { const c = world.f[e.by].char; cut.style.setProperty('--c', COLOR[c]); $('span', cut).textContent = FINALE[c]; again(cut, 'on'); }
    else if (e.type === 'matchEnd') over();
    else if (e.type === 'hit') comboT[1 - e.by] = 55;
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
  if (screen === 'menu' && world.phase === 'end') void begin(true);
  react();
}
const hits = (n: number) => (n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? 'удари' : n % 10 === 1 && n !== 11 ? 'удар' : 'ударів');
function drawHud(dt: number) {
  world.f.forEach((f, i) => {
    const p = `p${i + 1}`, v = f.hp / CHARS[f.char].hp, box = $(`.side.${p} .hp`);
    if (!f.combo) lag[i] += (v - lag[i]) * Math.min(1, dt * 5); lag[i] = Math.max(v, lag[i]);
    $('.now', box).style.transform = `scaleX(${v})`; $('.lag', box).style.transform = `scaleX(${lag[i]})`; box.classList.toggle('low', v < .28);
    const pips = $(`.side.${p} .pips`), html = Array.from({ length: WINS }, (_, k) => `<i class="${k < f.rounds ? 'on' : ''}"></i>`).join(''); if (pips.innerHTML !== html) pips.innerHTML = html;
    const m = $(`.meter.${p}`), full = f.surge > 0 || f.meter >= METER; m.classList.toggle('full', full);
    $('i', m).style.transform = `scaleX(${f.surge > 0 ? f.surge / SURGE_TICKS : f.meter / METER})`; const lbl = f.surge > 0 ? 'Фінал готовий' : full ? 'Сплеск готовий' : ''; if ($('b', m).textContent !== lbl) $('b', m).textContent = lbl;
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
let manual = false;
const run = (seq: [number, number, number?][], until?: (w: World) => boolean) => {
  manual = true;
  for (const [a, n, b = 0] of seq) for (let i = 0; i < n; i++) {
    step(world, a, ai[1] ? ai[1].think(world) : b); react(); clock += 1 / 60; view.frame(world, 1, 1 / 60, clock, false); drawHud(1 / 60);
    if (until?.(world)) return true;
  }
  return !until;
};
Object.assign(window, { riftfang: { run, draw: () => view.frame(world, 0, 0, clock), moves: (i: number) => CHARS[world.f[i].char].moves, auto: () => { manual = false; }, get world() { return world; }, set: (fn: (w: World) => void) => fn(world), get screen() { return screen; } } });

view.ready.then(() => begin(true)).then(() => { home(); requestAnimationFrame(frame); $('#load').classList.add('off'); })
  .catch((e) => { console.error(e); $('#load p').textContent = 'Не вдалося запустити 3D-графіку. Відкрий гру в свіжому Chrome, Edge, Firefox або Safari.'; });
