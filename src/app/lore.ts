import { $, live, menu, opt, sound, go, view } from './desk';
import { DEX, TALE } from '../story';
import { CAST, D, HEAVY, SPECIAL, isBoss, type CharId } from '../sim/types';
import { start } from '../sim/control';
import { COLOR, KIND, NAME, TITLE } from './words';
import { BEASTS } from '../cast';
import { temperOf } from '../sim/temper';
import { begin, guest } from './match';
import type { Mood } from '../render/face/mood';
import { play, screen } from './film';
import { chapterOf, early, mark } from '../tale';
import { cfg } from './settings';
import { face } from './faces';
import '../ui/bestiary.css';

/** The story and the bestiary. */

export function tale() {
  menu.className = 'panel full';
  menu.innerHTML = `<h2>Три уламки</h2>${TALE.map((t) => `<p>${t}</p>`).join('')}<h3>Подивитися знову</h3><div class="reels"><button type="button" class="btn" id="reel"><b>Вступ</b><span>Ніч, коли тріснуло небо</span></button>${CAST.map(
    (c) => {
      const seen = early.has('finals') || cfg.done.includes(mark(c, chapterOf(c)));
      return `<button type="button" class="btn" data-c="${c}" style="--c:${COLOR[c]}"${seen ? '' : ' disabled'}>${face(c)}<b>${NAME[c]}</b><span>${seen ? 'Кінець шляху' : 'Пройди цей шлях'}</span></button>`;
    },
  ).join('')}</div><button class="btn go" id="back">Назад</button>`;
  $('#back').onclick = go.home;
  const over = () => void go.menu();
  $('#reel').onclick = () => screen(over);
  for (const b of menu.querySelectorAll<HTMLElement>('.reels [data-c]'))
    b.onclick = () => play(chapterOf(b.dataset.c as CharId).film!, false, over);
  $('#back').focus({ preventScroll: true });
  menu.scrollTop = 0;
}

/** What the visitor asked the beast to do: buttons pressed for it, tick by tick. */
const script: number[] = [];
const press = (bits: number) => [bits, bits, ...Array(6).fill(0)];
const SHOWS: Record<string, number[][]> = {
  blow: [press(HEAVY), press(D | HEAVY), [...press(HEAVY), ...Array(12).fill(0), ...press(D | HEAVY)]],
  power: [press(SPECIAL), press(D | SPECIAL)],
};
/** The giant has no buttons: he is asked for a move by name, a different one in each of his shapes. */
const DEEDS: Record<string, string[][]> = {
  blow: [
    ['bite', 'swipe', 'wave'],
    ['lash', 'bite'],
    ['swipe', 'bite', 'wave'],
  ],
  power: [
    ['knock', 'gorge'],
    ['current', 'plug'],
    ['quake', 'gnaw'],
  ],
};
const turns: Record<string, number> = { blow: 0, power: 0 };

/** Faces it can make on request, one after another. */
const FEELINGS: [Mood, string][] = [
  ['rage', 'Лють'],
  ['glad', 'Радість'],
  ['dread', 'Страх'],
  ['proud', 'Гордість'],
  ['pain', 'Біль'],
  ['weary', 'Утома'],
];
let feeling = 0,
  easing = 0,
  resting = 0;

/** One page: the beast alone on its home ground, and everything known about it. */
export function beasts(c: CharId) {
  menu.className = 'panel dex';
  menu.style.setProperty('--c', COLOR[c]);
  const d = DEX[c],
    b = BEASTS[c],
    giant = isBoss(c),
    all: CharId[] = guest() ? [...CAST, guest()!] : [...CAST],
    bare = (s: string) => s.replace(/!$/, '');
  menu.innerHTML = `<div class="spin" id="spin" role="slider" tabindex="0" aria-label="Повернути звіра" aria-valuemin="0" aria-valuemax="360" aria-valuenow="0"></div>
  <div class="row tabs"><div class="names">${all.map((k) => `<button class="btn" id="dex-${k}" aria-pressed="${k === c}">${NAME[k]}</button>`).join('')}</div><button class="btn" id="back">Назад</button></div>
  <section class="page" aria-live="polite"><p class="kin" id="kin">${TITLE[c]}</p><h2 id="who"></h2><p class="when" id="when"></p>
  <div class="acts"><button class="btn" data-act="voice">Голос</button><button class="btn" data-act="mood">Настрій</button>${giant ? '' : '<button class="btn" data-act="habit">Звичка</button>'}<button class="btn" data-act="blow">Удар</button><button class="btn" data-act="power">Стихія</button></div>
  <div class="stats">${['Швидкість', 'Сила', 'Міцність'].map((n, i) => `<span>${n}</span><u><i style="width:${b.stats[i] * 10}%"></i></u>`).join('')}</div>
  <dl><div><dt>Де живе</dt><dd>${d.home}</dd></div><div><dt>Характер</dt><dd>${d.mind}</dd></div><div><dt>Звички</dt><dd>${d.habit}</dd></div>${giant ? '<div><dt>Як б’ється</dt><dd>Наосліп, на звук. Їсть усе, чим у нього влучать, і боїться лише переїсти</dd></div>' : `<div><dt>Як б’ється</dt><dd>${temperOf(c).way}</dd></div><div class="arts"><dt>Супер-удари</dt><dd>${bare(b.great.super)}, ${bare(b.great.comet)}</dd></div><div class="arts"><dt>Фінал</dt><dd>${bare(b.last)}</dd></div>`}</dl></section>
  <ol class="line">${d.stages.map((s, i) => `<li><button type="button" data-i="${i}"><small>${KIND[i]}</small><b>${s.name}</b></button></li>`).join('')}</ol><p class="hint">Потягни, щоб повернути</p>`;
  const stages = [...menu.querySelectorAll<HTMLButtonElement>('.line button')],
    acts = [...menu.querySelectorAll<HTMLButtonElement>('.acts button')];
  const idle = () => {
    clearTimeout(resting);
    $('#kin').textContent = TITLE[c];
  };
  const calm = () => {
    clearTimeout(easing);
    view.mood(null);
    const b = acts.find((a) => a.dataset.act === 'mood')!;
    b.textContent = 'Настрій';
  };
  const look = (i: number) => {
    opt.focus = i;
    opt.spin = 0;
    script.length = 0;
    stages.forEach((o, k) => o.setAttribute('aria-pressed', String(k === i)));
    $('#who').textContent = d.stages[i].name;
    $('#when').textContent = d.stages[i].when;
    menu.dataset.stage = String(i);
    for (const a of acts) a.hidden = !i && !/voice|mood|habit/.test(a.dataset.act!);
    calm();
    idle();
  };
  for (const k of all)
    $(`#dex-${k}`).onclick = () => {
      sound.ui();
      beasts(k);
    };
  for (const o of stages)
    o.onclick = () => {
      sound.ui();
      if (opt.focus !== Number(o.dataset.i)) look(Number(o.dataset.i));
    };
  for (const a of acts)
    a.onclick = () => {
      sound.unlock();
      const act = a.dataset.act!;
      if (act === 'voice') return sound.greet(c, opt.focus);
      if (act === 'habit') {
        const h = view.habit();
        if (!h) return;
        calm();
        clearTimeout(resting);
        $('#kin').textContent = `${TITLE[c]} · ${h.name[0].toLowerCase()}${h.name.slice(1)}`;
        resting = window.setTimeout(idle, (h.time / 60) * 1000);
        return;
      }
      if (act === 'mood') {
        const [m, name] = FEELINGS[feeling++ % FEELINGS.length];
        clearTimeout(easing);
        view.mood(m);
        a.textContent = name;
        easing = window.setTimeout(calm, 2600);
        return;
      }
      if (script.length || !live.awake) return;
      opt.spin = 0;
      idle();
      if (giant) {
        const w = live.world,
          i = opt.focus > 1 ? 1 : 0,
          list = DEEDS[act][opt.focus - 1];
        if (w.f[i].state === 'idle') start(w, i, list[turns[act]++ % list.length], '');
        return;
      }
      script.push(...SHOWS[act][turns[act]++ % SHOWS[act].length]);
    };
  turning($('#spin'));
  $('#back').onclick = () => {
    clearTimeout(resting);
    calm();
    opt.spin = 0;
    void go.menu();
  };
  look(opt.focus);
  $(`#dex-${c}`).focus();
  $(`#dex-${c}`).scrollIntoView({ block: 'nearest', inline: 'center' });
  void begin(true, c).then((mine) => {
    // Only the beast on show listens; the other fighter stands far out of sight.
    if (mine && opt.dex === c)
      live.ai = [0, 1].map((i) => ({ think: () => ((opt.focus > 1 ? 1 : 0) === i ? (script.shift() ?? 0) : 0) })) as typeof live.ai;
  });
}
/** A finger or a mouse turns the beast around; so do the arrow keys. */
function turning(e: HTMLElement) {
  let from = 0,
    held = -1;
  const by = (k: number) => {
    opt.spin += k;
    e.setAttribute('aria-valuenow', String(Math.round((((opt.spin * 180) / Math.PI) % 360) + 360) % 360));
  };
  e.onpointerdown = (p) => {
    held = p.pointerId;
    from = p.clientX;
    e.setPointerCapture(held);
    menu.classList.add('turned');
  };
  e.onpointermove = (p) => {
    if (p.pointerId !== held) return;
    by((p.clientX - from) * 0.011);
    from = p.clientX;
  };
  e.onpointerup = e.onpointercancel = () => (held = -1);
  e.onkeydown = (k) => {
    const s = k.key === 'ArrowRight' ? 1 : k.key === 'ArrowLeft' ? -1 : 0;
    if (!s) return;
    k.preventDefault();
    by(s * 0.2);
  };
}
