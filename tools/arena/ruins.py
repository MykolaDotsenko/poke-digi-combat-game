"""Builds the broken masonry of the arena in Blender: python tools/arena/ruins.py OUT.glb   Needs: bpy, numpy
Vertex colour R = shadow baked by Cycles, G = worn edges, B = bronze."""
import math, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector, noise

OUT = sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); rng = np.random.default_rng(4); scene = bpy.context.scene


def lathe(profile, sides, flute=0, depth=0, per=1):
    """profile = [(radius, height, bronze)]; flute = number of grooves."""
    n = sides * per; vs, fs, met = [], [], []
    for r, z, b in profile:
        for i in range(n):
            a = i / n * 2 * math.pi; q = r
            if flute and b == 2: q -= depth * max(0, math.sin(a * flute)) ** .6 if math.sin(a * flute) > 0 else 0
            vs.append((math.cos(a) * q, math.sin(a) * q, z)); met.append(1 if b == 1 else 0)
    for j in range(len(profile) - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; fs.append((a, b, b + n, a + n))
    fs.append(tuple(range(n - 1, -1, -1))); fs.append(tuple((len(profile) - 1) * n + i for i in range(n)))
    return vs, fs, met


def make(name, vs, fs, met, cut=None, rough=.05, cell=.055, tris=5200, chip=.05):
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if cut:                                        # break the top off along a rough plane
        b = bmesh.new(); b.from_mesh(me); p, nrm = cut; r = bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=p, plane_no=nrm, clear_outer=True); bmesh.ops.contextual_create(b, geom=[e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]); b.to_mesh(me); b.free()
    metal = [(Vector(v), m) for v, m in zip(vs, met) if m]
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = cell; bpy.ops.object.modifier_apply(modifier='r'); me = o.data; me.update()
    nr = [v.normal.copy() for v in me.vertices]; zs = sorted({round(v.z, 3) for v, _ in metal}); off = Vector((rng.random() * 50, rng.random() * 50, 3))
    from mathutils import kdtree
    kd = kdtree.KDTree(max(1, len(metal))); [kd.insert(v, i) for i, (v, _) in enumerate(metal)]; kd.balance(); isb = []
    for v, n in zip(me.vertices, nr):
        b = metal and kd.find(v.co)[2] < .1; isb.append(1. if b else 0.); q = v.co + off
        d = noise.fractal(q * 1.6, 1, 2, 5) * rough + noise.fractal(q * 7, 1, 2, 3) * rough * .22; c = noise.noise(q * 2.3) * .6 + noise.noise(q * 5.1) * .4
        v.co += n * (d * (.25 if b else 1) - (max(0, c - .22) * chip * 5 if not b else 0))
    a = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT')
    for i, b in enumerate(isb): a.data[i].color = (1, 0, b, 1)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / (len(me.polygons) * 2)); bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.shade_smooth(); o.select_set(False); return o


def pillar(name, h, cut=None, tris=5200):
    p = [(.92, 0, 0), (.92, .34, 0), (.84, .42, 0), (.84, .52, 0), (.70, .60, 1), (.70, .70, 1), (.60, .78, 0), (.56, .95, 2)]
    for i in range(1, 12): z = .95 + (h - 1.95) * i / 12; p.append((.56 - .08 * i / 12, z, 2))
    p += [(.48, h - 1.0, 2), (.52, h - .92, 0), (.60, h - .86, 1), (.60, h - .76, 1), (.52, h - .70, 0), (.60, h - .50, 0), (.82, h - .34, 0), (.88, h - .30, 0), (.88, h, 0)]
    return make(name, *lathe(p, 12, 12, .085, 6), cut=cut, tris=tris)


pillar('pillarA', 6.2); pillar('pillarB', 6.2, ((0, 0, 3.0), (.55, .25, 1)), 3600); pillar('pillarC', 6.2, ((0, 0, 1.9), (-.35, .5, 1)), 3000)
# plinth for the guardians
def box(w, d, z0, z1, b=0): return [(-w, -d, z0, b), (w, -d, z0, b), (w, d, z0, b), (-w, d, z0, b), (-w, -d, z1, b), (w, -d, z1, b), (w, d, z1, b), (-w, d, z1, b)]
vs, fs, met = [], [], []
for w, z0, z1, b in [(1.35, 0, .35, 0), (1.18, .3, .55, 0), (1.05, .5, 1.75, 0), (1.12, 1.55, 1.68, 1), (1.25, 1.72, 2.05, 0)]:
    k = len(vs); q = box(w, w, z0, z1, b); vs += [v[:3] for v in q]; met += [0] * 8; fs += [tuple(k + i for i in f) for f in [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]]
make('plinth', vs, fs, met, tris=4200, chip=.045)
# boulders and the crag the ring stands on
for k, (s, t) in enumerate([(1, 700), (.8, 500), (1.2, 700)]):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=.5); o = bpy.context.object; me = o.data; vs = [tuple(Vector((v.co.x * s, v.co.y * .8, v.co.z * .7))) for v in me.vertices]; fs = [tuple(p.vertices) for p in me.polygons]; bpy.data.objects.remove(o)
    vs = [tuple(Vector(v) * (1 + .35 * noise.cell(Vector(v) * 2.4 + Vector((k * 7, 1, 1)))) ) for v in vs]; make(f'rock{k}', vs, fs, [0] * len(vs), tris=t, cell=.035, rough=.06)
p = []
for i in range(15):
    t = i / 14; p.append((9.35 - 1.1 * t - 5.6 * t ** 2.2 + .5 * math.sin(t * 17), -.02 - t * 13, 0))
o = make('crag', *lathe(p[::-1], 48, per=1), tris=9000, cell=.24, rough=.55, chip=.22)

# baked shadow in the hollows
scene.render.engine = 'CYCLES'; scene.cycles.samples = 48; scene.cycles.use_denoising = False; w = bpy.data.worlds.new('w'); scene.world = w; w.light_settings.distance = 1.2
for i, o in enumerate([o for o in scene.objects if o.type == 'MESH']): o.location.x = i * 40
for o in [o for o in scene.objects if o.type == 'MESH']:
    me = o.data; ao = me.color_attributes.new('ao', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color = ao; m = bpy.data.materials.new('m'); me.materials.clear(); me.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    n = len(me.vertices); curve = np.zeros(n); cnt = np.zeros(n)
    for e in me.edges: a, b = e.vertices; d = (me.vertices[b].co - me.vertices[a].co); l = d.length + 1e-6; k = (me.vertices[a].normal - me.vertices[b].normal).dot(-d) / l; curve[a] += k; curve[b] += k; cnt[a] += 1; cnt[b] += 1
    curve /= np.maximum(cnt, 1); C = me.color_attributes['Col']
    for i in range(n): C.data[i].color = (ao.data[i].color[0], min(1, max(0, curve[i] * 1.6)), C.data[i].color[2], 1)
    me.color_attributes.remove(ao); me.color_attributes.active_color = C; me.color_attributes.render_color_index = 0; me.materials.clear(); o.location.x = 0; print('BUILT', o.name, len(me.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_texcoords=False, export_yup=True)
