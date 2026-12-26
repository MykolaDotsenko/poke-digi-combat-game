import * as THREE from 'three/webgpu';
import {
  attribute,
  cameraPosition,
  float,
  instanceIndex,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalWorld,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  uniform,
  uv,
  vec3,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Foe, Quest } from '../../quest';
import { CRUMBLE, MEND, firm } from '../../quest/land';
import type { Level } from '../../quest/types';
import { dice } from '../lands/kit';
import { lighter, type Detail } from '../light';
import { MM } from '../units';
import { origin, weather, weatherAt } from './climate';
import { Grass, type Breath } from './grass';
import { Lady } from './lady';
import { company, near, type Company, type Puppet } from './puppets';
import { gown, mood, parts, stuff, type Mood, type Parts } from './stuff';
import { Terrain, lineAt, spot } from './terrain';
import { cord, halo, pylon, release, spark } from './works';

/** The country of a chapter: its ground, whatever stands on it and whoever lives there. It only reads the quest. */

type N = any;
export interface Lent extends Breath {
  rock: THREE.Texture;
}

export class Country {
  readonly group = new THREE.Group();
  private land: Terrain;
  private grass: Grass;
  private folk: Company = {};
  private ladies: Lady[] = [];
  private babas: Mood[] = [];
  private singers: Mood[][] = [];
  private gates: { m: Mood; o: THREE.Object3D; sign: string }[] = [];
  private planks: { o: THREE.Object3D; m?: Mood }[] = [];
  private arcs: { value: number }[] = [];
  private echo: N = uniform(0);
  private burn: N = uniform(0);
  private grains!: THREE.InstancedMesh;
  private quills: { o: THREE.Object3D; hidden: boolean }[] = [];
  private sheaves: Mood[] = [];
  private whirls: THREE.Mesh[] = [];
  private ridges: THREE.Mesh[] = [];
  private frost: N;

  static async create(level: Level, lent: Lent) {
    const [things, hers] = await Promise.all([parts('steppe'), parts('lady')]);
    return new Country(level, lent, things, hers);
  }
  private constructor(
    private level: Level,
    private lent: Lent,
    private things: Parts,
    hers: Parts,
  ) {
    const line = level.land.map(([x, y]) => [x * MM, y * MM] as const);
    this.frost = weather((positionWorld as N).x.add(origin)).frost;
    this.land = new Terrain(line, lent.t, lent.rock);
    this.grass = new Grass(lent, this.land.relief);
    this.group.add(this.land.group, this.grass.group);
    const paint = (k: Mood) => stuff(lent.t, k, this.frost);
    this.folk = company(things, paint);
    this.ladies = Array.from(
      { length: 3 },
      () =>
        new Lady(
          hers,
          (k) => stuff(lent.t, k, float(0) as N),
          (k) => stuff(lent.t, k, float(0) as N, gown),
        ),
    );
    this.folk.lady = this.ladies;
    for (const list of Object.values(this.folk)) for (const p of list) this.group.add(p.group);
    this.scenery();
    this.stones();
    this.bridges();
    this.wires();
    this.treasure();
    this.field();
  }
  private put(name: string, mat: THREE.Material, x: number, y: number, z: number, turn = 0, size = 1, d: Detail = 0) {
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
  /** Trees, barrows, ricks and dead masts beside the way. */
  private scenery() {
    const { line } = this.land,
      rnd = dice(77),
      quiet = mood('#ffc070'),
      mat = stuff(this.lent.t, quiet, this.frost);
    quiet.glow.value = 0.35;
    const on = (name: string, x: number, z: number, turn: number, size: number, sink = 0.08, room = 1.2) => {
      const p = spot(line, x, z, room);
      return p && this.put(name, mat, p.x, p.y - sink, p.z, turn, size, z < -12 ? 2 : 1);
    };
    for (let x = -9; x < 397; x += 2.6 + rnd() * 3.6) {
      const zone = x < 104 ? 0 : x < 262 ? 1 : 2,
        r = rnd(),
        z = -4.2 - rnd() ** 1.5 * 19;
      if (r < [0.52, 0.22, 0.16][zone]) {
        on('birch', x, z, rnd() * 6.3, 0.8 + rnd() * 0.6);
        if (rnd() < 0.5) on('birch', x + 0.9 + rnd(), z - 0.8 - rnd() * 1.4, rnd() * 6.3, 0.7 + rnd() * 0.5);
      } else if (zone === 2 && r < 0.62) on('rick', x, Math.min(z, -5.4), rnd() * 6.3, 0.9 + rnd() * 0.35, 0.05, 1.8);
      else if (r > 0.9) on('singer', x, z, -1.4 - rnd() * 0.6, 0.75 + rnd() * 0.5, 0.15);
      else if (r > 0.84) on('baba', x, z, -1.1 - rnd(), 0.9 + rnd() * 0.3, 0.2);
      else if (zone === 1 && r > 0.72) on('roller', x, z, rnd() * 6, 0.8 + rnd() * 0.7, -0.35);
    }
    // the lines
    const mast = pylon(),
      tops: (THREE.Vector3 | null)[] = [];
    for (let x = 84; x < 268; x += 17) {
      const p = spot(line, x, -11.5, 1.6);
      if (p) {
        const o = new THREE.Mesh(mast, mat),
          lean = (rnd() - 0.5) * (rnd() < 0.3 ? 0.5 : 0.08);
        o.position.copy(p);
        o.rotation.set((rnd() - 0.5) * 0.08, 0, lean);
        o.receiveShadow = true;
        this.group.add(o);
        o.updateMatrixWorld();
        tops.push(o.localToWorld(new THREE.Vector3(0, 6.8, 2.3)));
      } else tops.push(null);
    }
    const cords: THREE.BufferGeometry[] = [];
    tops.forEach((a, i) => {
      const b = tops[i + 1];
      if (!a) return;
      if (b && rnd() < 0.72)
        for (const [dy, dz] of [
          [0, 0],
          [0, -4.6],
          [1.75, -0.6],
        ])
          cords.push(cord(a.clone().add(new THREE.Vector3(0, dy, dz)), b.clone().add(new THREE.Vector3(0, dy, dz)), 1.1 + rnd() * 0.7));
      // a torn one hangs down to the ground
      else cords.push(cord(a, a.clone().add(new THREE.Vector3(2.6 + rnd() * 2, -6.4, 0.8)), -0.8));
    });
    this.group.add(new THREE.Mesh(mergeGeometries(cords)!, mat));
  }
  /** Those one comes back to, those that sing, and what they open. */
  private stones() {
    const { level } = this;
    const own = (tint: string) => {
      const k = mood(tint);
      k.glow.value = 0;
      return { k, mat: stuff(this.lent.t, k, this.frost) };
    };
    for (const b of level.babas) {
      const { k, mat } = own('#ffb347');
      this.put('baba', mat, b.x * MM, b.y * MM - 0.06, -1.35, -0.95, 1.12);
      this.babas.push(k);
    }
    for (const c of level.choirs)
      this.singers.push(
        c.x.map((x, i) => {
          const { k, mat } = own(['#8fd0ff', '#ffc45a', '#c79aff'][i % 3]);
          this.put('singer', mat, x * MM, c.y * MM - 0.1, -1.25, -1.15, 1 + i * 0.09);
          return k;
        }),
      );
    for (const g of level.gates) {
      const { k, mat } = own('#ff5a6a'),
        o = new THREE.Group(),
        rnd = dice(5),
        y = lineAt(this.land.line, g.x * MM);
      for (let i = 0; i * 1.25 < g.h * MM; i++)
        for (const z of [-1.5, -0.3, 0.9]) {
          const m = new THREE.Mesh(this.things.get('thorn')!, mat);
          m.position.set((rnd() - 0.5) * 0.5, i * 1.25 + rnd() * 0.3, z + (rnd() - 0.5) * 0.3);
          m.rotation.y = rnd() * 6.3;
          m.scale.setScalar(1.05 + rnd() * 0.25);
          m.castShadow = m.receiveShadow = true;
          o.add(m);
        }
      o.position.set(g.x * MM, y, 0);
      this.group.add(o);
      this.gates.push({ m: k, o, sign: g.sign });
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
    const quiet = mood(),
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
        const m = mood('#6affe4'),
          o = this.put(p.shape, stuff(this.lent.t, m, this.frost), x, y, 0);
        o.scale.setScalar(p.shape === 'lift' ? 1 : w / 2);
        this.planks.push({ o, m });
      } else {
        const o = this.put(p.shape === 'rick' ? 'shelter' : 'slab', plain, x, y, 0);
        if (p.shape === 'stone') o.scale.setScalar(w / 3.2);
        this.planks.push({ o });
      }
    }
  }
  /** Cables across the way: the light that runs over them is the only warning. */
  private wires() {
    const quiet = mood('#8affe8'),
      mat = stuff(this.lent.t, quiet, this.frost);
    for (const c of this.level.cables) {
      const w = c.w * MM,
        x = c.x * MM,
        y = c.y * MM,
        n = Math.round(w);
      for (let i = 0; i < n; i++)
        for (const z of [-0.28, 0.2]) this.put('cable', mat, x + ((i + 0.5) * w) / n, y - 0.02, z, 0, 1).scale.set(w / n, 1.2, 1.2);
      this.put('plug', mat, x + w, y, -0.28, 0.4, 1.1);
      this.put('plug', mat, x, y, 0.2, Math.PI - 0.4, 1.1);
      const k = uniform(0),
        m = spark(w, c.shift, this.lent.t, k);
      for (const z of [-0.3, 0.24]) {
        const o = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.3, 1.1), m);
        o.position.set(x + w / 2, y + 0.42, z);
        o.renderOrder = 3;
        this.group.add(o);
      }
      this.arcs.push(k);
    }
  }
  private treasure() {
    const { grains, feathers } = this.level,
      m = new THREE.MeshStandardNodeMaterial({ roughness: 0.4 }),
      t: N = this.lent.t,
      id: N = float(instanceIndex),
      bob: N = sin(t.mul(2.4).add(id.mul(0.9))).mul(0.07),
      tint: N = attribute('color', 'vec3');
    m.positionNode = (positionLocal as N).add(vec3(0, bob, 0));
    m.colorNode = tint;
    m.emissiveNode = tint.mul(
      sin(t.mul(3).sub(id.mul(0.7)))
        .mul(0.3)
        .add(0.75),
    );
    this.grains = new THREE.InstancedMesh(this.things.get('grain')!, m, grains.length);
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
  /** The last field: three great sheaves that keep the sun off, dust that walks, earth that rises. */
  private field() {
    const { level, lent } = this,
      t: N = lent.t;
    // where noon cannot reach, the ground is blue
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }),
      u: N = uv();
    m.colorNode = vec3(0.1, 0.09, 0.26);
    m.opacityNode = smoothstep(0, 0.16, u.x)
      .mul(smoothstep(1, 0.84, u.x))
      .mul(smoothstep(0, 0.2, u.y))
      .mul(smoothstep(1, 0.8, u.y))
      .mul(this.burn.mul(0.5).add(0.12));
    for (const n of level.noons)
      for (const [a, b] of n.shade) {
        const x = ((a + b) / 2) * MM,
          y = lineAt(this.land.line, x),
          o = new THREE.Mesh(new THREE.PlaneGeometry((b - a) * MM + 0.8, 4.2).rotateX(-Math.PI / 2), m);
        o.position.set(x, y + 0.05, -0.7);
        o.renderOrder = 1;
        this.group.add(o);
        if (n !== level.noons.at(-1)) {
          if (!level.planks.some((p) => p.shape === 'rick' && Math.abs(p.x + p.w / 2 - x / MM) < 2500)) this.sheaf(x, y, 1);
        } else this.sheaves.push(this.sheaf(x, y, 1.12));
      }
    const dust = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      v: N = uv(),
      swirl: N = mx_fractal_noise_float(vec3(v.x.mul(5).add(v.y.mul(2.6)).sub(t.mul(3.4)), v.y.mul(3).sub(t.mul(1.7)), 4), 3)
        .mul(0.7)
        .add(0.5);
    dust.colorNode = mix(vec3(0.75, 0.42, 0.1), vec3(1.5, 1.1, 0.5), swirl);
    dust.opacityNode = swirl
      .mul(smoothstep(0, 0.12, v.y))
      .mul(smoothstep(1, 0.6, v.y))
      .mul(0.85)
      .clamp(0, 1);
    const cone = mergeGeometries([
      new THREE.CylinderGeometry(0.62, 0.12, 1.7, 22, 6, true).translate(0, 0.85, 0),
      new THREE.CylinderGeometry(0.42, 0.08, 1.4, 18, 6, true).translate(0.03, 0.7, 0),
    ])!;
    for (let i = 0; i < 6; i++) {
      const o = new THREE.Mesh(cone, dust);
      o.visible = false;
      o.renderOrder = 3;
      this.whirls.push(o);
      this.group.add(o);
    }
    const quiet = mood('#ffb050'),
      soil = stuff(t, quiet, this.frost);
    for (let i = 0; i < 3; i++) {
      const o = this.put('crumb', soil, 0, 0, 0);
      o.visible = false;
      this.ridges.push(o);
    }
  }
  private sheaf(x: number, y: number, size: number) {
    const k = mood('#ffd060');
    k.glow.value = 0;
    this.put('rick', stuff(this.lent.t, k, this.frost), x, y - 0.05, -2.35, 0.4 + x, size);
    return k;
  }
  lush(k: number) {
    this.grass.lush(k);
  }
  /** Somebody has been struck. */
  struck(id: number) {
    for (const list of Object.values(this.folk)) for (const p of list) if (p.id === id) p.struck();
  }
  /** A stone has spoken or has been touched. */
  ring(n: number, hard: boolean) {
    for (const s of this.singers) if (s[n]) s[n].flash.value = hard ? 1 : 0.55;
    this.lit[n] = 1;
  }
  private lit: number[] = [0, 0, 0];
  /** the blade of the lady, as long as it cuts */
  get blade() {
    return this.ladies[0].tip;
  }
  private people(q: Quest, time: number, dt: number, x: number) {
    const free: Partial<Record<string, Puppet[]>> = {},
      seen = q.foes.filter(
        (e) => Math.abs(e.x * MM - x) < 24 && !(e.kind === 'lady' && e.state === 'sleep' && !q.locked && Math.abs(e.x * MM - x) > 20),
      );
    for (const [kind, list] of Object.entries(this.folk)) {
      for (const p of list) if (!seen.some((e) => e.kind === kind && e.id === p.id)) p.hide();
      free[kind] = list.filter((p) => p.id < 0);
    }
    for (const e of seen) {
      const p = this.folk[e.kind]!.find((o) => o.id === e.id) ?? free[e.kind]!.pop();
      p?.show(e as Foe, time, dt);
    }
  }
  private o = new THREE.Object3D();
  update(q: Quest, time: number, dt: number, x: number, wide: number) {
    const { level } = this;
    this.group.position.y = -q.floor * MM;
    this.grass.follow(x, wide);
    this.echo.value = near(this.echo.value, q.echo > 0 ? (q.echo < 90 ? 0.45 + 0.4 * Math.abs(Math.sin(q.echo * 0.16)) : 1) : 0, 7, dt);
    this.people(q, time, dt, x);
    const spring = weatherAt(x).spring;
    this.babas.forEach((k, i) => {
      k.glow.value = near(k.glow.value, i <= q.baba ? 1 + 0.2 * Math.sin(time * 2 + i) : 0.04, 3, dt);
      k.flash.value = Math.max(0, k.flash.value - dt * 1.5);
    });
    this.singers.forEach((s, c) => {
      const done = q.done.has(level.choirs[c].sign);
      s.forEach((k, i) => {
        this.lit[i] = Math.max(0, this.lit[i] - dt * 0.9);
        const held = q.choir.heard.includes(i) || done;
        k.glow.value = near(k.glow.value, held ? 1.5 : 0.12 + this.lit[i] * 2.4, 10, dt);
        k.flash.value = Math.max(0, k.flash.value - dt * 3);
      });
    });
    for (const g of this.gates) {
      const open = q.done.has(g.sign);
      g.m.gone.value = open ? Math.min(1, g.m.gone.value + dt * 0.6) : 0;
      g.m.glow.value = 0.5 + 0.3 * Math.sin(time * 1.7);
      g.o.visible = g.m.gone.value < 1;
    }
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
    level.cables.forEach((c, i) => {
      const t = (q.ticks + c.shift) % (c.on + c.off),
        soon = t > c.on + c.off - 26 ? 0.2 * Math.abs(Math.sin(t * 0.8)) : 0;
      this.arcs[i].value = near(this.arcs[i].value, t < c.on ? 1 : soon, 26, dt);
    });
    level.grains.forEach((g, i) => {
      const dx = g.x * MM - x;
      this.o.position.set(g.x * MM, g.y * MM, 0);
      this.o.rotation.set(0, time * 1.8 + i * 0.6, 0.22);
      this.o.scale.setScalar(q.grains.has(i) || Math.abs(dx) > 22 ? 0 : 1.9);
      this.o.updateMatrix();
      this.grains.setMatrixAt(i, this.o.matrix);
    });
    this.grains.instanceMatrix.needsUpdate = true;
    this.quills.forEach(({ o, hidden }, i) => {
      o.visible = !q.feathers.has(i) && (!hidden || this.echo.value > 0.05);
      o.scale.setScalar(hidden ? this.echo.value : 1);
      o.children[0].rotation.set(0, Math.sin(time * 1.1 + i) * 0.7, 0.35 + 0.14 * Math.sin(time * 1.7));
      o.position.y = level.feathers[i].y * MM + 0.1 * Math.sin(time * 1.5 + i);
    });
    // the three answers
    this.sheaves.forEach((k) => {
      k.glow.value = near(k.glow.value, q.riddle ? 1.1 + 0.5 * Math.sin(time * 5) : 0, 6, dt);
    });
    this.burn.value = near(this.burn.value, spring > 0.5 ? 0 : this.heat(q), 5, dt);
    const each = (kind: 'whirl' | 'ridge', all: THREE.Mesh[]) => {
      const list = q.hazards.filter((h) => h.kind === kind);
      all.forEach((o, i) => {
        const h = list[i];
        o.visible = !!h;
        if (!h) return;
        const born = Math.min(1, h.t / 8),
          end = Math.min(1, (h.life - h.t) / 10);
        o.position.set(h.x * MM, h.y * MM, kind === 'whirl' ? 0 : 0.1);
        if (kind === 'whirl') {
          o.rotation.y = -time * 9;
          o.scale.set(born * end, born * (0.6 + 0.4 * end), born * end);
        } else {
          o.position.y += 0.32 * born * end + 0.06 * Math.sin(h.t * 1.4);
          o.rotation.set(0, h.t * 0.3, 0.35 * Math.sin(h.t * 0.9));
          o.scale.set(0.42, 0.75 * born * end, 0.6);
        }
      });
    };
    each('whirl', this.whirls);
    each('ridge', this.ridges);
  }
  /** How strongly the sun burns at this moment, 0..1. */
  heat(q: Quest) {
    const her = q.foes.find((e) => e.kind === 'lady' && !e.stray);
    if (q.locked && her) return her.state === 'blaze' ? 1 : her.state === 'rise' ? 0.45 : 0;
    return q.noonT > 340 ? 1 : q.noonT > 250 ? 0.45 : 0;
  }
  /** One of everything in front of the camera, so that all programs are made before the first step. */
  rouse(on: boolean) {
    for (const list of Object.values(this.folk)) list[0].group.visible = on;
    for (const o of [this.whirls[0], this.ridges[0]]) o.visible = on;
    this.echo.value = on ? 1 : 0;
  }
  dispose() {
    this.group.removeFromParent();
    release(this.group);
  }
}
