import * as THREE from 'three/webgpu';
import { color, smoothstep, uv } from 'three/tsl';
import type { Hazard } from '../../quest/types';
import { MM } from '../units';
import { clamp } from './puppets';

type N = any;
/** Heavy things from above, each with the shadow that warns of it. */
export class Falls {
  private list: { o: THREE.Object3D; shade: THREE.Mesh }[] = [];
  constructor(n: number, make: () => THREE.Object3D, into: THREE.Group, tint = '#0a0c12') {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }),
      d: N = uv().sub(0.5).length().mul(2);
    m.colorNode = color(tint);
    m.opacityNode = smoothstep(1, 0.35, d).mul(0.62);
    for (let i = 0; i < n; i++) {
      const shade = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.1).rotateX(-Math.PI / 2), m),
        o = make();
      o.visible = shade.visible = false;
      shade.renderOrder = 1;
      into.add(shade);
      this.list.push({ o, shade });
    }
  }
  /** One of them, for the first look. */
  get first() {
    return [this.list[0].o, this.list[0].shade];
  }
  /** `floor` = height of the ground at a place, metres. */
  show(hazards: readonly Hazard[], floor: (x: number) => number, flip = Math.PI, size = 1.05) {
    const all = hazards.filter((h) => h.kind === 'cone');
    this.list.forEach(({ o, shade }, i) => {
      const h = all[i];
      o.visible = shade.visible = !!h;
      if (!h) return;
      const x = h.x * MM,
        low = floor(x),
        high = h.y * MM - low;
      o.position.set(x, h.y * MM + 0.1, 0);
      o.rotation.set(h.t * 0.13, h.t * 0.09 + i, flip + 0.3 * Math.sin(h.t * 0.2));
      o.scale.setScalar(size);
      shade.position.set(x, low + 0.06, 0);
      shade.scale.setScalar(1.15 - 0.6 * clamp(high / 9));
    });
  }
}
