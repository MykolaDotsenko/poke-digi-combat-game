import { View } from '.';
import * as THREE from 'three/webgpu';
import type { Quest, QuestEvent } from '../../quest';
import type { Fighter, World } from '../../sim/types';
import { REACH } from '../../kin/wolf/run';
import { Rig } from '../rig';
import { country as build, type Country } from '../quest';
import { LANDS } from '../lands';
import { MM } from '../units';
import type { Ground } from '../fx/soil';
import type { Instant } from './camera';

const SNOW: Ground = { dust: '#dce4fa', crumbs: ['#c9d6f4', '#8d97b8'] },
  CHAFF: Ground = { dust: '#d8b26a', crumbs: ['#c9962e', '#8a5f24'] };
/** Leaves in the four kinds of light of the forest. */
const LEAVES = {
  first: ['#d08a34', '#a8602a', '#e0b050', '#7a6a2a'],
  second: ['#2f7a62', '#5fc0a0', '#8a7a3a', '#245a50'],
  third: ['#3a6a80', '#c8963c', '#24485a', '#7a9ab0'],
  last: ['#8fb83a', '#5c8a34', '#e8d86a', '#b8d86a'],
};

/** The picture of the adventure: the same stage, but it goes with the one who walks. */
export class Trek extends View {
  private country?: Country;
  private quest?: Quest;
  private floor = 0;
  private stride = 0;
  private lead = 0;
  /** height of the ground the camera believes in, metres from the zero of the level */ private base = 0;
  private seen = '';
  /** metres that spring has run since the end, or -1 */ private thaw = -1;
  /** somebody is being talked to: metres the camera comes closer, and where it looks */
  close: { x: number; z: number; y?: number } | null = null;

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
    this.lead = q.look * 1.6;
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
    for (const r of this.rigs) if (r instanceof Rig) r.strides = undefined;
  }
  /** The chapter is over: its country leaves the memory. */
  abandon() {
    this.leave();
    this.country?.dispose();
    this.country = undefined;
  }
  /** Spring breaks out of the middle of the field. */
  spring() {
    this.thaw = 0;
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
  }
  /** On a tall screen the camera stands farther off; the air begins to thicken just as far behind him as on a wide one. */
  private clear(more: number) {
    const fog = this.scene.fog as THREE.Fog;
    fog.near = 13 + more;
    fog.far = 40 + more;
  }
  private sultry = 0;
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
      if (f.state === 'walk' && ticks) this.stride += (Math.abs(q.pace) * MM * ticks) / REACH;
      r.strides = this.stride;
      r.group.visible = !(q.safe && q.phase !== 'dead' && q.safe % 10 > 6);
    }
    if (this.rigs[1]) this.rigs[1].group.visible = false;
    this.wind(q, dt);
    this.clear(Math.max(0, this.pos.z - 13.8));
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
    if (q.w.freeze > 0) return { x: x + f.facing * 0.4, y: low + 1.5 + y, z: tall ? 9 : 6.4, turn: f.facing * -0.3, up: 0.1, rate: 12 };
    if (q.phase === 'dead') return { x, y: low + 1.1 + y * 0.6, z: tall ? 11 : 8.4, turn: 0.12, up: 0.6, rate: 2.4 };
    if (this.close)
      return {
        x: tall ? x + (this.close.x - x) * 0.3 : this.close.x,
        y: low + (tall ? 0.7 : 0.95) + (this.close.y ?? 0),
        z: this.close.z * (tall ? 1.6 : 1),
        turn: 0.1,
        up: 0.2,
        rate: 2.6,
      };
    if (q.locked) {
      // her field: both of them, and room above for her
      const her = q.foes.find((e) => e.kind === q.level.boss && !e.stray),
        worm = her?.kind === 'serpent',
        big = her?.kind === 'leshy' || worm,
        hx = her ? her.x * MM : x,
        hy = her ? (her.y - q.floor) * MM : 0,
        gap = Math.abs(hx - x);
      return {
        // the one under the bridge is everywhere, so there the picture stays nearer to the middle
        x: x + (hx - x) * (worm ? 0.46 : 0.4),
        // while she asks, her words hang above her head
        y: low + 2 + Math.max(y, worm ? hy * 0.7 : hy) * 0.3 + (q.riddle ? 1 : big ? 0.5 : 0),
        z: Math.max(tall ? 20 : 13.8, (gap * 1.15 + 5) / (0.536 * this.cam.aspect), 13.8 + hy * 0.9) + (q.riddle ? 2.2 : big ? 1.6 : 0),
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
  }
  /** What happened out there in this tick, as light and dust. */
  tell(q: Quest) {
    this.events(q.w);
    for (const e of q.events) this.sight(e);
    if (this.quest && q.w.tick % 5 === 0) this.breeze(q);
  }
  private sight(e: QuestEvent) {
    const { fx, country } = this,
      down = this.floor * MM;
    if (!('x' in e)) {
      if (e.type === 'fallen') this.punch = 0.8;
      if (e.type === 'back') this.leap();
      if (e.type === 'noon' && e.what === 'burn') this.punch = Math.max(this.punch, 0.5);
      return;
    }
    const x = e.x * MM,
      y = e.y * MM - down;
    switch (e.type) {
      case 'grain':
        fx.fleck({ x, y }, 7, '#ffd060', 1.8, 2, 0.035);
        break;
      case 'feather':
        fx.shock(x, y, '#ffd98a', 2.6, 0.6);
        fx.fleck({ x, y }, 26, '#ffe9a8', 3.2, 1.5, 0.05);
        fx.down(x, y, 8, 2);
        break;
      case 'baba':
        fx.shock(x, y + 0.05, '#ffb347', 3.2, 0.8, true);
        fx.fleck({ x, y: y + 1.4 }, 18, '#ffc45a', 1.6, -1, 0.04);
        break;
      case 'bounce':
        country?.spring(e.x);
        fx.shock(x, y + 0.1, '#ffc45a', 1.9, 0.4, true);
        fx.fleck({ x, y: y + 0.2 }, 14, '#ffd98a', 2.6, 1, 0.04);
        break;
      case 'tread':
        fx.powder(x, y - 0.1, 0, 5, 0.6, '#8a8468', true);
        fx.shed(x, y + 3.4, 3, 1.6, this.tints);
        this.shake = Math.max(this.shake, 0.035);
        break;
      case 'astray':
        // the wood has turned about him: the picture goes back with him, behind a curtain of leaves
        this.look.x -= e.by * MM;
        this.pos.x -= e.by * MM;
        fx.shed(x, y + 2.4, 46, 5, this.tints);
        fx.leaves(x, y + 1, 26, 4.5);
        this.shake = Math.max(this.shake, 0.05);
        break;
      case 'leshy':
        this.master(e.what, x, y, e.n);
        break;
      case 'serpent':
        this.worm(e.what, x, y);
        break;
      case 'seethe':
        fx.embers(x, Math.max(y - 6, -3), 8, 0.8);
        break;
      case 'spout':
        fx.embers(x, 1.5, 14, 0.9);
        this.shake = Math.max(this.shake, 0.05);
        break;
      case 'splash':
        fx.crumble(x, y, 0, 8);
        fx.embers(x, y, 12, 0.7);
        break;
      case 'sear':
        fx.embers(x, 0.1, 5, 0.6);
        fx.wisp({ x, y: 0.1 }, 2, '#d8b8a8', 0, 1.2, 0.2);
        break;
      case 'chase':
        if (e.what !== 'over') fx.embers(x, 1, 30, 2);
        this.shake = Math.max(this.shake, e.what === 'start' ? 0.3 : 0.16);
        this.punch = Math.max(this.punch, e.what === 'over' ? 0.2 : 0.5);
        break;
      case 'crumble':
        fx.crumble(x, y, 0, 14);
        fx.powder(x, y - 0.2, 0, 10, 0.8, '#a89a8c', true);
        break;
      case 'spark':
        fx.fleck({ x, y: y + 0.2 }, 10, '#7affe8', 2.4, 5, 0.03);
        break;
      case 'sweat':
        fx.wisp({ x, y }, 5, '#ffb060', 0.2, 1.5, 0.12);
        fx.fleck({ x, y }, 4, '#ffcf70', 1.2, -2, 0.03);
        break;
      case 'lost':
        fx.fleck({ x, y: Math.max(y, -3) }, 12, '#ffd060', 3, 4, 0.04);
        break;
      case 'burst':
        fx.fleck({ x, y }, 30, '#ffd070', 3, 0, 0.05);
        fx.wisp({ x, y }, 10, '#ffd9a0', 0, 1, 0.3);
        break;
      case 'howl':
        fx.shock(x, 1.6, '#9db8ff', 9, 1.1);
        break;
      case 'answer':
        country?.ring(e.n, false);
        fx.shock(x, y + 1.9, ['#8fd0ff', '#ffc45a', '#c79aff'][e.n % 3], 2.6, 0.8);
        break;
      case 'right':
        country?.ring(e.n, true);
        fx.shock(x, y + 1.6, '#ffe9b0', 2.4, 0.5);
        fx.fleck({ x, y: y + 1.6 }, 16, '#ffd98a', 3, 1, 0.045);
        break;
      case 'wrong':
        country?.ring(e.n, true);
        fx.powder(x, y + 1.2, 0, 8, 1, '#8d8a92');
        this.shake = Math.max(this.shake, 0.06);
        break;
      case 'warn':
        fx.shock(x, y + 0.6, e.kind === 'magpie' || e.kind === 'wisp' || e.kind === 'weaver' ? '#8fdcff' : '#ffb347', 1.3, 0.32);
        break;
      case 'deed':
        if (e.kind === 'serpent') {
          fx.debris(x, 10);
          fx.embers(x, 0.2, 22, 2);
          this.shake = Math.max(this.shake, 0.26);
        } else if (e.kind === 'warden') {
          fx.embers(x + e.dir * 2, 0.2, 14, 0.8);
          this.shake = Math.max(this.shake, 0.1);
        } else if (e.kind === 'mound') {
          fx.debris(x + e.dir * 0.9, 12);
          fx.dust(x + e.dir * 0.9, 12, 1.6);
          this.shake = Math.max(this.shake, 0.2);
        } else if (e.kind === 'leshy') {
          fx.dust(x, 18, 2.4);
          fx.leaves(x, 1, 18, 4);
          this.shake = Math.max(this.shake, 0.26);
        } else if (e.kind === 'stump' || e.kind === 'boar') {
          fx.dust(x - e.dir * 0.7, 9, 1.3);
          fx.leaves(x, y, 6, 2);
        } else if (e.kind === 'straw') fx.wisp({ x, y: y - 0.8 }, 3, '#b8aa8c', 0, 0.3, 0.12);
        break;
      case 'clank':
        fx.block(x + e.dir * -0.7, y);
        break;
      case 'hurt':
        country?.struck(e.id);
        this.chaff(e.kind, x, y, e.dir, e.heavy ? 14 : 6);
        break;
      case 'fell':
        country?.struck(e.id);
        this.chaff(e.kind, x, y, e.dir, 30);
        if (e.kind === 'cinder') {
          fx.shock(x, y, '#ff8a2c', 3.4, 0.45);
          fx.embers(x, y, 40, 1.6);
          this.shake = Math.max(this.shake, 0.18);
        }
        fx.shock(x, y, '#ffcf80', 2.2, 0.4);
        this.punch = Math.max(this.punch, 0.35);
        break;
      case 'lady':
        fx.shock(x, y, '#ffd070', e.what === 'kneel' ? 7 : 3.6, e.what === 'kneel' ? 1.6 : 0.6);
        fx.fleck({ x, y }, 24, '#ffdc80', 4, 0, 0.05);
        if (e.what === 'kneel') this.punch = 1;
        break;
    }
  }
  /** What the master of the forest does to it. */
  private master(what: Extract<QuestEvent, { type: 'leshy' }>['what'], x: number, y: number, n: number) {
    const { fx } = this,
      low = y - 1.5;
    if (what === 'wrong') {
      this.country?.ring(n, true);
      fx.leaves(x, y, 22, 3);
      fx.powder(x, y, 0, 8, 0.9, '#8a9468');
      this.shake = Math.max(this.shake, 0.08);
      return;
    }
    fx.leaves(x, low + 1, what === 'found' ? 40 : 30, 5);
    fx.shed(x, low + 5, 26, 4, this.tints);
    if (what === 'small') return;
    fx.shock(x, low + 1, what === 'found' ? '#ffd45a' : '#8affb0', what === 'kneel' ? 7 : 4, what === 'kneel' ? 1.6 : 0.7);
    if (what !== 'found') fx.dust(x, 16, 2.4);
    this.punch = Math.max(this.punch, what === 'kneel' ? 1 : 0.5);
    if (what === 'rise' || what === 'tall') this.shake = Math.max(this.shake, 0.3);
  }
  /** What the one under the bridge does to it. */
  private worm(what: Extract<QuestEvent, { type: 'serpent' }>['what'], x: number, y: number) {
    const { fx } = this;
    if (what === 'inhale') return void fx.shock(x, y, '#ffd8a0', 3, 0.9);
    fx.shock(x, y, what === 'kneel' ? '#ffe2a0' : '#ff8a3c', what === 'kneel' ? 7 : 4, what === 'kneel' ? 1.6 : 0.6);
    fx.embers(x, y, what === 'choke' ? 14 : 34, 1.6);
    if (what === 'choke') fx.wisp({ x, y }, 8, '#4a4048', 0, 1.4, 0.4);
    this.shake = Math.max(this.shake, what === 'rise' || what === 'head' ? 0.32 : what === 'blaze' ? 0.24 : 0.1);
    this.punch = Math.max(this.punch, what === 'kneel' ? 1 : what === 'choke' ? 0.2 : 0.5);
  }
  /** The leaves of this place, by its light. */
  private get tints() {
    const w = this.country!.clime.at(this.look.x);
    return LEAVES[(Object.keys(w) as (keyof typeof w)[]).reduce((a, b) => (w[b] > w[a] ? b : a))];
  }
  /** What everybody is stuffed with. */
  private chaff(kind: string, x: number, y: number, dir: number, n: number) {
    const { fx } = this;
    if (kind === 'mound') fx.crumble(x, y, 0, n);
    else if (kind === 'cinder' || kind === 'kite' || kind === 'serpent') fx.embers(x, y, n, 0.7);
    else if (kind === 'warden') fx.sparks(x, y, n, 4, dir);
    else if (kind === 'toad') fx.fleck({ x, y }, n, '#5c4a6a', 3, 5, 0.06);
    else if (kind === 'magpie') fx.feathers(x, y, n, 2.2);
    else if (kind === 'boar' || kind === 'stump' || kind === 'leshy') {
      fx.crumble(x, y, 0, Math.ceil(n * 0.7));
      fx.leaves(x, y, Math.ceil(n * 0.6), 2.6);
    } else if (kind === 'wisp' || kind === 'weaver') fx.fleck({ x, y }, n, '#8affe0', 3.2, 3, 0.04);
    else if (kind === 'lady') fx.fleck({ x, y }, n, '#ffd070', 3.4, 2, 0.045);
    else fx.straw(x, y, n, dir);
  }
  /** Small life in the air of each kind of weather. */
  private breeze(q: Quest) {
    const { fx } = this,
      w = this.country!.clime.at(this.look.x),
      x = this.look.x + (Math.random() - 0.3) * 22;
    if (q.level.place === 'forest') {
      if (Math.random() < 0.55) fx.shed(x, 7, 1, 1, this.tints);
      if (Math.random() < w.second + w.third + w.last * 0.5) fx.firefly(x);
      if (Math.random() < 0.12) fx.wisp({ x, y: 0.4, z: -3 - Math.random() * 5 }, 1, w.first > 0.5 ? '#ffd0a0' : '#a8e8d8', 0.3, 0.15, 0.5);
      return;
    }
    if (q.level.place === 'bridge') {
      const hot = 1 - w.last;
      if (Math.random() < hot) fx.embers(x, -1 + Math.random() * 3, 1, 2);
      if (Math.random() < hot * 0.8) fx.ember(x);
      if (Math.random() < w.first * 0.5) fx.wisp({ x, y: 0.3, z: -2 - Math.random() * 6 }, 1, '#5a4a50', 0.3, 0.9, 0.4);
      if (q.chase && Math.random() < 0.9) fx.embers(q.chase.x * MM, 1 + Math.random() * 2, 3, 1.4);
      if (Math.random() < w.last) fx.blades(x, 2, 0.7, -2 - Math.random() * 4, ['#ffffff', '#fff2f6', '#ffe0ea']);
      return;
    }
    if (Math.random() < w.first) fx.flake(x, 6 + Math.random() * 3);
    if (Math.random() < w.third * 0.7) fx.wisp({ x, y: 0.2, z: -2 - Math.random() * 6 }, 1, '#ffdf9a', 0.2, 0.9, 0.12);
    if (w.second > 0.4 && q.w.tick % 45 === 0) fx.fleck({ x, y: 4 + Math.random() * 3, z: -9 }, 5, '#8affe8', 1.2, 5, 0.03);
    if (w.last > 0.4) {
      fx.blades(x, 1, 0.6, -2 - Math.random() * 4, ['#ffffff', '#ffd9e6', '#ff6a5a', '#8fb4ff']);
      if (Math.random() < 0.3) fx.firefly(x);
    }
  }
}
