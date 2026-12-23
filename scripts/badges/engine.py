"""Il banco da disegno delle icone dei traguardi: 48x48 punti, una luce sola (in alto a sinistra), un contorno scuro per oggetto.

Ogni oggetto si descrive con forme semplici in un sistema suo (centro 0,0, circa 30 punti di lato); qui le forme diventano
punti interi, prendono volume dalla distanza dal bordo e pescano da scale di sette toni, fredde nell'ombra e calde in luce."""
import colorsys
import math

import numpy as np
from scipy import ndimage as nd

N = 48
YY, XX = np.mgrid[0:N, 0:N].astype(float)
XX += 0.5
YY += 0.5
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
DITH = np.tile(BAYER, (N // 4, N // 4))
CROSS = nd.generate_binary_structure(2, 1)


def rgb(h):
    if not isinstance(h, str):
        return np.array(h, float)
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)


def mix(a, b, k):
    return rgb(a) * (1 - k) + rgb(b) * k


def ramp(base, hard=1.0):
    """Sette toni: l'ombra scivola verso il viola e si satura, la luce verso il giallo chiaro."""
    c = rgb(base)
    out = []
    for i in range(7):
        t = (i - 3) * hard
        if t < 0:
            k = 1 + t * 0.205
            q = c * k
            q = q * (1 + t * 0.05) + np.array([30, 14, 62]) * (-t * 0.085)
        else:
            q = c + (np.array([255, 248, 222]) - c) * min(0.95, t * 0.24)
        h, l, s = colorsys.rgb_to_hls(*(np.clip(q, 0, 255) / 255))
        q = np.array(colorsys.hls_to_rgb(h, l, min(1, s * (1.08 if t < 0 else 1.0)))) * 255
        out.append(np.round(np.clip(q, 0, 255)))
    return np.array(out)


MAT = {k: ramp(v[0] if isinstance(v, tuple) else v, v[1] if isinstance(v, tuple) else 1.0) for k, v in {
    "gold": ("#eeaa28", 1.12), "silver": ("#aab8d4", 1.12), "steel": ("#8292b0", 1.1), "iron": "#505a72", "copper": ("#c87440", 1.1),
    "plat": ("#8fdcf0", 1.1), "wood": "#a86a3a", "dwood": "#6e4428", "paper": ("#dcd4bc", 0.8), "white": ("#dfe6f2", 0.8), "black": "#34324a", "ink": "#1a1828",
    "red": "#dc3448", "dred": "#8c2440", "orange": "#ee7626", "yellow": "#f2c832", "green": "#38b468", "dgreen": "#20704c", "cyan": "#2cc4e0",
    "blue": "#3a72dc", "navy": "#2e3f7c", "violet": "#8652dc", "magenta": "#e83aa8", "pink": "#f08cb0", "skin": "#e4a67e", "skin2": "#a4683f",
    "brown": "#7e4c2e", "grey": "#7a8298", "ice": ("#90d4f4", 0.95), "glass": ("#62b4d8", 0.9), "lime": "#9ce03c", "bone": ("#e0d4b4", 0.85), "teal": "#289890",
    "leather": "#8e5230", "cheese": "#f0b838", "sand": "#d4b078", "screen": "#12303c", "dark": "#22203a", "rose": "#c8506c", "olive": "#7a8a3c", "slate": "#46547c",
}.items()}
FONT = {
    "0": ["###", "#.#", "#.#", "#.#", "###"], "1": [".#.", "##.", ".#.", ".#.", "###"], "2": ["###", "..#", "###", "#..", "###"], "3": ["###", "..#", ".##", "..#", "###"],
    "4": ["#.#", "#.#", "###", "..#", "..#"], "5": ["###", "#..", "###", "..#", "###"], "6": ["###", "#..", "###", "#.#", "###"], "7": ["###", "..#", ".#.", ".#.", ".#."],
    "8": ["###", "#.#", "###", "#.#", "###"], "9": ["###", "#.#", "###", "..#", "###"], "A": [".#.", "#.#", "###", "#.#", "#.#"], "B": ["##.", "#.#", "##.", "#.#", "##."],
    "C": [".##", "#..", "#..", "#..", ".##"], "D": ["##.", "#.#", "#.#", "#.#", "##."], "E": ["###", "#..", "##.", "#..", "###"], "F": ["###", "#..", "##.", "#..", "#.."],
    "G": [".##", "#..", "#.#", "#.#", ".##"], "H": ["#.#", "#.#", "###", "#.#", "#.#"], "I": ["###", ".#.", ".#.", ".#.", "###"], "J": ["..#", "..#", "..#", "#.#", ".#."],
    "K": ["#.#", "#.#", "##.", "#.#", "#.#"], "L": ["#..", "#..", "#..", "#..", "###"], "M": ["#...#", "##.##", "#.#.#", "#...#", "#...#"], "N": ["#..#", "##.#", "#.##", "#..#", "#..#"],
    "O": [".#.", "#.#", "#.#", "#.#", ".#."], "P": ["##.", "#.#", "##.", "#..", "#.."], "Q": [".##.", "#..#", "#..#", ".##.", "...#"], "R": ["##.", "#.#", "##.", "#.#", "#.#"],
    "S": [".##", "#..", ".#.", "..#", "##."], "T": ["###", ".#.", ".#.", ".#.", ".#."], "U": ["#.#", "#.#", "#.#", "#.#", "###"], "V": ["#.#", "#.#", "#.#", "#.#", ".#."],
    "W": ["#...#", "#...#", "#.#.#", "##.##", "#...#"], "X": ["#.#", "#.#", ".#.", "#.#", "#.#"], "Y": ["#.#", "#.#", ".#.", ".#.", ".#."], "Z": ["###", "..#", ".#.", "#..", "###"],
    "?": ["##.", "..#", ".#.", "...", ".#."], "!": ["#", "#", "#", ".", "#"], "#": [".#.#.", "#####", ".#.#.", "#####", ".#.#."], ":": [".", "#", ".", "#", "."], "%": ["#.#", "..#", ".#.", "#..", "#.#"],
    "$": [".#.", "###", "#..", "###", "..#", "###", ".#."], ">": ["#..", ".#.", "..#", ".#.", "#.."], "_": ["...", "...", "...", "...", "###"], "+": ["...", ".#.", "###", ".#.", "..."], "-": ["...", "...", "###", "...", "..."],
    "*": ["...", "#.#", ".#.", "#.#", "..."], ".": [".", ".", ".", ".", "#"], ",": ["..", "..", "..", ".#", "#."], "/": ["..#", "..#", ".#.", "#..", "#.."], "=": ["...", "###", "...", "###", "..."], " ": ["..", "..", "..", "..", ".."],
    "&": [".#..", "#.#.", ".#..", "#.##", ".##."], "\"": ["#.#", "#.#", "...", "...", "..."], "~": ["....", ".#.#", "#.#.", "....", "...."],
}


def shade(mask, b, spec=False):
    """Da una sagoma al tono, 0-6: il bordo verso la luce sale, quello opposto scende."""
    d = nd.distance_transform_edt(np.pad(mask, 2))
    b = max(1.0, b)
    u = np.clip(d / (b + 0.5), 0, 1)
    h = np.sqrt(np.clip(1 - (1 - u) ** 2, 0, 1)) * b * 0.9
    h = nd.gaussian_filter(h, 0.55)
    gy, gx = np.gradient(h)
    n = np.sqrt(gx * gx + gy * gy + 1)
    v = (gx * 0.52 + gy * 0.72 + 0.46) / n
    t = 3 + (v - 0.46) * 5.2
    return t[2:-2, 2:-2]


class Icon:
    def __init__(self):
        self.px = np.zeros((N, N, 3))
        self.a = np.zeros((N, N), bool)

    def under(self, x, y, r, c, k=0.8, ry=None):
        """Un alone morbido, a gradini, sul fondo."""
        d = np.hypot((XX - x) / r, (YY - y) / (ry or r))
        q = np.clip(1 - d, 0, 1) * k
        q = np.floor(q * 6 + DITH * 0.9) / 6
        self.px = np.clip(self.px + (rgb(c) - self.px * 0.25) * q[..., None], 0, 255)


class Obj:
    """Il foglio su cui si disegna un oggetto: scala, rotazione e specchio valgono per tutte le sue forme."""

    def __init__(self, ic, x=0, y=0, k=1.0, rot=0, flip=False):
        self.ic, self.k = ic, k
        self.cx, self.cy = N / 2 + x, N / 2 + y
        th = math.radians(rot)
        dx, dy = (XX - self.cx) / k, (YY - self.cy) / k
        self.U = dx * math.cos(th) + dy * math.sin(th)
        self.V = -dx * math.sin(th) + dy * math.cos(th)
        if flip:
            self.U = -self.U
        self.th, self.flip = th, flip
        self.c = np.zeros((N, N, 3))
        self.m = np.zeros((N, N), bool)
        self.lit = np.zeros((N, N), bool)

    def at(self, x, y):
        """Da coordinate dell'oggetto a coordinate dell'icona."""
        if self.flip:
            x = -x
        return self.cx + self.k * (x * math.cos(self.th) - y * math.sin(self.th)), self.cy + self.k * (x * math.sin(self.th) + y * math.cos(self.th))

    def put(self, mask, mat, b=2.0, t=0.0, c=1, flat=False):
        mask = mask & np.ones((N, N), bool)
        if not mask.any():
            return self
        if c:  # il segno scuro che stacca una forma da quella sotto
            rim = nd.binary_dilation(mask, CROSS) & ~mask & self.m & ~self.lit
            self.c[rim] = self.c[rim] * 0.42 + np.array([10, 6, 22]) * 0.58
        r = MAT[mat] if isinstance(mat, str) and mat in MAT else None
        if r is None:
            self.c[mask] = rgb(mat)
            self.lit[mask] = flat
        else:
            tone = np.full((N, N), 3.0 + t) if b <= 0 else shade(mask, b * max(0.6, self.k)) + t
            i = np.clip(np.round(tone), 0, 6).astype(int)
            self.c[mask] = r[i][mask]
            self.lit[mask] = False
        self.m |= mask
        return self

    # --- sagome
    def M_e(self, x, y, rx, ry=None):
        ry = rx if ry is None else ry
        lo = 0.72 / self.k
        return ((self.U - x) / max(rx, lo)) ** 2 + ((self.V - y) / max(ry, lo)) ** 2 <= 1.0

    def M_r(self, x, y, w, h, rad=0):
        w2, h2 = max(w, 1 / self.k) / 2, max(h, 1 / self.k) / 2
        qx, qy = np.abs(self.U - x - w / 2) - (w2 - rad), np.abs(self.V - y - h / 2) - (h2 - rad)
        if rad <= 0:
            return (qx < 0.001) & (qy < 0.001)
        return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) <= rad

    def M_p(self, pts):
        ins = np.zeros((N, N), bool)
        n = len(pts)
        for i in range(n):
            x0, y0 = pts[i]
            x1, y1 = pts[(i + 1) % n]
            if y0 == y1:
                continue
            hit = ((y0 > self.V) != (y1 > self.V)) & (self.U < (x1 - x0) * (self.V - y0) / (y1 - y0) + x0)
            ins ^= hit
        return ins

    def M_l(self, x0, y0, x1, y1, w):
        dx, dy = x1 - x0, y1 - y0
        q = np.clip(((self.U - x0) * dx + (self.V - y0) * dy) / max(1e-6, dx * dx + dy * dy), 0, 1)
        return np.hypot(self.U - x0 - q * dx, self.V - y0 - q * dy) <= max(w / 2, 0.56 / self.k)

    def M_a(self, x, y, r, a0, a1, w):
        d = np.abs(np.hypot(self.U - x, self.V - y) - r) <= max(w / 2, 0.56 / self.k)
        an = np.degrees(np.arctan2(self.V - y, self.U - x))
        return d & (((an - a0) % 360) <= ((a1 - a0) % 360 or 360))

    # --- forme piene
    def e(self, x, y, rx, ry=None, mat="gold", b=99, **k):
        return self.put(self.M_e(x, y, rx, ry), mat, min(b, max(rx, ry or rx)), **k)

    def r(self, x, y, w, h, mat="gold", b=1.4, rad=0, **k):
        return self.put(self.M_r(x, y, w, h, rad), mat, b, **k)

    def p(self, pts, mat="gold", b=2.0, **k):
        return self.put(self.M_p(pts), mat, b, **k)

    def l(self, x0, y0, x1, y1, w=2.0, mat="gold", b=None, **k):
        return self.put(self.M_l(x0, y0, x1, y1, w), mat, w / 2 if b is None else b, **k)

    def a(self, x, y, r, a0, a1, w=2.0, mat="gold", b=None, **k):
        return self.put(self.M_a(x, y, r, a0, a1, w), mat, w / 2 if b is None else b, **k)

    def path(self, pts, w=2.0, mat="gold", b=None, **k):
        m = np.zeros((N, N), bool)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            m |= self.M_l(x0, y0, x1, y1, w)
        return self.put(m, mat, w / 2 if b is None else b, **k)

    def curve(self, f, a, z, w=2.0, mat="gold", n=24, **k):
        return self.path([f(a + (z - a) * i / n) for i in range(n + 1)], w, mat, **k)

    # --- togliere
    def cut(self, mask):
        self.m &= ~mask
        return self

    def tint(self, mask, col, k=0.5):
        """Un velo di colore dentro l'oggetto, senza cambiarne la sagoma."""
        q = mask & self.m
        self.c[q] = self.c[q] * (1 - k) + rgb(col) * k
        return self

    def d(self, x, y, col, w=1, h=1):
        """Punti veri, che non scalano: riflessi, occhi, spie."""
        X, Y = self.at(x, y)
        X, Y = int(math.floor(X)), int(math.floor(Y))
        q = np.zeros((N, N), bool)
        q[max(0, Y):max(0, Y + h), max(0, X):max(0, X + w)] = True
        self.c[q] = MAT[col][3] if isinstance(col, str) and col in MAT else rgb(col)
        self.m |= q
        return self

    def t(self, x, y, s, col="#ffffff", k=1, c=0):
        """Lettere 3x5, centrate in x,y."""
        k = max(1, int(k * self.k + 0.45))
        g = [FONT.get(ch, FONT["?"]) for ch in s.upper()]
        w = sum(len(q[0]) + 1 for q in g) - 1
        X, Y = self.at(x, y)
        X0, Y0 = int(round(X - w * k / 2)), int(round(Y - max(len(q) for q in g) * k / 2))
        q = np.zeros((N, N), bool)
        for ch in g:
            for j, row in enumerate(ch):
                for i, v in enumerate(row):
                    if v == "#":
                        q[max(0, Y0 + j * k):max(0, Y0 + (j + 1) * k), max(0, X0 + i * k):max(0, X0 + (i + 1) * k)] = True
            X0 += (len(ch[0]) + 1) * k
        self.put(q, col if col in MAT else rgb(col), 0 if not c else 1, c=c)
        return self

    def done(self, outline=True, shadow=True):
        ic = self.ic
        m = self.m
        if shadow:
            sh = np.zeros((N, N), bool)
            sh[2:, 1:] = m[:-2, :-1]
            sh &= ~m
            ic.px[sh] = ic.px[sh] * 0.5
        if outline:
            rim = nd.binary_dilation(m, CROSS) & ~m
            # il contorno prende un po' del colore vicino: non è mai nero e basta
            near = np.zeros((N, N, 3))
            cnt = np.zeros((N, N, 1))
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                q = np.roll(np.roll(m, dy, 0), dx, 1)
                near += np.roll(np.roll(self.c, dy, 0), dx, 1) * q[..., None]
                cnt += q[..., None]
            near = near / np.maximum(1, cnt)
            ic.px[rim] = near[rim] * 0.16 + np.array([8, 6, 18])
            ic.a |= rim
        ic.px[m] = self.c[m]
        ic.a |= m
