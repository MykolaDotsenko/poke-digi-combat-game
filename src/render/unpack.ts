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

/** Reads a packed model from the folder of assets. */
export async function load(path: string) {
  let buf = await bytes(path); // a host may have unpacked it on the way
  if (buf[0] === 0x1f && buf[1] === 0x8b)
    buf = new Uint8Array(
      await new Response(new Blob([buf as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
    );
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
