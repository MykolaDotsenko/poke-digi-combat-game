import * as THREE from 'three/webgpu';
import { attribute, float, smoothstep, uniform, uv, vec4 } from 'three/tsl';

type N = any;
/** Something that stands: its place, how high above the ground its underside is, and the half-width of its shadow, all in metres. */
export interface Sole {
  x: number;
  z: number;
  high: number;
  wide: number;
  /** how dark it is while it touches, 0..1 */ dark: number;
}
const MOST = 24;
/** A foot in the air has a wider and paler shadow, and soon none at all; nor has one that has gone over the edge of a cliff. */
export function cast({ high, wide, dark }: Pick<Sole, 'high' | 'wide' | 'dark'>, reach = 0.55) {
  const up = Math.max(0, high),
    left = Math.max(0, 1 - up / reach) * Math.max(0, Math.min(1, 1 - (-high - 0.15) / 0.2));
  return { wide: wide * (1 + up * 1.1), dark: dark * left * left };
}

/** The dark where a body meets the ground. A lamp cannot draw it: it is what is left when the sky is shut out. */
export class Soles {
  readonly mesh: THREE.InstancedMesh;
  /** 1 = the only shadow of contact there is; less where the lens adds its own */ readonly power = uniform(1);
  private dark = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1);
  private m = new THREE.Matrix4();
  constructor() {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }),
      off: N = (uv() as N).sub(0.5).mul(2).length();
    g.setAttribute('dark', this.dark);
    // darkest in the middle, and no edge anywhere
    const fall: N = smoothstep(1, 0, off);
    m.colorNode = vec4(0.012, 0.008, 0.022, 1);
    m.opacityNode = fall
      .mul(fall.mul(0.5).add(0.5))
      .mul(attribute('dark', 'float') as N)
      .mul(float(this.power as N));
    m.polygonOffset = true;
    m.polygonOffsetFactor = -3;
    m.polygonOffsetUnits = -6;
    this.dark.setUsage(THREE.DynamicDrawUsage);
    this.mesh = new THREE.InstancedMesh(g, m, MOST);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1;
    this.mesh.count = 0;
  }
  private n = 0;
  begin() {
    this.n = 0;
  }
  add(s: Sole) {
    if (this.n >= MOST) return;
    const { wide, dark } = cast(s);
    if (dark < 0.01) return;
    // lies on the ground, flatter from front to back, as seen from where the audience sits
    this.m.makeScale(wide, 1, wide * 0.72).setPosition(s.x, 0.018, s.z);
    this.mesh.setMatrixAt(this.n, this.m);
    this.dark.setX(this.n++, dark);
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = this.dark.needsUpdate = true;
  }
}
