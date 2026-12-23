// Adds lighter versions of every mesh to the packed models: node tools/lighten.mjs src/assets/models/*.glb.gz src/assets/arena/*.glb.gz
// Only lists of triangles are added; the points stay shared, so a lighter version costs next to nothing in memory.
// Shadows, stone, the young at the back of the ring and weak devices use them. Running it twice changes nothing.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

/** Shares of the triangles that remain. */
const SHARES = [0.5, 0.2];
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]);
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 },
  KIND = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };

for (const file of process.argv.slice(2)) {
  const glb = gunzipSync(readFileSync(file)),
    jl = glb.readUInt32LE(12),
    json = JSON.parse(glb.toString('utf8', 20, 20 + jl)),
    bl = glb.readUInt32LE(20 + jl),
    bin = glb.subarray(28 + jl, 28 + jl + bl);
  if (json.meshes.some((m) => m.primitives.some((p) => p.extras?.lods))) {
    console.log(file, 'has been here already');
    continue;
  }
  const read = (i) => {
    const a = json.accessors[i],
      v = json.bufferViews[a.bufferView],
      n = SIZE[a.type],
      T = KIND[a.componentType],
      stride = v.byteStride ?? n * T.BYTES_PER_ELEMENT,
      at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0),
      out = new Float32Array(a.count * n),
      d = new DataView(bin.buffer, bin.byteOffset + at);
    const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[
        a.componentType
      ],
      top = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1;
    for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) out[k * n + j] = d[get](k * stride + j * T.BYTES_PER_ELEMENT, true) / top;
    return { data: out, n, count: a.count };
  };
  const extra = [];
  let size = bin.length,
    line = [];
  for (const m of json.meshes)
    for (const p of m.primitives) {
      if (p.indices === undefined) continue;
      const all = new Uint32Array(read(p.indices).data);
      if (all.length < 900) continue;
      const pos = read(p.attributes.POSITION),
        nor = p.attributes.NORMAL !== undefined && read(p.attributes.NORMAL),
        col = p.attributes.COLOR_0 !== undefined && read(p.attributes.COLOR_0),
        w = (nor ? 3 : 0) + (col ? 3 : 0),
        at = new Float32Array(pos.count * w);
      for (let i = 0; i < pos.count; i++) {
        let k = i * w;
        if (nor) for (let j = 0; j < 3; j++) at[k++] = nor.data[i * nor.n + j];
        if (col) for (let j = 0; j < 3; j++) at[k++] = col.data[i * col.n + j];
      }
      p.extras = {
        ...p.extras,
        lods: SHARES.map((share, s) => {
          const goal = Math.floor((all.length * share) / 3) * 3,
            [idx] = MeshoptSimplifier.simplifyWithAttributes(
              all,
              pos.data,
              3,
              at,
              w,
              [...(nor ? [0.4, 0.4, 0.4] : []), ...(col ? [0.3, 0.3, 0.3] : [])],
              null,
              goal,
              s ? 0.04 : 0.015,
              s ? ['Prune'] : [],
            );
          const small = pos.count < 65536,
            T = small ? Uint16Array : Uint32Array,
            data = new T(idx),
            pad = (4 - (size % 4)) % 4;
          size += pad;
          extra.push(Buffer.alloc(pad), Buffer.from(data.buffer));
          json.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: data.byteLength, target: 34963 });
          size += data.byteLength;
          json.accessors.push({
            bufferView: json.bufferViews.length - 1,
            componentType: small ? 5123 : 5125,
            count: idx.length,
            type: 'SCALAR',
          });
          line.push(`${idx.length / 3}/${all.length / 3}`);
          return json.accessors.length - 1;
        }),
      };
    }
  const pad = (4 - (size % 4)) % 4;
  json.buffers[0].byteLength = size + pad;
  let text = Buffer.from(JSON.stringify(json));
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
  const body = Buffer.concat([bin, ...extra, Buffer.alloc(pad)]),
    head = Buffer.alloc(20),
    mid = Buffer.alloc(8);
  head.write('glTF');
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(28 + text.length + body.length, 8);
  head.writeUInt32LE(text.length, 12);
  head.write('JSON', 16);
  mid.writeUInt32LE(body.length, 0);
  mid.write('BIN\0', 4);
  const out = gzipSync(Buffer.concat([head, text, mid, body]), { level: 9 });
  console.log(file.split('/').pop(), readFileSync(file).length, '->', out.length, line.join(' '));
  if (!process.env.DRY) writeFileSync(file, out);
}
