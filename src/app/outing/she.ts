import lady from '../../assets/quest/lady.webp';
import leshy from '../../assets/quest/leshy.webp';
import serpent from '../../assets/quest/serpent.webp';
import shadow from '../../assets/quest/shadow.webp';
import cloak from '../../assets/quest/cloak.webp';
import vyr from '../../assets/quest/vyr.webp';
import type { BossKind } from '../../quest/types';

/** Those who rule a country of the adventure: they are nobody's beasts, so they are not in the list of fighters. */
const portrait = (picture: string) => () => `<i class="face she" aria-hidden="true" style="background-image:url('${picture}')"></i>`;
export const RULERS: Record<BossKind, { name: string; color: string; face: () => string }> = {
  lady: { name: 'Полудниця', color: '#ffc24a', face: portrait(lady) },
  leshy: { name: 'Лісовик', color: '#8fd06a', face: portrait(leshy) },
  shadow: { name: 'Тінь', color: '#9a86ff', face: portrait(shadow) },
  cloak: { name: 'Чорнобог', color: '#8fb0ff', face: portrait(cloak) },
  vyr: { name: 'Вировій', color: '#6ae0e8', face: portrait(vyr) },
  serpent: { name: 'Змій', color: '#ff8a4a', face: portrait(serpent) },
};
