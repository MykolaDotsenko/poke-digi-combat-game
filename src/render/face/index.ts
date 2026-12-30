import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { Fighter } from '../../sim/types';
import { Mask } from './muscles';
import { Speech } from './speech';
import { CHANNELS, blinking, feel, paceOf, plain, twitch, wear, type Around, type Look, type Mood, type Temper } from './mood';

/** Degrees the jaw drops for a full “a”, and for a call as loud as it gets. */
const WORD = 15,
  CRY = 20;

/** One moment, as the face sees it. */
export interface Glance extends Around {
  f: Fighter;
  ticks: number;
  time: number;
  stopped: boolean;
  /** how far the pose itself shuts the eyes */ shut: number;
}

/** The living face of one beast: it slides from feeling to feeling, blinks, and moves the skin and the lids of whatever body is worn. */
export class Face {
  /** lids for the shader: from above, from below, slant, arch */
  readonly set = uniform(new THREE.Vector4(0, 0, 0, 0));
  /** one eye alone: the left and the right one */
  readonly each = uniform(new THREE.Vector2(0, 0));
  private now = plain();
  private want: Look = plain();
  private masks: Mask[] = [];
  private wink = 0;
  mood: Mood = 'calm';
  /** The bestiary and the portraits ask for a certain face; null = whatever the fight brings. */
  pose: Mood | null = null;
  /** What its own habit makes it feel; weaker than `pose`. */
  whim: Mood | null = null;
  /** Its epic strike: a face that belongs to nobody else. */
  act: Partial<Look> | null = null;
  /** What it feels when somebody else calls one; a blow that lands is felt all the same. */
  meets: Mood | null = null;
  /** `who` keeps two beasts from blinking together. */
  constructor(
    private who: number,
    private temper?: Temper,
  ) {}
  /** One more body with muscles of its own. */
  over(model: THREE.Object3D) {
    this.masks.push(new Mask(model));
  }
  /** Degrees the jaw drops by itself: a feeling holds it open, words move it, and a call tears it open for as long as it lasts. */
  get gape() {
    const { lips, cry } = this.speech;
    return Math.max(this.now.gape * (1 - 0.8 * this.busy) + lips.open * WORD, cry * CRY);
  }
  /** How far torn open the eyes are, 0..1. */
  get wide() {
    return this.now.wide;
  }
  /** Its voice, as far as one sees it. */
  speech = new Speech(); // a cub borrows that of its elder
  /** how much the mouth belongs to words now, 0..1 */
  private busy = 0;
  rest() {
    this.speech.hush();
    this.busy = 0;
    Object.assign(this.now, wear('calm', this.temper, this.want));
    this.mood = 'calm';
    this.wink = 0;
    this.whim = this.act = this.meets = null;
  }
  update(g: Glance) {
    const felt = feel(g.f, g),
      struck = felt === 'pain' || felt === 'out' || felt === 'brace' || g.held;
    this.play(
      this.pose ?? this.whim ?? (struck ? felt : (this.meets ?? felt)),
      g.time,
      // the world may hold its breath, a frightened face does not
      g.stopped || this.meets ? Math.max(1, g.ticks) : g.ticks,
      g.shut,
      g.f.facing,
    );
  }
  /** `near` = the side of the body that is turned to the camera: 1 right, -1 left. */
  play(mood: Mood, time: number, ticks: number, shut = 0, near = 1) {
    const { now, want, who } = this;
    const { speech } = this;
    speech.tick(ticks);
    this.busy += (Number(speech.talks) - this.busy) * (1 - 0.8 ** ticks);
    this.mood = mood;
    wear(mood, this.temper, want);
    const act = this.pose ? null : this.act;
    if (act) for (const c of CHANNELS) want[c] = act[c] ?? 0;
    if (mood === 'weary') want.gape += Math.max(0, Math.sin(time * 6.5)) * 7; // out of breath
    const k = 1 - (1 - (act ? 0.3 : paceOf(mood))) ** ticks;
    for (const c of CHANNELS) now[c] += (want[c] - now[c]) * k;
    // Proud ones wink at the player, once.
    this.wink += ((mood === 'proud' ? 1 : 0) - this.wink) * (1 - 0.94 ** ticks);
    const w = this.wink > 0.45 && this.wink < 0.86 ? Math.sin(((this.wink - 0.45) / 0.41) * Math.PI) ** 0.5 : 0,
      lid = act || mood === 'pain' || mood === 'out' ? 0 : blinking(time, who);
    this.set.value.set(
      Math.min(1, Math.max(now.up * (1 - now.wide * 0.8), lid, shut * 0.6)),
      Math.min(1, Math.max(now.low, shut * 0.5)),
      now.tilt * (1 - lid * 0.7),
      now.smile,
    );
    this.each.value.set(near < 0 ? w : 0, near > 0 ? w : 0);
    const live = mood === 'calm' || mood === 'keen' || mood === 'proud';
    this.ear[0] = live ? twitch(time, who) : 0;
    this.ear[1] = live ? twitch(time, who + 0.37) : 0;
    // lips shape every letter, and a stressed one lifts the brows a little
    now.round = speech.lips.round;
    const { wide, smile } = now;
    now.wide = Math.min(1, wide + 0.3 * speech.lips.weight);
    now.smile = smile * (1 - 0.6 * Math.max(0, now.round));
    for (const m of this.masks) m.pull(now, this.ear);
    now.wide = wide;
    now.smile = smile;
  }
  private ear: [number, number] = [0, 0];
}
