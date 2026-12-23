import { $, menu, opt, sound, go } from './desk';
import { DEX, TALE } from '../story';
import { crowd } from './words';
import { CAST, type CharId } from '../sim/types';
import { COLOR, KIND, NAME, TITLE } from './words';
import { begin } from './match';

/** The story and the bestiary. */

export function tale() {
  menu.className = 'panel full';
  menu.innerHTML = `<h2>Три уламки</h2>${TALE.map((t) => `<p>${t}</p>`).join('')}<button class="btn go" id="back">Назад</button>`;
  $('#back').onclick = go.home;
  $('#back').focus({ preventScroll: true });
  menu.scrollTop = 0;
}
export function beasts(c: CharId) {
  menu.className = 'panel dex';
  menu.style.setProperty('--c', COLOR[c]);
  const d = DEX[c];
  menu.innerHTML = `<div class="row tabs"><div class="names">${CAST.map((k) => `<button class="btn" id="dex-${k}" aria-pressed="${k === c}">${crowd ? NAME[k] : `${NAME[k]}, ${TITLE[k].toLowerCase()}`}</button>`).join('')}</div><button class="btn" id="back">Назад</button></div>
  <div class="low"><ol class="line">${d.stages.map((s, i) => `<li><button type="button" data-i="${i}" aria-pressed="${i === opt.focus}"><small>${KIND[i]}</small><b>${s.name}</b><span>${s.when}</span></button></li>`).join('')}</ol><dl><div><dt>Де живе</dt><dd>${d.home}</dd></div><div><dt>Характер</dt><dd>${d.mind}</dd></div><div><dt>Звички</dt><dd>${d.habit}</dd></div></dl></div>`;
  for (const k of CAST)
    $(`#dex-${k}`).onclick = () => {
      sound.ui();
      beasts(k);
    };
  for (const b of menu.querySelectorAll<HTMLElement>('.line button'))
    b.onclick = () => {
      sound.ui();
      opt.focus = Number(b.dataset.i);
      for (const o of menu.querySelectorAll('.line button')) o.setAttribute('aria-pressed', String(o === b));
    };
  $('#back').onclick = () => void go.menu();
  $(`#dex-${c}`).focus();
  $(`#dex-${c}`).scrollIntoView({ block: 'nearest', inline: 'center' });
  void begin(true, c);
}
