"""Bakes soft shadow and collects roughness and metal of a sculpt into one map.  Needs: bpy, numpy, pillow
Usage: python tools/bake_surface.py RAW.glb SLIM.glb OUT.webp [SIZE]     R = shadow in the folds, G = roughness, B = metal"""
import io, json, os, struct, sys, tempfile
import bpy
import numpy as np
from PIL import Image
raw, slim, out = sys.argv[1:4]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 1024
d = open(raw, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20 + n]); body = d[28 + n:]
i = g['textures'][g['materials'][0]['pbrMetallicRoughness']['metallicRoughnessTexture']['index']]; i = i.get('source', i.get('extensions', {}).get('EXT_texture_webp', {}).get('source')); v = g['bufferViews'][g['images'][i]['bufferView']]; o = v.get('byteOffset', 0)
mr = np.asarray(Image.open(io.BytesIO(body[o:o + v['byteLength']])).convert('RGB').resize((N, N), Image.LANCZOS))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=slim); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 40; s.cycles.use_denoising = False
w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = .55; im = bpy.data.images.new('ao', N, N)
mesh = max((o for o in s.objects if o.type == 'MESH'), key=lambda o: len(o.data.polygons)); m = bpy.data.materials.new('b'); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t; mesh.data.materials.clear(); mesh.data.materials.append(m)
bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True); bpy.context.view_layer.objects.active = mesh; s.render.bake.margin = 12; bpy.ops.object.bake(type='AO')
ao = (np.array(im.pixels[:], 'f4').reshape(N, N, 4)[::-1, :, 0] * 255).astype('u1')
from PIL import ImageFilter
ao = np.asarray(Image.fromarray(ao).filter(ImageFilter.GaussianBlur(1.1)))
Image.fromarray(np.dstack([ao, mr[..., 1], mr[..., 2]])).save(out, quality=80, method=6); print('BUILT', out, os.path.getsize(out) // 1024, 'KB', 'rough', mr[..., 1].mean(), 'metal', mr[..., 2].mean())
