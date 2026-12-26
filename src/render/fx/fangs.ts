import * as THREE from 'three/webgpu';
import { mix, mx_noise_float, positionLocal, smoothstep, vec3 } from 'three/tsl';
import { Resin } from './resin';
import type { N } from './pool';

/** Stone fangs that burst from the floor. */
export class Fangs extends Resin {
  protected fangs: { x: number; z: number; tall: number; lean: number; turn: number; t: number; hold: number }[] = [];
  protected fang = this.stone();
  protected fo = new THREE.Object3D();
  protected nextFang = 0;
  protected stone() {
    // A crooked, faceted tooth, still glowing where it left the ground.
    const g = new THREE.ConeGeometry(0.21, 1, 6, 5),
      p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + 0.5,
        a = Math.atan2(p.getZ(i), p.getX(i)),
        k = 1 + 0.22 * Math.sin(a * 3 + y * 7) + 0.12 * Math.sin(a * 5 - y * 11);
      p.setXYZ(i, p.getX(i) * k + y * y * 0.16, y, p.getZ(i) * k);
    }
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    const m = new THREE.MeshStandardNodeMaterial({ color: '#4a3c46', roughness: 0.82 }),
      q: N = positionLocal,
      crack: N = smoothstep(0.1, 0.0, mx_noise_float(q.mul(vec3(9, 5, 9))).abs());
    m.emissiveNode = mix(vec3(2.6, 0.5, 0.06), vec3(1.2, 0.12, 0.01), smoothstep(0, 0.5, q.y)).mul(
      smoothstep(0.55, 0, q.y)
        .mul(0.6)
        .add(crack.mul(smoothstep(1, 0.1, q.y))),
    );
    const mesh = new THREE.InstancedMesh(flat, m, 16);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    this.group.add(mesh);
    const o = new THREE.Object3D();
    o.scale.setScalar(0);
    o.updateMatrix();
    for (let i = 0; i < 16; i++) mesh.setMatrixAt(i, o.matrix);
    return mesh;
  }
  spike(x: number, dir: number, tall: number, wait: number, hold = 0.55) {
    this.fangs[this.nextFang] = {
      x,
      z: (Math.random() - 0.5) * 0.3,
      tall: tall * (0.9 + Math.random() * 0.2),
      lean: -dir * (0.2 + Math.random() * 0.16),
      turn: dir > 0 ? Math.random() * 0.5 : Math.PI + Math.random() * 0.5,
      t: -wait,
      hold,
    };
    this.nextFang = (this.nextFang + 1) % 16;
  }
  protected growFangs(dt: number) {
    if (!this.fangs.some(Boolean)) return;
    this.fangs.forEach((f, i) => {
      if (!f) return;
      const was = f.t;
      f.t += dt;
      if (was <= 0 && f.t > 0) {
        this.pillar(f.x, 3, 0.42);
        this.debris(f.x, 5);
        this.scar(f.x, 0.1, 0.6, 0.3, '#ff8a2a', 0.8);
        this.dust(f.x, 4, 0.8);
      }
      const up = Math.max(0, Math.min(1, f.t / 0.07)),
        gone = Math.max(0, (f.t - f.hold) / 0.22),
        h = f.tall * (up * (1 + 0.16 * Math.sin(Math.min(1, f.t / 0.16) * Math.PI))) * Math.max(0, 1 - gone);
      if (gone > 0 && f.t - dt <= f.hold) this.debris(f.x, 5);
      this.fo.position.set(f.x, -0.04, f.z);
      this.fo.rotation.set(0, f.turn, f.lean, 'ZYX');
      this.fo.scale.set(h > 0 ? f.tall : 0, h, h > 0 ? f.tall : 0);
      this.fo.updateMatrix();
      this.fang.setMatrixAt(i, this.fo.matrix);
      if (gone >= 1) delete this.fangs[i];
    });
    this.fang.instanceMatrix.needsUpdate = true;
  }
}
