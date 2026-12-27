import { SAGAS, SAGA_IDS, type SagaId } from '../audio/sagas';
import { $, menu, sound } from './desk';
import { score } from './match';
import { cfg, save } from './settings';
import '../ui/jukebox.css';

/** The page of songs: what they are, how they sound, and which of them play in the fights. */

const FOLK = { slavic: 'Слов’янські', celtic: 'Кельтські' } as const;
const card = (id: SagaId) =>
  `<button type="button" class="song" id="song-${id}" aria-pressed="false"><i aria-hidden="true"></i><b>${SAGAS[id].name}</b><span>${SAGAS[id].about}</span></button>`;
/** The song that was heard last: «only this one» means it. */
let heard: SagaId | undefined;

export function jukebox(back: () => void) {
  let on: SagaId | undefined;
  const one = cfg.song !== 'mix' && cfg.song !== 'own' ? cfg.song : heard;
  menu.className = 'panel full jukebox';
  menu.innerHTML = `<h2>Музика</h2>${(['slavic', 'celtic'] as const)
    .map(
      (f) =>
        `<section aria-label="${FOLK[f]} пісні"><h3>${FOLK[f]}</h3><div class="songs">${SAGA_IDS.filter((id) => SAGAS[id].folk === f)
          .map(card)
          .join('')}</div></section>`,
    )
    .join('')}<fieldset><legend>У боях грає</legend>${(
    [
      ['mix', 'Усе по черзі'],
      ['own', 'Теми арен'],
      ['one', ''],
    ] as const
  )
    .map(
      ([v, t]) =>
        `<label><input type="radio" name="tune" id="tune-${v}" value="${v}"${v === (cfg.song === 'mix' || cfg.song === 'own' ? cfg.song : 'one') ? ' checked' : ''}>${v === 'one' ? '<span id="only"></span>' : t}</label>`,
    )
    .join('')}</fieldset><button class="btn go" id="back">Назад</button>`;
  heard = one;
  const only = () => {
    $('#only').textContent = heard ? `Лише «${SAGAS[heard].name}»` : 'Лише одна пісня';
    $<HTMLInputElement>('#tune-one').disabled = !heard;
  };
  const mark = () => {
    for (const id of SAGA_IDS) $(`#song-${id}`).setAttribute('aria-pressed', String(id === on));
    only();
  };
  mark();
  // the pause has stopped every sound, and here one has come to listen
  sound.pause(false);
  for (const id of SAGA_IDS)
    $(`#song-${id}`).onclick = () => {
      sound.unlock();
      if (on === id) {
        on = undefined;
        score();
        return mark();
      }
      if (!cfg.music) {
        cfg.music = sound.musicOn = true;
        sound.apply();
      }
      heard = on = id;
      if ($<HTMLInputElement>('#tune-one').checked) cfg.song = id;
      save();
      sound.recite(id);
      mark();
    };
  for (const v of ['mix', 'own', 'one'] as const)
    $(`#tune-${v}`).onchange = () => {
      cfg.song = v === 'one' ? heard! : v;
      save();
      sound.ui();
    };
  $('#back').onclick = () => {
    sound.ui();
    score();
    back();
  };
  $('#back').focus({ preventScroll: true });
  menu.scrollTop = 0;
}
