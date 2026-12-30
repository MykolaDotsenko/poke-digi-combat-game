import * as THREE from 'three/webgpu';
import { mx_worley_noise_float, positionGeometry } from 'three/tsl';
import { featured } from './skin/features';

/**
 * Everything that makes a picture cheaper without changing it.
 * tools/lighten.mjs stores two shorter lists of triangles with every mesh; the points are shared by all of them.
 */
type N = any;
/** Objects on this layer are seen by the lamp that casts shadows, and by nothing else. */
const SHADE = 1;
export type Detail = 0 | 1 | 2;

/** The lists of a loaded geometry, fetched once by `load`. */
interface Lists {
  lists?: THREE.BufferAttribute[];
}
const listOf = (g: THREE.BufferGeometry, d: Detail) => (d ? (g.userData as Lists).lists?.[d - 1] : undefined) ?? g.index;
/** The same points with fewer triangles: 1 = about a half, 2 = about a fifth. Meshes too small to have a lighter version are returned as they are. */
export function lighter(g: THREE.BufferGeometry, d: Detail): THREE.BufferGeometry {
  const index = listOf(g, d);
  if (index === g.index) return g;
  const q = new THREE.BufferGeometry();
  for (const k of Object.keys(g.attributes)) q.setAttribute(k, g.attributes[k]);
  q.setIndex(index);
  q.boundingBox = g.boundingBox;
  q.boundingSphere = g.boundingSphere;
  return q;
}

/** Parts of one body have one skeleton, not a copy each: its matrices are then worked out and sent only once. */
export function joined(meshes: THREE.SkinnedMesh[]) {
  const [a] = meshes;
  if (!a) return;
  for (const m of meshes)
    if (
      m.skeleton !== a.skeleton &&
      m.skeleton.bones.length === a.skeleton.bones.length &&
      m.skeleton.bones.every((b, i) => b === a.skeleton.bones[i] && m.skeleton.boneInverses[i].equals(a.skeleton.boneInverses[i]))
    ) {
      m.skeleton.dispose();
      m.skeleton = a.skeleton;
    }
}

/** Several parts of one body as a single mesh: `more` adds numbers that differ from part to part. The lighter lists are joined too. */
export function fuse(
  meshes: THREE.SkinnedMesh[],
  keys: string[],
  more: Record<string, (m: THREE.SkinnedMesh) => number[]> = {},
): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(),
    total = meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0),
    v = new THREE.Vector3(),
    turn = new THREE.Matrix3();
  const own = Object.keys(more),
    size = (k: string) => (own.includes(k) ? more[k](meshes[0]).length : meshes[0].geometry.attributes[k].itemSize);
  for (const k of [...keys, ...own]) {
    const n = size(k),
      out = k === 'skinIndex' ? new Uint16Array(total * n) : new Float32Array(total * n);
    let at = 0;
    for (const m of meshes) {
      const from = m.geometry.attributes[k],
        count = m.geometry.attributes.position.count,
        same = own.includes(k) ? more[k](m) : null;
      turn.getNormalMatrix(m.bindMatrix);
      for (let i = 0; i < count; i++) {
        if (same) out.set(same, at);
        else if (k === 'position')
          v.fromBufferAttribute(from, i)
            .applyMatrix4(m.bindMatrix)
            .toArray(out as Float32Array, at);
        else if (k === 'normal')
          v.fromBufferAttribute(from, i)
            .applyMatrix3(turn)
            .normalize()
            .toArray(out as Float32Array, at);
        else for (let j = 0; j < n; j++) out[at + j] = from.getComponent(i, j);
        at += n;
      }
    }
    g.setAttribute(k, new THREE.BufferAttribute(out, n));
  }
  const list = (d: Detail) => {
    const all: number[] = [];
    let base = 0;
    for (const m of meshes) {
      const idx = listOf(m.geometry, d)!;
      for (let i = 0; i < idx.count; i++) all.push(base + idx.getX(i));
      base += m.geometry.attributes.position.count;
    }
    return total < 65536 ? new THREE.Uint16BufferAttribute(all, 1) : new THREE.Uint32BufferAttribute(all, 1);
  };
  g.setIndex(list(0));
  (g.userData as Lists).lists = [list(1), list(2)];
  return g;
}

/** Eyes, teeth, cloth and stones as one mesh for the `features` material. */
export const bits = (meshes: THREE.SkinnedMesh[], hue: (m: THREE.SkinnedMesh) => number[]) => {
  const about = new Map(
    meshes.map((m) => {
      m.geometry.computeBoundingBox();
      return [m, featured((m.material as THREE.Material).name, m.geometry.boundingBox!)] as const;
    }),
  );
  return fuse(meshes, ['position', 'normal', 'skinIndex', 'skinWeight'], {
    dye: hue,
    kind: (m) => about.get(m)!.kind,
    span: (m) => about.get(m)!.span,
  });
};

/** One plain body that only the lamp sees. The visible parts then cast nothing. `gone` = height below which an echo has fallen apart. */
export function shade(meshes: THREE.SkinnedMesh[], cache: Record<string, THREE.BufferGeometry>, gone?: N): THREE.SkinnedMesh | undefined {
  const cast = meshes.filter((m) => m.castShadow);
  for (const m of cast) m.castShadow = false;
  if (!cast.length) return;
  let g = cache.shade as THREE.BufferGeometry | undefined;
  if (!g) {
    const all = fuse(cast, ['position', 'skinIndex', 'skinWeight']);
    g = lighter(all, 2);
    cache.shade = g;
  }
  const m = new THREE.MeshBasicNodeMaterial();
  if (gone) {
    const p: N = positionGeometry;
    m.maskNode = p.y.add(mx_worley_noise_float(p.mul(8)).mul(0.55)).greaterThan(gone);
  }
  const o = new THREE.SkinnedMesh(g, m);
  o.bind(cast[0].skeleton, new THREE.Matrix4());
  o.frustumCulled = false;
  o.castShadow = true;
  o.layers.set(SHADE);
  cast[0].parent!.add(o);
  return o;
}
/** Lets a lamp see the plain bodies. */
export const reveal = (l: THREE.DirectionalLight) => {
  l.shadow.camera.layers.enable(SHADE);
};

/** Marks what moves by itself or changes its shape, so that it is left out of the welding and the thinning below. */
export const loose = <T extends THREE.Object3D>(o: T): T => {
  o.userData.loose = true;
  return o;
};
/** Materials that read only places in the world may be shared by one welded mesh. */
export const weldable = <T extends THREE.Material>(m: T): T => {
  m.userData.weld = true;
  return m;
};

/**
 * Welds the still stones of an arena: one mesh for each material and one for all their shadows.
 * Pebbles take the shortest list of triangles, the rest the middle one; the relief comes from the texture anyway.
 */
export function weld(root: THREE.Group) {
  root.updateMatrixWorld(true);
  const sets = new Map<THREE.Material, THREE.Mesh[]>(),
    free = (o: THREE.Object3D | null): boolean => !o || o === root || (!o.userData.loose && free(o.parent));
  root.traverse((o) => {
    const m = o as THREE.InstancedMesh;
    if (!m.isMesh || m.isInstancedMesh || !m.visible) return;
    const q = m.material as THREE.Material;
    if (!q.userData?.weld || !free(m)) return;
    if (!sets.has(q)) sets.set(q, []);
    sets.get(q)!.push(m);
  });
  const back = root.matrixWorld.clone().invert(),
    v = new THREE.Vector3(),
    turn = new THREE.Matrix3(),
    at = new THREE.Matrix4();
  const join = (list: THREE.Mesh[], keys: string[], pick: (m: THREE.Mesh) => Detail) => {
    const pos: Record<string, Float32Array> = {},
      idx: number[] = [];
    let base = 0;
    const used = list.map((m) => {
      const i = listOf(m.geometry, pick(m)),
        src = i ? Array.from(i.array) : Array.from({ length: m.geometry.attributes.position.count }, (_, k) => k),
        map = new Map<number, number>();
      for (const k of src) {
        let n = map.get(k);
        if (n === undefined) {
          n = base + map.size;
          map.set(k, n);
        }
        idx.push(n);
      }
      base += map.size;
      return map;
    });
    for (const k of keys) pos[k] = new Float32Array(base * (k === 'color' ? 4 : 3));
    list.forEach((m, n) => {
      at.multiplyMatrices(back, m.matrixWorld);
      turn.getNormalMatrix(at);
      const a = m.geometry.attributes;
      for (const [from, to] of used[n])
        for (const k of keys) {
          if (k === 'position')
            v.fromBufferAttribute(a.position, from)
              .applyMatrix4(at)
              .toArray(pos[k], to * 3);
          else if (k === 'normal')
            v.fromBufferAttribute(a.normal, from)
              .applyMatrix3(turn)
              .normalize()
              .toArray(pos[k], to * 3);
          else for (let j = 0; j < 4; j++) pos[k][to * 4 + j] = j < a[k].itemSize ? a[k].getComponent(from, j) : 1;
        }
      // A mirrored piece would be welded inside out.
      if (at.determinant() < 0) throw new Error('A mirrored stone cannot be welded');
    });
    const g = new THREE.BufferGeometry();
    for (const k of keys) g.setAttribute(k, new THREE.BufferAttribute(pos[k], k === 'color' ? 4 : 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  };
  const wide = (m: THREE.Mesh) => {
    m.geometry.boundingSphere ?? m.geometry.computeBoundingSphere();
    return m.geometry.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis();
  };
  const dark: THREE.Mesh[] = [];
  for (const [mat, list] of sets) {
    for (const m of list) if (m.castShadow) dark.push(m);
    const w = new THREE.Mesh(
      join(list, list[0].geometry.attributes.color ? ['position', 'normal', 'color'] : ['position', 'normal'], (m) =>
        wide(m) < 0.5 ? 2 : 1,
      ),
      mat,
    );
    w.receiveShadow = true;
    w.matrixAutoUpdate = false;
    root.add(w);
  }
  if (dark.length) {
    const w = new THREE.Mesh(
      join(dark, ['position'], () => 2),
      new THREE.MeshBasicNodeMaterial(),
    );
    w.castShadow = true;
    w.layers.set(SHADE);
    w.matrixAutoUpdate = false;
    root.add(w);
  }
  for (const list of sets.values()) for (const m of list) m.removeFromParent();
}

/** What `slim` gives back: a way to choose how much is drawn, and the lists it made. */
export interface Slim {
  /** `share` = how rich the picture is, 0..1; the same number that thins out the grass. */ set(share: number): void;
  free(): void;
}
/** Triangles that nobody would miss: `d` for something `far` metres behind the ring and `wide` metres large. */
export const detailAt = (share: number, far: number, wide: number): Detail => {
  const small = wide < 0.6 ? 1 : 0,
    away = far > 24 ? 2 : far > 9 ? 1 : 0,
    plain = share > 0.6 ? 0 : share > 0.4 ? 1 : 2;
  return Math.min(2, Math.max(plain, away, plain && small + plain)) as Detail;
};
/**
 * Everything of an arena that stands by itself, because it sways or glows on its own, takes a list of triangles that suits its distance
 * and the device. Its shadow always comes from the shortest one: a twin that only the lamp sees.
 */
export function slim(root: THREE.Group): Slim {
  root.updateMatrixWorld(true);
  const all: { m: THREE.Mesh; g: THREE.BufferGeometry[]; far: number; wide: number }[] = [],
    made = new Set<THREE.BufferGeometry>(),
    kept = new Map<THREE.BufferGeometry, THREE.BufferGeometry[]>(),
    at = new THREE.Vector3(),
    found: THREE.Mesh[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !m.userData.loose && (m.geometry.userData as Lists).lists?.length) found.push(m);
  });
  for (const m of found) {
    let g = kept.get(m.geometry);
    if (!g) {
      kept.set(m.geometry, (g = [m.geometry, lighter(m.geometry, 1), lighter(m.geometry, 2)]));
      for (const q of g) made.add(q);
    }
    const many = m as THREE.InstancedMesh;
    m.geometry.boundingSphere ?? m.geometry.computeBoundingSphere();
    const wide = m.geometry.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis();
    // a row of many things is as near as its middle
    if (many.isInstancedMesh)
      at.copy((many.boundingSphere ?? (many.computeBoundingSphere(), many.boundingSphere!)).center).applyMatrix4(m.matrixWorld);
    else at.setFromMatrixPosition(m.matrixWorld);
    all.push({ m, g, far: -at.z, wide });
    if (!m.castShadow || g[2] === g[0]) continue;
    m.castShadow = false;
    const twin = many.isInstancedMesh ? new THREE.InstancedMesh(g[2], m.material, many.count) : new THREE.Mesh(g[2], m.material);
    if (many.isInstancedMesh) {
      (twin as THREE.InstancedMesh).instanceMatrix = many.instanceMatrix;
      (twin as THREE.InstancedMesh).boundingSphere = many.boundingSphere;
    }
    twin.castShadow = true;
    twin.frustumCulled = m.frustumCulled;
    twin.layers.set(SHADE);
    m.add(twin);
  }
  return {
    set(share) {
      for (const { m, g, far, wide } of all) m.geometry = g[detailAt(share, far, wide)];
    },
    free() {
      for (const g of made) g.dispose();
    },
  };
}
