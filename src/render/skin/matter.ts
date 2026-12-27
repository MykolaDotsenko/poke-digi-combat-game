import * as THREE from 'three/webgpu';
import { dot, float, mix, normalViewGeometry, output, positionWorld, sin, smoothstep, uniform, vec3, vec4 } from 'three/tsl';
import type { N } from './parts';

/** What a body may turn into when a sentence falls: one coat over everything it wears, closing from one height to another. */
export type Matter = 'glass' | 'clay' | 'ice' | 'bronze' | 'stone' | 'wood' | 'gold' | 'wool' | 'iron' | 'shade' | 'amber' | 'wax';
interface Stuff {
  /** its shadows and its lights */ dark: string;
  pale: string;
  /** 0 = dull, 1 = polished */ gloss: number;
  /** light of its own */ hot: number;
}
export const MATTER: Record<Matter, Stuff> = {
  glass: { dark: '#1b2f66', pale: '#bfeaff', gloss: 1, hot: 0.25 },
  clay: { dark: '#3a150b', pale: '#e08a62', gloss: 0.12, hot: 0 },
  ice: { dark: '#2f6f9e', pale: '#e4f8ff', gloss: 1, hot: 0.1 },
  bronze: { dark: '#20130c', pale: '#c07a44', gloss: 0.7, hot: 0 },
  stone: { dark: '#2b2f38', pale: '#a9adb4', gloss: 0.08, hot: 0 },
  wood: { dark: '#2b1a0d', pale: '#a8794a', gloss: 0.12, hot: 0 },
  gold: { dark: '#7a3c04', pale: '#ffe07a', gloss: 1, hot: 0.3 },
  wool: { dark: '#8d2430', pale: '#f3e6d2', gloss: 0, hot: 0 },
  iron: { dark: '#4a0400', pale: '#ff9030', gloss: 0.3, hot: 0.55 },
  shade: { dark: '#07070f', pale: '#3d3f5c', gloss: 0.15, hot: 0 },
  amber: { dark: '#7a2402', pale: '#ffa938', gloss: 1, hot: 0.25 },
  /** honeycomb, still warm */ wax: { dark: '#b06a1e', pale: '#ffe39a', gloss: 0.34, hot: 0.12 },
};
/** Where the coat already lies (between two heights over the floor, m) and what it is made of. */
export class Coat {
  readonly band = uniform(new THREE.Vector2(9, -9));
  readonly dark = uniform(new THREE.Color());
  readonly pale = uniform(new THREE.Color());
  /** gloss, own light, how striped the wool is */ readonly kind = uniform(new THREE.Vector3());
  /** `k` 0..1 = how much of a body so many metres high is covered; from the head down if `down`. */
  lay(what: Matter, k: number, high: number, down = false) {
    if (k <= 0) return this.off();
    const s = MATTER[what],
      edge = -0.2 + (high + 0.4) * (down ? 1 - k : k);
    this.dark.value.set(s.dark);
    this.pale.value.set(s.pale);
    this.kind.value.set(s.gloss, s.hot, what === 'wool' ? 1 : 0);
    this.band.value.set(down ? (k >= 1 ? -99 : edge) : -99, down || k >= 1 ? 99 : edge);
  }
  off() {
    this.band.value.set(9, -9);
  }
}
/** Lets a material be covered; the light that falls on it stays, so a statue keeps every fold and hair. */
function encase(m: THREE.MeshStandardNodeMaterial, c: Coat) {
  const out: N = m.outputNode ?? output,
    p: N = positionWorld,
    n: N = normalViewGeometry,
    lo: N = c.band.x,
    hi: N = c.band.y,
    kind: N = c.kind,
    y: N = p.y.add(sin(p.x.mul(23).add(p.z.mul(17))).mul(0.035)).add(sin(p.x.mul(-9).add(p.z.mul(31)).add(p.y.mul(12))).mul(0.03)),
    on: N = smoothstep(lo, lo.add(0.03), y).mul(smoothstep(hi, hi.sub(0.03), y)),
    // eyes and dark cloth stay a little darker than the rest, nothing stays black
    light: N = out.rgb
      .dot(vec3(0.3, 0.55, 0.15))
      .max(0)
      .pow(0.62)
      .mul(0.92)
      .add(0.06)
      .min(1.15),
    thread: N = sin(p.y.mul(150).add(p.x.mul(22)))
      .mul(0.5)
      .add(0.5),
    base: N = mix(c.dark, c.pale, mix(light, light.mul(0.55).add(thread.mul(0.5)), kind.z)),
    rim: N = float(1).sub(n.z.abs()).clamp(0, 1).pow(2.2),
    spark: N = smoothstep(0.93, 0.975, dot(n, vec3(-0.32, 0.62, 0.72).normalize())),
    body: N = base
      .add(c.pale.mul(rim).mul(kind.x.mul(0.8).add(0.08)))
      .add(vec3(1, 1, 1).mul(spark).mul(kind.x).mul(0.85))
      .add(c.pale.mul(base).mul(kind.y)),
    // the edge that is still on its way glows
    seam: N = smoothstep(0.1, 0, y.sub(lo).abs().min(y.sub(hi).abs())).mul(on);
  m.outputNode = vec4(mix(out.rgb, body, on).add(c.pale.mul(seam).mul(1.3)), out.a);
}
/** Everything that is worn under `root`, once. */
export function cover(root: THREE.Object3D, c: Coat) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardNodeMaterial | undefined;
    if (!m?.isMeshStandardNodeMaterial || m.userData.cased) return;
    m.userData.cased = true;
    encase(m, c);
  });
}
