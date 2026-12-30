import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { Arms } from '../src/render/pup/arms';
import { put, rest, type Pose } from '../src/render/pup/pose';

/** Two arms of three bones each, hanging down; x = ahead, y = up, and the left side of a beast lies at z < 0. */
function body() {
  const bones = new Map<string, THREE.Object3D>(),
    root = new THREE.Object3D();
  for (const [s, z] of [
    ['L', -0.2],
    ['R', 0.2],
  ] as const) {
    let on = root;
    ['wing', 'palm', 'fing', 'end'].forEach((n, i) => {
      const o = new THREE.Object3D();
      o.position.set(0, i ? -0.12 : 0.4, i ? 0 : z);
      on.add(o);
      on = o;
      bones.set(n + s, o);
    });
  }
  const D = Math.PI / 180,
    arms = new Arms();
  return (p: Pose, facing = 1) => {
    for (let i = 0; i < 90; i++)
      arms.pose(
        (n, z, y, x) => bones.get(n)?.quaternion.setFromEuler(new THREE.Euler(x * D, y * D, z * D)),
        put(rest(), p),
        facing,
        0,
        1,
        false,
      );
    root.updateMatrixWorld(true);
    const at = (s: string) => bones.get('end' + s)!.getWorldPosition(new THREE.Vector3());
    return { L: at('L'), R: at('R') };
  };
}
describe('arms of the young', () => {
  it('open to the sides, away from the body, and above the shoulders when they are asked to', () => {
    const pose = body(),
      wide = pose({ wing: 0.9 });
    expect(wide.L.z).toBeLessThan(-0.45);
    expect(wide.R.z).toBeGreaterThan(0.45);
    const high = pose({ wing: 1.4 });
    expect(high.L.y).toBeGreaterThan(0.5);
    expect(high.R.y).toBeGreaterThan(0.5);
  });
  it('strike ahead with the arm nearer to those who watch, whichever way it looks', () => {
    const pose = body(),
      right = pose({ nearOut: 95 });
    expect(right.R.x).toBeGreaterThan(0.3);
    expect(right.L.x).toBeLessThan(0.1);
    const left = body()({ nearOut: 95 }, -1);
    expect(left.L.x).toBeGreaterThan(0.3);
    expect(left.R.x).toBeLessThan(0.1);
  });
  it('go straight up ahead and open there', () => {
    const { L, R } = body()({ nearOut: 160, farOut: 160, wing: -0.3 });
    expect(L.y).toBeGreaterThan(0.6);
    expect(R.y).toBeGreaterThan(0.6);
    expect(L.z).toBeLessThan(-0.25);
    expect(R.z).toBeGreaterThan(0.25);
  });
  it('cover the face with bent elbows', () => {
    const { L, R } = body()({ nearOut: 74, farOut: 80, elbow: 66 });
    for (const v of [L, R]) {
      expect(v.x).toBeGreaterThan(0.1);
      expect(v.y).toBeGreaterThan(0.45);
    }
  });
});
