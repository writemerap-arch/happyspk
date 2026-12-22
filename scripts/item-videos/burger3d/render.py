"""Renders the 3D Fillet to transparent PNG frames, which ../render.py turns into the site's files.

  python3 render.py still <film|clip> <frame> <out.png> [samples]
  python3 render.py <film|clip> <out_dir> [first last step]
"""
import math
import os
import sys
import time
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.dirname(HERE)]
from model import build, REST

SETS = dict(film=(96, 900, 1125, 22), clip=(150, 960, 720, 20))  # frames, width, height, samples


def seg(p, a, b): return min(max((p - a) / (b - a), 0), 1)
def ease(t): return t * t * (3 - 2 * t)
def back(t, s=1.1): t -= 1; return t * t * ((s + 1) * t + s) + 1


def camera(cam, wide, z, up):
    d = 13.2; el = math.radians(up); aim = Vector((0, 0, z))
    cam.location = aim + Vector((0, -d * math.cos(el), d * math.sin(el))); cam.rotation_euler = (aim - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.sensor_fit = 'HORIZONTAL'; cam.data.sensor_width = 36; cam.data.lens = 36 * d / wide


def film(L, cam, i, n):
    """scroll film: the burger turns, opens layer by layer from the top, holds, and closes"""
    p = i / (n - 1); gap = dict(heel=-.92, lettuce=-.42, fillet=.34, crown=1.28); start = dict(crown=.17, fillet=.22, lettuce=.27, heel=.30)
    for k, (name, o) in enumerate(L.items()):
        e = ease(seg(p, start[name], start[name] + .24)) * (1 - ease(seg(p, .84 + k * .012, .955 + k * .012)))
        t = math.radians({'heel': 2, 'lettuce': -3, 'fillet': 4, 'crown': -7}[name] * e)
        o.location = (0, 0, REST[name] + gap[name] * e)
        o.rotation_euler = (t * .9, t * .5 * math.sin(p * 5 + k), math.radians(-18 + 42 * p + {'heel': 10, 'lettuce': -12, 'fillet': 0, 'crown': 16}[name] * e))
    camera(cam, 4.3, .80, 7)


def clip(L, cam, i, n):
    """card video, a 5 s loop: rest, burst open, slam shut"""
    t = i / 30; T = n / 30; gap = dict(heel=0, lettuce=.20, fillet=.55, crown=1.12); w = math.sin(math.tau * t / T)
    q = sum(.085 * math.exp(-5.5 * d) * math.cos(17 * d) for d in (t - 3.05 - .10 * j for j in (1, 2, 3)) if d >= 0) / 3
    for k, (name, o) in enumerate(L.items()):
        a = .75 + (3 - k) * .07; b = 2.75 + .10 * k
        e = back(seg(t, a, a + .75)) if t < b else 1 - seg(t, b, b + .30) ** 3
        tilt = math.radians({'heel': 0, 'lettuce': -4, 'fillet': 5, 'crown': -9}[name] * e)
        o.location = (0, 0, REST[name] * (1 - q) + (gap[name] + .02 * math.sin(math.tau * (t / T * 2 + k * .2))) * e)
        o.scale = (1 + q * .5, 1 + q * .5, 1 - q)
        o.rotation_euler = (tilt, tilt * .5 * w, math.radians(-4 + 15 * w + {'heel': 0, 'lettuce': -10, 'fillet': 0, 'crown': 22}[name] * e))
    camera(cam, 4.7, 1.19, 6)


def shot(kind, L, cam, i, path, spp=0):
    n, w, h, s = SETS[kind]; globals()[kind](L, cam, i, n); sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.cycles.samples = spp or s; sc.render.filepath = path; bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    a = sys.argv[1:]; L, cam = build()
    if a[0] == 'still': shot(a[1], L, cam, int(a[2]), a[3], int(a[4]) if len(a) > 4 else 0)
    else:
        os.makedirs(a[1], exist_ok=True); n = SETS[a[0]][0]; lo, hi, st = (int(x) for x in a[2:5]) if len(a) > 4 else (0, n, 1)
        for i in range(lo, hi, st):
            f = os.path.join(a[1], f'{i + 1:04d}.png')
            if not os.path.exists(f):
                t0 = time.time(); shot(a[0], L, cam, i, f); print('FRAME', a[0], i, round(time.time() - t0, 1), flush=True)
