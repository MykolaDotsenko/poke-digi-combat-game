import { QUALITY, fight, picture, show } from './match';
import { $, coach, input, live, menu, opt, go } from './desk';
import { soundLabel, toggleSound } from './parts';
import { cfg, save } from './settings';
import { groundOf } from '../lands';
import { perilLabel, togglePeril } from './hazards';
import { help } from './help';
import { jukebox } from './jukebox';
import { speedLine } from './speed';

/** The pause. */

export function pause() {
  const out = go.quest;
  show('pause');
  menu.className = 'panel full';
  menu.innerHTML = `<h2>Пауза</h2><button class="btn go" id="on">Продовжити</button><div class="row"><button class="btn" id="how">Керування</button><button class="btn" id="mus">Музика</button><button class="btn" id="snd">${soundLabel()}</button><button class="btn" id="shk">${cfg.shake ? 'Тряска: є' : 'Тряска: нема'}</button><button class="btn" id="gfx">${QUALITY[cfg.gfx]}</button>${!out && groundOf(live.place) && cfg.mode !== 'train' ? `<button class="btn" id="haz">${perilLabel()}</button>` : ''}<button class="btn" id="re">${out && !go.duel ? out.from : 'Спочатку'}</button>${cfg.mode === 'train' ? '<button class="btn" id="teach">Уроки</button><button class="btn" id="rows">Серії</button>' : ''}<button class="btn" id="quit">${out ? 'До головної' : 'До меню'}</button></div><p class="speed">${speedLine()}</p>`;
  $('#re').onclick = async () => {
    if (out && !go.duel) return out.again();
    await fight(true);
  };
  if (cfg.mode === 'train')
    $('#rows').onclick = () => {
      cfg.taught = true;
      save();
      live.hint = 0;
      coach.start(false);
      input.clear();
      show('play');
    };
  if (cfg.mode === 'train')
    $('#teach').onclick = () => {
      cfg.taught = false;
      coach.start(true);
      input.clear();
      show('play');
    };
  $('#on').onclick = () => {
    input.clear();
    show('play');
  };
  $('#on').focus();
  $('#how').onclick = () => help(pause);
  $('#mus').onclick = () => jukebox(pause);
  $('#snd').onclick = toggleSound;
  const hz = menu.querySelector<HTMLElement>('#haz');
  if (hz) hz.onclick = togglePeril;
  $('#shk').onclick = (e) => {
    cfg.shake = opt.shake = opt.flash = input.shake = !cfg.shake;
    (e.target as HTMLElement).textContent = cfg.shake ? 'Тряска: є' : 'Тряска: нема';
    save();
  };
  $('#gfx').onclick = (e) => {
    cfg.gfx = cfg.gfx === 'auto' ? 'peak' : cfg.gfx === 'peak' ? 'high' : cfg.gfx === 'high' ? 'low' : 'auto';
    if (cfg.gfx === 'auto') cfg.slow = 0;
    picture();
    save();
    (e.target as HTMLElement).textContent = QUALITY[cfg.gfx];
  };
  $('#quit').onclick = () => void (out ? out.leave() : go.menu());
}
