import * as THREE from 'three/webgpu';
import type { Quest } from '../../quest';
import type { Fighter, World } from '../../sim/types';
import { mannerOf } from '../manner';
import { Rig } from '../rig';
import { country as build } from '../quest';
import type { Phrase } from '../../utter';
import type { Country } from '../quest/country';
import { LANDS } from '../lands';
import { MM } from '../units';
import type { Ground } from '../fx/soil';
import type { Instant } from './camera';
import { Bloom } from './bloom';

const SNOW: Ground = { dust: '#dce4fa', crumbs: ['#c9d6f4', '#8d97b8'] },
  CHAFF: Ground = { dust: '#d8b26a', crumbs: ['#c9962e', '#8a5f24'] };
/** The picture of the adventure: the same stage, but it goes with the one who walks. */
export class Trek extends Bloom {
  /** Whoever rules here speaks; `turns` = which head, and from when on. `null` = he is quiet. */
  decree(p: Phrase | null, turns: Country['turns'] = [], wait = 0, clock?: () => number | undefined) {
    if (!this.country) return;
    this.country.turns = turns;
    this.country.speech.say(p, wait, clock);
  }
  private stride = 0;
  private lead = 0;
  /** height of the ground the camera believes in, metres from the zero of the level */ private base = 0;
  private seen = '';
  /** metres that spring has run since the end, or -1 */ private thaw = -1;
  /** somebody is being talked to: metres the camera comes closer, and where it looks */
  close: {
    x: number;
    z: number;
    y?: number;
    /** metres to each side that must be seen */ half?: number;
    /** words cover the lower part */ words?: boolean;
  } | null = null;

  /** Builds the country of this chapter; the figures must be on the set already. */
  async roam(q: Quest) {
    if (!this.country) {
      this.country = await build(q.level, this.stage.lent);
      this.stage.shine(this.country.group);
      this.country.lush(this.level < 2 ? 1 : this.level < 4 ? 0.5 : 0.25);
      this.scene.add(this.country.group);
    }
    this.quest = q;
    this.country.group.visible = true;
    this.stage.bare(true);
    const { clime } = this.country;
    clime.origin.value = 0;
    if (q.phase !== 'done') this.thaw = -1;
    clime.front.value = this.thaw < 0 ? -20 : this.thaw;
    this.floor = q.floor;
    this.base = q.floor * MM;
    this.stride = 0;
    this.seen = '';
    this.close = null;
    this.lead = q.look * (this.cam.aspect < 1 ? 0.7 : 1.6);
    this.look.set(q.w.f[0].x * MM + this.lead, 1.8, 0);
    this.pos.set(this.look.x, 2.3, 13.5);
    this.orbit = 0;
    this.leap();
    for (const c of this.cubs) c.group.visible = false;
    this.wind(q, 0);
  }
  /** Back into the ring, wherever that is. */
  leave() {
    if (!this.quest) return;
    this.quest = undefined;
    this.clear(0);
    this.stage.pan = null;
    this.stage.bare(false);
    if (this.country) this.country.group.visible = false;
    for (const r of this.rigs)
      if (r instanceof Rig) {
        r.strides = undefined;
        r.sail = false;
      }
  }
  /** The chapter is over: its country leaves the memory. */
  abandon() {
    this.leave();
    this.country?.dispose();
    this.country = undefined;
  }
  /** Spring breaks out of the middle of the field. */
  spring(way = '') {
    this.thaw = 0;
    if (!this.country) return;
    this.country.freed = 0;
    this.country.end = way;
    this.country.clime.turn.value = way === 'away' || way === 'lull' ? 1 : 0;
  }
  /** It never happened: everybody stands again as before the last word. */
  wane() {
    this.thaw = -1;
    if (!this.country) return;
    this.country.freed = -1;
    this.country.end = '';
    this.country.clime.front.value = -20;
  }
  quality(level: number, auto: boolean) {
    super.quality(level, auto);
    this.country?.lush(level < 2 ? 1 : level < 4 ? 0.5 : 0.25);
  }
  rouse(on: boolean) {
    this.country?.rouse(on);
  }

  /** Where a place of the country is on the screen, in its pixels; `up` counts from the ground under the hero. */
  point(x: number, up: number): [number, number] {
    this.at.set(x, up, -1.5).project(this.cam);
    return [((this.at.x + 1) / 2) * innerWidth, ((1 - this.at.y) / 2) * innerHeight];
  }
  private at = new THREE.Vector3();
  /** Light and air of the place where the camera is. */
  private wind(q: Quest, dt: number) {
    const x = this.look.x,
      { clime } = this.country!,
      place = q.level.place;
    clime.here.value = x;
    if (this.thaw >= 0) {
      this.thaw += dt * (6 + this.thaw * 0.32);
      clime.front.value = Math.min(1e4, this.thaw);
    }
    const w = clime.at(x),
      heat = this.country!.heat(q),
      key = Object.values(w)
        .map((v: number) => v.toFixed(2))
        .join();
    // the painted sky slides a little as he goes; a wide screen sees more of it at once, so there it slides less
    this.stage.pan = x - Math.max(3, 16 - 16 * Math.max(0, this.cam.aspect - 1.6)) * ((x / clime.plan.heart) * 2 - 1);
    if (key !== this.seen) {
      this.seen = key;
      this.daylight(place, clime.air(w));
      this.fx.ground = place === 'steppe' && w.first > 0.5 ? SNOW : place === 'steppe' && w.third > 0.5 ? CHAFF : LANDS[place].ground;
    }
    this.sultry += (heat - this.sultry) * Math.min(1, dt * 4);
    this.dark += (Math.max(this.country!.gloom(q), this.eclipse(q)) - this.dark) * Math.min(1, dt * 7);
  }
  /** On a tall screen the camera stands farther off; the air begins to thicken just as far behind him as on a wide one. */
  private clear(more: number) {
    const fog = this.scene.fog as THREE.Fog;
    fog.near = 13 + more;
    fog.far = 40 + more;
  }
  private sultry = 0;
  private dark = 0;
  frame(w: World, ticks: number, dt: number, time: number, draw = true) {
    const { quest: q, country } = this;
    if (!q || !country) return super.frame(w, ticks, dt, time, draw);
    const f = q.w.f[0],
      r = this.rigs[0];
    // the ground under him is always zero, so the rest of the world moves instead
    const d = (this.floor - q.floor) * MM;
    if (d) {
      this.floor = q.floor;
      this.look.y += d;
      this.pos.y += d;
      this.fx.lift(d);
      if (r instanceof Rig) r.shift(d);
    }
    if (r instanceof Rig) {
      if (f.state === 'walk' && ticks) this.stride += (Math.abs(q.pace) * MM * ticks) / (mannerOf(q.hero).reach ?? 2.6);
      r.strides = this.stride;
      r.sail = q.sail && f.vy < 0;
      r.group.visible = !(q.safe && q.phase !== 'dead' && q.safe % 10 > 6);
    }
    if (this.rigs[1]) this.rigs[1].group.visible = false;
    this.wind(q, dt);
    this.clear(Math.max(0, this.pos.z - 13.8));
    if (ticks) this.ripen(q);
    country.speech.tick(ticks || dt * 60);
    country.update(q, time, dt, this.look.x, this.pos.z * 0.536 * this.cam.aspect);
    super.frame(q.w, ticks, dt, time, draw);
  }
  protected watch(dt: number, time: number) {
    if (!this.quest) super.watch(dt, time);
  }
  protected shot(w: World, m: Instant) {
    const { quest: q } = this;
    if (!q || this.opt.film) return super.shot(w, m);
    const f: Fighter = q.w.f[0],
      tall = this.cam.aspect < 1,
      x = f.x * MM,
      // over a ravine there is no ground, so the camera remembers the last one
      high = (q.floor + f.y) * MM;
    if (f.y === 0) this.base = q.floor * MM;
    else if (high < this.base) this.base = Math.max(high, this.base - 0.09);
    const low = this.base - q.floor * MM,
      y = Math.max(-1.5, high - this.base);
    if (q.phase === 'grow') return this.unveil(q, m.holy, low);
    if (q.w.freeze > 0) return { x: x + f.facing * 0.4, y: low + 1.5 + y, z: tall ? 9 : 6.4, turn: f.facing * -0.3, up: 0.1, rate: 12 };
    if (q.phase === 'dead') return { x, y: low + 1.1 + y * 0.6, z: tall ? 11 : 8.4, turn: 0.12, up: 0.6, rate: 2.4 };
    if (this.close) {
      const { x: cx, z: cz, y: cy = 0, half = 0, words } = this.close,
        far = Math.max(cz * (tall && !half ? 1.6 : 1), half / (0.536 * this.cam.aspect)),
        // on a low screen the words take a third of it, so everybody has to stand higher
        flat = !tall && innerHeight < 480;
      return {
        x: !tall ? cx : half ? cx + (x - cx) * 0.22 : x + (cx - x) * 0.3,
        y: low + (tall ? 0.7 : 0.95) + (words && flat ? Math.min(cy, 0) - far * 0.085 : cy),
        z: far,
        turn: 0.1,
        up: 0.2,
        rate: 2.6,
      };
    }
    if (q.locked) {
      // her field: both of them, and room above for her
      const her = q.foes.find((e) => e.kind === q.level.boss && !e.stray),
        worm = her?.kind === 'serpent',
        big = her?.kind === 'leshy' || her?.kind === 'shadow' || her?.kind === 'vyr' || worm,
        // behind the field there is somebody as large as the sky
        vast = her?.kind === 'cloak' && her.head === 2 && her.state !== 'kneel',
        hx = her ? her.x * MM : x,
        hy = her ? (her.y - q.floor) * MM : 0,
        gap = Math.abs(hx - x);
      return {
        // the one under the bridge is everywhere, so there the picture stays nearer to the middle
        x: x + (hx - x) * (worm ? 0.46 : 0.4),
        // while she asks, her words hang above her head
        y: low + 2 + Math.max(y, worm ? hy * 0.7 : hy) * 0.3 + (q.riddle ? 1 : vast ? 1.5 : big ? 0.5 : 0),
        z:
          Math.max(tall ? 20 : 13.8, (gap * 1.15 + 5) / (0.536 * this.cam.aspect), 13.8 + hy * 0.9) +
          (q.riddle ? 2.2 : vast ? 3.4 : big ? 1.6 : 0),
        turn: 0,
        up: 0.45,
        rate: 3.4,
      };
    }
    // he sees farther ahead than behind, and in the fall what is below
    this.lead += (q.look * (tall ? 0.7 : 1.9) + q.pace * 0.004 - this.lead) * 0.035;
    const fall = f.y > 0 ? Math.max(0, Math.min(1, -f.vy / 260)) : 0;
    return { x: x + this.lead, y: low + 2.05 + y * 0.66 - fall * 0.8, z: tall ? 18.5 : 13.6, turn: 0, up: 0.5, rate: 5.2 };
  }
  protected lamps(w: World, m: Instant, dt: number) {
    super.lamps(w, m, dt);
    if (!this.quest) return;
    this.sun.intensity *= 1 + this.sultry * 0.9;
    this.rims[1].intensity *= 1 + this.sultry * 1.5;
    this.sun.intensity *= 1 - this.dark * 0.72;
    this.sky.intensity = this.air(this.stage.place!).sky[1] * (1 - this.dark * 0.6);
  }
  /** What happened out there in this tick, as light and dust. */
  tell(q: Quest) {
    this.events(q.w);
    for (const e of q.events) this.sight(e);
    if (this.quest && q.w.tick % 5 === 0) this.breeze(q);
  }
}
