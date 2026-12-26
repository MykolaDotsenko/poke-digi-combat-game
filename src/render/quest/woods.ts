import * as THREE from 'three/webgpu';
import { color, float, mix, mx_fractal_noise_float, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import type { Quest } from '../../quest';
import { watched } from '../../quest/land';
import type { Gate, Level, Loop, Plank } from '../../quest/types';
import { dice } from '../lands/kit';
import type { Detail } from '../light';
import { MM } from '../units';
import { herd } from './beasts';
import { forestAir } from './climes/forest';
import { Country, type Lent } from './country';
import { clamp, ease, near, type Company } from './puppets';
import { mood, parts, type Mood, type Parts } from './stuff';
import { lineAt, spot } from './terrain';
import { dressed, glow, halo } from './works';

/** The walking forest: trees that step aside, caps that throw, a scent one can see while the howl rings, and heaps of moss. */

type N = any;
/** Metres a tree goes back from the way, and how deep the legs of the walking ones reach into the ravine. */
const ASIDE = 5.4,
  STILTS = 4.6;
interface Shy {
  o: THREE.Group;
  eyes: THREE.Object3D;
  /** 0 = across the way, 1 = beside it */ gone: number;
  /** how far it peeps */ open: number;
}
export class Woods extends Country {
  protected readonly idol = ['idol', -0.95, 1.12, 0.05] as const;
  private shy: Shy[] = [];
  private stilts: { i: number; legs: { o: THREE.Object3D; at: number }[] }[] = [];
  /** squash of each mushroom: 1 = just jumped on */
  private pressed: number[] = [];
  private heaps: { o: THREE.Mesh; k: Mood; light: THREE.Mesh; shine: N; up: number; jolt: number }[] = [];
  private cones: { o: THREE.Mesh; shade: THREE.Mesh }[] = [];
  private ridges: THREE.Mesh[] = [];

  static async create(level: Level, lent: Lent) {
    return new Woods(level, lent, await parts('forest')).furnish();
  }
  private constructor(level: Level, lent: Lent, things: Parts) {
    super(level, lent, things, forestAir);
  }
  protected people(): Company {
    return herd(this.things, this.paint);
  }
  protected dress() {
    this.scenery();
    for (const l of this.level.loops) this.trail(l);
    this.den();
  }
  protected rare() {
    return [this.heaps[0].o, this.heaps[0].light, this.cones[0].o, this.cones[0].shade, this.ridges[0]];
  }
  /** Things that never move need no new place on every frame. */
  private still(o: THREE.Object3D) {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
    return o;
  }
  private scenery() {
    const { line } = this.land,
      rnd = dice(91),
      quiet = mood('#8affdc'),
      mat = this.paint(quiet);
    quiet.glow.value = 0.6;
    const on = (name: string, x: number, z: number, size: number, sink = 0.08, room = 1) => {
      const p = spot(line, x, z, room),
        far: Detail = z < -13 ? 2 : z < -6 ? 1 : 0;
      if (p) this.still(this.put(name, mat, p.x, p.y - sink, p.z, rnd() * 6.3, size, far));
      return !!p;
    };
    const from = line[0][0] + 2,
      to = line.at(-1)![0] - 3;
    // the wood itself: thin at the edge, close in the thicket, old in the heart
    for (let x = from; x < to;) {
      const zone = x < 104 ? 0 : x < 264 ? 1 : 2,
        r = rnd(),
        z = -3.6 - rnd() ** 1.25 * 17;
      if (zone === 2 && r < 0.17) {
        if (z < -5.4) on('oak', x, z, 0.9 + rnd() * 0.3, 0.25, 2);
      } else if (r < [0.42, 0.66, 0.6][zone]) on('pine', x, z, 0.85 + rnd() * 0.5);
      else if (r < 0.88) on('spruce', x, Math.min(z, -4.4), 0.55 + rnd() * 0.75);
      else on('log', x, Math.min(z, -4) * 0.6 - 1, 0.9 + rnd() * 0.4, 0.05, 1.8);
      x += (zone === 0 ? 2.1 : 1.3) + rnd() * 2;
    }
    // what grows between the trunks; in front of the way only what is low
    for (let x = from; x < to; x += 0.75 + rnd() * 1.2) {
      const zone = x < 104 ? 0 : x < 264 ? 1 : 2,
        front = rnd() < 0.16,
        z = front ? 1.9 + rnd() * 1.4 : -1.5 - rnd() ** 1.4 * 9,
        r = rnd(),
        k = front ? 0.62 : 1;
      if (r < 0.6) on('fern', x, z, (0.65 + rnd() * 0.75) * k, 0.03, 0.6);
      else if (r < [0.66, 0.9, 0.86][zone]) on('shrooms', x, z, (0.7 + rnd() * 0.9) * k, 0.03, 0.6);
      else if (r < 0.95) on('agaric', x, z, (0.6 + rnd() * 0.6) * k, 0.03, 0.6);
    }
    // every bough one can stand on belongs to somebody
    for (const p of this.level.planks) {
      if (p.shape !== 'root') continue;
      const x = (p.x + p.w / 2) * MM,
        y = lineAt(line, x);
      if (y > -5) this.still(this.put('pine', mat, x + 0.5, y - 0.1, -1.7, x, 1.25));
    }
  }
  /** Trees across the way. They look only at whoever does not look at them. */
  protected bar(g: Gate, o: THREE.Group, m: Mood) {
    const mat = this.paint(m),
      eyes = new THREE.Mesh(this.things.get('eyes')!, mat),
      rnd = dice(g.sign.length * 7);
    m.glow.value = 1.2;
    const stand = (name: string, x: number, z: number, size: number) => {
      const t = new THREE.Mesh(this.things.get(name)!, mat);
      t.position.set(x, -0.1, z);
      t.rotation.y = rnd() * 6;
      t.scale.setScalar(size);
      t.castShadow = t.receiveShadow = true;
      o.add(t);
    };
    if (g.sign === 'spruce') {
      stand('spruce', 0, 0, 1.25);
      stand('spruce', 0.5, -1.5, 1.05);
      eyes.position.set(-0.95, 1.75, 0.95);
    } else {
      stand('pine', 0, 0.1, 1.7);
      stand('pine', 0.55, -1.1, 1.5);
      stand('spruce', 0.3, -0.6, 0.62);
      eyes.position.set(-0.16, 2.1, 0.44);
    }
    // they are turned to the way he comes from, and a little to us
    eyes.rotation.y = -Math.PI * 0.75;
    o.add(eyes);
    this.shy.push({ o, eyes, gone: 0, open: 0 });
  }
  protected fence(q: Quest, time: number, dt: number) {
    this.gates.forEach((g, i) => {
      const s = this.shy[i],
        away = q.done.has(g.sign),
        seen = watched(q, this.level.gates[i].x),
        walks = away ? s.gone < 1 : !seen && q.backs[i] > 0;
      s.gone = away ? Math.min(1, s.gone + dt * 0.75) : 0;
      s.open = near(s.open, seen && !away ? 0.06 : Math.sin(time * 0.9 + i) > 0.985 ? 0.06 : 1, 14, dt);
      const peep = away ? 0 : clamp(q.backs[i] / 40) * 0.5;
      s.o.position.z = -ASIDE * ease(s.gone) - (seen && !away ? 0 : peep);
      s.o.rotation.z = walks ? 0.07 * Math.sin(time * 9) : near(s.o.rotation.z, 0, 10, dt);
      s.eyes.scale.set(1.15, 1.15 * s.open, 1.15);
      s.eyes.visible = s.gone < 0.9;
      g.m.glow.value = 1.4;
    });
  }
  protected branch(p: Plank, x: number, y: number, w: number) {
    const m = mood('#8affa8'),
      mat = this.paint(m);
    if (p.shape === 'root') {
      const o = this.put('root', mat, x, y, 0);
      o.scale.set(w / 3.2, 1, 1);
      this.pressed.push(0);
      return { o };
    }
    const o = new THREE.Group(),
      add = (name: string) => {
        const q = new THREE.Mesh(this.things.get(name)!, mat);
        q.castShadow = q.receiveShadow = true;
        o.add(q);
        return q;
      };
    o.position.set(x, y, 0);
    this.group.add(o);
    if (p.shape === 'cap') {
      add('cap').scale.setScalar(w / 2);
      // the stem reaches down to the ground, or to where nobody looks
      const deep = y - Math.max(-9, lineAt(this.land.line, x)) + 0.2,
        r = w / 2,
        stem = new THREE.Mesh(
          dressed(
            new THREE.CylinderGeometry(r * 0.27, r * 0.4, Math.max(0.1, deep - r * 1.2), 14).translate(0, -(deep + r * 1.2) / 2, 0),
            0,
            '#cbb48c',
          ),
          mat,
        );
      stem.castShadow = stem.receiveShadow = true;
      o.add(stem);
    } else {
      add('strider').scale.set(w / 2.6, 1, 1);
      if (p.dx < 0) o.rotation.y = Math.PI;
      const legs = [
        [0.95, 0.3],
        [0.85, -0.3],
        [-0.9, 0.32],
        [-0.98, -0.28],
      ].map(([lx, lz], at) => {
        const l = add('strider_leg');
        l.position.set((lx * w) / 2.6, -0.4, lz);
        l.scale.set(1.1, STILTS, 1.1);
        return { o: l as THREE.Object3D, at };
      });
      this.stilts.push({ i: this.planks.length, legs });
    }
    this.pressed.push(0);
    return { o, m };
  }
  /** Somebody has landed on a mushroom. */
  spring(x: number) {
    this.level.planks.forEach((p, i) => {
      if (p.shape === 'cap' && x >= p.x - 200 && x <= p.x + p.w + 200) this.pressed[i] = 1;
    });
  }
  /** The scent of the right way: while the howl rings, one sees it hang in the air. */
  private trail(l: Loop) {
    const { line } = this.land,
      x0 = (l.x - l.back) * MM - 2,
      x1 = l.x * MM + 4.5,
      way: THREE.Vector3[] = [],
      p = (x: number, y: number) => way.push(new THREE.Vector3(x, y, 0.35)),
      low = (x: number) => lineAt(line, x) + 1;
    p(x0 - 1, low(x0 - 1));
    p(x0 + 0.5, low(x0 + 0.5));
    if (l.up) {
      const on = this.level.planks.filter((o) => o.x * MM > x0 - 3 && o.x * MM < x1 && (o.shape === 'cap' || o.shape === 'root'));
      for (const o of on) p((o.x + o.w / 2) * MM, o.y * MM + (o.shape === 'cap' ? 0.55 : 1));
      p(x1 + 2.5, low(x1 + 2.5));
    } else for (let x = x0 + 4; x < x1 + 3; x += 4) p(x, low(x));
    const curve = new THREE.CatmullRomCurve3(way, false, 'centripetal'),
      long = curve.getLength(),
      n = Math.ceil(long * 3),
      pos: number[] = [],
      at: number[] = [],
      idx: number[] = [],
      wide = 0.62;
    for (let i = 0; i <= n; i++) {
      const c = curve.getPointAt(i / n),
        d = curve.getTangentAt(i / n);
      for (const s of [-1, 1]) {
        pos.push(c.x - d.y * s * wide, c.y + d.x * s * wide, c.z);
        at.push((i / n) * long, (s + 1) / 2);
      }
      if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(at, 2));
    g.setIndex(idx);
    const m = glow(),
      t: N = this.lent.t,
      u: N = uv(),
      drift: N = mx_fractal_noise_float(vec3(u.x.mul(0.55).sub(t.mul(1.5)), u.y.mul(1.6), t.mul(0.25)), 3),
      mid: N = u.y.sub(0.5).add(drift.mul(0.24)).abs(),
      thread: N = smoothstep(0.075, 0, mid),
      cloud: N = smoothstep(0.42, 0, mid).mul(drift.mul(0.8).add(0.55)),
      beat: N = u.x.mul(0.22).sub(t.mul(0.9)).fract(),
      pulse: N = smoothstep(0.55, 0.85, beat).mul(smoothstep(1, 0.88, beat));
    m.colorNode = mix(vec3(1, 0.5, 0.1), vec3(1.5, 1.15, 0.6), thread.add(pulse).clamp(0, 1));
    m.opacityNode = cloud
      .mul(0.45)
      .add(thread.mul(0.75))
      .add(pulse.mul(cloud).mul(0.8))
      .mul(smoothstep(0, 2.5, u.x))
      .mul(smoothstep(float(long), float(long - 3), u.x))
      .mul(this.echo)
      .clamp(0, 1);
    const o = new THREE.Mesh(g, m);
    o.renderOrder = 4;
    this.group.add(o);
  }
  /** The last glade: three heaps of moss, cones that fall, roots that run through the ground. */
  private den() {
    const add = (name: string, k: Mood) => {
      const o = this.put(name, this.paint(k), 0, 0, 0);
      o.visible = false;
      return o;
    };
    for (let i = 0; i < 3; i++) {
      const k = mood('#ffd45a'),
        o = add('heap', k),
        shine: N = uniform(0),
        light = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), halo('#ffb43c', shine));
      light.visible = false;
      light.renderOrder = 3;
      this.group.add(light);
      o.rotation.y = -0.6;
      this.heaps.push({ o, k, light, shine, up: 0, jolt: 0 });
    }
    const shade = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }),
      d: N = uv().sub(0.5).length().mul(2);
    shade.colorNode = color('#0a0c12');
    shade.opacityNode = smoothstep(1, 0.35, d).mul(0.62);
    const quiet = mood('#ffb050');
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.1).rotateX(-Math.PI / 2), shade);
      s.visible = false;
      s.renderOrder = 1;
      this.group.add(s);
      this.cones.push({ o: add('cone', quiet), shade: s });
    }
    for (let i = 0; i < 5; i++) this.ridges.push(add('root', quiet));
  }
  /** A heap that has been struck in vain. */
  ring(n: number) {
    if (this.heaps[n]) this.heaps[n].jolt = 1;
  }
  protected live(q: Quest, time: number, dt: number) {
    const { level } = this;
    level.planks.forEach((p, i) => {
      const { o, m } = this.planks[i];
      if (p.shape === 'cap') {
        const k = (this.pressed[i] = Math.max(0, this.pressed[i] - dt * 1.9)),
          wave = k * k * Math.cos((1 - k) * 17) * 0.34;
        o.scale.set(1 + wave * 0.45, 1 - wave * 0.6, 1 + wave * 0.45);
        o.position.y = p.y * MM - wave * 0.4;
        m!.glow.value = 0.9 + 0.25 * Math.sin(time * 1.6 + i) + k * 2;
      } else if (p.shape === 'strider') {
        const s = q.planks[i];
        o.position.x = (p.x + p.w / 2 + s.dx) * MM;
        o.position.y = (p.y + s.dy) * MM;
        m!.glow.value = watched(q, p.x + p.w / 2 + s.dx) && q.on !== i ? 0.15 : 1.5;
      }
    });
    for (const { i, legs } of this.stilts) {
      const p = level.planks[i],
        walk = (q.planks[i].dx * MM * Math.sign(p.dx) * 1.9) % (Math.PI * 2);
      for (const { o, at } of legs) o.rotation.z = 0.16 * Math.sin(walk + at * 1.7);
    }
    const g = q.hiding;
    this.heaps.forEach((h, i) => {
      h.up = near(h.up, g ? 1 : 0, g ? 5 : 9, dt);
      h.jolt = Math.max(0, h.jolt - dt * 2);
      h.o.visible = h.up > 0.03;
      if (g) {
        const x = g.x[i] * MM;
        h.o.position.set(x, lineAt(this.land.line, x) - 0.06, 0);
      }
      h.o.scale.set(1.15 * h.up, 1.15 * h.up * (1 + 0.03 * Math.sin(time * 2 + i * 2)), 1.15 * h.up);
      h.o.rotation.z = 0.12 * h.jolt * Math.sin(time * 40);
      // the nose knows which of them smells of an old man
      const right = !!g && i === g.right && q.echo > 0;
      h.k.glow.value = near(h.k.glow.value, right ? 2.2 : 0.35 + 0.3 * Math.max(0, Math.sin(time * 0.8 + i * 2.1)), 6, dt);
      h.shine.value = near(h.shine.value, right ? 0.7 : 0, 6, dt);
      h.light.visible = h.shine.value > 0.02;
      h.light.position.set(h.o.position.x, h.o.position.y + 1, -0.75);
    });
    const falls = q.hazards.filter((h) => h.kind === 'cone');
    this.cones.forEach(({ o, shade }, i) => {
      const h = falls[i];
      o.visible = shade.visible = !!h;
      if (!h) return;
      const x = h.x * MM,
        low = lineAt(this.land.line, x),
        high = h.y * MM - low;
      o.position.set(x, h.y * MM + 0.1, 0);
      o.rotation.set(h.t * 0.13, h.t * 0.09 + i, Math.PI + 0.3 * Math.sin(h.t * 0.2));
      o.scale.setScalar(1.05);
      shade.position.set(x, low + 0.06, 0);
      shade.scale.setScalar(1.15 - 0.6 * clamp(high / 9));
    });
    const runs = q.hazards.filter((h) => h.kind === 'ridge');
    this.ridges.forEach((o, i) => {
      const h = runs[i];
      o.visible = !!h;
      if (!h) return;
      const k = Math.min(1, h.t / 6) * Math.min(1, (h.life - h.t) / 10);
      o.position.set(h.x * MM, h.y * MM + 0.5 * k - 0.1, 0.05);
      o.rotation.set(0, h.vx > 0 ? 0 : Math.PI, 0.5 + 0.35 * Math.sin(h.t * 0.8));
      o.scale.set(0.42, 0.85 * k, 0.5);
    });
  }
}
