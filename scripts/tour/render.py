# Builds a photo-real interior from a Skyland tour layout and renders one
# equirectangular panorama per tour stop with Cycles.
# Usage: python render.py <listingKey> <outDir> [stopIds,comma] [samples] [width]
# Env: TOUR_ASSETS (Poly Haven downloads), TOUR_LAYOUTS (layouts.json from layouts.ts)
import bpy, bmesh, json, math, os, sys, random, mathutils
from mathutils import Vector

ASSETS = os.environ.get('TOUR_ASSETS', '/tmp/tour/assets')
key, OUT = sys.argv[1], sys.argv[2]
ONLY = [s for s in (sys.argv[3] if len(sys.argv) > 3 else '').split(',') if s]
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 128
WIDTH = int(sys.argv[5]) if len(sys.argv) > 5 else 4096
LAT0, LAT1 = -60.0, 50.0
YAW_FIX = math.radians(float(os.environ.get('YAW_FIX', '0')))
data = json.load(open(os.environ.get('TOUR_LAYOUTS', '/tmp/tour/layouts.json')))[key]
L = data['layout']
H = L['floorHeight']
FEAT = ' '.join(data.get('features', [])).lower()
rnd = random.Random(L['seed'])
os.makedirs(OUT, exist_ok=True)

def B(px, pz, h=0.0):
    return Vector((px, -pz, h))

# ---------------------------------------------------------------- materials
_mats = {}
def tex_mat(name, tex, tile=1.0, tint=None, rough_mul=1.0, bump=1.0, metal=0.0, coat=0.0):
    k = (name, tex, tile, tint, rough_mul)
    if k in _mats: return _mats[k]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; Lk = nt.links
    p = N['Principled BSDF']
    geo = N.new('ShaderNodeNewGeometry')
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1/tile, 1/tile, 1/tile)
    Lk.new(geo.outputs['Position'], mp.inputs['Vector'])
    d = f'{ASSETS}/tex/{tex}'
    def img(fn, color):
        n = N.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f'{d}/{fn}', check_existing=True)
        n.image.colorspace_settings.name = 'sRGB' if color else 'Non-Color'
        n.projection = 'BOX'; n.projection_blend = 0.25
        Lk.new(mp.outputs['Vector'], n.inputs['Vector']); return n
    dif = img('diff.jpg', True)
    if tint:
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        Lk.new(dif.outputs['Color'], mix.inputs['A']); mix.inputs['B'].default_value = (*tint, 1)
        Lk.new(mix.outputs['Result'], p.inputs['Base Color'])
    else:
        Lk.new(dif.outputs['Color'], p.inputs['Base Color'])
    if os.path.exists(f'{d}/rough.jpg'):
        r = img('rough.jpg', False)
        mm = N.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = rough_mul
        Lk.new(r.outputs['Color'], mm.inputs[0]); Lk.new(mm.outputs[0], p.inputs['Roughness'])
    if os.path.exists(f'{d}/nor.jpg'):
        nn = img('nor.jpg', False); nm = N.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = bump
        Lk.new(nn.outputs['Color'], nm.inputs['Color']); Lk.new(nm.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Metallic'].default_value = metal
    if coat: p.inputs['Coat Weight'].default_value = coat
    _mats[k] = m; return m

def flat(name, color, rough=0.5, metal=0.0, emit=None, emit_str=0.0, coat=0.0, sheen=0.0, noise_bump=0.0):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    N = m.node_tree.nodes; p = N['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if emit:
        p.inputs['Emission Color'].default_value = (*emit, 1); p.inputs['Emission Strength'].default_value = emit_str
    if coat: p.inputs['Coat Weight'].default_value = coat
    if sheen:
        p.inputs['Sheen Weight'].default_value = sheen
    if noise_bump:
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 180; nz.inputs['Detail'].default_value = 8
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = noise_bump
        m.node_tree.links.new(nz.outputs['Fac'], bp.inputs['Height']); m.node_tree.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    _mats[name] = m; return m

def glass_mat():
    if 'glass' in _mats: return _mats['glass']
    m = bpy.data.materials.new('glass'); m.use_nodes = True
    N = m.node_tree.nodes; Lk = m.node_tree.links
    out = N['Material Output']; N.remove(N['Principled BSDF'])
    tr = N.new('ShaderNodeBsdfTransparent'); tr.inputs['Color'].default_value = (0.92, 0.95, 0.95, 1)
    gl = N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.02
    fr = N.new('ShaderNodeFresnel'); fr.inputs['IOR'].default_value = 1.52
    mx = N.new('ShaderNodeMixShader')
    geo = N.new('ShaderNodeNewGeometry'); inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
    Lk.new(geo.outputs['Backfacing'], inv.inputs[1])
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
    Lk.new(fr.outputs[0], mul.inputs[0]); Lk.new(inv.outputs[0], mul.inputs[1])
    Lk.new(mul.outputs[0], mx.inputs[0]); Lk.new(tr.outputs[0], mx.inputs[1]); Lk.new(gl.outputs[0], mx.inputs[2])
    Lk.new(mx.outputs[0], out.inputs['Surface'])
    _mats['glass'] = m; return m

def art_mat(seed):
    name = f'art{seed}'
    if name in _mats: return _mats[name]
    r = random.Random(seed)
    m = bpy.data.materials.new(name); m.use_nodes = True
    N = m.node_tree.nodes; Lk = m.node_tree.links; p = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = r.uniform(0.6, 1.6)
    nz.noise_dimensions = '4D'; nz.inputs['Detail'].default_value = 3
    for i in nz.inputs:
        if i.name == 'W': i.default_value = r.uniform(0, 50)
    Lk.new(tc.outputs['Object'], nz.inputs['Vector'])
    ramp = N.new('ShaderNodeValToRGB')
    pal = r.choice([
        [(0.85, 0.80, 0.70), (0.55, 0.42, 0.30), (0.12, 0.12, 0.12)],
        [(0.90, 0.88, 0.84), (0.33, 0.40, 0.42), (0.75, 0.62, 0.42)],
        [(0.80, 0.74, 0.66), (0.62, 0.36, 0.25), (0.20, 0.22, 0.24)],
    ])
    ramp.color_ramp.elements[0].color = (*pal[0], 1); ramp.color_ramp.elements[1].color = (*pal[2], 1)
    e = ramp.color_ramp.elements.new(0.5); e.color = (*pal[1], 1)
    ramp.color_ramp.interpolation = 'CONSTANT'
    ramp.color_ramp.elements[1].position = 0.62; e.position = 0.48
    Lk.new(nz.outputs['Fac'], ramp.inputs['Fac']); Lk.new(ramp.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.8
    _mats[name] = m; return m

FIN = L['finish']
FLOOR = {
    'stone': ('marble_01', 1.6, None, 0.35),
    'concrete': ('smooth_concrete_floor', 2.5, (0.70, 0.74, 0.78), 0.6),
    'oak': ('laminate_floor_02', 1.8, None, 0.9),
    'timber': ('wood_floor', 1.8, None, 0.9),
}[FIN]
M = {}
def mats():
    M['floor'] = tex_mat('floor', FLOOR[0], FLOOR[1], FLOOR[2], FLOOR[3], 0.6, coat=0.15 if FIN == 'stone' else 0)
    M['wall'] = tex_mat('wall', 'plastered_wall_04', 2.5, (1.0, 0.99, 0.96), 1.0, 0.25)
    M['ceiling'] = flat('ceiling', (0.92, 0.91, 0.89), 0.85)
    M['tile'] = tex_mat('tile', 'long_white_tiles', 0.7, (1.0, 1.0, 1.0), 0.6, 0.7)
    M['marble'] = tex_mat('marble', 'marble_01', 1.4, None, 0.3, 0.5, coat=0.3)
    M['garage'] = tex_mat('garagef', 'garage_floor', 3.0, (0.8, 0.8, 0.8), 0.8)
    M['deck'] = tex_mat('deck', 'plank_flooring_04', 2.0, None, 1.0)
    M['oak'] = tex_mat('oak', 'kitchen_wood', 1.5, None, 0.8)
    M['walnut'] = tex_mat('walnut', 'wood_table_001', 1.2, (0.55, 0.42, 0.32), 0.8)
    M['frame'] = flat('frame', (0.03, 0.03, 0.03), 0.35, 0.6)
    M['brass'] = flat('brass', (0.80, 0.62, 0.36), 0.25, 1.0)
    M['steel'] = flat('steel', (0.75, 0.75, 0.74), 0.22, 1.0)
    M['black'] = flat('blackmatte', (0.02, 0.02, 0.02), 0.6)
    M['blackglass'] = flat('blackglass', (0.01, 0.01, 0.01), 0.05, coat=1.0)
    M['lacquer'] = flat('lacquer', (0.80, 0.78, 0.74), 0.35)
    M['charcoal'] = flat('charcoalcab', (0.12, 0.12, 0.12), 0.45)
    M['fabric'] = flat('fabric', (0.30, 0.28, 0.25), 0.95, sheen=0.15, noise_bump=0.08)
    M['fabric_dark'] = flat('fabric_dark', (0.18, 0.18, 0.19), 0.95, sheen=0.5, noise_bump=0.08)
    M['linen'] = flat('linen', (0.52, 0.51, 0.49), 0.9, sheen=0.2, noise_bump=0.1)
    M['throw'] = flat('throw', (0.22, 0.16, 0.12), 0.95, sheen=0.5, noise_bump=0.15)
    M['rug'] = flat('rug', (0.20, 0.19, 0.17), 1.0, sheen=0.2, noise_bump=0.4)
    M['ceramic'] = flat('ceramic', (0.95, 0.95, 0.94), 0.08, coat=0.6)
    M['mirror'] = flat('mirror', (0.95, 0.95, 0.95), 0.0, 1.0)
    M['lightstrip'] = flat('lightstrip', (1, 1, 1), 0.5, emit=(1.0, 0.82, 0.62), emit_str=6)
    M['screen'] = flat('screen', (0.01, 0.01, 0.012), 0.08, coat=1.0)
    M['render'] = flat('render', (0.88, 0.87, 0.84), 0.9, noise_bump=0.3)
    M['lawn'] = flat('lawn', (0.10, 0.20, 0.06), 0.9, noise_bump=0.8)
    M['paver'] = tex_mat('paver', 'marble_01', 1.0, (0.85, 0.83, 0.80), 0.6)
    M['water'] = flat('water', (0.1, 0.35, 0.40), 0.02, coat=1.0)
    M['white_metal'] = flat('white_metal', (0.9, 0.9, 0.9), 0.3, 0.2)

# ---------------------------------------------------------------- geometry
def box(name, c, s, mat, bevel=0.0, rot=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c)
    o = bpy.context.active_object; o.name = name
    o.scale = s; o.rotation_euler[2] = math.radians(rot)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    if bevel:
        mo = o.modifiers.new('bv', 'BEVEL'); mo.width = bevel; mo.segments = 3; mo.limit_method = 'ANGLE'
    return o

def cyl(name, c, r, h, mat, verts=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=c)
    o = bpy.context.active_object; o.name = name; o.data.materials.append(mat)
    bpy.ops.object.shade_smooth(); return o

def soft(o, levels=2):
    mo = o.modifiers.new('sub', 'SUBSURF'); mo.levels = levels; mo.render_levels = levels
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth()
    return o

def pbox(name, px, pz, h0, sx, sz, sh, mat, bevel=0.0, rot=0.0):
    """Box in plan coordinates: centre px,pz; size sx (x), sz (z); from height h0, tall sh."""
    return box(name, B(px, pz, h0 + sh/2), (sx, sz, sh), mat, bevel, rot)

_model_cache = {}
def model(name, px, pz, h=0.0, rot=0.0, scale=1.0, fit=None):
    """Import a Poly Haven glTF, base at height h, rotated rot deg (0 = front faces +pz)."""
    if name not in _model_cache:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=f'{ASSETS}/models/{name}/{name}.gltf')
        objs = [o for o in bpy.data.objects if o not in before]
        col = bpy.data.collections.new('src_' + name)
        for o in objs:
            for c in o.users_collection: c.objects.unlink(o)
            col.objects.link(o)
        pts = [o.matrix_world @ Vector(c) for o in objs if o.type == 'MESH' for c in o.bound_box]
        mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
        mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
        col.instance_offset = Vector(((mn.x+mx.x)/2, (mn.y+mx.y)/2, mn.z))
        _model_cache[name] = (col, mx - mn)
    col, size = _model_cache[name]
    inst = bpy.data.objects.new(name, None); inst.instance_type = 'COLLECTION'; inst.instance_collection = col
    bpy.context.scene.collection.objects.link(inst)
    s = scale
    if fit: s = fit / max(size.x, size.y)
    inst.scale = (s, s, s); inst.location = B(px, pz, h); inst.rotation_euler[2] = math.radians(rot)
    return inst, size * s

# ---------------------------------------------------------------- walls
T = 0.07  # half wall thickness inside each room

def wall_run(name, axis, fixed, a, b, h0, openings, room_kind, side):
    """axis 'x': wall runs along x at z=fixed. openings: list of (o0,o1,bottom,top,kind)."""
    openings = sorted(openings)
    cur = a
    pieces = []
    for (o0, o1, bot, top, kind) in openings:
        if o0 > cur: pieces.append((cur, o0, 0, H))
        if bot > 0: pieces.append((o0, o1, 0, bot))
        if top < H: pieces.append((o0, o1, top, H))
        cur = max(cur, o1)
    if cur < b: pieces.append((cur, b, 0, H))
    for (s0, s1, z0, z1) in pieces:
        if s1 - s0 < 0.01 or z1 - z0 < 0.01: continue
        mid = (s0 + s1)/2; ln = s1 - s0
        mat = M['tile'] if room_kind == 'bath' else M['wall']
        if axis == 'x': pbox(name, mid, fixed, h0 + z0, ln, 2*T, z1 - z0, mat)
        else: pbox(name, fixed, mid, h0 + z0, 2*T, ln, z1 - z0, mat)
    for (o0, o1, bot, top, kind) in openings:
        mid = (o0 + o1)/2; ln = o1 - o0
        if kind in ('window', 'glass', 'slider'):
            # glass pane + slim black frame + mullions
            def P(u, h, su, sh, th, mat):
                if axis == 'x': return pbox('win', u, fixed, h, su, th, sh, mat)
                return pbox('win', fixed, u, h, th, su, sh, mat)
            P(mid, h0 + bot, ln, top - bot, 0.012, glass_mat())
            fw = 0.045
            P(mid, h0 + bot, ln, fw, 0.08, M['frame']); P(mid, h0 + top - fw, ln, fw, 0.08, M['frame'])
            P(o0 + fw/2, h0 + bot, fw, top - bot, 0.08, M['frame']); P(o1 - fw/2, h0 + bot, fw, top - bot, 0.08, M['frame'])
            n = max(1, round(ln / 1.4))
            for i in range(1, n):
                P(o0 + ln*i/n, h0 + bot, 0.035, top - bot, 0.07, M['frame'])
            if kind == 'window' and bot > 0.3:
                P(mid, h0 + bot - 0.02, ln + 0.1, 0.03, 2*T + 0.06, M['marble'])
            # light portal for cleaner interior daylight
            lt = bpy.data.lights.new('portal', 'AREA'); lt.shape = 'RECTANGLE'; lt.size = ln; lt.size_y = top - bot
            if os.environ.get('NOPORTAL'): continue
            try: lt.cycles.is_portal = True
            except Exception:
                try: lt.is_portal = True
                except Exception: pass
            lo = bpy.data.objects.new('portal', lt); bpy.context.scene.collection.objects.link(lo)
            out = {'n': -1, 's': 1, 'w': -1, 'e': 1}[side]
            if axis == 'x':
                lo.location = B(mid, fixed + out*0.12, h0 + (bot+top)/2)
                lo.rotation_euler = (math.radians(-90 if out < 0 else 90), 0, 0)
            else:
                lo.location = B(fixed + out*0.12, mid, h0 + (bot+top)/2)
                lo.rotation_euler = (0, math.radians(-90 if out < 0 else 90), 0)
        elif kind == 'door':
            th = 0.035
            if axis == 'x':
                pbox('jamb', o0 + th/2, fixed, h0, th, 2*T+0.02, top, M['oak']); pbox('jamb', o1 - th/2, fixed, h0, th, 2*T+0.02, top, M['oak'])
                pbox('jamb', mid, fixed, h0 + top - th, ln, 2*T+0.02, th, M['oak'])
            else:
                pbox('jamb', fixed, o0 + th/2, h0, 2*T+0.02, th, top, M['oak']); pbox('jamb', fixed, o1 - th/2, h0, 2*T+0.02, th, top, M['oak'])
                pbox('jamb', fixed, mid, h0 + top - th, 2*T+0.02, ln, th, M['oak'])
        elif kind == 'garage':
            for i in range(int((top - bot)/0.12)):
                if axis == 'x': pbox('slat', mid, fixed, h0 + bot + i*0.12, ln, 0.04, 0.11, M['white_metal'], 0.01)
                else: pbox('slat', fixed, mid, h0 + bot + i*0.12, 0.04, ln, 0.11, M['white_metal'], 0.01)

OPEN = {'living', 'dining', 'kitchen'}
GLAZE = {'living', 'dining', 'bedroom', 'office', 'showroom', 'lanai'}

def overlap(a0, a1, b0, b1):
    return max(a0, b0), min(a1, b1)

def build_floor(fl):
    rooms = [r for r in L['rooms'] if r['floor'] == fl]
    h0 = fl * H
    for r in rooms:
        x0, z0, x1, z1 = r['x'], r['z'], r['x'] + r['w'], r['z'] + r['d']
        k = r['kind']
        fm = {'bath': M['marble'], 'garage': M['garage'], 'lanai': M['deck']}.get(k, M['floor'])
        pbox('floor_' + r['id'], (x0+x1)/2, (z0+z1)/2, h0 - 0.1, r['w'], r['d'], 0.1, fm)
        if k != 'lanai' or True:
            pbox('ceil_' + r['id'], (x0+x1)/2, (z0+z1)/2, h0 + H, r['w'], r['d'], 0.12, M['ceiling'])
        sides = {
            'n': ('x', z0 + T, x0, x1), 's': ('x', z1 - T, x0, x1),
            'w': ('z', x0 + T, z0, z1), 'e': ('z', x1 - T, z0, z1),
        }
        for side, (axis, fixed, a, b) in sides.items():
            ops = []
            ext = r['exterior'][side]
            if ext:
                ln = b - a
                if k == 'lanai':
                    # open sides with slim columns
                    for u in (a + 0.1, b - 0.1):
                        if axis == 'x': pbox('col', u, fixed, h0, 0.14, 0.14, H, M['render'])
                        else: pbox('col', fixed, u, h0, 0.14, 0.14, H, M['render'])
                    continue
                if k == 'garage':
                    if side in ('s', 'n') and ln > 3: ops.append((a + 0.4, b - 0.4, 0.0, 2.5, 'garage'))
                elif k == 'bath': ops.append((a + ln*0.25, a + ln*0.75, 1.6, 2.3, 'window'))
                elif k in GLAZE and (L['glassWalls'] or k in ('showroom', 'lanai')):
                    ops.append((a + 0.15, b - 0.15, 0.0, H - 0.25, 'glass'))
                elif k == 'kitchen': ops.append((a + ln*0.25, a + ln*0.75, 1.05, 2.3, 'window'))
                elif k in ('storage', 'pantry'): pass
                else: ops.append((a + ln*0.2, b - ln*0.2, 0.75, 2.45, 'window'))
            else:
                # neighbours on this side
                for o in rooms:
                    if o is r: continue
                    ox0, oz0, ox1, oz1 = o['x'], o['z'], o['x'] + o['w'], o['z'] + o['d']
                    if side == 'n' and abs(oz1 - z0) < 0.05: lo, hi = overlap(x0, x1, ox0, ox1)
                    elif side == 's' and abs(oz0 - z1) < 0.05: lo, hi = overlap(x0, x1, ox0, ox1)
                    elif side == 'w' and abs(ox1 - x0) < 0.05: lo, hi = overlap(z0, z1, oz0, oz1)
                    elif side == 'e' and abs(ox0 - x1) < 0.05: lo, hi = overlap(z0, z1, oz0, oz1)
                    else: continue
                    if hi - lo < 1.0: continue
                    pair = {k, o['kind']}
                    if pair <= OPEN and 'open floor' in FEAT or pair == {'living', 'dining'}:
                        ops.append((lo + 0.25, hi - 0.25, 0.0, H - 0.3, 'open'))
                    elif 'lanai' in pair and pair & OPEN:
                        ops.append((lo + 0.2, hi - 0.2, 0.0, H - 0.3, 'slider'))
                    else:
                        m = (lo + hi)/2; ops.append((m - 0.45, m + 0.45, 0.0, 2.15, 'door'))
            # dedupe overlapping ops
            ops.sort(); clean = []
            for op in ops:
                if clean and op[0] < clean[-1][1]: continue
                clean.append(op)
            wall_run('wall', axis, fixed, a, b, h0, clean, k, side)
        furnish(r, h0)
        lights(r, h0)

# ---------------------------------------------------------------- lighting
def lights(r, h0):
    x0, z0, w, d = r['x'], r['z'], r['w'], r['d']
    nx = max(1, round(w / 1.8)); nz = max(1, round(d / 1.8))
    warm = (1.0, 0.80, 0.60)
    for i in range(nx):
        for j in range(nz):
            px = x0 + w*(i + 0.5)/nx; pz = z0 + d*(j + 0.5)/nz
            cyl('downlight', B(px, pz, h0 + H - 0.005), 0.045, 0.01, M['lightstrip'], 16)
            lt = bpy.data.lights.new('spot', 'SPOT'); lt.energy = 85 if r['kind'] != 'garage' else 40
            lt.color = warm; lt.spot_size = math.radians(110); lt.spot_blend = 0.8; lt.shadow_soft_size = 0.05
            o = bpy.data.objects.new('spot', lt); bpy.context.scene.collection.objects.link(o)
            o.location = B(px, pz, h0 + H - 0.03)
    if r['kind'] in ('living', 'bedroom', 'showroom', 'dining'):
        # cove light strip along the interior long wall
        lt = bpy.data.lights.new('fill', 'AREA'); lt.shape = 'RECTANGLE'; lt.size = w*0.8; lt.size_y = d*0.8
        lt.energy = 25 * w * d / 10; lt.color = (1.0, 0.92, 0.82)
        o = bpy.data.objects.new('fill', lt); bpy.context.scene.collection.objects.link(o)
        o.location = B(x0 + w/2, z0 + d/2, h0 + H - 0.05)

# ---------------------------------------------------------------- furniture
CLEAR = []  # camera standing spots (plan x,z) to keep free
def free(px, pz, rad):
    return all(math.hypot(px - cx, pz - cz) > rad + 0.7 for cx, cz in CLEAR)

def main_side(r):
    ex = [s for s in ('n', 's', 'e', 'w') if r['exterior'][s]]
    return ex[0] if ex else 'n'

FACE = {'n': 180, 's': 0, 'e': 90, 'w': -90}  # model rot that faces toward that side
def frame_of(r, side):
    """Return helpers to place things against the wall OPPOSITE `side`, facing `side`.
    u: along wall (0..len), v: distance from the back wall."""
    x0, z0, x1, z1 = r['x'], r['z'], r['x'] + r['w'], r['z'] + r['d']
    if side == 'n':   # back wall = south, facing north
        return (lambda u, v: (x0 + u, z1 - T - v)), x1 - x0, z1 - z0, 180
    if side == 's':
        return (lambda u, v: (x1 - u, z0 + T + v)), x1 - x0, z1 - z0, 0
    if side == 'e':
        return (lambda u, v: (x0 + T + v, z0 + u)), z1 - z0, x1 - x0, 90
    return (lambda u, v: (x1 - T - v, z1 - u)), z1 - z0, x1 - x0, -90

def oriented_box(name, P, u, v, h, su, sv, sh, rot, mat, bevel=0.0):
    px, pz = P(u, v)
    # su along wall, sv depth: swap for e/w
    if rot in (90, -90): return pbox(name, px, pz, h, sv, su, sh, mat, bevel)
    return pbox(name, px, pz, h, su, sv, sh, mat, bevel)

def sofa(P, u, v, h0, rot, length=2.6):
    d = 0.95
    parts = []
    parts.append(oriented_box('sofa_base', P, u, v + d/2, h0 + 0.12, length, d, 0.30, rot, M['fabric'], 0.04))
    parts.append(oriented_box('sofa_back', P, u, v + 0.12, h0 + 0.42, length, 0.24, 0.40, rot, M['fabric'], 0.08))
    for s in (-1, 1):
        parts.append(oriented_box('sofa_arm', P, u + s*(length/2 - 0.11), v + d/2, h0 + 0.42, 0.22, d, 0.22, rot, M['fabric'], 0.08))
    n = 3 if length > 2.2 else 2
    cw = (length - 0.44)/n
    for i in range(n):
        cu = u - length/2 + 0.22 + cw*(i + 0.5)
        c = oriented_box('cushion', P, cu, v + 0.55, h0 + 0.42, cw - 0.02, 0.70, 0.14, rot, M['fabric'], 0.05); soft(c, 1)
        b = oriented_box('backcushion', P, cu, v + 0.30, h0 + 0.50, cw - 0.04, 0.18, 0.44, rot, M['fabric'], 0.06); soft(b, 1)
    for s in (-1, 1):
        p = oriented_box('pillow', P, u + s*(length/2 - 0.45), v + 0.42, h0 + 0.58, 0.45, 0.14, 0.42, rot, M['fabric_dark'] if s < 0 else M['throw'], 0.06); soft(p, 2)
    for s in (-1, 1):
        for t in (0.1, d - 0.1):
            px, pz = P(u + s*(length/2 - 0.08), v + t); pbox('leg', px, pz, h0, 0.04, 0.04, 0.12, M['black'])

def bed(P, u, v, h0, rot, width=1.8):
    ln = 2.1
    oriented_box('headboard', P, u, v + 0.06, h0, width + 0.5, 0.12, 1.15, rot, M['fabric'], 0.04)
    oriented_box('bedbase', P, u, v + 0.12 + ln/2, h0 + 0.08, width + 0.06, ln, 0.26, rot, M['fabric_dark'], 0.03)
    m = oriented_box('mattress', P, u, v + 0.12 + ln/2, h0 + 0.34, width, ln - 0.04, 0.24, rot, M['linen'], 0.06); soft(m, 1)
    dv = oriented_box('duvet', P, u, v + 0.12 + ln*0.62, h0 + 0.56, width + 0.08, ln*0.74, 0.06, rot, M['linen'], 0.03); soft(dv, 2)
    th = oriented_box('throw', P, u, v + 0.12 + ln*0.82, h0 + 0.60, width + 0.12, 0.5, 0.04, rot, M['throw'], 0.02); soft(th, 2)
    for s in (-0.25, 0.25):
        p = oriented_box('pillow', P, u + s*width, v + 0.35, h0 + 0.58, width*0.42, 0.22, 0.30, rot, M['linen'], 0.08); soft(p, 2)
    for s in (-1, 1):
        nu = u + s*(width/2 + 0.45)
        oriented_box('nightstand', P, nu, v + 0.25, h0 + 0.25, 0.5, 0.42, 0.32, rot, M['walnut'], 0.01)
        px, pz = P(nu, v + 0.25)
        cyl('lampbase', B(px, pz, h0 + 0.64), 0.06, 0.18, M['ceramic'])
        sh = cyl('lampshade', B(px, pz, h0 + 0.86), 0.15, 0.24, flat('shade', (0.95, 0.92, 0.86), 0.9, emit=(1, 0.85, 0.65), emit_str=1.5))
        lt = bpy.data.lights.new('lamp', 'POINT'); lt.energy = 25; lt.color = (1, 0.8, 0.6); lt.shadow_soft_size = 0.1
        lo = bpy.data.objects.new('lamp', lt); bpy.context.scene.collection.objects.link(lo); lo.location = B(px, pz, h0 + 0.86)

def rug(px, pz, h0, sx, sz):
    r = pbox('rug', px, pz, h0, sx, sz, 0.012, M['rug'], 0.004)

def art(P, u, v, h, rot, w=0.9, hh=1.2, seed=1):
    oriented_box('artframe', P, u, v + 0.02, h, w + 0.06, 0.035, hh + 0.06, rot, M['black'])
    oriented_box('art', P, u, v + 0.04, h + 0.03, w, 0.01, hh, rot, art_mat(seed))

def plant(px, pz, h0, big=True):
    if not free(px, pz, 0.4): return
    model('potted_plant_01' if big else 'potted_plant_02', px, pz, h0, rnd.uniform(0, 360), scale=1.25 if big else 1.0)

def neighbour_open(r, side):
    x0, z0, x1, z1 = r['x'], r['z'], r['x'] + r['w'], r['z'] + r['d']
    for o in L['rooms']:
        if o is r or o['floor'] != r['floor'] or o['kind'] not in OPEN | {'lanai'}: continue
        ox0, oz0, ox1, oz1 = o['x'], o['z'], o['x'] + o['w'], o['z'] + o['d']
        if side == 'e' and abs(ox0 - x1) < 0.05 and min(z1, oz1) - max(z0, oz0) > 1: return True
        if side == 'w' and abs(ox1 - x0) < 0.05 and min(z1, oz1) - max(z0, oz0) > 1: return True
        if side == 'n' and abs(oz1 - z0) < 0.05 and min(x1, ox1) - max(x0, ox0) > 1: return True
        if side == 's' and abs(oz0 - z1) < 0.05 and min(x1, ox1) - max(x0, ox0) > 1: return True
    return False

def furnish(r, h0):
    k = r['kind']; ms = main_side(r)
    x0, z0, x1, z1 = r['x'], r['z'], r['x'] + r['w'], r['z'] + r['d']
    cx, cz = (x0 + x1)/2, (z0 + z1)/2
    P, ln, dp, rot = frame_of(r, ms)
    if k == 'living':
        sl = min(2.8, ln - 1.4)
        sofa(P, ln/2, 0.15, h0, rot, sl)
        tx, tz = P(ln/2, 1.75); rug(tx, tz, h0, *( (sl + 0.8, 2.4) if rot in (0, 180) else (2.4, sl + 0.8)))
        model('coffee_table_round_01', tx, tz, h0, 0, fit=1.0)
        model('ceramic_vase_01', tx + 0.15, tz, h0 + 0.49, 0)
        for s in (-1, 1):
            ax, az = P(ln/2 + s*1.05, 2.75)
            if free(ax, az, 0.5): model('mid_century_lounge_chair', ax, az, h0, rot + 180 - s*25, fit=0.85)
        sx, sz = P(ln/2 - sl/2 - 0.45, 0.4); model('side_table_01', sx, sz, h0, rot, fit=0.5)
        art(P, ln/2, 0.0, h0 + 1.15, rot, 1.5, 1.0, L['seed'] % 97)
        px, pz = P(0.45, dp - 0.5); plant(px, pz, h0)
        px, pz = P(ln - 0.45, 0.45); plant(px, pz, h0, False)
        # media wall on a side wall
        side2 = {'n': 'e', 's': 'w', 'e': 's', 'w': 'n'}[ms]
        if not r['exterior'][side2] and not neighbour_open(r, side2):
            Q, l2, d2, r2 = frame_of(r, {'n': 's', 's': 'n', 'e': 'w', 'w': 'e'}[side2])
            oriented_box('media', Q, l2/2, 0.25, h0 + 0.18, 2.2, 0.45, 0.42, r2, M['walnut'], 0.01)
            oriented_box('tv', Q, l2/2, 0.04, h0 + 1.0, 1.45, 0.04, 0.82, r2, M['screen'], 0.005)
    elif k == 'dining':
        tl = min(2.2, max(1.4, ln - 1.6))
        tx, tz = cx, cz
        horiz = rot in (0, 180)
        sx, sz = (tl, 0.95) if horiz else (0.95, tl)
        pbox('tabletop', tx, tz, h0 + 0.72, sx, sz, 0.04, M['walnut'], 0.008)
        for a in (-1, 1):
            for b in (-1, 1):
                pbox('tleg', tx + a*(sx/2 - 0.12), tz + b*(sz/2 - 0.12), h0, 0.05, 0.05, 0.72, M['black'])
        n = 3 if tl >= 1.9 else 2
        for i in range(n):
            o = -tl/2 + tl*(i + 0.5)/n
            for s in (-1, 1):
                if horiz: model('dining_chair_02', tx + o, tz + s*0.62, h0, 180 if s > 0 else 0)
                else: model('dining_chair_02', tx + s*0.62, tz + o, h0, -90 if s > 0 else 90)
        for i in (-1, 1):
            off = tl*0.22*i
            model('modern_ceiling_lamp_01', tx + (off if horiz else 0), tz + (0 if horiz else off), h0 + H - 0.95, 0)
            lt = bpy.data.lights.new('pend', 'POINT'); lt.energy = 30; lt.color = (1, 0.8, 0.6)
            lo = bpy.data.objects.new('pend', lt); bpy.context.scene.collection.objects.link(lo)
            lo.location = B(tx + (off if horiz else 0), tz + (0 if horiz else off), h0 + H - 0.95)
        model('ceramic_vase_03', tx, tz, h0 + 0.76, 0)
        px, pz = P(ln/2, 0.3); oriented_box('sideboard', P, ln/2, 0.25, h0 + 0.1, min(2.0, ln - 0.8), 0.45, 0.65, rot, M['walnut'], 0.01)
        art(P, ln/2, 0.0, h0 + 1.25, rot, 1.2, 0.8, L['seed'] % 53)
    elif k == 'kitchen':
        # counters along the back wall and one side wall
        cl = ln - 0.1
        oriented_box('base', P, ln/2, 0.32, h0 + 0.1, cl, 0.6, 0.78, rot, M['lacquer'], 0.004)
        oriented_box('kick', P, ln/2, 0.36, h0, cl, 0.52, 0.1, rot, M['black'])
        oriented_box('top', P, ln/2, 0.32, h0 + 0.88, cl, 0.64, 0.03, rot, M['marble'], 0.003)
        oriented_box('splash', P, ln/2, 0.01, h0 + 0.91, cl, 0.02, 0.6, rot, M['marble'])
        oriented_box('upper', P, ln/2 + 0.4, 0.18, h0 + 1.55, cl - 0.8 - 0.1, 0.36, 0.75, rot, M['oak'], 0.004)
        oriented_box('fridge', P, 0.45, 0.33, h0, 0.85, 0.66, 2.2, rot, M['steel'], 0.01)
        oriented_box('hob', P, ln*0.55, 0.32, h0 + 0.912, 0.6, 0.5, 0.006, rot, M['blackglass'])
        oriented_box('sink', P, ln*0.8, 0.32, h0 + 0.85, 0.7, 0.42, 0.065, rot, M['steel'])
        sx, sz = P(ln*0.8, 0.12); cyl('tap', B(sx, sz, h0 + 1.05), 0.014, 0.3, M['steel'])
        oriented_box('strip', P, ln/2 + 0.4, 0.3, h0 + 1.54, cl - 0.9, 0.02, 0.01, rot, M['lightstrip'])
        for i in range(int((cl)/0.6)):
            oriented_box('door_gap', P, 0.1 + 0.6*(i + 1) - 0.05, 0.62, h0 + 0.12, 0.004, 0.005, 0.74, rot, M['black'])
        if dp > 4.2 and ln > 3.6:
            ix, iz = P(ln/2 + 0.2, 1.85)
            horiz = rot in (0, 180)
            il = min(2.0, ln - 1.6)
            sx, sz = (il, 0.9) if horiz else (0.9, il)
            if free(ix, iz, 0.6):
                pbox('island', ix, iz, h0 + 0.1, sx - 0.05, sz - 0.05, 0.78, M['charcoal'], 0.004)
                pbox('islandtop', ix, iz, h0 + 0.88, sx + 0.1, sz + 0.2, 0.04, M['marble'], 0.004)
                for i in (-1, 0, 1):
                    o = i*il/3.2
                    hx, hz = P(ln/2 + 0.2 + o, 2.65)
                    if free(hx, hz, 0.3): model('bar_chair_round_01', hx, hz, h0, rot + 180)
                for i in (-1, 1):
                    o = il*0.25*i
                    lx, lz = (ix + o, iz) if horiz else (ix, iz + o)
                    model('modern_ceiling_lamp_01', lx, lz, h0 + H - 1.0, 0)
            model('potted_plant_04', *P(ln*0.3, 0.3), h0 + 0.91, 0)
    elif k == 'bedroom':
        wbed = 1.8 if r['area'] > 16 else 1.5
        bed(P, ln/2, 0.0, h0, rot, wbed)
        bx, bz = P(ln/2, 1.6); rug(bx, bz, h0, *((wbed + 1.0, 2.0) if rot in (0, 180) else (2.0, wbed + 1.0)))
        art(P, ln/2, 0.0, h0 + 1.35, rot, 1.4, 0.7, L['seed'] % 31 + int(r['id'][1:]))
        side2 = {'n': 'e', 's': 'w', 'e': 's', 'w': 'n'}[ms]
        if not r['exterior'][side2] and dp > 3.2:
            Q, l2, d2, r2 = frame_of(r, {'n': 's', 's': 'n', 'e': 'w', 'w': 'e'}[side2])
            wl = min(2.4, l2 - 1.2)
            oriented_box('wardrobe', Q, l2 - wl/2 - 0.1, 0.3, h0, wl, 0.6, 2.5, r2, M['oak'], 0.004)
            for i in range(1, 4):
                oriented_box('wgap', Q, l2 - 0.1 - wl*i/4, 0.605, h0 + 0.02, 0.004, 0.004, 2.46, r2, M['black'])
        px, pz = P(ln - 0.45, dp - 0.45); plant(px, pz, h0)
        ax, az = P(0.7, dp - 0.9)
        if free(ax, az, 0.5): model('modern_arm_chair_01', ax, az, h0, rot + 180 + 30)
    elif k == 'bath':
        vl = min(1.4, ln - 0.5)
        oriented_box('vanity', P, vl/2 + 0.2, 0.25, h0 + 0.45, vl, 0.5, 0.42, rot, M['walnut'], 0.005)
        oriented_box('vtop', P, vl/2 + 0.2, 0.25, h0 + 0.87, vl + 0.02, 0.52, 0.03, rot, M['marble'])
        bx, bz = P(vl/2 + 0.2, 0.27); b = cyl('basin', B(bx, bz, h0 + 0.94), 0.2, 0.12, M['ceramic'], 48)
        bx, bz = P(vl/2 + 0.2, 0.06); cyl('tap', B(bx, bz, h0 + 1.05), 0.012, 0.22, M['brass'])
        oriented_box('mirror', P, vl/2 + 0.2, 0.01, h0 + 1.15, vl - 0.1, 0.01, 0.85, rot, M['mirror'])
        oriented_box('mirrorlight', P, vl/2 + 0.2, 0.005, h0 + 1.13, vl, 0.005, 0.02, rot, M['lightstrip'])
        # walk-in shower at the far end (full bathrooms only)
        if ln < 2.2 or r['label'] == 'Powder room' or r['label'].startswith('Restroom'):
            oriented_box('towel', P, ln - 0.25, 0.05, h0 + 1.0, 0.04, 0.06, 0.6, rot, M['linen'], 0.01)
            return
        sw = 0.95
        su = ln - sw/2 - 0.08
        oriented_box('showerglass', P, ln - sw - 0.1, dp/2 - 0.1, h0, 0.01, dp*0.6, 2.05, rot, glass_mat())
        oriented_box('showerframe', P, ln - sw - 0.1, dp/2 - 0.1, h0 + 2.05, 0.02, dp*0.6, 0.02, rot, M['brass'])
        hx, hz = P(su, dp*0.45); cyl('rainhead', B(hx, hz, h0 + 2.2), 0.13, 0.015, M['brass'])
        oriented_box('niche', P, su, 0.005, h0 + 1.1, 0.5, 0.01, 0.3, rot, M['marble'])
        oriented_box('towel', P, 0.25, 0.05, h0 + 1.0, 0.04, 0.06, 0.6, rot, M['linen'], 0.01)
    elif k == 'office':
        model('metal_office_desk', *P(ln/2, 1.1), h0, rot + 180, fit=min(1.8, ln - 1.0))
        model('modern_arm_chair_01', *P(ln/2, 1.75), h0, rot + 180)
        oriented_box('shelf', P, ln/2, 0.18, h0, min(2.4, ln - 0.6), 0.34, 2.2, rot, M['oak'], 0.004)
        for i in range(1, 5):
            oriented_box('shelfboard', P, ln/2, 0.2, h0 + 0.44*i, min(2.4, ln - 0.6) - 0.04, 0.3, 0.025, rot, M['walnut'])
            for j in range(5):
                bu = ln/2 - 0.9 + j*0.42 + rnd.uniform(-0.05, 0.05)
                oriented_box('books', P, bu, 0.22, h0 + 0.44*i + 0.025, rnd.uniform(0.12, 0.3), 0.22, rnd.uniform(0.2, 0.3), rot,
                             flat(f'book{j%4}', [(0.55, 0.50, 0.42), (0.2, 0.22, 0.24), (0.75, 0.72, 0.66), (0.45, 0.30, 0.22)][j % 4], 0.7))
        px, pz = P(ln - 0.45, dp - 0.45); plant(px, pz, h0)
    elif k == 'lanai':
        model('outdoor_table_chair_set_01', cx, cz, h0, 90)
        plant(x0 + 0.4, z0 + 0.4, h0)
    elif k == 'garage':
        oriented_box('workbench', P, ln/2, 0.3, h0, min(2.4, ln - 1), 0.6, 0.9, rot, M['charcoal'], 0.005)
        oriented_box('pegboard', P, ln/2, 0.02, h0 + 1.1, min(2.4, ln - 1), 0.02, 0.9, rot, M['oak'])
        pbox('lineL', cx - 1.3, cz, h0 + 0.001, 0.08, r['d'] - 1.0, 0.002, flat('paint', (0.9, 0.9, 0.85), 0.5))
        pbox('lineR', cx + 1.3, cz, h0 + 0.001, 0.08, r['d'] - 1.0, 0.002, flat('paint', (0.9, 0.9, 0.85), 0.5))
    elif k == 'showroom':
        for i in range(3):
            px, pz = P(ln*(i + 1)/4, dp*0.55)
            if free(px, pz, 0.5): pbox('plinth', px, pz, h0, 0.7, 0.7, 0.9 + 0.15*i, M['lacquer'], 0.01)
        oriented_box('counter', P, ln*0.75, 0.6, h0, 2.4, 0.7, 1.05, rot, M['walnut'], 0.01)
        oriented_box('countertop', P, ln*0.75, 0.6, h0 + 1.05, 2.5, 0.75, 0.03, rot, M['marble'])
        oriented_box('brandwall', P, ln*0.75, 0.02, h0 + 0.2, 3.2, 0.03, 2.4, rot, M['oak'])
        model('modern_arm_chair_01', *P(ln*0.2, 0.9), h0, rot + 20)
        model('modern_arm_chair_01', *P(ln*0.2 + 0.9, 0.9), h0, rot - 20)
        model('gallinera_table', *P(ln*0.2 + 0.45, 1.6), h0, rot)
        for i in range(int(ln/1.6)):
            pbox('track', *P(0.8 + i*1.6, dp*0.5), h0 + H - 0.06, 0.06, 0.06, 0.05, M['black'])
        px, pz = P(0.4, dp - 0.4); plant(px, pz, h0)
        px, pz = P(ln - 0.4, dp - 0.4); plant(px, pz, h0)
    elif k == 'pantry':
        oriented_box('base', P, ln/2, 0.32, h0 + 0.1, ln - 0.1, 0.6, 0.78, rot, M['lacquer'], 0.004)
        oriented_box('top', P, ln/2, 0.32, h0 + 0.88, ln - 0.1, 0.64, 0.03, rot, M['marble'])
        oriented_box('upper', P, ln/2, 0.18, h0 + 1.55, ln - 0.2, 0.36, 0.75, rot, M['oak'], 0.004)
        oriented_box('sink', P, ln*0.7, 0.32, h0 + 0.85, 0.5, 0.4, 0.065, rot, M['steel'])
        model('wooden_stool_02' if os.path.exists(f'{ASSETS}/models/wooden_stool_02') else 'bar_chair_round_01', *P(ln/2, 1.4), h0, 0)

# ---------------------------------------------------------------- outside
def outside():
    fw, fd = L['footprint']['w'], L['footprint']['d']
    if L['mode'] == 'commercial':
        pbox('sidewalk', fw/2, fd/2, -0.12, fw + 30, fd + 30, 0.1, M['paver'])
        return
    # garden lot: lawn, pavers, a perimeter wall, trees peeking
    m = 3.5
    pbox('lawn', fw/2, fd/2, -0.15, fw + 2*m, fd + 2*m, 0.1, M['lawn'])
    pbox('apron', fw/2, fd/2, -0.12, fw + 2.0, fd + 2.0, 0.1, M['paver'])
    hw = 2.9
    for (px, pz, sx, sz) in [(fw/2, -m, fw + 2*m, 0.2), (fw/2, fd + m, fw + 2*m, 0.2), (-m, fd/2, 0.2, fd + 2*m), (fw + m, fd/2, 0.2, fd + 2*m)]:
        pbox('perimeter', px, pz, -0.1, sx, sz, hw, M['render'], 0.01)
    for i, (px, pz) in enumerate([(-m + 1.2, -m + 1.2), (fw + m - 1.4, -m + 1.5), (-m + 1.5, fd + m - 1.3), (fw + m - 1.2, fd + m - 1.5), (fw*0.5, -m + 0.9)]):
        model(['island_tree_01', 'island_tree_02', 'island_tree_03'][i % 3], px, pz, -0.1, rnd.uniform(0, 360), scale=rnd.uniform(0.8, 1.1))
    for i in range(10):
        a = rnd.uniform(0, 1)
        side = i % 4
        if side == 0: px, pz = -m + 0.5, -m + a*(fd + 2*m)
        elif side == 1: px, pz = fw + m - 0.5, -m + a*(fd + 2*m)
        elif side == 2: px, pz = -m + a*(fw + 2*m), -m + 0.5
        else: px, pz = -m + a*(fw + 2*m), fd + m - 0.5
        model('potted_plant_01', px, pz, -0.1, rnd.uniform(0, 360), scale=1.4)
    # neighbourhood beyond the wall: ground to the horizon, trees, neighbouring houses
    pbox('ground', fw/2, fd/2, -0.25, 900, 900, 0.1, M['lawn'])
    for i in range(70):
        a = rnd.uniform(0, 2*math.pi); dist = rnd.uniform(9, 45)
        model(['island_tree_01', 'island_tree_02', 'island_tree_03'][i % 3], fw/2 + math.cos(a)*dist, fd/2 + math.sin(a)*dist, -0.2, rnd.uniform(0, 360), scale=rnd.uniform(0.9, 1.5))
    win = flat('nwin', (0.05, 0.06, 0.07), 0.08, coat=1.0)
    for i in range(10):
        a = (i + rnd.uniform(-0.3, 0.3)) / 10 * 2*math.pi; dist = rnd.uniform(16, 30)
        hx, hz = fw/2 + math.cos(a)*dist, fd/2 + math.sin(a)*dist
        hw_, hd_ = rnd.uniform(8, 12), rnd.uniform(8, 11)
        pbox('nhouse', hx, hz, -0.2, hw_, hd_, 6.2, M['render'], 0.02)
        pbox('nroof', hx, hz, 6.0, hw_ + 0.6, hd_ + 0.6, 0.25, M['charcoal'])
        for fl_ in (1.0, 4.0):
            pbox('nwin', hx, hz, fl_, hw_ + 0.02, hd_*0.6, 1.6, win)

# ---------------------------------------------------------------- scene
def world(hdri, strength=1.0, rot=0.0):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    N = w.node_tree.nodes; Lk = w.node_tree.links
    env = N.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(f'{ASSETS}/hdri/{hdri}.hdr')
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = math.radians(rot)
    Lk.new(tc.outputs['Generated'], mp.inputs['Vector']); Lk.new(mp.outputs['Vector'], env.inputs['Vector'])
    bg = N['Background']; bg.inputs['Strength'].default_value = strength
    Lk.new(env.outputs['Color'], bg.inputs['Color'])

def setup_render():
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    sc.cycles.max_bounces = 8; sc.cycles.diffuse_bounces = 4; sc.cycles.glossy_bounces = 3
    sc.cycles.transparent_max_bounces = 16; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    sc.cycles.sample_clamp_indirect = 6
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.04
    sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 2
    cam_lat = os.environ.get('LAT')
    sc.render.resolution_x = WIDTH; sc.render.resolution_y = int(WIDTH * (LAT1 - LAT0) / 360); sc.render.resolution_percentage = 100
    try:
        sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        try: sc.view_settings.look = 'Medium High Contrast'
        except Exception: pass
    sc.view_settings.exposure = 0.85
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90

def pano_camera():
    cam = bpy.data.cameras.new('cam')
    cam.type = 'PANO'
    try: cam.panorama_type = 'EQUIRECTANGULAR'
    except Exception: cam.cycles.panorama_type = 'EQUIRECTANGULAR'
    for tgt in (cam, getattr(cam, 'cycles', None)):
        try:
            tgt.latitude_min = math.radians(LAT0); tgt.latitude_max = math.radians(LAT1)
        except Exception: pass
    o = bpy.data.objects.new('cam', cam); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o
    return o

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats(); setup_render()
    if L['mode'] == 'commercial': world('potsdamer_platz', 1.2, 0)
    else: world('canary_wharf', 1.1, 0)
    cam = pano_camera()
    stops = [s for s in L['stops'] if s.get('roomId') and (not ONLY or s['id'] in ONLY)]
    manifest = []
    for fl in sorted({s['floor'] for s in stops}):
        # rebuild the scene per floor
        for o in list(bpy.data.objects):
            if o.name != 'cam': bpy.data.objects.remove(o, do_unlink=True)
        _model_cache.clear()
        for c in list(bpy.data.collections): bpy.data.collections.remove(c)
        fstops = [s for s in stops if s['floor'] == fl]
        CLEAR.clear()
        spots = {}
        for s in fstops:
            r = next(rr for rr in L['rooms'] if rr['id'] == s['roomId'])
            px, pz = s['pos'][0], s['pos'][2]
            # keep the camera inside the room with a margin
            mg = 0.75
            px = min(max(px, r['x'] + mg), r['x'] + r['w'] - mg); pz = min(max(pz, r['z'] + mg), r['z'] + r['d'] - mg)
            # pull toward the centre a bit for a more natural standing spot
            cx, cz = r['x'] + r['w']/2, r['z'] + r['d']/2
            px, pz = px + (cx - px)*0.15, pz + (cz - pz)*0.15
            spots[s['id']] = (px, pz); CLEAR.append((px, pz))
        outside()
        build_floor(fl)
        for s in fstops:
            px, pz = spots[s['id']]
            tx, tz = s['target'][0], s['target'][2]
            heading = math.atan2(tx - px, tz - pz)  # plan heading, 0 = +z
            cam.location = B(px, pz, fl*H + 1.5)
            d = B(tx, tz) - B(px, pz)
            yaw = math.atan2(-d.x, d.y)
            cam.rotation_euler = (math.radians(90), 0, yaw + YAW_FIX)
            sc = bpy.context.scene
            sc.render.filepath = f'{OUT}/{key}-{s["id"]}.jpg'
            manifest.append({'id': s['id'], 'file': f'{key}-{s["id"]}.jpg', 'pos': [px, pz], 'heading': heading, 'floor': fl})
            if os.path.exists(sc.render.filepath) and not os.environ.get('FORCE'): continue
            print('RENDER', s['id'], flush=True)
            bpy.ops.render.render(write_still=True)
    json.dump(manifest, open(f'{OUT}/{key}-manifest.json', 'w'), indent=1)

def plot_main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats(); setup_render()
    world('spiaggia_di_mondello', 1.0, 0)
    P = L['plot']; pw, pd = P['w'], P['d']
    sand = tex_mat('sand', 'sand_02', 2.0, (1.25, 1.08, 0.86), 1.0, 0.8)
    wet = tex_mat('wetsand', 'sand_02', 2.0, (0.62, 0.57, 0.5), 0.35, 0.6)
    asphalt = tex_mat('asphalt', 'garage_floor', 4.0, (0.35, 0.35, 0.36), 1.0)
    wood = tex_mat('post', 'wood_planks', 0.6, (0.8, 0.7, 0.6), 1.0)
    rope = flat('rope', (0.55, 0.45, 0.32), 0.9, noise_bump=0.3)
    water = bpy.data.materials.new('sea'); water.use_nodes = True
    N = water.node_tree.nodes; Lk = water.node_tree.links; p = N['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.01, 0.07, 0.10, 1); p.inputs['Roughness'].default_value = 0.08
    p.inputs['Transmission Weight'].default_value = 0.0; p.inputs['Coat Weight'].default_value = 0.0
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.35; nz.inputs['Detail'].default_value = 12; nz.inputs['Distortion'].default_value = 0.6
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.55; bp.inputs['Distance'].default_value = 0.3
    Lk.new(nz.outputs['Fac'], bp.inputs['Height']); Lk.new(bp.outputs['Normal'], p.inputs['Normal'])
    shore = pd + 9
    pbox('sand', pw/2, shore/2 - 60, -0.2, 600, shore + 120, 0.2, sand)
    pbox('wet', pw/2, shore + 2.5, -0.26, 600, 5, 0.2, wet)
    foam = flat('foam', (0.85, 0.87, 0.86), 0.6, noise_bump=0.5)
    pbox('foam', pw/2, shore + 5.1, -0.215, 600, 0.6, 0.02, foam)
    pbox('sea', pw/2, shore + 2003, -0.3, 6000, 4000, 0.1, water)
    pbox('road', pw/2, -6, -0.17, 600, 6, 0.2, asphalt)
    # vegetation strip across the road and scattered coconut-style trees
    trees = ['island_tree_01', 'island_tree_02', 'island_tree_03']
    for i in range(P['trees']):
        px = rnd.uniform(-6, pw + 6); pz = rnd.uniform(1, pd + 6)
        if 1.5 < px < pw - 1.5 and 1.5 < pz < pd - 1.5 and rnd.random() < 0.6: px = rnd.choice([rnd.uniform(-6, -1), rnd.uniform(pw + 1, pw + 6)])
        model(trees[i % 3], px, pz, -0.05, rnd.uniform(0, 360), scale=rnd.uniform(0.9, 1.3))
    for i in range(40):
        px = rnd.uniform(-150, 150); pz = rnd.uniform(-30, -10)
        model(trees[i % 3], pw/2 + px, pz, -0.05, rnd.uniform(0, 360), scale=rnd.uniform(1.0, 1.6))
    for i in range(30):
        side = rnd.choice([-1, 1]); px = pw/2 + side*rnd.uniform(14, 120); pz = rnd.uniform(0, pd + 4)
        model(trees[i % 3], px, pz, -0.05, rnd.uniform(0, 360), scale=rnd.uniform(0.9, 1.4))
    for i in range(18):
        model('shrub_01', rnd.uniform(-4, pw + 4), rnd.uniform(-2, pd), -0.05, rnd.uniform(0, 360), scale=1.0)
    corners = [(0, 0), (pw, 0), (pw, pd), (0, pd)]
    for (cx, cz) in corners:
        pbox('post', cx, cz, -0.1, 0.12, 0.12, 1.25, wood, 0.01)
        cyl('cap', B(cx, cz, 1.16), 0.08, 0.02, flat('postcap', (0.9, 0.3, 0.1), 0.5))
    for i in range(4):
        (ax, az), (bx, bz) = corners[i], corners[(i + 1) % 4]
        n = max(1, int(math.hypot(bx - ax, bz - az) / 3))
        for j in range(1, n):
            t = j / n; pbox('stake', ax + (bx - ax)*t, az + (bz - az)*t, -0.1, 0.07, 0.07, 0.95, wood)
        ln = math.hypot(bx - ax, bz - az)
        o = cyl('rope', B((ax + bx)/2, (az + bz)/2, 0.85), 0.012, ln, rope, 8)
        o.rotation_euler = (math.radians(90), 0, math.atan2(-(bz - az), (bx - ax)) + math.radians(90))
    cam = pano_camera()
    sc = bpy.context.scene
    manifest = []
    for s in L['stops']:
        if s['id'] == 'overview' or (ONLY and s['id'] not in ONLY): continue
        px, pz = s['pos'][0], s['pos'][2]; tx, tz = s['target'][0], s['target'][2]
        cam.location = B(px, pz, 1.6)
        d = B(tx, tz) - B(px, pz); cam.rotation_euler = (math.radians(90), 0, math.atan2(-d.x, d.y) + YAW_FIX)
        sc.render.filepath = f'{OUT}/{key}-{s["id"]}.jpg'
        manifest.append({'id': s['id'], 'file': f'{key}-{s["id"]}.jpg', 'pos': [px, pz], 'heading': math.atan2(tx - px, tz - pz), 'floor': 0})
        if os.path.exists(sc.render.filepath) and not os.environ.get('FORCE'): continue
        print('RENDER', s['id'], flush=True)
        bpy.ops.render.render(write_still=True)
    json.dump(manifest, open(f'{OUT}/{key}-manifest.json', 'w'), indent=1)

if L['mode'] == 'plot': plot_main()
else: main()
