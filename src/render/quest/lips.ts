import * as THREE from 'three/webgpu';
import type { Lips } from '../../utter';

/** Where a painted mouth is on a head without a jaw, metres of the head itself; the face looks along x. */
export interface Place {
  /** the middle of the closed lips */ at: readonly [x: number, y: number];
  /** half of its width */ wide: number;
  /** where the chin ends */ chin: number;
  /** how far the jaw goes down for a wide vowel */ drop: number;
}
const soft = (u: number) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};
const DARK = new THREE.MeshBasicNodeMaterial({ color: '#2a0710', side: THREE.DoubleSide }),
  TEETH = new THREE.MeshBasicNodeMaterial({ color: '#d9c8ae', side: THREE.DoubleSide });

/** A lens of so many points: two arches that meet in the corners. Its points are set anew for every shape of the lips. */
function lens(mat: THREE.Material) {
  const g = new THREE.BufferGeometry(),
    idx: number[] = [];
  for (let i = 0; i < N; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  return m;
}
const N = 12;

/**
 * Opens a mouth that was only painted: the lower lip and the chin go down, the corners come together for an “o”,
 * and behind the lips it is dark. Only the points near the mouth are ever touched, and only while somebody speaks.
 */
export class PaintedMouth {
  private points: { i: number; x: number; y: number; z: number; low: number; up: number; side: number }[] = [];
  private pos: THREE.BufferAttribute;
  private hole = lens(DARK);
  private teeth = lens(TEETH);
  private was = [0, 0];
  constructor(
    head: THREE.Mesh,
    private readonly p: Place,
  ) {
    head.geometry = head.geometry.clone(); // the other heads of this kind keep their peace
    this.pos = head.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.pos.setUsage(THREE.DynamicDrawUsage);
    const [mx, my] = p.at;
    for (let i = 0; i < this.pos.count; i++) {
      const x = this.pos.getX(i),
        y = this.pos.getY(i),
        z = this.pos.getZ(i),
        near = soft((x - mx + 0.105) / 0.06) * soft((p.wide * 2.6 - Math.abs(z)) / (p.wide * 1.6)),
        low = y < my ? near * soft((y - p.chin + 0.03) / 0.028) * (0.35 + 0.65 * soft((p.wide * 1.25 - Math.abs(z)) / (p.wide * 0.9))) : 0,
        up = y >= my ? soft((p.wide * 1.1 - Math.abs(z)) / p.wide) * soft((my + 0.016 - y) / 0.008) * soft((x - mx + 0.05) / 0.02) : 0,
        side = near * soft(1 - Math.abs(y - my) / 0.022);
      if (low > 0.002 || up > 0.002 || side > 0.002) this.points.push({ i, x, y, z, low, up, side });
    }
    head.add(this.hole, this.teeth);
    this.hole.visible = this.teeth.visible = false;
  }
  shape({ open, round }: Lips) {
    const o = open < 0.03 ? 0 : open,
      r = o ? round : 0;
    if (Math.abs(o - this.was[0]) < 0.01 && Math.abs(r - this.was[1]) < 0.02) return;
    this.was = [o, r];
    const { p, pos } = this,
      drop = p.drop * o,
      lift = p.drop * 0.16 * o,
      gather = r > 0 ? -0.3 * r : -0.12 * r;
    for (const { i, x, y, z, low, up, side } of this.points)
      pos.setXYZ(i, x + side * Math.max(0, r) * 0.004, y - low * drop + up * lift, z * (1 + gather * side));
    pos.needsUpdate = true;
    this.hole.visible = this.teeth.visible = o > 0;
    if (!o) return;
    const [mx, my] = p.at,
      half = p.wide * 0.8 * (1 + gather),
      top = my + lift * 0.4 - 0.001,
      bottom = my - drop * 0.8;
    this.lay(this.hole, half, top, bottom, mx + 0.0016);
    this.lay(this.teeth, half * 0.74, top, top - Math.min(0.0075, (top - bottom) * 0.34), mx + 0.0026);
  }
  /** The lens follows the bend of the face: its corners lie further back than its middle. */
  private lay(m: THREE.Mesh, half: number, top: number, bottom: number, x: number) {
    const a = m.geometry.getAttribute('position') as THREE.BufferAttribute,
      mid = this.p.at[1];
    for (let k = 0; k <= N; k++) {
      const u = (k / N) * 2 - 1,
        arch = Math.sqrt(Math.max(0, 1 - u * u)),
        back = x - 0.021 * u * u * (half / this.p.wide) ** 2;
      a.setXYZ(k * 2, back, mid + (top - mid) * arch, u * half);
      a.setXYZ(k * 2 + 1, back, mid + (bottom - mid) * arch, u * half);
    }
    a.needsUpdate = true;
  }
}
