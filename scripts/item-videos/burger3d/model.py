"""Happy's Fillet as a real 3D model (Blender's Python module, `pip install bpy scipy`).

Built after the photo in ../cutouts/fillet.webp: sesame crown, mayo, a crispy fillet much wider than the bun,
lettuce with mayo, heel. One unit = the bun's radius, z is up. Every layer is its own parent (an empty) to animate.
"""
import math
import bpy
import numpy as np
from scipy.spatial import cKDTree

RNG = np.random.default_rng(11)
TAU = math.tau


# ---------------------------------------------------------------- noise
_perm = np.random.default_rng(5).permutation(256)
_perm = np.concatenate([_perm, _perm, _perm])
_grad = np.random.default_rng(6).normal(size=(256, 3))
_grad /= np.linalg.norm(_grad, axis=1)[:, None]


def perlin(p):
    i = np.floor(p).astype(int); f = p - i; i &= 255
    u = f * f * f * (f * (f * 6 - 15) + 10); out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                g = _grad[_perm[_perm[_perm[i[:, 0] + dx] + i[:, 1] + dy] + i[:, 2] + dz]]
                d = (g * (f - (dx, dy, dz))).sum(1)
                w = (u[:, 0] if dx else 1 - u[:, 0]) * (u[:, 1] if dy else 1 - u[:, 1]) * (u[:, 2] if dz else 1 - u[:, 2])
                out = out + w * d
    return out * 1.6


def fbm(p, octaves=4, gain=.5):
    return sum(gain ** o * perlin(p * 2 ** o + o * 17.3) for o in range(octaves))


def worley(p, freq, seed=0):
    """distance to the nearest random point, about 0..1"""
    q = p * freq; lo = q.min(0) - 1; hi = q.max(0) + 1
    pts = np.random.default_rng(seed).uniform(lo, hi, (int(np.prod(hi - lo)), 3))
    return np.clip(cKDTree(pts).query(q, workers=-1)[0], 0, 1)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- mesh helpers
def mesh(name, v, faces, mat, parent, col=None):
    me = bpy.data.meshes.new(name)
    faces = np.asarray(faces, dtype=np.int32); n, k = faces.shape
    me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel())
    me.loops.add(n * k); me.loops.foreach_set('vertex_index', faces.ravel())
    me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * k, k, dtype=np.int32))
    me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.ones(n, bool))
    for key, c in (col or {}).items():
        at = me.attributes.new(key, 'FLOAT', 'POINT'); at.data.foreach_set('value', np.asarray(c, np.float32))
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if mat: me.materials.append(mat)
    ob.parent = parent
    return ob


def grid(nu, nv, wrap=True):
    """faces of a (nv rings) x (nu around) grid"""
    u = np.arange(nu if wrap else nu - 1); w = np.arange(nv - 1); U, W = np.meshgrid(u, w)
    a = W * nu + U; b = W * nu + (U + 1) % nu
    return np.stack([a, b, b + nu, a + nu], -1).reshape(-1, 4)


def normals(v, f):
    a = v[f[:, 0]]; n = np.cross(v[f[:, 2]] - a, v[f[:, 3]] - v[f[:, 1]]); out = np.zeros_like(v)
    for k in range(4): np.add.at(out, f[:, k], n)
    return out / np.maximum(np.linalg.norm(out, axis=1), 1e-9)[:, None]


def resample(prof, n):
    p = np.array(prof, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    t = np.linspace(0, d[-1], n)
    from scipy.interpolate import PchipInterpolator
    return np.stack([PchipInterpolator(d, p[:, k])(t) for k in (0, 1)], 1)


def lathe(prof, nu, nv):
    p = resample(prof, nv); th = np.linspace(0, TAU, nu, endpoint=False)
    r = np.maximum(p[:, 0], 1e-4)
    v = np.stack([np.outer(r, np.cos(th)), np.outer(r, np.sin(th)), np.repeat(p[:, 1:2], nu, 1)], -1).reshape(-1, 3)
    return v, grid(nu, nv)


def empty(name):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); return e


# ---------------------------------------------------------------- materials
class Mat:
    """tiny node-graph builder"""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree
        s.b = next(n for n in s.t.nodes if n.type == 'BSDF_PRINCIPLED'); s.co = s.t.nodes.new('ShaderNodeTexCoord')

    def node(s, kind, **inp):
        n = s.t.nodes.new('ShaderNode' + kind)
        for k, v in inp.items():
            if hasattr(n, k): setattr(n, k, v)
            else: s.put(n.inputs[k.replace('_', ' ')], v)
        return n

    def put(s, sock, v):
        if hasattr(v, 'is_output'): s.t.links.new(v, sock)
        else: sock.default_value = v

    def set(s, **kw):
        for k, v in kw.items(): s.put(s.b.inputs[k.replace('_', ' ')], v)
        return s

    def attr(s, name): return s.node('Attribute', attribute_name=name).outputs['Fac']

    def noise(s, scale, detail=4, rough=.55):
        return s.node('TexNoise', Vector=s.co.outputs['Object'], Scale=scale, Detail=detail, Roughness=rough).outputs[0]

    def ramp(s, fac, stops):
        n = s.node('ValToRGB'); s.put(n.inputs[0], fac); e = n.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (pos, c) in zip(e, stops): el.position = pos; el.color = (*srgb(c), 1)
        return n.outputs[0]

    def math(s, op, a, b=0.0, clamp=False):
        n = s.node('Math', operation=op, use_clamp=clamp); s.put(n.inputs[0], a); s.put(n.inputs[1], b); return n.outputs[0]

    def mix(s, fac, a, b, mode='MIX'):
        n = s.node('Mix', data_type='RGBA', blend_type=mode); s.put(n.inputs[0], fac)
        for i, c in ((6, a), (7, b)): s.put(n.inputs[i], (*srgb(c), 1) if isinstance(c, str) else c)
        return n.outputs[2]

    def bump(s, h, dist, strength=1.0):
        s.put(s.b.inputs['Normal'], s.node('Bump', Height=h, Distance=dist, Strength=strength).outputs[0]); return s


def srgb(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))


def bun_mat():
    m = Mat('bun')
    bake = m.math('ADD', m.attr('bake'), m.math('MULTIPLY', m.math('SUBTRACT', m.noise(2.6, 5), .5), .55))
    crust = m.ramp(bake, [(0, '#efb866'), (.22, '#dd8f35'), (.45, '#c96a17'), (.72, '#ab4c0a'), (1, '#7d3105')])
    crust = m.mix(m.math('MULTIPLY', m.noise(38, 3), .22), crust, '#f0c98a')
    toast = m.math('ADD', m.attr('toast'), m.math('MULTIPLY', m.math('SUBTRACT', m.noise(7, 6), .5), 1.1))
    crumb = m.ramp(toast, [(.05, '#fbe3b4'), (.45, '#f0c07a'), (.75, '#cf8436'), (1, '#94501a')])
    crumb = m.mix(m.math('MULTIPLY', m.attr('pore'), .55), crumb, '#a8672c')
    face = m.attr('face')
    m.set(Base_Color=m.mix(face, crust, crumb), Roughness=m.math('ADD', .50, m.math('MULTIPLY', face, .45)), Subsurface_Weight=.22,
          Subsurface_Radius=(.10, .045, .018), Subsurface_Scale=.6, Coat_Weight=m.math('MULTIPLY', m.math('SUBTRACT', 1.0, face), .10), Coat_Roughness=.4)
    return m.bump(m.math('ADD', m.noise(9, 6, .6), m.math('MULTIPLY', m.noise(70, 3), .22)), .02, .55).m


def seed_mat():
    m = Mat('seed'); r = m.attr('rnd')
    m.set(Base_Color=m.ramp(r, [(0, '#f3dca8'), (.6, '#e8c283'), (1, '#cf9750')]), Roughness=.38, Subsurface_Weight=.35, Subsurface_Radius=(.05, .03, .015), Subsurface_Scale=.5, Coat_Weight=.2)
    return m.m


def crust_mat(name='crust', inst=False):
    m = Mat(name)
    if inst: k = m.math('ADD', m.math('MULTIPLY', m.attr('rnd'), .72), m.math('MULTIPLY', m.math('SUBTRACT', m.noise(14, 3), .5), .5))
    else: k = m.math('ADD', m.attr('fry'), m.math('MULTIPLY', m.math('SUBTRACT', m.noise(5.5, 6, .62), .5), .9))
    col = m.ramp(k, [(0, '#efa14a'), (.3, '#dc7a26'), (.55, '#c25c14'), (.8, '#97400b'), (1, '#5c2206')])
    m.set(Base_Color=col, Roughness=.5, Subsurface_Weight=0 if inst else .18, Subsurface_Radius=(.09, .035, .01), Subsurface_Scale=.5, Coat_Weight=.18, Coat_Roughness=.3)
    return m.bump(m.math('ADD', m.noise(26, 6, .65), m.math('MULTIPLY', m.noise(110, 3), .3)), .025, .8).m


def lettuce_mat():
    m = Mat('lettuce'); e = m.math('ADD', m.attr('edge'), m.math('MULTIPLY', m.math('SUBTRACT', m.noise(4, 5), .5), .5))
    col = m.ramp(e, [(0, '#f4f3d2'), (.4, '#dfe3a0'), (.72, '#b3c763'), (1, '#6f9a34')])
    col = m.mix(m.math('MULTIPLY', m.attr('vein'), .55), col, '#e6f0ae')
    m.set(Base_Color=col, Roughness=.34, Coat_Weight=.3, Coat_Roughness=.15)
    m.bump(m.math('SUBTRACT', m.noise(16, 5), m.math('MULTIPLY', m.attr('vein'), .7)), .03, .7)
    tr = m.node('BsdfTranslucent', Color=m.mix(.35, col, '#d3dd6a')); mx = m.node('MixShader'); m.put(mx.inputs[0], .38)
    m.put(mx.inputs[1], m.b.outputs[0]); m.put(mx.inputs[2], tr.outputs[0])
    m.put(next(n for n in m.t.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0], mx.outputs[0])
    return m.m


def mayo_mat():
    m = Mat('mayo')
    m.set(Base_Color=(*srgb('#fffaf0'), 1), Roughness=.24, Subsurface_Weight=.3, Subsurface_Radius=(.05, .05, .045), Subsurface_Scale=.4, Coat_Weight=.4, Coat_Roughness=.08)
    return m.bump(m.noise(5, 3), .03, .3).m


# ---------------------------------------------------------------- layers
def pores(v, f, face, depth, seed):
    """bread crumb: open bubbles of three sizes pressed into the cut face"""
    n = normals(v, f); w = np.zeros(len(v)); s = face > .02; q = v[s]
    q = q + .03 * np.stack([perlin(q * 6), perlin(q * 6 + 9), perlin(q * 6 + 21)], 1)
    h = np.zeros(len(q))
    for fr, k in ((9, 1), (19, .7), (38, .45)): h += k * (1 - smooth(.18, .52, worley(q, fr, seed + fr)))
    h = np.clip(h, 0, 1.4) / 1.4; w[s] = h * face[s]
    return v - n * (w * depth)[:, None], w


def crown(mat, smat):
    P = empty('crown')
    prof = [(0, -.02), (.5, -.02), (.86, -.015), (.955, .0), (1.0, .05), (1.025, .13), (1.02, .23), (.965, .34), (.86, .46), (.71, .565), (.52, .64), (.28, .685), (0, .70)]
    v, f = lathe(prof, 720, 520); f = f[:, ::-1] if normals(v, f)[-1000, 2] < 0 else f
    r = np.hypot(v[:, 0], v[:, 1]); under = (v[:, 2] < .012) & (r < .97)
    face = under * (1 - smooth(.90, .965, r))
    lump = fbm(v * 1.1 + 3, 3); n = normals(v, f)
    v = v + n * (lump * .045 * (1 - face * .7) + .006 * fbm(v * 7, 3))[:, None]
    v, pore = pores(v, f, face, .035, 3)
    bake = smooth(-.05, .5, v[:, 2]) * .80 + .06
    toast = .25 + .55 * smooth(.45, .92, r)
    mesh('crown', v, f, mat, P, dict(bake=bake, face=face, toast=toast, pore=pore))
    # sesame
    seeds = []
    for k in range(5):
        a = np.linspace(0, TAU, 28, endpoint=False); t = np.linspace(0, math.pi, 16); T, A = np.meshgrid(t, a, indexing='ij')
        w = np.sin(T) * (1 - .34 * np.cos(T)) * RNG.uniform(.92, 1.08)
        x = np.cos(T) * .050; y = w * np.cos(A) * .027; z = w * np.sin(A) * .0125 * (1 + .25 * np.cos(T))
        sv = np.stack([x, y, z], -1).reshape(-1, 3); sv += .0022 * perlin(sv * 45 + k * 5)[:, None]
        seeds.append((sv, grid(28, 16)))
    n = normals(v, f); top = np.where((v[:, 2] > .20))[0]; weight = np.hypot(v[top, 0], v[top, 1]) * (.35 + smooth(.2, .45, v[top, 2]))
    cand = RNG.choice(top, 2600, p=weight / weight.sum()); kept = []
    clump = perlin(v[cand] * 2.2 + 40)
    for c, k in zip(cand, clump):
        if RNG.random() > .75 + k * .5: continue
        if all(np.linalg.norm(v[c] - v[j]) > .082 for j in kept): kept.append(c)
        if len(kept) > 170: break
    scatter('seeds', seeds, smat, v[kept], n[kept], P, RNG.uniform(.85, 1.15, len(kept)), sink=-.004, tilt=.16)
    return P


def scatter(name, shapes, mat, pos, nor, parent, scale, sink=0.0, tilt=0.0):
    """copies of small shapes standing on a surface, merged into one mesh (far quicker to render than thousands of objects)"""
    verts, faces, rnd, base = [], [], [], 0
    for p, n, s in zip(pos, nor, scale):
        sv, sf = shapes[RNG.integers(len(shapes))]
        n = n + RNG.normal(0, tilt, 3); n /= np.linalg.norm(n); a = RNG.normal(size=3); x = np.cross(a, n); x /= np.linalg.norm(x); y = np.cross(n, x)
        verts.append(sv @ np.stack([x, y, n]) * s + p - n * sink); faces.append(sf + base); rnd.append(np.full(len(sv), RNG.random())); base += len(sv)
    return mesh(name, np.concatenate(verts), np.concatenate(faces), mat, parent, dict(rnd=np.concatenate(rnd)))


def fillet(mat, cmat):
    """a long, hand-breaded fillet: soft body, knobbly crust, then thousands of loose crumbs fried onto it"""
    P = empty('fillet'); nu, nv = 1500, 560
    th = np.linspace(0, TAU, nu, endpoint=False); ph = np.linspace(-math.pi / 2, math.pi / 2, nv)
    c = np.stack([np.cos(th), np.sin(th), np.zeros(nu)], 1)
    out = 1 + .14 * perlin(c * 1.3 + 7) + .10 * perlin(c * 3.1 + 2) + .06 * perlin(c * 7 + 5) + .03 * perlin(c * 15 + 1)
    sq = (np.abs(np.cos(th)) ** 2.3 + np.abs(np.sin(th)) ** 2.3) ** (-1 / 2.3)
    R = out * sq; cp = np.sign(np.cos(ph)) * np.abs(np.cos(ph)) ** .55; sp = np.sign(np.sin(ph)) * np.abs(np.sin(ph)) ** .9
    x = np.outer(cp, R * np.cos(th)) * 1.86; y = np.outer(cp, R * np.sin(th)) * 1.12; z = np.repeat((sp * .155)[:, None], nu, 1)
    v = np.stack([x, y, z], -1).reshape(-1, 3); f = grid(nu, nv)
    flat = v * (1, 1, 0); thick = 1 + .35 * perlin(flat * 1.2 + 11); v[:, 2] *= thick
    bend = .10 * perlin(flat * .85 + 31) + .05 * perlin(flat * 1.9 + 3) - .035 * (v[:, 0] / 1.7) ** 2 * 1.6
    v[:, 2] += bend * smooth(.6, 1.5, np.hypot(v[:, 0], v[:, 1] * 1.3)) * 1.5
    n = normals(v, f)
    w1 = 1 - worley(v + .05 * perlin(v * 5)[:, None], 5.2, 1); w2 = 1 - worley(v, 11, 2); w3 = 1 - worley(v, 25, 3)
    h = .125 * w1 ** 1.7 + .055 * w2 ** 1.4 + .020 * w3 + .05 * fbm(v * 3.2 + 5, 4)
    v2 = v + n * (h - .07)[:, None]
    hi = (h - h.min()) / np.ptp(h)
    fry = .72 - .62 * hi + .30 * smooth(.2, -.2, n[:, 2]) + .25 * perlin(v * 1.5 + 60)
    mesh('fillet', v2, f, mat, P, dict(fry=fry))
    # crumbs: jagged flakes
    flakes = []
    for k in range(14):
        a, b = 13, 8; T, A = np.meshgrid(np.linspace(0, math.pi, b), np.linspace(0, TAU, a, endpoint=False), indexing='ij')
        s = np.stack([np.sin(T) * np.cos(A), np.sin(T) * np.sin(A), np.cos(T)], -1).reshape(-1, 3)
        s = s * (1 + .55 * perlin(s * 1.4 + k * 9) + .35 * perlin(s * 3.2 + k * 5))[:, None] * (RNG.uniform(.8, 1.5), RNG.uniform(.6, 1), RNG.uniform(.4, .75))
        flakes.append((s * .0155, grid(a, b)))
    n2 = normals(v2, f); area = np.repeat(cp + .02, nu); area = area * (.35 + hi) ; N = 21000
    idx = RNG.choice(len(v2), N, p=area / area.sum(), replace=False)
    scatter('crumbs', flakes, cmat, v2[idx], n2[idx], P, np.clip(RNG.lognormal(-.25, .5, N), .3, 2.6), sink=.003, tilt=.5)
    return P


def lettuce(mat):
    P = empty('lettuce')
    for k, (R, z0, rot, sx, amp) in enumerate([(1.02, .05, .3, 1.12, .075), (.99, .07, 2.0, 1.12, .08), (.94, .10, 4.1, 1.06, .08)]):
        nu, nv = 1100, 220; th = np.linspace(0, TAU, nu, endpoint=False); s = np.linspace(.02, 1, nv)
        c = np.stack([np.cos(th), np.sin(th), np.full(nu, k * 3.7)], 1)
        rim = R * (1 + .10 * perlin(c * 1.7) + .05 * perlin(c * 5) + .022 * perlin(c * 17))
        r = np.outer(s, rim); S = np.repeat(s[:, None], nu, 1); T = np.repeat(th[None], nv, 0)
        p3 = np.stack([np.cos(T) * r, np.sin(T) * r, np.full_like(r, k * 5.)], -1).reshape(-1, 3)
        e = smooth(.55, 1.0, S).ravel(); t = T.ravel()
        wob = 1.6 * perlin(np.stack([np.cos(t) * 1.4, np.sin(t) * 1.4, S.ravel() * 1.2 + k], 1))
        ruff = np.sin(t * 15 + wob * 6 + k) * .6 + np.sin(t * 37 + wob * 11) * .45 * smooth(.7, 1, S.ravel()) + np.sin(t * 71 + wob * 17) * .16 * smooth(.85, 1, S.ravel())
        zz = z0 + amp * ruff * e * (1 + .6 * perlin(p3 * 1.5)) + .03 * fbm(p3 * 3, 3) - .03 * smooth(.72, 1.05, S.ravel()) * (1 + .8 * perlin(p3 * 1.1 + 4))
        push = 1 + (.035 * np.cos(t * 15 + wob * 6 + k) + .03 * np.cos(t * 37 + wob * 11)) * e
        v = np.stack([p3[:, 0] * push * sx, p3[:, 1] * push, zz], 1)
        # veins fan out from the middle and fork
        vt = np.abs(((t * 7 / TAU + .12 * perlin(p3 * 2)) % 1) - .5) * 2; vt2 = np.abs(((t * 23 / TAU + .3 * perlin(p3 * 2.6)) % 1) - .5) * 2
        vein = np.maximum((1 - smooth(0, .10, vt)) * (1 - S.ravel() * .6), (1 - smooth(0, .16, vt2)) * .5 * smooth(.3, .6, S.ravel()))
        ob = mesh(f'leaf{k}', v, grid(nu, nv), mat, P, dict(edge=S.ravel() ** 1.6 * .95, vein=vein)); ob.rotation_euler[2] = rot
        so = ob.modifiers.new('s', 'SOLIDIFY'); so.thickness = .010
    return P


def mayo(mat, parent, z, R, seed, thick=.05, drip=.16):
    """a spread pool with thick, rounded lobes that run over the edge"""
    nu, nv = 900, 200; th = np.linspace(0, TAU, nu, endpoint=False); ph = np.linspace(-math.pi / 2, math.pi / 2, nv)
    c = np.stack([np.cos(th), np.sin(th), np.full(nu, seed * 1.7)], 1)
    lobe = perlin(c * 2.4 + seed); rim = R * (1 + .13 * lobe + .05 * perlin(c * 5.3 + seed)); cp = np.cos(ph) ** .5
    r = np.outer(cp, rim); T = np.repeat(th[None], nv, 0); L = np.repeat(lobe[None], nv, 0)
    v = np.stack([r * np.cos(T), r * np.sin(T), np.repeat((np.sin(ph) * thick)[:, None], nu, 1)], -1).reshape(-1, 3)
    q = v * (1, 1, 0); rr = np.hypot(v[:, 0], v[:, 1])
    v[:, 2] = v[:, 2] * (1 + .5 * perlin(q * 2.2 + seed) + .5 * smooth(.8 * R, R * 1.05, rr)) + z + .02 * perlin(q * 3 + seed)
    v[:, 2] -= drip * smooth(.0, .55, L.ravel()) * smooth(.93 * R, 1.13 * R, rr)
    return mesh('mayo', v, grid(nu, nv), mat, parent)


def heel(mat):
    P = empty('heel')
    prof = [(0, .30), (.5, .30), (.88, .295), (.955, .275), (1.0, .225), (1.015, .15), (1.0, .075), (.95, .02), (.86, .0), (.5, .0), (0, .0)]
    v, f = lathe(prof, 720, 420); f = f[:, ::-1] if normals(v, f)[1000, 2] < 0 else f
    r = np.hypot(v[:, 0], v[:, 1]); face = (v[:, 2] > .262) * (1 - smooth(.90, .965, r)); n = normals(v, f)
    v = v + n * (fbm(v * 1.3 + 9, 3) * .035 + .006 * fbm(v * 7, 3))[:, None]
    v, pore = pores(v, f, face, .035, 8)
    bake = .60 + .3 * smooth(.14, .0, v[:, 2]) + .10 * smooth(.2, .28, v[:, 2])
    mesh('heel', v, f, mat, P, dict(bake=bake, face=face, toast=.22 + .6 * smooth(.4, .93, r), pore=pore))
    return P


# ---------------------------------------------------------------- the set
def area(name, loc, size, power, color, target=(0, 0, .6)):
    from mathutils import Vector
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = color
    o = bpy.data.objects.new(name, l); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bun, seed, crust, crumb, leaf, may = bun_mat(), seed_mat(), crust_mat(), crust_mat('crumb', True), lettuce_mat(), mayo_mat()
    L = dict(heel=heel(bun), lettuce=lettuce(leaf), fillet=fillet(crust, crumb), crown=crown(bun, seed))
    mayo(may, L['heel'], .335, .955, 3, .05, .20)
    mayo(may, L['crown'], -.045, .91, 9, .045, .06)
    sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.055, .045, .04, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1
    area('key', (-3.6, -4.6, 5.2), (3, 3), 430, (1, .965, .91)); area('fill', (4.8, -5, 1.6), (4, 4), 150, (1, .94, .86))
    area('rimL', (-4.6, 3.6, 2.6), (1.4, 4), 330, (1, .74, .55)); area('rimR', (4.6, 3.4, 3.2), (1.4, 4), 420, (1, .80, .62))
    area('low', (0, -4.4, -2.6), (5, 2), 85, (1, .90, .80))
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
    r = sc.render; r.engine = 'CYCLES'; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
    c = sc.cycles; c.device = 'CPU'; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = True; c.adaptive_threshold = .08; c.adaptive_min_samples = 8
    c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 2; c.caustics_reflective = c.caustics_refractive = False
    r.use_persistent_data = True
    sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'High Contrast'; sc.view_settings.exposure = .55
    return L, co


# resting height of each layer (z of its own origin), bottom to top
REST = dict(heel=0.0, lettuce=.37, fillet=.60, crown=.84)
