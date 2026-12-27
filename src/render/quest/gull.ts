import * as THREE from 'three/webgpu';

/** A gull: five feathers would be too many, so it is two wings and an opinion. */
export function gull() {
  const at: number[] = [],
    tint: number[] = [],
    tri = (pts: number[][], c: number[][]) => pts.forEach((p, i) => (at.push(...p), tint.push(...(c[i] ?? c[0])))),
    white = [0.95, 0.97, 1],
    grey = [0.55, 0.62, 0.72],
    ink = [0.1, 0.1, 0.14];
  for (const s of [1, -1]) {
    tri(
      [
        [0.12, 0.02, 0],
        [0.1, 0.02, s * 0.3],
        [-0.12, 0.01, s * 0.02],
      ],
      [white, grey, white],
    );
    tri(
      [
        [0.1, 0.02, s * 0.3],
        [-0.06, 0.02, s * 0.62],
        [-0.12, 0.01, s * 0.02],
      ],
      [grey, ink, grey],
    );
    tri(
      [
        [0.27, 0.01, 0],
        [0, 0, s * 0.07],
        [-0.3, 0.01, 0],
      ],
      [white],
    );
  }
  tri(
    [
      [0.27, 0.01, 0],
      [0, -0.09, 0],
      [-0.3, 0.01, 0],
    ],
    [white],
  );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  g.computeVertexNormals();
  return g;
}
