import { Speech } from '../face/speech';
import * as THREE from 'three/webgpu';
import {
  attribute,
  cameraPosition,
  float,
  mix,
  mx_noise_float,
  normalWorld,
  positionWorld,
  sin,
  smoothstep,
  uniform,
  vec3,
} from 'three/tsl';
import type { Foe, Quest } from '../../quest';
import { CRUMBLE, MEND, firm } from '../../quest/land';
import type { Gate, Level, Plank } from '../../quest/types';
import { lighter, slim, type Detail, type Slim } from '../light';
import { MM } from '../units';
import type { Climate } from './climate';
import { Grass, type Breath } from './grass';
import { near, type Company, type Puppet } from './puppets';
import { mood, stuff, type Mood, type Parts } from './stuff';
import { Terrain, dry, lineAt, type Line, type Waters } from './terrain';
import { halo, release } from './works';

/** The country of a chapter: its ground, whatever stands on it and whoever lives there. It only reads the quest. */

type N = any;
export interface Lent extends Breath {
  rock: THREE.Texture;
}

export abstract class Country {
  readonly group = new THREE.Group();
  protected land: Terrain;
  /** the line he walks on, bridges and all */ protected readonly way: Line;
  /** which of its ends the story has had; '' = none yet, or there is only one */ end = '';
  protected grass: Grass;
  /** what the one who rules here is saying, and which of his heads says which part of it */
  readonly speech = new Speech();
  turns: readonly { at: number; head: number }[] = [];
  protected folk: Company = {};
  private babas: Mood[] = [];
  protected gates: { m: Mood; o: THREE.Group; sign: string }[] = [];
  protected planks: { o: THREE.Object3D; m?: Mood }[] = [];
  protected echo: N = uniform(0);
  private grains!: THREE.InstancedMesh;
  private quills: { o: THREE.Object3D; hidden: boolean }[] = [];
  /** where hoarfrost lies on things */ protected frost: N;
  /** the figure one comes back to: its name, turn, size, how deep it stands */
  protected abstract readonly idol: readonly [name: string, turn: number, size: number, sink: number];

  constructor(
    protected readonly level: Level,
    protected readonly lent: Lent,
    protected readonly things: Parts,
    readonly clime: Climate,
    waters: Waters = {},
  ) {
    const line = level.land.map(([x, y]) => [x * MM, y * MM] as const);
    this.frost = clime.plan.soil.cold ? clime.mask((positionWorld as N).x.add(clime.origin)).first : float(0);
    this.way = line;
    this.land = new Terrain(dry(line, waters.decks), lent.t, lent.rock, clime, undefined, waters);
    this.grass = new Grass(lent, this.land.relief, clime);
    this.group.add(this.land.group, this.grass.group);
  }
  /** Everything is put into its place; once, right after the birth of the country. */
  furnish() {
    this.folk = this.people();
    for (const list of Object.values(this.folk)) for (const p of list) this.group.add(p.group);
    this.stones();
    this.bridges();
    this.treasure();
    this.dress();
    this.thin = slim(this.group);
    return this;
  }
  private thin?: Slim;
  /** Who lives here. */
  protected abstract people(): Company;
  /** Whatever only this country has. */
  protected abstract dress(): void;
  /** What stands across the way until a sign is given. */
  protected abstract bar(g: Gate, o: THREE.Group, m: Mood): void;
  protected abstract live(q: Quest, time: number, dt: number, x: number): void;
  /** Shown once before the first step, so that its programs are ready. */
  protected rare(): THREE.Object3D[] {
    return [];
  }
  /** How strongly the sun burns at this moment, 0..1. */
  heat(_q: Quest) {
    return 0;
  }
  /** How dark it is, from below zero (somebody has lit it) to 1. */
  gloom(_q: Quest) {
    return 0;
  }
  /** Seconds since the lord of the last field has found peace, or -1. */
  freed = -1;
  /** Somebody far away has answered. */
  reply() {}
  /** Where the lord of the last field opens his mouth, metres of the picture. */
  get maw(): THREE.Vector3 | null {
    return null;
  }
  /** Something that answers to blows has been touched. */
  ring(_n: number, _hard: boolean) {}
  /** Sparks fly from a hearth that has gone out. */
  kindle(_n: number) {}
  /** Something has thrown him up. */
  spring(_x: number) {}
  protected readonly paint = (k: Mood) => stuff(this.lent.t, k, this.frost);
  protected put(name: string, mat: THREE.Material, x: number, y: number, z: number, turn = 0, size = 1, d: Detail = 0) {
    const g = this.things.get(name)!,
      o = new THREE.Mesh(lighter(g, d), mat);
    o.position.set(x, y, z);
    o.rotation.y = turn;
    o.scale.setScalar(size);
    o.castShadow = z > -9 && z < 3;
    o.receiveShadow = true;
    this.group.add(o);
    return o;
  }
  /** Those one comes back to, those that sing, and what they open. */
  private stones() {
    const { level } = this;
    const own = (tint: string) => {
      const k = mood(tint);
      k.glow.value = 0;
      return { k, mat: stuff(this.lent.t, k, this.frost) };
    };
    const [name, turn, size, sink] = this.idol;
    for (const b of level.babas) {
      const { k, mat } = own('#ffb347');
      this.put(name, mat, b.x * MM, b.y * MM - sink, -1.35, turn, size);
      this.babas.push(k);
    }
    for (const g of level.gates) {
      const m = mood('#ff5a6a'),
        o = new THREE.Group();
      this.bar(g, o, m);
      o.position.set(g.x * MM, lineAt(this.way, g.x * MM), 0);
      this.group.add(o);
      this.gates.push({ m, o, sign: g.sign });
    }
  }
  /** Moonlight that remembers it was a stone once. */
  private moonstone() {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide }),
      n: N = normalWorld,
      w: N = positionWorld,
      eye: N = (cameraPosition as N).sub(w).normalize(),
      rim: N = n.dot(eye).abs().oneMinus(),
      vein: N = smoothstep(0.1, 0, mx_noise_float(w.mul(2.4).add(vec3(0, (this.lent.t as N).mul(0.2), 0))).abs());
    m.colorNode = mix(
      vec3(0.16, 0.34, 0.86),
      vec3(0.8, 0.93, 1.25),
      rim
        .pow(1.6)
        .add(vein.mul(0.5))
        .add(smoothstep(0.6, 0.95, n.y).mul(0.5))
        .clamp(0, 1),
    );
    m.opacityNode = rim
      .pow(1.3)
      .mul(0.6)
      .add(vein.mul(0.35))
      .add(smoothstep(0.6, 0.95, n.y).mul(0.4))
      .add(0.16)
      .mul(this.echo)
      .clamp(0, 1);
    return m;
  }
  private bridges() {
    const quiet = mood(this.power),
      plain = stuff(this.lent.t, quiet, this.frost),
      moon = this.moonstone();
    for (const p of this.level.planks) {
      const x = (p.x + p.w / 2) * MM,
        y = p.y * MM,
        w = p.w * MM;
      if (p.shape === 'moon') {
        const o = this.put('slab', moon, x, y, 0, 0);
        o.scale.set(w / 3.2, 0.62, 0.8);
        o.castShadow = o.receiveShadow = false;
        o.renderOrder = 2;
        this.planks.push({ o });
      } else if (p.shape === 'crumb' || p.shape === 'lift') {
        const m = mood(this.power),
          raft = p.shape === 'lift' && !this.things.has('lift'),
          o = this.put(raft ? this.rock : p.shape === 'crumb' ? this.frail : p.shape, stuff(this.lent.t, m, this.frost), x, y, 0);
        o.scale.setScalar(raft ? w / 2.8 : p.shape === 'lift' ? 1 : w / 2);
        this.planks.push({ o, m });
      } else if (p.shape !== 'stone' && p.shape !== 'rick') this.planks.push(this.branch(p, x, y, w));
      else {
        const o = this.put(p.shape === 'rick' ? 'shelter' : this.rock, plain, x, y, 0);
        if (p.shape === 'stone') o.scale.setScalar(w / (this.rock === 'raft' ? 2.8 : 3.2));
        this.planks.push({ o });
      }
    }
  }
  /** colour of whatever lifts one up */ protected readonly power: string = '#6affe4';
  /** what falls apart under the feet */ protected readonly frail: string = 'crumb';
  /** what a solid slab is made of here */ protected readonly rock: string = 'slab';
  /** What only this country offers to stand on. */
  protected branch(p: Plank, x: number, y: number, _w: number): { o: THREE.Object3D; m?: Mood } {
    return { o: this.put(p.shape, this.paint(mood()), x, y, 0) };
  }
  private treasure() {
    const { grains, feathers } = this.level,
      m = new THREE.MeshStandardNodeMaterial({ roughness: 0.4 }),
      t: N = this.lent.t,
      tint: N = attribute('color', 'vec3');
    m.colorNode = tint;
    m.emissiveNode = tint.mul(
      sin(t.mul(3).sub((positionWorld as N).x.mul(0.6)))
        .mul(0.3)
        .add(0.75),
    );
    this.grains = new THREE.InstancedMesh(lighter(this.things.get('grain')!, 1), m, grains.length);
    this.grains.frustumCulled = false;
    this.grains.castShadow = true;
    this.group.add(this.grains);
    const quiet = mood('#ffd98a'),
      gold = stuff(t, quiet);
    quiet.glow.value = 1.4;
    feathers.forEach((f) => {
      const o = new THREE.Group(),
        q = new THREE.Mesh(this.things.get('feather')!, gold),
        h = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), halo('#ffc45a', 0.75));
      q.scale.setScalar(2);
      h.position.z = -0.1;
      o.add(q, h);
      o.position.set(f.x * MM, f.y * MM, 0);
      this.group.add(o);
      this.quills.push({ o, hidden: !!f.hidden });
    });
  }
  lush(k: number) {
    this.grass.lush(k);
    this.thin?.set(k);
  }
  /** Somebody has been struck. */
  struck(id: number) {
    for (const list of Object.values(this.folk)) for (const p of list) if (p.id === id) p.struck();
  }
  private crowd(q: Quest, time: number, dt: number, x: number) {
    const { level } = this,
      free: Partial<Record<string, Puppet[]>> = {},
      seen = q.foes.filter(
        (e) => Math.abs(e.x * MM - x) < 24 && !(e.kind === level.boss && e.state === 'sleep' && !q.locked && Math.abs(e.x * MM - x) > 20),
      );
    for (const [kind, list] of Object.entries(this.folk)) {
      for (const p of list) if (!seen.some((e) => e.kind === kind && e.id === p.id)) p.hide();
      free[kind] = list.filter((p) => p.id < 0);
    }
    for (const e of seen) {
      const p = this.folk[e.kind]!.find((o) => o.id === e.id) ?? free[e.kind]!.pop();
      if (!p) continue;
      if (e.kind === level.boss) {
        Object.assign(p.lips, this.speech.lips);
        p.tongue = this.turns.filter((t) => t.at <= this.speech.at + 0.05).at(-1)?.head ?? -1;
      }
      p.show(e as Foe, time, dt);
    }
  }
  /** What barred the way falls into dust. */
  protected fence(q: Quest, time: number, dt: number) {
    for (const g of this.gates) {
      const open = q.done.has(g.sign);
      g.m.gone.value = open ? Math.min(1, g.m.gone.value + dt * 0.6) : 0;
      g.m.glow.value = 0.5 + 0.3 * Math.sin(time * 1.7);
      g.o.visible = g.m.gone.value < 1;
    }
  }
  private o = new THREE.Object3D();
  update(q: Quest, time: number, dt: number, x: number, wide: number) {
    const { level } = this;
    this.group.position.y = -q.floor * MM;
    this.grass.follow(x, wide);
    this.echo.value = near(this.echo.value, q.echo > 0 ? (q.echo < 90 ? 0.45 + 0.4 * Math.abs(Math.sin(q.echo * 0.16)) : 1) : 0, 7, dt);
    this.crowd(q, time, dt, x);
    this.babas.forEach((k, i) => {
      k.glow.value = near(k.glow.value, i <= q.baba ? 1 + 0.2 * Math.sin(time * 2 + i) : 0.04, 3, dt);
      k.flash.value = Math.max(0, k.flash.value - dt * 1.5);
    });
    this.fence(q, time, dt);
    level.planks.forEach((p, i) => {
      const { o, m } = this.planks[i],
        s = q.planks[i];
      if (p.shape === 'lift') {
        o.position.x = (p.x + p.w / 2 + s.dx) * MM;
        o.position.y = (p.y + s.dy) * MM;
        m!.glow.value = near(m!.glow.value, !p.sign || q.done.has(p.sign) ? 1.3 + 0.3 * Math.sin(time * 4 + i) : 0.05, 4, dt);
      } else if (p.shape === 'crumb') {
        const t = s.on ? s.t : 0,
          shiver = t && t < CRUMBLE ? 0.02 + 0.03 * (t / CRUMBLE) : 0,
          gone = t >= CRUMBLE,
          back = Math.max(0, (t - CRUMBLE - MEND + 40) / 40);
        o.position.x = (p.x + p.w / 2) * MM + shiver * Math.sin(t * 2.3);
        o.position.y = p.y * MM - (gone && !back ? ((t - CRUMBLE) / 60) ** 2 * 9 : 0) - shiver;
        o.rotation.z = gone && !back ? (t - CRUMBLE) * 0.012 : shiver * Math.sin(t * 1.7);
        m!.gone.value = gone ? 1 - back : 0;
        o.visible = !gone || t < CRUMBLE + 60 || back > 0;
      } else if (p.shape === 'moon') o.visible = firm(q, p, s) || this.echo.value > 0.02;
      else if (p.shape === 'stone') o.position.y = p.y * MM + 0.0;
    });
    // only those on the screen are sent to be drawn
    let n = 0;
    level.grains.forEach((g, i) => {
      if (q.grains.has(i) || Math.abs(g.x * MM - x) > 22) return;
      this.o.position.set(g.x * MM, g.y * MM + 0.07 * Math.sin(time * 2.4 + i * 0.9), 0);
      this.o.rotation.set(0, time * 1.8 + i * 0.6, 0.22);
      this.o.scale.setScalar(1.9);
      this.o.updateMatrix();
      this.grains.setMatrixAt(n++, this.o.matrix);
    });
    this.grains.count = n;
    this.grains.instanceMatrix.needsUpdate = true;
    this.quills.forEach(({ o, hidden }, i) => {
      o.visible = !q.feathers.has(i) && (!hidden || this.echo.value > 0.05);
      o.scale.setScalar(hidden ? this.echo.value : 1);
      o.children[0].rotation.set(0, Math.sin(time * 1.1 + i) * 0.7, 0.35 + 0.14 * Math.sin(time * 1.7));
      o.position.y = level.feathers[i].y * MM + 0.1 * Math.sin(time * 1.5 + i);
    });
    this.live(q, time, dt, x);
  }
  /** One of everything in front of the camera, so that all programs are made before the first step. */
  rouse(on: boolean) {
    for (const list of Object.values(this.folk)) list[0].group.visible = on;
    for (const o of this.rare()) o.visible = on;
    this.echo.value = on ? 1 : 0;
  }
  dispose() {
    this.group.removeFromParent();
    release(this.group);
    this.thin?.free();
  }
}
