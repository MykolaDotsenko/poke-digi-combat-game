import * as THREE from 'three/webgpu';
import { float, mix, mx_fractal_noise_float, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Quest } from '../../quest';
import type { Gate, Level } from '../../quest/types';
import { dice } from '../lands/kit';
import { MM } from '../units';
import { steppeAir } from './climes/steppe';
import { Country, type Lent } from './country';
import { Lady } from './lady';
import { company, near } from './puppets';
import { gown, mood, parts, stuff, type Mood, type Parts } from './stuff';
import { lineAt, spot } from './terrain';
import { cord, pylon, spark } from './works';

/** The meadows without spring: singing stones, dead lines, and the field of the lady. */

type N = any;
export class Meadows extends Country {
  protected readonly idol = ['baba', -0.95, 1.12, 0.06] as const;
  private ladies: Lady[] = [];
  private singers: Mood[][] = [];
  private arcs: { value: number }[] = [];
  private burn: N = uniform(0);
  private sheaves: Mood[] = [];
  private whirls: THREE.Mesh[] = [];
  private ridges: THREE.Mesh[] = [];

  static async create(level: Level, lent: Lent) {
    const [things, hers] = await Promise.all([parts('steppe'), parts('lady')]);
    return new Meadows(level, lent, things, hers).furnish();
  }
  private constructor(
    level: Level,
    lent: Lent,
    things: Parts,
    private hers: Parts,
  ) {
    super(level, lent, things, steppeAir);
  }
  protected people() {
    const bare = float(0) as N,
      { t } = this.lent;
    this.ladies = Array.from(
      { length: 3 },
      () =>
        new Lady(
          this.hers,
          (k) => stuff(t, k, bare),
          (k) => stuff(t, k, bare, gown),
        ),
    );
    return { ...company(this.things, this.paint), lady: this.ladies };
  }
  protected dress() {
    this.scenery();
    this.choirs();
    this.wires();
    this.field();
  }
  protected rare() {
    return [this.whirls[0], this.ridges[0]];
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
  /** Those that sing. */
  private choirs() {
    const { level } = this,
      own = (tint: string) => {
        const k = mood(tint);
        k.glow.value = 0;
        return { k, mat: this.paint(k) };
      };
    for (const c of level.choirs)
      this.singers.push(
        c.x.map((x, i) => {
          const { k, mat } = own(['#8fd0ff', '#ffc45a', '#c79aff'][i % 3]);
          this.put('singer', mat, x * MM, c.y * MM - 0.1, -1.25, -1.15, 1 + i * 0.09);
          return k;
        }),
      );
  }
  /** Thorns and wire from the ground up. */
  protected bar(g: Gate, o: THREE.Group, m: Mood) {
    const mat = this.paint(m),
      rnd = dice(5);
    m.glow.value = 0;
    for (let i = 0; i * 1.25 < g.h * MM; i++)
      for (const z of [-1.5, -0.3, 0.9]) {
        const p = new THREE.Mesh(this.things.get('thorn')!, mat);
        p.position.set((rnd() - 0.5) * 0.5, i * 1.25 + rnd() * 0.3, z + (rnd() - 0.5) * 0.3);
        p.rotation.y = rnd() * 6.3;
        p.scale.setScalar(1.05 + rnd() * 0.25);
        p.castShadow = p.receiveShadow = true;
        o.add(p);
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
  /** How strongly the sun burns at this moment, 0..1. */
  heat(q: Quest) {
    const her = q.foes.find((e) => e.kind === 'lady' && !e.stray);
    if (q.locked && her) return her.state === 'blaze' ? 1 : her.state === 'rise' ? 0.45 : 0;
    return q.noonT > 340 ? 1 : q.noonT > 250 ? 0.45 : 0;
  }
  protected live(q: Quest, time: number, dt: number, x: number) {
    const { level } = this;
    this.singers.forEach((s, c) => {
      const done = q.done.has(level.choirs[c].sign);
      s.forEach((k, i) => {
        this.lit[i] = Math.max(0, this.lit[i] - dt * 0.9);
        const held = q.choir.heard.includes(i) || done;
        k.glow.value = near(k.glow.value, held ? 1.5 : 0.12 + this.lit[i] * 2.4, 10, dt);
        k.flash.value = Math.max(0, k.flash.value - dt * 3);
      });
    });
    level.cables.forEach((c, i) => {
      const t = (q.ticks + c.shift) % (c.on + c.off),
        soon = t > c.on + c.off - 26 ? 0.2 * Math.abs(Math.sin(t * 0.8)) : 0;
      this.arcs[i].value = near(this.arcs[i].value, t < c.on ? 1 : soon, 26, dt);
    });
    // the three answers
    this.sheaves.forEach((k) => {
      k.glow.value = near(k.glow.value, q.riddle ? 1.1 + 0.5 * Math.sin(time * 5) : 0, 6, dt);
    });
    this.burn.value = near(this.burn.value, this.clime.at(x).last > 0.5 ? 0 : this.heat(q), 5, dt);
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
}
