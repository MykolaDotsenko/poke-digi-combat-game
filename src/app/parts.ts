import { chapter } from './match';
import { cfg, save } from './settings';
import { sound } from './desk';

/** Small pieces that several pages share. */

export const steps = (at: number) =>
  `<ol class="road">${chapter()
    .trials.map(
      (x, i) =>
        `<li class="${i < at ? 'done' : i === at ? 'now' : ''}"${i === at ? ' aria-current="step"' : ''}><span class="sr">${x.title}</span></li>`,
    )
    .join('')}</ol>`;
export const soundLabel = () => (cfg.music && cfg.sfx ? 'Звук: увесь' : cfg.sfx ? 'Звук: без музики' : 'Звук: вимкнено');
export function toggleSound(e: Event) {
  if (cfg.music && cfg.sfx) cfg.music = false;
  else if (cfg.sfx) cfg.sfx = false;
  else cfg.music = cfg.sfx = true;
  Object.assign(sound, { musicOn: cfg.music, sfxOn: cfg.sfx });
  sound.unlock();
  sound.apply();
  (e.target as HTMLElement).textContent = soundLabel();
  save();
}
/** What the mark of a match says. */
export const MARK = { S: 'Бездоганно', A: 'Блискуче', B: 'Впевнено', C: 'На характері' };
