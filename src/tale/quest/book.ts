import type { HeroId } from '../../quest';
import { script as meadows } from './meadows';
import { script as forest } from './forest';
import { script as bridge } from './bridge';
import { script as nava } from './nava';
import { script as vyrii } from './vyrii';
import { script as lukomore } from './lukomore';
import { words as mys1 } from './mys/meadows';
import { words as mys2 } from './mys/forest';
import { words as mys3 } from './mys/bridge';
import { words as mys4 } from './mys/nava';
import { words as mys5 } from './mys/vyrii';
import { words as mys6 } from './mys/lukomore';
import { words as zivra1 } from './zivra/meadows';
import { words as zivra2 } from './zivra/forest';
import { words as zivra3 } from './zivra/bridge';
import { words as zivra4 } from './zivra/nava';
import { words as zivra5 } from './zivra/vyrii';
import { words as zivra6 } from './zivra/lukomore';
import { words as perun1 } from './perun/meadows';
import { words as perun2 } from './perun/forest';
import { words as perun3 } from './perun/bridge';
import { words as perun4 } from './perun/nava';
import { words as perun5 } from './perun/vyrii';
import { words as perun6 } from './perun/lukomore';
import { words as kordrak1 } from './kordrak/meadows';
import { words as kordrak2 } from './kordrak/forest';
import { words as kordrak3 } from './kordrak/bridge';
import { words as kordrak4 } from './kordrak/nava';
import { words as kordrak5 } from './kordrak/vyrii';
import { words as kordrak6 } from './kordrak/lukomore';
import { words as tykhovii1 } from './tykhovii/meadows';
import { words as tykhovii2 } from './tykhovii/forest';
import { words as tykhovii3 } from './tykhovii/bridge';
import { words as tykhovii4 } from './tykhovii/nava';
import { words as tykhovii5 } from './tykhovii/vyrii';
import { words as tykhovii6 } from './tykhovii/lukomore';
import { words as vykhluna1 } from './vykhluna/meadows';
import { words as vykhluna2 } from './vykhluna/forest';
import { words as vykhluna3 } from './vykhluna/bridge';
import { words as vykhluna4 } from './vykhluna/nava';
import { words as vykhluna5 } from './vykhluna/vyrii';
import { words as vykhluna6 } from './vykhluna/lukomore';
import { words as veles1 } from './veles/meadows';
import { words as veles2 } from './veles/forest';
import { words as veles3 } from './veles/bridge';
import { words as veles4 } from './veles/nava';
import { words as veles5 } from './veles/vyrii';
import { words as veles6 } from './veles/lukomore';
import { words as dazhboh1 } from './dazhboh/meadows';
import { words as dazhboh2 } from './dazhboh/forest';
import { words as dazhboh3 } from './dazhboh/bridge';
import { words as dazhboh4 } from './dazhboh/nava';
import { words as dazhboh5 } from './dazhboh/vyrii';
import { words as dazhboh6 } from './dazhboh/lukomore';
import { words as mokosha1 } from './mokosha/meadows';
import { words as mokosha2 } from './mokosha/forest';
import { words as mokosha3 } from './mokosha/bridge';
import { words as mokosha4 } from './mokosha/nava';
import { words as mokosha5 } from './mokosha/vyrii';
import { words as mokosha6 } from './mokosha/lukomore';
import { words as svaroh1 } from './svaroh/meadows';
import { words as svaroh2 } from './svaroh/forest';
import { words as svaroh3 } from './svaroh/bridge';
import { words as svaroh4 } from './svaroh/nava';
import { words as svaroh5 } from './svaroh/vyrii';
import { words as svaroh6 } from './svaroh/lukomore';
import { words as medobir1 } from './medobir/meadows';
import { words as medobir2 } from './medobir/forest';
import { words as medobir3 } from './medobir/bridge';
import { words as medobir4 } from './medobir/nava';
import { words as medobir5 } from './medobir/vyrii';
import { words as medobir6 } from './medobir/lukomore';
import { tell, type Telling } from './tell';
import type { Script } from '.';

/** All missions, and who tells them how. The common scripts are written for the wolf; the others lay their own words over them. */
export const SCRIPTS: readonly Script[] = [meadows, forest, bridge, nava, vyrii, lukomore];
export const OWN: Partial<Record<HeroId, readonly Telling[]>> = {
  mys: [mys1, mys2, mys3, mys4, mys5, mys6],
  zivra: [zivra1, zivra2, zivra3, zivra4, zivra5, zivra6],
  perun: [perun1, perun2, perun3, perun4, perun5, perun6],
  kordrak: [kordrak1, kordrak2, kordrak3, kordrak4, kordrak5, kordrak6],
  tykhovii: [tykhovii1, tykhovii2, tykhovii3, tykhovii4, tykhovii5, tykhovii6],
  vykhluna: [vykhluna1, vykhluna2, vykhluna3, vykhluna4, vykhluna5, vykhluna6],
  veles: [veles1, veles2, veles3, veles4, veles5, veles6],
  dazhboh: [dazhboh1, dazhboh2, dazhboh3, dazhboh4, dazhboh5, dazhboh6],
  mokosha: [mokosha1, mokosha2, mokosha3, mokosha4, mokosha5, mokosha6],
  svaroh: [svaroh1, svaroh2, svaroh3, svaroh4, svaroh5, svaroh6],
  medobir: [medobir1, medobir2, medobir3, medobir4, medobir5, medobir6],
};
const told = new Map<string, Script>();
/** The mission as this hero goes through it. */
export function script(n: number, hero: HeroId): Script {
  const key = `${n}${hero}`;
  if (!told.has(key)) told.set(key, tell(SCRIPTS[n], hero, OWN[hero]?.[n]));
  return told.get(key)!;
}
