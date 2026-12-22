"""Small 2.5D compositor for menu item videos.

Every item is a photo cut-out, split into layers. Layers get a soft "bulge" depth so they
turn a little when the camera moves, a light that sweeps across them, a reflection and a
shadow. Particles, smoke and flames are drawn in code. All motion loops seamlessly.
"""
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

cv2.setNumThreads(1)
rng = np.random.default_rng(7)


# ---------- easing ----------
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def seg(t, a, b): return clamp((t - a) / (b - a))
def out_cubic(x): return 1 - (1 - x) ** 3
def in_cubic(x): return x ** 3
def smooth(x): return x * x * (3 - 2 * x)
def out_back(x, s=1.4): return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2


# ---------- layers ----------
class Layer:
    """RGBA cut-out. cx, cy = where its anchor sits, in item units (item width = 1)."""

    def __init__(self, rgba, unit, origin, bulge=1.0):
        ys, xs = np.where(rgba[..., 3] > 8)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        pad = 6
        im = np.zeros((y1 - y0 + 2 * pad, x1 - x0 + 2 * pad, 4), np.float32)
        im[pad:-pad, pad:-pad] = rgba[y0:y1, x0:x1].astype(np.float32) / 255
        im[..., :3] *= im[..., 3:]
        self.im = im
        self.unit = unit  # source pixels per item width
        self.cx = ((x0 + x1) / 2 - origin[0]) / unit
        self.cy = ((y0 + y1) / 2 - origin[1]) / unit
        self.h, self.w = im.shape[:2]
        # a barrel: nearest to the camera in the middle, falling away to the sides
        u = np.linspace(-1, 1, self.w, dtype=np.float32)[None]; v = np.linspace(-1, 1, self.h, dtype=np.float32)[:, None]
        self.depth = np.repeat((1 - u ** 2), self.h, 0) * (1 - .35 * v ** 2) * bulge

    def fit(self, px_per_unit):
        """Pre-scale to roughly the drawn size, so sampling stays crisp and fast."""
        k = px_per_unit * 1.15 / self.unit
        if k < 1:
            self.im = cv2.resize(self.im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
            self.depth = cv2.resize(self.depth, (self.im.shape[1], self.im.shape[0]), interpolation=cv2.INTER_AREA)
            self.unit *= k
            self.h, self.w = self.im.shape[:2]
        return self

    def render(self, W, H, x, y, ppu, rot=0.0, sx=1.0, sy=1.0, turn=0.0, light=None, vy=0.0):
        """Premultiplied RGBA frame with this layer drawn at x, y (pixels)."""
        s = ppu / self.unit
        c, n = np.cos(rot), np.sin(rot)
        A = np.array([[c * s * sx, -n * s * sy, x], [n * s * sx, c * s * sy, y]], np.float32)
        A[:, 2] -= A[:, :2] @ np.array([self.w / 2, self.h / 2], np.float32)
        I = cv2.invertAffineTransform(A)
        # only work inside the layer's own box
        pts = (A[:, :2] @ np.array([[0, self.w, 0, self.w], [0, 0, self.h, self.h]], np.float32)) + A[:, 2:]
        m = 30 + abs(vy)
        bx0, bx1 = int(max(0, pts[0].min() - m)), int(min(W, pts[0].max() + m))
        by0, by1 = int(max(0, pts[1].min() - m)), int(min(H, pts[1].max() + m))
        if bx1 <= bx0 or by1 <= by0: return None
        gx, gy = np.meshgrid(np.arange(bx0, bx1, dtype=np.float32), np.arange(by0, by1, dtype=np.float32))
        mx = I[0, 0] * gx + I[0, 1] * gy + I[0, 2]
        my = I[1, 0] * gx + I[1, 1] * gy + I[1, 2]
        mx, my = mx.astype(np.float32), my.astype(np.float32)
        d = cv2.remap(self.depth, mx, my, cv2.INTER_LINEAR)
        mx2 = (mx - turn * d * self.unit * 0.05).astype(np.float32)
        out = cv2.remap(self.im, mx2, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        if light is not None:
            u = mx / self.w + my / self.h * 0.35
            g = 1 + 0.42 * np.exp(-((u - light) / 0.16) ** 2) * d
            out[..., :3] = np.minimum(out[..., :3] * g[..., None], out[..., 3:])
        k = int(abs(vy))
        if k > 2: out = cv2.blur(out, (1, k))
        return out, bx0, by0


def over(dst, src):
    if src is None: return
    im, x, y = src
    h, w = im.shape[:2]
    r = dst[y:y + h, x:x + w]
    r *= 1 - im[..., 3:]
    r += im[..., : r.shape[2]]


def poly_mask(size, pts, blur=1.5, ss=1):
    m = Image.new('L', size, 0)
    ImageDraw.Draw(m).polygon([(float(a), float(b)) for a, b in pts], fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur))).astype(np.float32) / 255


def curve(pts, w):
    xs, ys = zip(*pts)
    y = np.interp(np.arange(w), xs, ys)
    k = max(3, w // 40)
    return np.convolve(np.pad(y, k, mode='edge'), np.ones(2 * k + 1) / (2 * k + 1), 'valid')


def backfill(rgba, whole, top=None, bottom=None, shade=0.74, wavy=0, toast=False, skip=16):
    """Grow a layer behind its neighbour by mirroring its own texture, up to a smooth
    curve and never past the outline of the whole item."""
    a = rgba[..., 3] > 128
    h, w = a.shape
    out = rgba.copy()
    k = max(5, w // 60) | 1
    for lim, up in ((top, True), (bottom, False)):
        if lim is None: continue
        has = a.sum(0) > h * .03
        edge = (np.argmax(a, 0) if up else h - 1 - np.argmax(a[::-1], 0)).astype(np.float32)
        es = cv2.blur(edge[None], (k, 1))[0]
        if wavy:
            xx = np.arange(w) / w; lim = lim + wavy * h * (np.sin(xx * 47) * .5 + np.sin(xx * 91 + 1) * .3 + np.sin(xx * 171 + 2) * .2)
        for x in np.where(has)[0]:
            L, e = int(lim[x]), int(edge[x])
            if up and L < e:
                yy = np.arange(L, e + 2); src = np.clip(es[x] + skip + (es[x] - yy) * (.45 if skip > 16 else 1), e + 2, h - 1).astype(int)
            elif not up and L > e:
                yy = np.arange(e - 1, L); src = np.clip((2 * es[x] - yy - skip), 0, e - 2).astype(int)
            else: continue
            yy = np.clip(yy, 0, h - 1); ok = a[src, x] & (whole[yy, x] > 200); yy, src = yy[ok], src[ok]
            if toast:  # cut side of a bun: golden, a little uneven
                g = 1 + .16 * (TOAST[yy % 256, x % 256] - .5); out[yy, x, :3] = np.clip(np.array([222, 163, 92]) * g[:, None] * (.92 if up else .78), 0, 255).astype(np.uint8)
            else: out[yy, x, :3] = (rgba[src, x, :3] * shade).astype(np.uint8)
            out[yy, x, 3] = 255
    out[..., 3] = cv2.GaussianBlur(out[..., 3], (0, 0), 1.2)
    return out


# ---------- looping noise ----------
def tile_noise(n=256, octaves=(4, 8, 16, 32), seed=0):
    r = np.random.default_rng(seed); out = np.zeros((n, n), np.float32); amp = 1.0
    for o in octaves:
        g = r.random((o, o)).astype(np.float32); g = np.pad(g, 2, mode='wrap')
        up = cv2.resize(g, None, fx=n / o, fy=n / o, interpolation=cv2.INTER_CUBIC); c = int(2 * n / o)
        out += amp * up[c:c + n, c:c + n]; amp *= 0.55
    out -= out.min(); return out / out.max()


N1, N2 = tile_noise(seed=3), tile_noise(seed=9)
TOAST = tile_noise(256, (16, 32, 64, 128), 5)


def scroll(noise, W, H, dx, dy, zx=1.0, zy=1.0):
    n = noise.shape[0]
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    return cv2.remap(noise, ((gx * zx + dx * n) % n).astype(np.float32), ((gy * zy + dy * n) % n).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)


def smoke(W, H, p):
    w, h = W // 4, H // 4
    a = scroll(N1, w, h, 0.1 * np.sin(2 * np.pi * p), p, 0.8, 0.6) * scroll(N2, w, h, 0, 2 * p, 1.1, 0.7)
    return cv2.resize(np.clip(a - 0.22, 0, 1), (W, H), interpolation=cv2.INTER_CUBIC)


def flames(W, H, p, base, height, cx=0.5, spread=0.42):
    """Additive fire rising from y=base (0..1)."""
    w, h = W // 3, H // 3
    a = scroll(N1, w, h, 0, 4 * p, 1.5, 0.75); b = scroll(N2, w, h, 0.3, 6 * p, 2.4, 1.2)
    y = np.linspace(0, 1, h, dtype=np.float32)[:, None]; x = np.linspace(0, 1, w, dtype=np.float32)[None]
    v = (base - y) / height
    body = np.clip(1.15 - v * 1.25, 0, 1.2) * (v > -0.05) * np.exp(-((x - cx) / spread) ** 4)
    f = np.clip((0.62 * a + 0.5 * b) * 1.25 + body - 1.02 - .28 * np.clip(v, 0, 2), 0, 1) * np.clip((v + 0.05) * 8, 0, 1)
    f = cv2.resize(f, (W, H), interpolation=cv2.INTER_CUBIC)[..., None]; f = np.clip(f * 1.9, 0, 1)
    return np.concatenate([f ** 0.75 * 1.0, f ** 1.7 * 0.62, f ** 4 * 0.22], 2)


# ---------- particles ----------
class Embers:
    def __init__(s, n, seed=1):
        r = np.random.default_rng(seed)
        s.x, s.p, s.sz, s.sw, s.k = r.random(n), r.random(n), r.uniform(1.0, 3.2, n), r.uniform(.01, .05, n), r.integers(1, 3, n)
    def draw(s, W, H, p):
        g = np.zeros((H, W), np.float32)
        for x, q, z, sw, k in zip(s.x, s.p, s.sz, s.sw, s.k):
            u = (q + p * k) % 1; a = np.sin(np.pi * u) ** 0.7
            px = (x + sw * np.sin(2 * np.pi * (u * 2 + q))) * W; py = (1.02 - u * 0.95) * H
            cv2.circle(g, (int(px * 8), int(py * 8)), int(z * 8), float(a), -1, cv2.LINE_AA, 3)
        g = g + 1.6 * cv2.GaussianBlur(g, (0, 0), 6); return g[..., None] * np.array([1.0, .5, .12], np.float32)


class Burst:
    """Bits thrown out on impact. sprites = list of premultiplied RGBA float tiles."""
    def __init__(s, sprites, n, x, y, t0, seed=2, power=1.0, size=(6, 20), up=1.0, spread=1.0, life=1.25):
        r = np.random.default_rng(seed); s.sp = sprites; s.t0, s.x, s.y, s.life = t0, x, y, life
        a = r.uniform(-1, 1, n)
        s.px = a * 0.30 * spread; s.vx = a * r.uniform(.5, 1.25, n) * power * spread; s.vy = -r.uniform(.45, 1.35, n) * power * up
        s.sz = r.uniform(*size, n); s.i = r.integers(0, len(sprites), n); s.r, s.w = r.uniform(0, 6.3, n), r.uniform(-9, 9, n)
    def draw(s, dst, t, scale):
        d = t - s.t0
        if not 0 <= d < s.life: return
        H, W = dst.shape[:2]
        for q in range(len(s.vx)):
            x = s.x + (s.px[q] + s.vx[q] * d) * scale; y = s.y + (s.vy[q] * d + 1.55 * d * d) * scale
            im = s.sp[s.i[q]]; k = s.sz[q] / max(im.shape[:2]) * min(1, (s.life - d) * 5); a = s.r[q] + s.w[q] * d
            R = int(s.sz[q] * .8 + 3); x0, y0 = int(x) - R, int(y) - R
            if x0 < 0 or y0 < 0 or x0 + 2 * R >= W or y0 + 2 * R >= H or k <= 0: continue
            M = cv2.getRotationMatrix2D((im.shape[1] / 2, im.shape[0] / 2), np.degrees(a), k); M[:, 2] += [x - x0 - im.shape[1] / 2, y - y0 - im.shape[0] / 2]
            over(dst, (cv2.warpAffine(im, M, (2 * R, 2 * R), flags=cv2.INTER_AREA), x0, y0))


def crumb_sprites(photo, box, n=14, seed=5):
    """Irregular crumbs cut out of a texture area of the photo itself."""
    r = np.random.default_rng(seed); x0, y0, x1, y1 = box; out = []
    for _ in range(n):
        s = 44; x, y = r.integers(x0, x1 - s), r.integers(y0, y1 - s); t = photo[y:y + s, x:x + s, :3].astype(np.float32) / 255
        an = np.sort(r.uniform(0, 2 * np.pi, 8)); rad = r.uniform(.28, .49, 8) * s
        m = poly_mask((s, s), [(s / 2 + np.cos(a) * q, s / 2 + np.sin(a) * q) for a, q in zip(an, rad)], 1)[..., None]
        out.append(np.concatenate([t * m * 1.3, m], 2).clip(0, 1))
    return out


# ---------- stage ----------
def stage(W, H, ground, glow=(0.89, 0.12, 0.14), warm=0.0):
    """Black studio, red glow behind the food, dark glossy counter."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); u, v = x / W - .5, y / H
    bg = np.full((H, W, 3), 0.043, np.float32)
    g = np.exp(-((u / .36) ** 2 + ((v - .46) / .36) ** 2)); bg += g[..., None] * np.array(glow, np.float32) * .46
    g2 = np.exp(-((u / .2) ** 2 + ((v - .5) / .22) ** 2)); bg += g2[..., None] * np.array([.55, .26, .05], np.float32) * (.16 + warm)
    f = np.clip((v - ground + .10) / .03, 0, 1); f = smooth_arr(f)
    n = cv2.resize(tile_noise(256, (2, 64, 128), 21), (W, H))
    top = np.array([.075, .05, .046], np.float32) * (0.7 + .6 * n[..., None]) + (np.exp(-(u / .33) ** 2) * np.clip(1.25 - (v - ground + .1) * 3.4, 0, 1))[..., None] * np.array([.30, .05, .04], np.float32)
    return bg * (1 - f[..., None]) + top * f[..., None]


def smooth_arr(x): return x * x * (3 - 2 * x)


def vignette(W, H):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); r = ((x / W - .5) / .72) ** 2 + ((y / H - .5) / .72) ** 2
    return np.clip(1.06 - .62 * r, .3, 1.06)[..., None]
