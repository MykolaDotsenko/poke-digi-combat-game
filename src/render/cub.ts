import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import ivrykUrl from '../assets/models/ivryk.glb?inline';
import zharykUrl from '../assets/models/zharyk.glb?inline';
import type { CharId } from '../sim/types';
import { load } from './rig';
import { contour, surface } from './skin';

/** First-stage young: they watch the fight and hop at every heavy blow. */
export class Cub {
  readonly group = new THREE.Group();
  private bones = new Map<string, { b: THREE.Object3D; q: THREE.Quaternion }>(); private clock = uniform(0); private y = 0; private vy = 0; private e = new THREE.Euler(); private q = new THREE.Quaternion();
  private constructor(readonly char: CharId) {}
  static async create(char: CharId) {
    const c = new Cub(char), model = (await load(char === 'zivra' ? ivrykUrl : zharykUrl)).scene, meshes: THREE.SkinnedMesh[] = [];
    const pw = { flash: uniform(0), tint: uniform(new THREE.Color()), glow: uniform(0), time: c.clock, line: uniform(.009) };
    model.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh); else if ((o as THREE.Bone).isBone) c.bones.set(o.name, { b: o, q: o.quaternion.clone() }); });
    for (const m of meshes) {
      const { name, color } = m.material as THREE.MeshStandardMaterial; m.geometry.computeBoundingBox();
      m.material = surface(char, name, color.clone(), pw, m.geometry.boundingBox!); m.castShadow = true; m.frustumCulled = false;
      if (/^(white|iris|mouth|tongue|dark|line|nose)$/.test(name)) continue;
      const line = new THREE.SkinnedMesh(m.geometry, contour(color, pw)); line.bind(m.skeleton, m.bindMatrix); line.frustumCulled = false; m.parent!.add(line);
    }
    c.group.add(model); return c;
  }
  hop(v = 2.6) { if (this.y <= 0) this.vy = v * (.85 + Math.random() * .3); }
  /** `look` is the world x the cub follows with its head. */
  update(dt: number, time: number, look: number) {
    this.vy -= 11 * dt; this.y = Math.max(0, this.y + this.vy * dt); if (!this.y) this.vy = 0;
    const o = this.char === 'zivra' ? 0 : 2, sq = this.y ? 1.05 : 1 + Math.sin(time * 4 + o) * .012; this.clock.value = time;
    this.group.position.y = this.y; this.group.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    const turn = (n: string, x: number, y: number, z: number) => { const t = this.bones.get(n); if (t) t.b.quaternion.copy(t.q).multiply(this.q.setFromEuler(this.e.set(x, y, z))); };
    turn('head', Math.sin(time * .9 + o) * .1, Math.max(-.35, Math.min(.35, look * .06)), 0); turn('tail1', 0, 0, Math.sin(time * 7 + o) * .3);
    const eyes = this.bones.get('eyes')?.b; if (eyes) eyes.scale.set(1, 1, (time * .31 + o * .2) % 1 > .96 ? .15 : 1);
  }
}
