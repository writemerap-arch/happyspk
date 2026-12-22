"""The menu items: which cut-out, how it splits into layers. Coordinates are read off a
preview of each cut-out, so every item states its preview size."""
import os
import numpy as np, cv2
from PIL import Image
from engine import Layer, backfill, curve, poly_mask, crumb_sprites

CUT = os.environ.get('CUTOUTS', os.path.join(os.path.dirname(__file__), 'cutouts'))
load = lambda n: np.asarray(Image.open(f'{CUT}/{n}.webp').convert('RGBA')).copy()

SPLIT = {
    # lines run left to right; each layer is what lies between two lines
    'fillet': dict(size=(1200, 686), lines=[
        [(0, 300), (300, 316), (330, 318), (390, 303), (445, 308), (485, 325), (540, 335), (600, 344), (680, 340), (705, 312), (780, 290), (840, 310), (890, 330), (918, 338), (962, 336), (966, 306), (930, 294), (918, 272), (930, 0), (1200, 0)],
        [(0, 480), (120, 478), (180, 466), (250, 455), (330, 450), (375, 438), (440, 426), (500, 420), (590, 416), (670, 420), (730, 440), (790, 464), (860, 470), (1000, 472), (1200, 440)],
        [(0, 540), (175, 512), (305, 516), (320, 484), (370, 474), (440, 480), (510, 490), (560, 478), (640, 465), (740, 472), (810, 476), (860, 492), (900, 536), (935, 538), (1000, 500), (1200, 480)]],
        fill={0: (None, [(0, 330), (300, 322), (600, 352), (930, 336), (1200, 330)]), 1: ([(0, 340), (300, 318), (600, 296), (790, 302), (880, 324), (945, 350), (1200, 350)], None), 2: ([(0, 470), (170, 470), (300, 446), (600, 408), (900, 446), (1200, 470)], None), 3: ([(0, 520), (300, 500), (600, 470), (900, 500), (1200, 520)], None)}),
    'patty': dict(leafy=(1,), size=(890, 682), lines=[
        [(0, 255), (60, 268), (115, 290), (145, 318), (165, 340), (205, 312), (240, 312), (300, 342), (340, 345), (420, 338), (490, 322), (530, 300), (560, 250), (590, 238), (628, 262), (640, 300), (720, 258), (770, 245), (806, 205), (812, 120), (815, 0), (890, 0)],
        [(0, 400), (50, 405), (100, 442), (180, 452), (235, 420), (300, 455), (350, 465), (415, 462), (455, 430), (560, 430), (600, 420), (650, 420), (740, 428), (752, 395), (820, 385), (865, 352), (890, 300)],
        [(0, 505), (45, 545), (100, 575), (180, 595), (270, 600), (350, 585), (450, 575), (560, 575), (650, 570), (740, 550), (840, 512), (890, 480)]],
        fill={0: (None, [(0, 270), (100, 300), (300, 352), (450, 360), (600, 350), (760, 290), (890, 230)]), 1: ([(0, 300), (120, 270), (450, 250), (800, 215), (890, 215)], None), 2: ([(0, 430), (100, 385), (440, 350), (780, 350), (890, 390)], None), 3: ([(0, 560), (120, 540), (440, 520), (760, 505), (890, 520)], None)}),
    'grill': dict(leafy=(1,), size=(890, 590), lines=[
        [(0, 200), (85, 200), (230, 207), (400, 209), (560, 209), (700, 204), (762, 196), (890, 180)],
        [(0, 340), (22, 374), (110, 346), (200, 341), (280, 361), (320, 361), (350, 336), (440, 326), (560, 329), (700, 323), (745, 298), (782, 268), (890, 210)],
        [(0, 440), (90, 438), (150, 440), (200, 455), (222, 458), (290, 452), (340, 452), (420, 462), (540, 474), (620, 474), (700, 490), (745, 492), (800, 455), (890, 420)]],
        fill={1: ([(0, 260), (80, 215), (400, 190), (760, 200), (890, 190)], None), 2: ([(0, 380), (60, 335), (420, 300), (800, 270), (890, 300)], None), 3: ([(0, 480), (90, 455), (420, 446), (740, 476), (890, 490)], None)}),
    'zinger': dict(leafy=(2,), size=(890, 560), lines=[
        [(0, 208), (90, 208), (125, 203), (200, 197), (250, 206), (300, 215), (400, 222), (520, 226), (600, 220), (700, 226), (790, 223), (816, 208), (800, 190), (890, 150)],
        [(0, 560), (66, 560), (72, 480), (90, 462), (200, 456), (260, 470), (330, 470), (420, 460), (520, 465), (600, 455), (720, 460), (772, 482), (780, 560), (890, 560)]],
        fill={1: ([(0, 300), (90, 218), (250, 186), (430, 172), (640, 182), (790, 212), (890, 300)], [(0, 500), (400, 520), (890, 500)]), 2: ([(0, 520), (90, 450), (430, 430), (760, 450), (890, 520)], None)}),
}


def layered(name, src):
    """Split a cut-out. Returns layers from bottom to top, plus the source image."""
    im = load(src); H, W = im.shape[:2]; s = SPLIT[name]; k = W / s['size'][0]; out = []
    lines = [[(0, -9), (W, -9)]] + [[(x * k, y * k) for x, y in l] for l in s['lines']] + [[(0, H + 9), (W, H + 9)]]
    ys, xs = np.where(im[..., 3] > 60); x0, x1, y1 = xs.min(), xs.max(), ys.max()
    unit, origin = x1 - x0, ((x0 + x1) / 2, y1)  # item width = 1, anchor = bottom centre
    for i in range(len(lines) - 1):
        m = poly_mask((W, H), [(x, y - (5 if i else 0)) for x, y in lines[i]] + lines[i + 1][::-1], 1.2)  # tuck 5 px under, so no seam shows
        L = im.copy(); L[..., 3] = (L[..., 3] * m).astype(np.uint8)
        a = (L[..., 3] > 90).astype(np.uint8); q, lab, st, _ = cv2.connectedComponentsWithStats(a)
        big = 1 + np.where(st[1:, 4] > 0.03 * st[1:, 4].max())[0]
        L[..., 3] = np.where(cv2.dilate(np.isin(lab, big).astype(np.uint8), np.ones((5, 5))) > 0, L[..., 3], 0)
        L[..., 3] = np.minimum(L[..., 3], cv2.dilate(cv2.morphologyEx(L[..., 3], cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)), np.ones((5, 5), np.uint8)))
        t, b = s['fill'].get(i, (None, None)); sc = lambda c: None if c is None else curve([(x * k, y * k) for x, y in c], W)
        bun = i in (0, len(lines) - 2); under = None
        if b:  # the underside belongs behind the layer below, so it only shows once lifted
            U = backfill(L, im[..., 3], None, sc(b), toast=bun); U[..., 3] = np.where(L[..., 3] > 250, 0, U[..., 3]); under = Layer(U, unit, origin)
        if t: L = backfill(L, im[..., 3], sc(t), None, wavy=.014 if i in s.get('leafy', ()) else 0, toast=bun and i > 0 and name != 'zinger', skip=26 if (name, i) == ('fillet', 1) else 16)
        out.append(Layer(L, unit, origin)); out[-1].under = under
    return out[::-1], im


def whole(src, bulge=1.0, rot=0):
    im = load(src)
    if rot: im = np.asarray(Image.fromarray(im).rotate(rot, 3, expand=True))
    ys, xs = np.where(im[..., 3] > 60)
    return Layer(im, xs.max() - xs.min(), ((xs.min() + xs.max()) / 2, ys.max()), bulge), im


def crumbs_from(im, f):
    H, W = im.shape[:2]; return crumb_sprites(im, (int(f[0] * W), int(f[1] * H), int(f[2] * W), int(f[3] * H)))


def ellipse_sprite(im, cx, cy, rx, ry, ref):
    k = im.shape[1] / ref; cx, cy, rx, ry = [int(v * k) for v in (cx, cy, rx, ry)]
    t = im[cy - ry:cy + ry, cx - rx:cx + rx, :3].astype(np.float32) / 255; h, w = t.shape[:2]
    m = np.zeros((h, w), np.float32); cv2.ellipse(m, (w // 2, h // 2), (w // 2 - 3, h // 2 - 3), 0, 0, 360, 1.0, -1); m = cv2.GaussianBlur(m, (0, 0), 1.5)[..., None]
    s = max(h, w); o = np.zeros((s, s, 4), np.float32); o[(s - h) // 2:(s - h) // 2 + h, (s - w) // 2:(s - w) // 2 + w] = np.concatenate([t * m, m], 2)
    return cv2.resize(o, (96, 96), interpolation=cv2.INTER_AREA)
