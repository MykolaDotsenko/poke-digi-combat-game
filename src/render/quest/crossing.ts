import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Quest } from '../../quest';
import { vent } from '../../quest/fire';
import { HOT, WHITE, firm } from '../../quest/land';
import { BLAZE, reach } from '../../quest/serpent';
import type { Gate, Level, Plank } from '../../quest/types';
import { dice } from '../lands/kit';
import type { Detail } from '../light';
import { MM } from '../units';
import { brood } from './brood';
import { riverAir } from './climes/bridge';
import { Country, type Lent } from './country';
import { Falls } from './falls';
import { clamp, ease, near, type Company } from './puppets';
import { LEVEL, gush, river, tongue } from './river';
import { span, stretches } from './span';
import { mood, parts, type Mood, type Parts } from './stuff';
import { lineAt, spot, type Waters } from './terrain';
import type { Worm } from './worm';
import { halo } from './works';

/** The burnt bank, the river of fire and the red-hot bridge over it: everything that burns here listens to the howl. */

type N = any;
type Flame = ReturnType<typeof tongue>;
/** On the river the ground is islands. */
const SHORE = 123.5;
const waters = (level: Level): Waters => ({
  isles: [[SHORE, level.land.at(-1)![0] * MM]],
  decks: level.decks?.map(([a, b]) => [a * MM, b * MM] as const),
});
/** Where viburnum grows in the river beside the bridge: x and z, metres. */
const BESIDE = [
  [283, -3.9],
  [291.5, -5.2],
  [317, -4],
  [326, -5],
  [344, -4.2],
  [358, -4.6],
  [381, -4],
  [398, -4.4],
  [403.6, -5.4],
  [411.5, -7.6],
  [420, -8.2],
  [427.5, -7.4],
  [435.4, -5],
  [443, -4.2],
] as const;
export class Crossing extends Country {
  protected readonly idol = ['hearth', -1.05, 1, 0.04] as const;
  protected readonly rock = 'raft';
  protected readonly power = '#ff6a1c';
  protected readonly frail = 'rot';
  private flood!: THREE.Mesh;
  private iron = mood('#ff5a1c');
  private coal = mood('#ff6a24');
  private bushes: { dead: THREE.Object3D; live: THREE.Object3D; x: number; size: number }[] = [];
  private bells: { cup: THREE.Object3D; k: Mood; jolt: number }[] = [];
  private spouts: { f: Flame; foam: Flame; x: number }[] = [];
  private curtain: Flame[] = [];
  private wall: Flame[] = [];
  private pools: Flame[] = [];
  private lumps: THREE.Object3D[] = [];
  private coals!: Falls;
  private breath!: { g: THREE.Group; k: N };
  /** how far each crust has hardened, 0..1 */ private hard: number[] = [];

  static async create(level: Level, lent: Lent) {
    return new Crossing(level, lent, await parts('bridge')).furnish();
  }
  private constructor(level: Level, lent: Lent, things: Parts) {
    super(level, lent, things, riverAir, waters(level));
  }
  protected people(): Company {
    const all = brood(this.things, this.paint);
    (all.serpent![0] as Worm).floor = lineAt(this.way, (this.level.field[0] + this.level.field[1]) * 0.5 * MM);
    return all;
  }
  protected rare() {
    return [
      ...this.coals.first,
      this.lumps[0],
      this.pools[0].mesh,
      this.wall[0].mesh,
      this.spouts[0].f.mesh,
      this.breath.g,
      ...(this.bushes[0] ? [this.bushes[0].live] : []),
    ];
  }
  private flame(into: THREE.Object3D, w: number, h: number, seed: number, column = false, wild = 1) {
    const f = tongue(this.lent.t, w, h, seed, { column, wild });
    f.mesh.visible = false;
    into.add(f.mesh);
    return f;
  }
  protected dress() {
    this.flood = river(this.lent.t, this.clime);
    this.group.add(this.flood);
    const { level } = this,
      own = [...level.babas.map((b) => b.x * MM), ...level.gates.map((g) => g.x * MM)].map((x) => [x - 1.3, x + 1.3] as const);
    for (const c of level.choirs) own.push([c.x[0] * MM - 1.6, c.x.at(-1)! * MM + 1.6]);
    this.group.add(span(this.things, this.paint(this.iron), stretches(this.way, waters(level).decks!), own));
    this.scenery();
    this.peal();
    this.fires();
  }
  private scenery() {
    const { line } = this.land,
      rnd = dice(57),
      mat = this.paint(this.coal);
    const put = (name: string, x: number, z: number, size: number, sink = 0.1, room = 1) => {
      const p = spot(line, x, z, room);
      if (!p) return null;
      const far: Detail = z < -13 ? 2 : z < -6 ? 1 : 0,
        o = this.put(name, mat, p.x, p.y - sink, p.z, rnd() * 6.3, size, far);
      return o;
    };
    const still = (o: THREE.Object3D | null) => {
      if (!o) return;
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    };
    const bush = (x: number, z: number, size: number) => {
      const dead = put('kalyna', x, z, size),
        live = dead && put('bloom', x, z, size);
      if (!dead || !live) return;
      live.rotation.y = dead.rotation.y;
      live.visible = false;
      this.bushes.push({ dead, live, x: live.position.x, size });
    };
    const end = line.at(-1)![0] - 3;
    for (let x = line[0][0] + 2; x < end;) {
      const land = x < SHORE,
        r = rnd(),
        z = land ? -2.8 - rnd() ** 1.3 * 17 : -2.3 - rnd() * 1.2;
      if (r < 0.36) bush(x, Math.max(z, -8), 0.85 + rnd() * 0.5);
      else if (r < 0.68) still(put('basalt', x, land ? Math.min(z, -3.6) : z, (land ? 0.8 : 0.5) + rnd() * 0.6, 0.25));
      else if (land) still(put('stake', x, z, 0.8 + rnd() * 0.6));
      else still(put('bomb', x, z, 0.6 + rnd() * 0.5, 0));
      x += (land ? 1.9 : 2.6) + rnd() * 2.4;
    }
    // coals that have rolled down to the way, and low rock in front of it
    for (let x = line[0][0] + 4; x < end; x += 2.4 + rnd() * 3) {
      const front = rnd() < 0.3;
      still(put('bomb', x, front ? 1.7 + rnd() : -1.5 - rnd() * 1.4, 0.25 + rnd() * 0.45, 0.02, 0.6));
    }
    // beside the bridge viburnum stands on columns of its own, as high as the planks
    for (const [x, z] of BESIDE) {
      const y = lineAt(this.way, x) - 0.35,
        rock = this.put('raft', mat, x, y, z, x, 0.95);
      rock.scale.y = (y - LEVEL + 0.5) / 3.2;
      still(rock);
      const dead = this.put('kalyna', mat, x, y - 0.05, z, x * 2, 1.15),
        live = this.put('bloom', mat, x, y - 0.05, z, x * 2, 1.15);
      live.visible = false;
      this.bushes.push({ dead, live, x, size: 1.15 });
    }
    for (const b of this.level.babas) {
      const x = b.x * MM;
      if (lineAt(line, x) > -5) bush(x - 1.7, -2.5, 1.05);
    }
  }
  /** Three bells of one bridge: a deep one, a middle one and one that is always in a hurry. */
  private peal() {
    for (const c of this.level.choirs)
      c.x.forEach((v, i) => {
        const k = mood(['#8fd0ff', '#ffc45a', '#c79aff'][i % 3]),
          mat = this.paint(k),
          x = v * MM,
          y = lineAt(this.way, x),
          size = [1.12, 0.98, 0.84][i % 3],
          turn = -0.95;
        this.put('bell', mat, x, y - 0.05, -1.35, turn, size);
        const cup = this.put('cup', mat, x, y - 0.05 + (1.75 - 0.16) * 1.35 * size, -1.35, turn, size);
        this.bells.push({ cup, k, jolt: 0 });
      });
  }
  private fires() {
    const { level, group } = this,
      quiet = mood('#ff6a24'),
      mat = this.paint(quiet);
    (level.vents ?? []).forEach((v, i) => {
      const x = (v.x + v.w / 2) * MM,
        low = Math.max(LEVEL, lineAt(this.way, x)),
        f = this.flame(group, v.w * MM * 2.1, v.y * MM - low + 1.2, i + 1, true, 1.7),
        foam = this.flame(group, v.w * MM * 1.9, 1.7, i + 20);
      f.mesh.position.set(x, low - 0.25, 0.05);
      foam.mesh.position.set(x, low - 0.15, 0.35);
      this.spouts.push({ f, foam, x });
      if (low > LEVEL)
        for (let k = 0; k < 6; k++) {
          const a = k * 1.05,
            o = this.put('bomb', mat, x + Math.cos(a) * v.w * MM * 0.62, low + 0.04, Math.sin(a) * 0.75 - 0.1, a, 0.42 + 0.12 * (k % 2));
          o.scale.y *= 0.6;
        }
    });
    // the fire that runs: tall in front, broad behind, and it never stands in one line
    for (let i = 0; i < 9; i++) this.wall.push(this.flame(group, 3.4 + (i % 3) * 0.5, 4.6 + ((i * 7) % 5) * 0.75, i + 40, false, 1.35));
    for (let i = 0; i < 14; i++) this.pools.push(this.flame(group, 1.7, 1.75, i + 60, false, 1.2));
    for (let i = 0; i < 6; i++) {
      const o = this.put('bomb', mat, 0, 0, 0, 0, 0.62);
      o.visible = false;
      this.lumps.push(o);
    }
    this.coals = new Falls(
      9,
      () => {
        const g = new THREE.Group(),
          o = new THREE.Mesh(this.things.get('bomb')!, mat),
          light = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), halo('#ff7a2c', 0.6));
        light.position.z = -0.3;
        o.castShadow = true;
        g.add(o, light);
        group.add(g);
        return g;
      },
      group,
      '#1a0604',
    );
    const k: N = uniform(1),
      g = new THREE.Group(),
      sheet = new THREE.PlaneGeometry(1, 1, 24, 1).translate(0.5, 0, 0),
      m = gush(this.lent.t, k);
    // one sheet looks at us, the other lies: together they have a body
    for (const [turn, tall] of [
      [0, 2.5],
      [-1.15, 2.1],
    ]) {
      const o = new THREE.Mesh(sheet, m);
      o.rotation.x = turn;
      o.scale.y = tall;
      o.renderOrder = 5;
      g.add(o);
    }
    g.visible = false;
    group.add(g);
    this.breath = { g, k };
  }
  /** Two carved towers with a sun between them; until the bells have been answered, fire hangs in the gate. */
  protected bar(_g: Gate, o: THREE.Group, m: Mood) {
    const t = new THREE.Mesh(this.things.get('tower')!, this.paint(this.iron));
    // half turned, so that one sees a gate and not the back of a post
    t.rotation.y = 0.72;
    t.position.x = 0.4;
    t.castShadow = t.receiveShadow = true;
    o.add(t);
    m.glow.value = 1;
    for (let i = 0; i < 4; i++) {
      const f = this.flame(o, 2.3, 6.4 - (i % 2), i + 80, false, 1.1);
      f.mesh.position.set((i % 2 ? 0.35 : -0.35) + i * 0.08, -0.1, 1.2 - i * 0.8);
      this.curtain.push(f);
    }
  }
  protected fence(q: Quest, time: number, dt: number) {
    this.gates.forEach((g) => {
      const shut = !q.done.has(g.sign);
      for (const [i, f] of this.curtain.entries()) {
        f.k.value = near(f.k.value, shut ? 0.88 + 0.1 * Math.sin(time * 3.1 + i * 2) : 0, shut ? 6 : 1.6, dt);
        f.mesh.visible = f.k.value > 0.03;
      }
    });
  }
  protected branch(p: Plank, x: number, y: number, w: number) {
    const m = mood('#ff6a24'),
      mat = this.paint(m);
    this.hard[this.planks.length] = 0;
    if (p.shape === 'crust') {
      const o = this.put('crust', mat, x, y, 0);
      o.scale.set(w / 2.9, 0.9, 0.95);
      return { o, m };
    }
    if (p.shape === 'ember') {
      const o = this.put('iron', mat, x, y, 0);
      o.scale.set(w / 3.1, 1, 1);
      return { o, m };
    }
    // a pan of the giants on two chains that go up into the smoke
    const o = new THREE.Group(),
      pan = new THREE.Mesh(this.things.get('pan')!, mat),
      link = this.things.get('links')!,
      chains = [-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i) => link.clone().translate(s * 1.1, 0.06 + i * 1.96, 0))),
      chain = new THREE.Mesh(mergeGeometries(chains)!, mat);
    for (const c of [pan, chain]) c.castShadow = c.receiveShadow = true;
    o.add(pan, chain);
    o.scale.setScalar(w / 2.6);
    o.position.set(x, y, 0);
    this.group.add(o);
    return { o, m };
  }
  ring(n: number, hard: boolean) {
    const b = this.bells[n];
    if (b) b.jolt = Math.max(b.jolt, hard ? 1 : 0.6);
  }
  /** The nearer the fire that runs, the hotter the air. */
  heat(q: Quest) {
    const boss = q.foes.find((e) => e.kind === 'serpent');
    if (boss?.state === 'blaze') return 0.9;
    return q.chase ? 0.75 * clamp(1 - (q.w.f[0].x - q.chase.x) * MM * 0.08) : 0;
  }
  /** Where the breath comes from and how long it is, metres; for whoever wants to throw sparks. */
  protected live(q: Quest, time: number, dt: number, x: number) {
    const { level } = this,
      ended = this.clime.at(x).last;
    this.flood.position.x = x;
    this.iron.glow.value = near(this.iron.glow.value, 0.8 + 0.25 * Math.sin(time * 1.3) - (q.echo ? 0.45 : 0) - 0.75 * ended, 3, dt);
    this.coal.glow.value = 0.9 * (1 - ended);
    this.walkways(q, time, dt);
    // the river spits
    (level.vents ?? []).forEach((v, i) => {
      const { f, foam, x: at } = this.spouts[i],
        close = Math.abs(at - x) < 24 && !ended,
        s = close ? vent(q, v) : 0;
      f.k.value = near(f.k.value, s === 2 ? 1 : 0, s === 2 ? 15 : 6, dt);
      foam.k.value = near(foam.k.value, s === 2 ? 1 : s ? 0.25 + 0.6 * s : q.echo ? 0 : 0.14, 9, dt);
      f.mesh.visible = close && f.k.value > 0.03;
      foam.mesh.visible = close && foam.k.value > 0.03;
    });
    for (const b of this.bells) {
      b.jolt = Math.max(0, b.jolt - dt * 0.55);
      b.cup.rotation.x = 0.42 * b.jolt * Math.sin(time * 6.2);
      b.k.glow.value = near(b.k.glow.value, 0.35 + b.jolt * 2.6, 9, dt);
    }
    for (const b of this.bushes) {
      const k = this.clime.at(b.x).last;
      b.live.visible = k > 0.02;
      b.dead.visible = k < 0.6;
      b.live.scale.setScalar(b.size * (0.35 + 0.65 * ease(k)));
    }
    this.run(q, time, dt);
    const flames = q.hazards.filter((h) => h.kind === 'flame');
    this.pools.forEach((f, i) => {
      const h = flames[i];
      f.mesh.visible = !!h;
      if (!h) return;
      f.k.value = clamp(h.t / 8) * clamp((h.life - h.t) / 16);
      f.mesh.position.set(h.x * MM, h.y * MM - 0.06, 0.1);
    });
    const spit = q.hazards.filter((h) => h.kind === 'pitch');
    this.lumps.forEach((o, i) => {
      const h = spit[i];
      o.visible = !!h;
      if (!h) return;
      o.position.set(h.x * MM, h.y * MM, 0);
      o.rotation.set(h.t * 0.16, h.t * 0.11, h.t * 0.07);
    });
    this.coals.show(q.hazards, (v) => lineAt(this.way, v), 0, 1);
    this.exhale(q);
  }
  private walkways(q: Quest, time: number, dt: number) {
    const { level } = this;
    level.planks.forEach((p, i) => {
      const { o, m } = this.planks[i],
        s = q.planks[i];
      if (p.shape === 'crust') {
        // fire that has been told to be quiet turns to stone, and does not like it
        const k = (this.hard[i] = near(this.hard[i], firm(q, p, s) ? 1 : 0, firm(q, p, s) ? 9 : 5, dt)),
          late = q.echo > 0 && q.echo < 100 ? 0.5 + 0.5 * Math.sin(q.echo * 0.35) : 0;
        o.visible = k > 0.03;
        m!.gone.value = 1 - k;
        m!.glow.value = 0.45 + (1 - k) * 2.4 + late * 2;
        o.position.y = p.y * MM - (1 - ease(k)) * 1.1 + 0.02 * Math.sin(time * 1.9 + i);
        o.rotation.z = 0.02 * Math.sin(time * 1.4 + i * 2);
      } else if (p.shape === 'ember') {
        const hot = clamp(s.t / WHITE);
        m!.glow.value = 0.12 + (s.t >= HOT ? 3.4 + 0.8 * Math.sin(time * 22) : 2.4 * hot);
        o.position.x = (p.x + p.w / 2) * MM + (s.t > HOT ? 0.012 * Math.sin(time * 60) : 0);
      } else if (p.shape === 'swing') {
        o.position.set((p.x + p.w / 2 + s.dx) * MM, (p.y + s.dy) * MM, 0);
        o.rotation.z = (-s.dx * MM * 0.035) as number;
        m!.glow.value = 0.8 + 0.2 * Math.sin(time * 2 + i);
      }
    });
  }
  /** The fire that runs after him over the bridge. */
  private run(q: Quest, time: number, dt: number) {
    const c = q.chase;
    this.wall.forEach((f, i) => {
      f.k.value = near(f.k.value, c ? 0.86 + 0.14 * Math.sin(time * 4.3 + i * 1.9) : 0, c ? 5 : 2, dt);
      f.mesh.visible = f.k.value > 0.03;
      if (!c || !f.mesh.visible) return;
      const back = i * 1.15 + 0.35 * Math.sin(time * 3.4 + i * 2.3),
        x = c.x * MM - 0.9 - back,
        y = lineAt(this.way, x);
      f.mesh.position.set(x, Math.max(y, LEVEL) - 0.25, [0.7, -0.6, 1.3, -1.2, 0.2][i % 5]);
    });
  }
  /** The breath of the one under the bridge. */
  private exhale(q: Quest) {
    const e = q.foes.find((o) => o.kind === 'serpent'),
      { g, k } = this.breath,
      on = e?.state === 'blaze';
    g.visible = on;
    if (!on || !e) return;
    const { mouth } = this.folk.serpent![0] as Worm,
      long = Math.min(38, reach(e) * MM + 1.4);
    k.value = clamp(e.t / 5) * clamp((BLAZE - e.t) / 14);
    g.position.set(mouth.x - e.face * 0.25, e.y * MM + 0.62, 0.05);
    g.rotation.y = e.face > 0 ? 0 : Math.PI;
    g.scale.set(long, 1, 1);
  }
}
