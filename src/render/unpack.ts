import * as THREE from 'three/webgpu';
import { bytes } from '../depot';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Reads packed models and pictures without making the page stand still. */

const unpacked = new WeakMap<THREE.Texture, Promise<void>>();
/** Unpacks a picture on another thread. Otherwise the page would stand still while the graphics driver asks for its pixels. */
export function unpack(t: THREE.Texture): Promise<void> {
  let p = unpacked.get(t);
  if (!p) {
    p = createImageBitmap(t.image as HTMLImageElement, {
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
      imageOrientation: t.flipY ? 'flipY' : 'none',
    }).then(
      (b) => {
        t.image = b;
        t.flipY = false;
        t.needsUpdate = true;
        t.addEventListener('dispose', () => b.close());
      },
      () => {
        /* an old browser unpacks it by itself */
      },
    );
    unpacked.set(t, p);
  }
  return p;
}

/** How tools/pack.mjs wrote a list: `d` = differences between neighbours, `n` = distance to the newest point; `w` bytes a number, `n` numbers a row. */
interface Packed {
  f: 'd' | 'n';
  w: 1 | 2 | 4;
  n: number;
  l: number;
}
/** Turns the differences back into numbers, in place. */
export function restore(glb: Uint8Array) {
  const head = new DataView(glb.buffer, glb.byteOffset),
    text = head.getUint32(12, true),
    views = (
      JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + text))) as {
        bufferViews: { byteOffset?: number; extras?: Packed }[];
      }
    ).bufferViews;
  for (const { byteOffset = 0, extras } of views) {
    if (!extras?.f) continue;
    const { f, w, n: parts, l } = extras,
      raw = glb.subarray(28 + text + byteOffset, 28 + text + byteOffset + l),
      from = raw.slice(),
      count = l / w,
      rows = count / parts,
      bits = w * 8;
    let was = 0;
    for (let k = 0; k < count; k++) {
      let v = 0;
      for (let b = 0; b < w; b++) v |= from[b * count + k] << (b * 8);
      const row = k % rows,
        part = (k - row) / rows;
      if (f === 'd') was = (row ? was : 0) + ((v >>> 1) ^ -(v & 1));
      const x = f === 'd' ? was : was - v;
      if (f === 'n' && !v) was++;
      for (let b = 0, at = (row * parts + part) * w; b * 8 < bits; b++) raw[at + b] = x >>> (b * 8);
    }
  }
  return glb;
}

/** Reads a packed model from the folder of assets. */
export async function load(path: string) {
  let buf = await bytes(path); // a host may have unpacked it on the way
  if (buf[0] === 0x1f && buf[1] === 0x8b)
    buf = new Uint8Array(
      await new Response(new Blob([buf as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
    );
  restore(buf);
  const loader = new GLTFLoader();
  // Decode textures through <img>: hosts with a strict security policy refuse fetch(), even for blobs.
  loader.register((parser) => {
    (parser as unknown as { textureLoader: THREE.Loader }).textureLoader = new THREE.TextureLoader(loader.manager);
    return { name: 'img-textures' };
  });
  const gltf = await loader.parseAsync(buf.buffer as ArrayBuffer, ''),
    jobs: Promise<void>[] = [];
  gltf.scene.traverse((o) => {
    const u = (o as THREE.Mesh).geometry?.userData;
    if (u?.lods && !u.lists)
      jobs.push(
        Promise.all((u.lods as number[]).map((i) => gltf.parser.getDependency('accessor', i))).then((l) => {
          u.lists = l;
        }),
      );
  });
  gltf.scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    for (const t of [m?.map, m?.normalMap]) if (t) jobs.push(unpack(t));
  });
  await Promise.all(jobs);
  return gltf;
}
