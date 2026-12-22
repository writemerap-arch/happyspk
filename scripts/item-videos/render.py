#!/usr/bin/env python3
"""Renders the menu item videos from the photo cut-outs in ./cutouts.

  python3 render.py <item> [out_dir]      one looping card video + its poster
  python3 render.py film <out_dir>        the transparent scroll film (webp frames)
  python3 render.py still <item> <t> <png>

Needs: numpy, opencv-python-headless, pillow, and ffmpeg on the PATH.
"""
import subprocess, sys, os
import numpy as np, cv2
from PIL import Image
from engine import *
from items import *

W, H, FPS, T = 960, 720, 30, 5.0
TAU = 2 * np.pi


def pose(t, t0=0.75, hold=2.75, i=0, n=1):
    """0 = resting, 1 = fully lifted. Upper parts leave first and land last."""
    a = t0 + (n - 1 - i) * 0.07
    b = hold + i * 0.10
    if t < a: return 0.0, 0.0
    if t < b: return out_back(seg(t, a, a + .75), 1.1), -out_cubic(1 - seg(t, a, a + .75)) * 0
    x = seg(t, b, b + .30)
    return 1 - in_cubic(x), (x ** 2 * 34 if 0 < x < 1 else 0)


def squash(t, hit):
    d = t - hit
    return 0 if d < 0 else 0.085 * np.exp(-5.5 * d) * np.cos(17 * d)


class Scene:
    ground = 0.86; fire = 0; warm = 0; glow = (0.89, .12, .14); smoke_k = .22; cam = .035
    def __init__(s, W=W, H=H):
        s.W, s.H = W, H; s.bg = stage(W, H, s.ground, s.glow, s.warm); s.vig = vignette(W, H); s.emb = Embers(34); s.bursts = []; s.objs = []
        s.build()
    def finish(s, obj, t):
        W, H, p = s.W, s.H, t / T; gy = int(s.ground * H); f = s.bg.copy()
        f += smoke(W, H, p)[..., None] * np.array([.55, .30, .26], np.float32) * s.smoke_k
        if s.fire: f = f + flames(W, H, p, s.ground - .04, .52) * s.fire
        if gy < H:
            # contact shadow and reflection on the counter
            a = obj[..., 3]; prof = np.clip(a[int(H * .2):gy + 6].mean(0) * 2.4, 0, 1); low = np.clip(a[gy - 60:gy + 4].mean(0) * 1.6, 0, 1)
            yy = np.arange(H, dtype=np.float32)[:, None]
            sh = np.exp(-((yy - gy - 2) / 13) ** 2) * cv2.blur((.45 * prof + .55 * low)[None], (41, 1)); f *= 1 - .86 * np.clip(sh, 0, 1)[..., None]
            h = min(H - gy, gy); r = obj[gy - h:gy][::-1].copy(); r = cv2.GaussianBlur(r, (0, 0), 3.2) * (np.linspace(.30, 0, h, dtype=np.float32)[:, None, None])
            f[gy:gy + h] = f[gy:gy + h] * (1 - r[..., 3:]) + r[..., :3]
        f = f * (1 - obj[..., 3:]) + obj[..., :3]
        # haze in front
        st = smoke(W, H, (p + .5) % 1); f = 1 - (1 - f.clip(0, 1)) * (1 - st[..., None] * .10 * np.array([1, .8, .7], np.float32))
        f = f + s.emb.draw(W, H, p) * .8
        return (f * s.vig).clip(0, 1)
    def frame(s, t):
        o = np.zeros((s.H, s.W, 4), np.float32); s.draw(o, t); return s.finish(o, t)
    # shared camera values
    def camera(s, t):
        p = t / T; return np.sin(TAU * p), 1 + s.cam * (0.5 - .5 * np.cos(TAU * p)), -0.35 + 1.9 * smooth(seg(t, 1.0, 3.4))


class Burger(Scene):
    name = ''; size = 0.60; gaps = (); base_x = .5; crumb = (.3, .5, .6, .7); n = 60; tilt = .03; lift = 0
    def build(s):
        s.layers, im = layered(s.name, s.name); s.ppu = s.size * s.W
        for l in s.layers:
            l.fit(s.ppu * 1.05); l.under and l.under.fit(s.ppu * 1.05)
        sp = crumbs_from(im, s.crumb); y = s.ground * s.H - s.ppu * .12; n = len(s.layers)
        s.hit = 2.75 + .30
        s.bursts = [Burst(sp, s.n, s.W * .5, y, 2.75 + .10 * i + .30, seed=3 + i, power=.75 + .12 * i, size=(7, 24)) for i in range(1, n)] + [Burst(sp, 22, s.W * .5, y, .80, seed=11, power=.38, size=(4, 12))]
    def draw(s, o, t):
        turn, zoom, light = s.camera(t); ppu = s.ppu * zoom; gy = s.ground * s.H; n = len(s.layers); tot = sum(s.gaps) * s.ppu
        up = 0; q0 = sum(squash(t, 2.75 + .10 * i + .30) for i in range(1, n)) / max(1, n - 1)
        for b in s.bursts[::2]: b.draw(o, t, s.ppu * 1.5)
        def put(l, a):
            L, x, y, k = a; over(o, l.render(s.W, s.H, x + l.cx * ppu, y + l.cy * ppu * k['sy'], ppu, **k))
        poses = []
        for i, l in enumerate(s.layers):
            e, vy = pose(t, i=i, n=n); up += s.gaps[i] if i else 0
            fl = np.sin(TAU * (t / T * 2 + i * .2)) * .008 * e
            sq = q0 * (1 - i * .1); x = s.W * s.base_x + turn * (i - n / 2) * 5 * e; y = gy - (up * e + fl) * s.ppu
            poses.append((l, x, y, dict(rot=np.sin(TAU * t / T + i * 1.7) * s.tilt * e, sx=1 + sq * .7, sy=1 - sq, turn=turn * (1 + e), light=light, vy=vy if i else 0)))
        for i, a in enumerate(poses):
            if i + 1 < n and poses[i + 1][0].under: put(poses[i + 1][0].under, poses[i + 1])
            put(a[0], a)
        for b in s.bursts[1::2]: b.draw(o, t, s.ppu * 1.5)


class Fillet(Burger): name = 'fillet'; size = .72; gaps = (0, .07, .10, .16); crumb = (.62, .52, .85, .66); ground = .84
class Zinger(Burger): name = 'zinger'; size = .66; gaps = (0, .085, .15); crumb = (.05, .42, .5, .75); fire = .75; n = 80; ground = .88
class Patty(Burger): name = 'patty'; size = .52; gaps = (0, .07, .09, .13); crumb = (.1, .68, .85, .8); n = 45; ground = .88; glow = (.55, .20, .08)
class Grill(Burger): name = 'grill'; size = .60; gaps = (0, .07, .10, .12); crumb = (.55, .68, .85, .8); fire = .95; n = 24; ground = .87; warm = .2


class Hop(Scene):
    """One or more whole items that jump in a wave and land with a crunch."""
    parts = ()  # (cut, size, x, ground offset, delay, rot, bulge, height)
    def build(s):
        s.ls = []
        for c, size, x, g, d, rot, bulge, hh in s.parts:
            l, im = whole(c, bulge, rot); l.fit(size * s.W * 1.05); s.ls.append((l, size * s.W, x * s.W, (s.ground + g) * s.H, d, hh)); s.extra(im, c, size * s.W, x * s.W, (s.ground + g) * s.H, 2.35 + d)
    def extra(s, im, c, ppu, x, y, hit): pass
    def draw(s, o, t):
        turn, zoom, light = s.camera(t)
        for b in s.bursts[::2]: b.draw(o, t, s.W * .8)
        for k, (l, ppu, x, y, d, hh) in enumerate(s.ls):
            a, hit = 1.05 + d, 2.35 + d; u = seg(t, a, hit); z = 4 * u * (1 - u) * hh * s.H; pre = np.sin(np.pi * seg(t, a - .3, a)) * .06
            sq = squash(t, hit) + pre; v = abs(4 * (1 - 2 * u) * hh * s.H / 1.3 / FPS) * .45 if 0 < u < 1 else 0
            rot = np.sin(np.pi * 2 * u) * .07 * (1 if k % 2 else -1)
            px = s.W / 2 + (x - s.W / 2) * zoom; over(o, l.render(s.W, s.H, px + l.cx * ppu, y + l.cy * ppu * zoom * (1 - sq) - z, ppu * zoom, rot=rot, sx=1 + sq * .7, sy=1 - sq, turn=turn * 1.3, light=light, vy=v))
        for b in s.bursts[1::2]: b.draw(o, t, s.W * .8)


class Tortilla(Hop):
    ground = .90; parts = (('tortilla-wrap', .84, .67, 0, 0, 4, 1.0, .10),); glow = (.75, .30, .06)
    def extra(s, im, c, ppu, x, y, hit):
        im0 = load(c); sp = crumbs_from(im0, (.30, .35, .55, .65))
        for k, (n, sd) in enumerate([(34, 1), (30, 2)]): s.bursts.append(Burst(sp, n, s.W * .42, s.H * .50, 1.12 + k * .06, seed=sd, power=1.0, up=1.0, size=(7, 24)))
        for k in range(2): s.bursts.append(Burst(sp, 22, s.W * .42, s.H * .50, 2.35, seed=5 + k, power=.7, size=(6, 18)))


class GrillWrap(Hop):
    ground = .90; fire = .8; parts = (('grill-wrap', .50, .5, 0, 0, 0, 1.2, .13),)
    def extra(s, im, c, ppu, x, y, hit):
        sp = crumbs_from(im, (.3, .45, .6, .65))
        for k in range(2): s.bursts.append(Burst(sp, 24, s.W * .5, y - ppu * .1, hit, seed=5 + k, power=.75, size=(6, 18)))


class Loaded(Hop):
    ground = .93; parts = (('loaded-fries', .74, .5, 0, 0, 0, .8, .07),)
    def extra(s, im, c, ppu, x, y, hit):
        src = np.asarray(Image.open(f'{CUT}/loaded-fries.webp').convert('RGBA')); ref = 900; e = lambda *a: ellipse_sprite(src, *a, ref)
        tp = [e(268, 295, 25, 21), e(312, 338, 21, 22), e(480, 298, 23, 22), e(358, 385, 46, 40), e(422, 151, 38, 28), e(455, 405, 58, 26), e(752, 203, 40, 26)]; tp = [tp[0], tp[1], tp[2], tp[0], tp[3], tp[4], tp[5], tp[6]]
        for k, (n, pw) in enumerate([(16, 1.15), (18, 1.3), (12, .9)]): s.bursts.append(Burst(tp, n, s.W * .5, s.H * .46, 1.12 + k * .08, seed=21 + k, power=pw, up=1.25, size=(24, 50), life=1.35, spread=.95))


class Strips(Hop):
    ground = .97; parts = (('strips', .58, .5, 0, 0, 0, .8, .06),)
    def extra(s, im, c, ppu, x, y, hit):
        sp = crumbs_from(im, (.35, .47, .6, .55))
        for k, (n, tt, pw) in enumerate([(34, 1.12, .95), (30, hit, .8), (24, hit + .05, .7), (24, 1.2, 1.1)]): s.bursts.append(Burst(sp, n, s.W * .5, s.H * .5, tt, seed=31 + k, power=pw, size=(6, 20)))


class Wings(Scene):
    ground = .93; fire = .9; warm = .15
    def build(s):
        im = load('wings'); h, w = im.shape[:2]; k = w / 615.  # preview coords: the bucket photo, 767 wide, shifted
        ys, xs = np.where(im[..., 3] > 60); org = ((xs.min() + xs.max()) / 2, ys.max()); unit = xs.max() - xs.min(); s.ppu = .50 * s.W
        f = lambda a, b: (a * w, b * h)
        rim = [f(0, .225), f(.045, .228), f(.075, .246), f(.13, .266), f(.22, .286), f(.36, .300), f(.52, .303), f(.68, .294), f(.82, .272), f(.92, .245), f(.96, .222), f(1, .215)]
        drum = poly_mask((w, h), [f(0, .80), f(.20, .79), f(.56, .845), f(.56, 1), f(0, 1)], 2)
        top = im.copy(); top[..., 3] = (top[..., 3] * poly_mask((w, h), [(0, -9), (w, -9)] + rim[::-1], 1.5)).astype(np.uint8)
        top = backfill(top, im[..., 3], None, curve([f(0, .25), f(.12, .34), f(.5, .40), f(.88, .34), f(1, .25)], w), .6, skip=34)
        body = im.copy(); body[..., 3] = (body[..., 3] * (1 - poly_mask((w, h), [(0, -9), (w, -9)] + rim[::-1], 1.5))).astype(np.uint8)
        back = np.zeros_like(im); c = (int(.515 * w), int(.245 * h)); ax = (int(.465 * w), int(.075 * h))
        cv2.ellipse(back, c, ax, 0, 0, 360, (236, 228, 218, 255), -1, cv2.LINE_AA); cv2.ellipse(back, c, (ax[0] - 22, ax[1] - 16), 0, 0, 360, (70, 34, 18, 255), -1, cv2.LINE_AA)
        s.L = [Layer(x, unit, org, b).fit(s.ppu * 1.05) for x, b in ((back, 0), (top, 1.2), (body, 1.0))]
        s.dip = Layer(load('dip'), load('dip').shape[1], (load('dip').shape[1] / 2, load('dip').shape[0])).fit(.145 * s.W)
        sp = crumbs_from(im, (.3, .08, .7, .2)); s.bursts = [Burst(sp, n, s.W * .5, s.H * .40, tt, seed=41 + i, power=pw, size=(6, 19)) for i, (n, tt, pw) in enumerate([(26, .82, .6), (44, 3.05, .85), (34, 3.05, .95), (20, 3.1, .6)])]
    def draw(s, o, t):
        turn, zoom, light = s.camera(t); ppu = s.ppu * zoom; gy = s.ground * s.H; e, vy = pose(t); sq = squash(t, 3.05) * .6; X = s.W * .47
        def put(l, dy=0, r=0, v=0): over(o, l.render(s.W, s.H, X + l.cx * ppu, gy + l.cy * ppu * (1 - sq) - dy, ppu, rot=r, sx=1 + sq * .7, sy=1 - sq, turn=turn, light=light, vy=v))
        put(s.L[0]); s.bursts[0].draw(o, t, s.W * .8); put(s.L[1], (.17 * e + .008 * np.sin(TAU * t / T * 2) * e) * s.ppu, np.sin(TAU * t / T) * .05 * e, vy); s.bursts[1].draw(o, t, s.W * .8); put(s.L[2])
        d = s.dip; over(o, d.render(s.W, s.H, X + .435 * ppu, gy + d.cy * .145 * s.W * zoom * (1 - sq), .145 * s.W * zoom, sx=1 + sq, sy=1 - sq, turn=turn * .7, light=light))
        for b in s.bursts[2:]: b.draw(o, t, s.W * .8)


class Mixed(Hop):
    crumbs = {}
    def extra(s, im, c, ppu, x, y, hit):
        if c in s.crumbs:
            sp = crumbs_from(load(c), s.crumbs[c]); s.bursts += [Burst(sp, 26, x, y - ppu * .1, hit, seed=len(s.bursts) + 50 + k, power=.7, size=(6, 18), spread=.7) for k in range(2)]
class Deal(Mixed):
    ground = .87; crumbs = dict(fillet=(.62, .52, .85, .66), zinger=(.05, .42, .5, .75))
    parts = (('loaded-fries', .35, .785, -.05, .30, 0, .8, .10), ('bottle', .165, .60, -.03, .20, 0, 1, .10), ('zinger', .42, .24, -.03, 0, 0, 1, .16), ('fillet', .56, .47, .05, .12, 0, 1, .20))
class Meal(Mixed):
    ground = .88; crumbs = dict(fillet=(.62, .52, .85, .66))
    parts = (('cup', .25, .67, -.03, .22, 0, 1, .10), ('fries', .23, .80, 0, .34, 0, .8, .14), ('fillet', .62, .37, .03, 0, 0, 1, .22))


ITEMS = {'fillet': Fillet, 'zinger': Zinger, 'patty': Patty, 'grill': Grill, 'tortilla-wrap': Tortilla, 'grill-wrap': GrillWrap, 'loaded-fries': Loaded, 'strips': Strips, 'wings': Wings, 'burger-deal': Deal, 'meal': Meal}


class Film(Burger):
    """Scroll film: the Fillet turns, comes apart layer by layer, then closes again. Transparent."""
    name = 'fillet'; size = .84; gaps = (0, .19, .25, .34); ground = .70
    def rgba(s, p):
        o = np.zeros((s.H, s.W, 4), np.float32); n = len(s.layers); turn = np.sin(TAU * p * 1.0) * 1.2; gy = s.ground * s.H; e_all = smooth(seg(p, .20, .52)) * (1 - smooth(seg(p, .86, .97)))
        rise = 0; gy += e_all * .19 * s.H
        poses = []
        for i, l in enumerate(s.layers):
            e = smooth(seg(p, .18 + (n - 1 - i) * .055, .40 + (n - 1 - i) * .055)) * (1 - in_cubic(seg(p, .84 + i * .025, .92 + i * .025))); rise += s.gaps[i] * e
            poses.append((l, s.W / 2 + turn * (i - 1.5) * 9 * e, gy - rise * s.ppu, dict(rot=np.sin(p * 7 + i * 1.7) * .035 * e, turn=turn * (1 + .6 * e), light=-.4 + 1.8 * ((p * 1.6) % 1))))
        def put(l, a): over(o, l.render(s.W, s.H, a[1] + l.cx * s.ppu, a[2] + l.cy * s.ppu, s.ppu, **a[3]))
        for i, a in enumerate(poses):
            if i + 1 < n and poses[i + 1][0].under: put(poses[i + 1][0].under, poses[i + 1])
            put(a[0], a)
        im = o[..., :3] / np.maximum(o[..., 3:], 1e-3); return (np.concatenate([im, o[..., 3:]], 2).clip(0, 1) * 255).astype(np.uint8)


def encode(name, out):
    s = ITEMS[name](); os.makedirs(out, exist_ok=True); n = int(T * FPS); f = f'{out}/{name}.mp4'
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-threads', '1', '-preset', 'slow', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f], stdin=subprocess.PIPE)
    r = np.random.default_rng(0)
    for i in range(n):
        im = s.frame(i / FPS)
        if i == 0: Image.fromarray((im * 255).astype(np.uint8)).save(f'{out}/{name}.webp', quality=84, method=6)
        ff.stdin.write((im * 255 + r.random(im.shape[:2])[..., None]).clip(0, 255).astype(np.uint8).tobytes())
    ff.stdin.close(); assert ff.wait() == 0; print(name, os.path.getsize(f) // 1024, 'KB', flush=True)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'still': Image.fromarray((ITEMS[a[1]]().frame(float(a[2])) * 255).astype(np.uint8)).save(a[3])
    elif a[0] == 'sheet':
        s = ITEMS[a[1]](); ts = [0, .95, 1.3, 1.8, 2.5, 3.0, 3.2, 3.6]; S = Image.new('RGB', (4 * 480, 2 * 360))
        for k, t in enumerate(ts): S.paste(Image.fromarray((s.frame(t) * 255).astype(np.uint8)).resize((480, 360)), ((k % 4) * 480, (k // 4) * 360))
        S.save(a[2])
    elif a[0] == 'film':
        out, n = a[1], 110; s = Film(900, 1125); lo, hi = (int(a[2]), int(a[3])) if len(a) > 3 else (0, n)
        for d, w in (('desktop', 800), ('mobile', 440)): os.makedirs(f'{out}/{d}', exist_ok=True)
        for i in range(lo, min(hi, n)):
            im = Image.fromarray(s.rgba(i / (n - 1)))
            for d, w in (('desktop', 800), ('mobile', 440)): im.resize((w, w * 5 // 4), 3).save(f'{out}/{d}/{i + 1:04d}.webp', quality=74, method=5)
    else: encode(a[0], a[1] if len(a) > 1 else 'out')
