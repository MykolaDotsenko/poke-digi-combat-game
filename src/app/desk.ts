import { createWorld } from '../sim/world';
import { cfg } from './settings';
import type { CharId, Fighter, World } from '../sim/types';
import type { Place } from '../lands';
import { tally } from '../journey';
import type { Pose } from '../tale/shot';
import { Sound } from '../audio/sound';
import { Input } from '../ui/input';
import { Coach } from '../ui/coach';
import type { SagaId } from '../audio/sagas';
import { Trek } from '../render/view/trek';

/** The things every screen works with: the page, the sound, the controls, the picture, and what is going on. */

/** What is going on right now. The screens and the loop share it; everything lasting lives in settings.ts. */
export const live = {
  /** Ticks for which the reminder of the buttons stays. */
  hint: 0,
  world: createWorld(cfg.me, cfg.foe) as World,
  /** Who decides for each side; nobody = a person. */
  ai: [] as ({ think(w: World): number } | undefined)[],
  screen: 'menu' as 'menu' | 'play' | 'pause' | 'over',
  /** Fractions of a tick that have not been played yet. */
  acc: 0,
  /** The old health behind the bar, and how long the number of a string stays. */
  lag: [1, 1] as number[],
  comboT: [0, 0] as number[],
  /** Seconds of slow motion left after a knockout. */
  slowmo: 0,
  /** Files or shaders are on their way, nothing moves. */
  loading: true,
  /** The first picture is on the screen. */
  awake: false,
  /** Who lost the match that has just ended, for the words before the next one. */
  fell: undefined as 0 | 1 | undefined,
  /** the song an ending of the adventure has brought with it: it plays until one leaves */ anthem: undefined as SagaId | undefined,
  /** Name on the health bar; guardians of the road have their own. */
  guest: '',
  /** The arena on the screen. */
  place: 'temple' as Place,
  /** Ticks for which the advice about a trap stays. */
  sign: 0,
  trip: null as Trip | null,
  /** The very first fight, straight from the opening: nobody has talked yet. */
  cold: false,
  /** Victories in a row, for each side, since the mode was chosen. */
  row: [0, 0] as number[],
  tally: tally(),
};

export const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;

export const game = $('#game'),
  menu = $('#menu'),
  hud = $('#hud'),
  touch = $('#touch'),
  call = $('#call'),
  cut = $('#cut'),
  flash = $('#flash');
export const sound = new Sound(cfg.sfx, cfg.music),
  input = new Input(game),
  opt = {
    shake: cfg.shake,
    flash: cfg.shake,
    menu: true,
    dex: null as CharId | null,
    focus: 1,
    spin: 0,
    film: null as Pose | null,
    third: null as { f: Fighter; z: number } | null,
    quiet: false,
    window: null as [number, number] | null,
  };
export const coach = new Coach(),
  tip = $('#coach');
export const view = new Trek($<HTMLCanvasElement>('#view'), opt);
/** Behind the menu the chosen fighters simply stand ready. */
export const idle = { think: () => 0 };

// ---- the road and survival: a chain of fights with a gift after each victory ----
interface Trip {
  kind: 'road' | 'waves';
  /** which chapter of the story */ chapter?: string;
  at: number;
  picks: string[];
  hp?: number;
  /** defeats in the current trial: each one makes the Core burn a little hotter */ falls?: number;
}
/** Ways back to the menu, for pages that the menu itself opens. main.ts puts them here. */
export const go = {
  home: () => {},
  menu: async () => {},
  /** the page where one says where to fight */ arenas: async () => {},
  /** the page with the two doors */ doors: async () => {},
  /** the page where one says who goes on a mission */ heroes: (_n: number): void => {},
  /** set while a duel of the adventure is fought: who has won goes back there */ duel: null as ((won: boolean) => void) | null,
  /** set while the adventure is on: what its pause offers */ quest: null as { again(): void; leave(): Promise<void>; from: string } | null,
};
