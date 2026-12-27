import type { HeroId } from '../../quest';
import { script as meadows } from './meadows';
import { script as forest } from './forest';
import { script as bridge } from './bridge';
import { script as nava } from './nava';
import { script as vyrii } from './vyrii';
import { words as mys1 } from './mys/meadows';
import { words as mys2 } from './mys/forest';
import { words as mys3 } from './mys/bridge';
import { words as mys4 } from './mys/nava';
import { words as mys5 } from './mys/vyrii';
import { words as zivra1 } from './zivra/meadows';
import { words as zivra2 } from './zivra/forest';
import { words as zivra3 } from './zivra/bridge';
import { words as zivra4 } from './zivra/nava';
import { words as zivra5 } from './zivra/vyrii';
import { words as perun1 } from './perun/meadows';
import { words as perun2 } from './perun/forest';
import { words as perun3 } from './perun/bridge';
import { words as perun4 } from './perun/nava';
import { words as perun5 } from './perun/vyrii';
import { tell, type Telling } from './tell';
import type { Script } from '.';

/** All missions, and who tells them how. The common scripts are written for the wolf; the others lay their own words over them. */
export const SCRIPTS: readonly Script[] = [meadows, forest, bridge, nava, vyrii];
export const OWN: Partial<Record<HeroId, readonly Telling[]>> = {
  mys: [mys1, mys2, mys3, mys4, mys5],
  zivra: [zivra1, zivra2, zivra3, zivra4, zivra5],
  perun: [perun1, perun2, perun3, perun4, perun5],
};
const told = new Map<string, Script>();
/** The mission as this hero goes through it. */
export function script(n: number, hero: HeroId): Script {
  const key = `${n}${hero}`;
  if (!told.has(key)) told.set(key, tell(SCRIPTS[n], hero, OWN[hero]?.[n]));
  return told.get(key)!;
}
