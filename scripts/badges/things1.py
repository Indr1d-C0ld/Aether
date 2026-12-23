"""Gli oggetti delle icone, prima parte: chiavi e serrature, muri, macchine, carte, soldi."""
from math import cos, pi, sin

O = {}


def o(f):
    O[f.__name__.rstrip("_")] = f
    return f


# ------------------------------------------------------------------ chiavi, serrature, porte
@o
def key(s, a):
    m = a or "gold"
    s.l(2, 0, 14, 0, 3.2, m), s.r(9, 1, 2.4, 5, m), s.r(12.4, 1, 2.4, 6.4, m)
    s.e(-6, 0, 7.5, 7.5, m, b=3), s.cut(s.M_e(-7, 0, 3.4))
    s.r(0.6, -2.6, 2, 5.2, m)


@o
def skelkey(s, a):
    m = a or "gold"
    s.l(0, 0, 15, 0, 2.6, m), s.r(9, 0, 6, 7, m), s.cut(s.M_r(11.2, 3, 1.4, 5))
    for x, y in ((-11, 0), (-6.5, -4.5), (-6.5, 4.5)):
        s.e(x, y, 4.4, 4.4, m, b=2), s.cut(s.M_e(x, y, 1.9))
    s.e(-6, 0, 2.6, 2.6, "red", b=9), s.r(1, -2.6, 1.8, 5.2, m), s.r(4, -2.2, 1.4, 4.4, m)


@o
def keyring(s, a):
    for i, (r, m) in enumerate(((118, "copper"), (62, "silver"), (90, "gold"))):
        t = r * pi / 180
        X = lambda u, v: (u * cos(t) - v * sin(t), -9 + u * sin(t) + v * cos(t))
        s.path([X(9, 0), X(24, 0)], 3, m), s.path([X(20, 0), X(20, -4 if i == 1 else 4)], 2.2, m), s.path([X(23.4, 0), X(23.4, -4 if i == 1 else 4)], 2.2, m)
        x, y = X(8, 0)
        s.e(x, y, 4.2, 4.2, m, b=2), s.cut(s.M_e(x, y, 1.5))
    s.a(0, -9, 6, 0, 360, 2, "steel")


@o
def lock(s, a):
    m = a or "gold"
    if a and a.startswith("open"):
        m = a[4:].strip("-") or "gold"
        s.a(-6, -7, 6.4, 180, 20, 3, "silver"), s.r(-14, -7, 3, 5, "silver")
    else:
        s.a(0, -5, 6.4, 180, 360, 3, "silver"), s.r(-7.9, -5, 3, 6, "silver"), s.r(4.9, -5, 3, 6, "silver")
    s.r(-10, -2, 20, 15, m, b=2.4, rad=2)
    s.e(0, 4, 2.6, 2.6, "ink", b=0), s.p([(-1.4, 5), (1.4, 5), (2.2, 10), (-2.2, 10)], "ink", b=0)


@o
def door(s, a):
    m = {"open": "wood", "steel": "steel", "red": "dred", "green": "dgreen", "blue": "navy"}.get(a or "", "wood")
    s.r(-10, -15, 20, 30, "dwood" if m == "wood" else "iron", b=1.6)
    if a == "open":
        s.r(-7.5, -12.5, 15, 27.5, "#fff0b0", b=0, flat=True), s.r(-7.5, -12.5, 15, 8, "#ffffff", b=0, c=0, flat=True)
        s.p([(-7.5, -12.5), (1, -9.5), (1, 17), (-7.5, 15)], m, b=1.4), s.d(-1, 3, "#ffd860", 2, 2)
        return
    s.r(-7.5, -12.5, 15, 27.5, m, b=1.4)
    for y, h in ((-10, 9), (2.6, 9)):
        s.r(-5, y, 4.2, h, m, b=1, t=-0.7), s.r(1, y, 4.2, h, m, b=1, t=-0.7)
    s.d(4.6, 0.6, "#ffd860", 2, 2)


@o
def arch(s, a):
    s.r(-14, -14, 28, 28, "steel", b=2)
    for y in range(-10, 14, 6):
        for x in range(-14 + (3 if (y + 10) % 12 else 0), 14, 7):
            s.r(x, y, 6, 5, "steel", b=1, t=(x * 7 + y) % 3 * 0.4 - 0.6)
    s.cut(s.M_e(0, -2, 8, 9) | s.M_r(-8, -2, 16, 18))
    s.put((s.M_e(0, -2, 7, 8) | s.M_r(-7, -2, 14, 17)), "#0a0814", 0, c=0)
    s.put((s.M_e(0, 0, 4, 5) | s.M_r(-4, 0, 8, 15)), a or "#5affd0", 0, c=0, flat=True)
    s.put((s.M_e(0, 2, 2, 3) | s.M_r(-2, 2, 4, 13)), "#f4fff8", 0, c=0, flat=True)


@o
def doors(s, a):
    for i, (x, y, k, m) in enumerate(((-9, -4, 0.62, "navy"), (9, -4, 0.62, "dred"), (0, 2, 0.8, "wood"))):
        s.r(x - 9 * k, y - 15 * k, 18 * k, 30 * k, "ink", b=1.4), s.r(x - 7 * k, y - 13 * k, 14 * k, 28 * k, m, b=1.4), s.d(x + 4 * k, y + k, "#ffd860", 2, 2)
        s.r(x - 4 * k, y - 10 * k, 8 * k, 8 * k, m, b=1, t=-0.8)


@o
def keyhole(s, a):
    s.e(0, 0, 14, 14, a or "gold", b=4), s.e(0, 0, 10.5, 10.5, "brown", b=2)
    s.e(0, -3, 4, 4, "ink", b=0), s.p([(-2.2, -1), (2.2, -1), (4, 8), (-4, 8)], "ink", b=0, c=0)


@o
def crowbar(s, a):
    s.l(-9, 11, 8, -8, 3.4, "red"), s.path([(8, -8), (11, -9.5), (13.5, -7), (13, -3)], 3.2, "red"), s.path([(-9, 11), (-12.5, 12)], 3, "red"), s.l(12.6, -5, 13, -2.4, 2.6, "silver")


@o
def picks(s, a):
    s.path([(-13, 9), (6, -5), (9, -4)], 1.8, "silver"), s.path([(-11, 12), (9, 0), (12, -3)], 1.8, "steel"), s.l(-14, 9.6, -6, 4, 3.6, "red"), s.l(-12, 12.6, -4, 8, 3.6, "navy")


@o
def chain(s, a):
    m = a or "steel"
    for i in range(4):
        x, y = -11 + i * 7.4, -11 + i * 7.4
        if i % 2:
            s.l(x - 3, y - 3, x + 3, y + 3, 3.4, m)
        else:
            q = s.M_l(x - 2.6, y - 2.6, x + 2.6, y + 2.6, 8.4)
            s.put(q & ~s.M_l(x - 2.6, y - 2.6, x + 2.6, y + 2.6, 3.6), m, 2)


@o
def cuffs(s, a):
    s.path([(-4, -4), (0, -7), (4, -4)], 2, "steel")
    for x in (-8, 8):
        s.a(x, 3, 6.6, 0, 360, 3.4, "silver"), s.r(x - 3, -7, 6, 5, "steel", b=1.4), s.d(x, -5, "ink")


# ------------------------------------------------------------------ muri, fuoco, ghiaccio
def _bricks(s, x0, y0, w, h, m, bw=7, bh=4.4):
    s.r(x0, y0, w, h, "ink", b=0)
    j = 0
    y = y0
    while y < y0 + h - 0.5:
        x = x0 - (bw / 2 if j % 2 else 0)
        i = 0
        while x < x0 + w:
            a, z = max(x, x0), min(x + bw - 0.9, x0 + w)
            if z - a > 1:
                s.r(a, y, z - a, min(bh - 0.9, y0 + h - y), m, b=1, c=0, t=((i * 5 + j * 3) % 4) * 0.35 - 0.5)
            x += bw
            i += 1
        y += bh
        j += 1


@o
def wall(s, a):
    _bricks(s, -15, -12, 30, 26, {"paper": "paper", "ice": "ice", "steel": "steel"}.get(a or "", "red"))


@o
def breach(s, a):
    wall(s, a)
    q = s.M_p([(-6, -5), (-2, -9), (3, -8), (8, -3), (6, 4), (8, 9), (1, 11), (-5, 9), (-8, 3)])
    s.put(q, "#08060f", 0, c=0), s.put(s.M_e(0, 1, 4.6, 6.4), "#ffcf70", 0, c=0, flat=True), s.put(s.M_e(0, 1.6, 2.6, 4), "#fff6d8", 0, c=0, flat=True)
    for x, y in ((-11, 13), (10, 14), (-4, 14.5)):
        s.r(x, y - 2, 4, 3, "red", b=1)


@o
def fire(s, a):
    c = {"blue": ("blue", "cyan", "#e8ffff"), "green": ("dgreen", "green", "#e8ffd0")}.get(a or "", ("red", "orange", "#ffe870"))
    s.p([(0, -16), (4, -8), (8, -10), (9, -3), (12, 2), (10, 10), (5, 14), (-5, 14), (-10, 10), (-12, 3), (-8, -3), (-7, -9), (-3, -6)], c[0], b=3)
    s.p([(1, -8), (4, -2), (8, 2), (7, 9), (3, 13), (-4, 13), (-7, 8), (-7, 2), (-3, -1)], c[1], b=3, c=0)
    s.p([(0, 0), (3, 4), (4, 9), (1, 13), (-2, 13), (-4, 8), (-2, 4)], c[2], b=0, c=0, flat=True)


@o
def flames(s, a):
    for x, h, m in ((-11, 9, "red"), (-5, 14, "red"), (2, 11, "red"), (8, 15, "red"), (13, 8, "red")):
        s.p([(x - 4, 15), (x - 3, 15 - h * 0.6), (x, 15 - h), (x + 1.6, 15 - h * 0.65), (x + 4, 15 - h * 0.4), (x + 4, 15)], m, b=2, c=0)
        s.p([(x - 2, 15), (x - 1.4, 15 - h * 0.4), (x + 0.4, 15 - h * 0.65), (x + 2, 15 - h * 0.2), (x + 2, 15)], "orange", b=1, c=0)
        s.p([(x - 1, 15), (x, 15 - h * 0.34), (x + 1.4, 15)], "#ffe870", b=0, c=0)


@o
def firehat(s, a):
    s.e(0, 6, 15, 4.4, "red", b=2), s.put(s.M_e(0, 3, 11, 12) & (s.V < 6), "red", 5), s.r(-1.4, -9, 2.8, 14, "red", b=1.2, t=0.8)
    s.p([(-4.6, -5), (4.6, -5), (4.6, 1), (0, 5), (-4.6, 1)], "gold", b=1.6), s.t(0, -1, "0", "#5a2008")


@o
def ice(s, a):
    s.p([(-12, -7), (0, -13), (12, -7), (12, 7), (0, 14), (-12, 7)], "ice", b=1.6)
    s.p([(-12, -7), (0, -1), (0, 14), (-12, 7)], "ice", b=1, c=0, t=-0.9), s.p([(12, -7), (0, -1), (0, 14), (12, 7)], "ice", b=1, c=0, t=-1.8), s.p([(-12, -7), (0, -13), (12, -7), (0, -1)], "ice", b=1, c=0, t=0.9)
    if a != "whole":
        for p in ([(3, -9), (1, -3), (4, 2), (1, 7), (4, 12)], [(4, 2), (9, 4)], [(1, -3), (-6, 1), (-8, 6)]):
            s.path(p, 0.9, "#f4ffff", b=0, c=0)


@o
def snow(s, a):
    for i in range(6):
        t = i * pi / 3 + pi / 6
        s.l(0, 0, 13 * cos(t), 13 * sin(t), 2, "ice")
        for d in (-0.5, 0.5):
            s.l(8 * cos(t), 8 * sin(t), 11.6 * cos(t + d), 11.6 * sin(t + d), 1.6, "ice")


@o
def bolt(s, a):
    s.p([(3, -15), (-8, 2), (-1, 2), (-4, 15), (9, -3), (1.6, -3), (7, -15)], a or "yellow", b=2.2)


@o
def drop(s, a):
    s.put(s.M_e(0, 4, 8, 8) | s.M_p([(0, -14), (7, 1), (-7, 1)]), a or "blue", 6), s.d(-4, 4, "#ffffff", 2, 3)


# ------------------------------------------------------------------ schermi, macchine
@o
def crt(s, a):
    """Un terminale a tubo; l'argomento è la scritta, con il colore dopo la barra."""
    tx, _, col = (a or "").partition("/")
    s.r(-9, 10, 18, 4, "bone", b=1.2, t=-0.8), s.r(-14, -13, 28, 24, "bone", b=2.6, rad=2)
    s.r(-11, -10, 22, 17, "ink", b=0, rad=2), s.r(-10, -9, 20, 15, "screen", b=0, rad=1, c=0)
    s.tint(s.M_p([(-10, -9), (-2, -9), (-10, 2)]), "#ffffff", 0.13)
    s.d(9.4, 8.6, "#39ff88", 2, 1)
    if tx:
        s.t(0, -1.5, tx, col or "#39ff88")


@o
def lap(s, a):
    tx, _, col = (a or "").partition("/")
    s.r(-12, -12, 24, 17, "iron", b=1.6, rad=1), s.r(-10, -10, 20, 13, "screen", b=0), s.p([(-12, 5), (12, 5), (15, 12), (-15, 12)], "steel", b=1.4)
    for j in (6.6, 8.8):
        for i in range(-10, 10, 3):
            s.d(i, j, "ink", 2, 1)
    if tx:
        s.t(0, -3.5, tx, col or "#39ff88")


@o
def wopr(s, a):
    s.r(-15, -9, 30, 21, "iron", b=1.8, rad=1), s.p([(-15, -9), (-12, -13), (12, -13), (15, -9)], "steel", b=1.2)
    for j in range(5):
        for i in range(10):
            s.d(-12.6 + i * 2.6, -6 + j * 3, ["#ff3355", "#ffb000", "#5a2030", "#ff3355", "#3a1c28", "#ffb000", "#39ff88"][(i * 5 + j * 3 + i * j) % 7], 2, 2)
    s.r(-12, 9, 24, 1.4, "ink", b=0), s.r(-13, 12, 5, 2.4, "ink", b=0), s.r(8, 12, 5, 2.4, "ink", b=0)


@o
def server(s, a):
    s.r(-9, -15, 18, 30, "iron", b=1.8, rad=1)
    for j in range(5):
        y = -12.6 + j * 5.2
        s.r(-7, y, 14, 4, "slate", b=1), s.d(-5.4, y + 1.6, ["#39ff88", "#ffb000", "#39ff88", "#ff3355", "#39ff88"][j], 2, 1), s.r(0, y + 1.4, 5.6, 1.2, "ink", b=0, c=0)


@o
def tower(s, a):
    s.r(-9, -14, 18, 28, "dark", b=2, rad=1), s.r(-6.4, -11, 12.8, 3, "iron", b=1), s.d(-4.6, -5, "#ff2bd6", 2, 2), s.d(-0.6, -5, "#39ff88", 2, 2)
    s.e(0, 5, 6, 6, "ink", b=0), s.a(0, 5, 5, 0, 360, 1.6, a or "cyan")
    for i in range(3):
        t = i * 2.1
        s.l(0, 5, 3.8 * cos(t), 5 + 3.8 * sin(t), 2, a or "cyan", c=0)


@o
def modem(s, a):
    s.r(-14, -2, 28, 11, "bone", b=1.8, rad=1), s.r(-12, 1, 24, 4, "ink", b=0)
    for i in range(6):
        s.d(-10.4 + i * 3.8, 2.4, "#ff3355" if i % 3 else "#39ff88", 2, 2)
    s.path([(9, -2), (10, -8), (4, -11), (-2, -8), (-6, -13)], 1.6, "grey"), s.r(-12, 9, 4, 2, "ink", b=0), s.r(8, 9, 4, 2, "ink", b=0)


@o
def floppy(s, a):
    tx, _, m = (a or "").partition("/")
    s.p([(-13, -13), (10, -13), (13, -10), (13, 13), (-13, 13)], m or "blue", b=1.8)
    s.r(-7, -13, 13, 8, "silver", b=1.2), s.r(1.4, -11.6, 3, 5, "ink", b=0), s.r(-9, 0, 18, 13, "paper", b=0.8)
    if tx:
        s.t(0, 6.6, tx, "#2a2050")
    else:
        for y in (3, 6, 9):
            s.r(-7, y, 14, 1, "#a8a0b8", b=0, c=0)


@o
def cd(s, a):
    s.e(0, 0, 14, 14, "silver", b=1.4)
    for i, c in enumerate(("#ff8ad8", "#ffe07a", "#7affc8", "#7ac8ff")):
        s.tint(s.M_a(0, 0, 9, -80 + i * 22, -58 + i * 22, 8) | s.M_a(0, 0, 9, 100 + i * 22, 122 + i * 22, 8), c, 0.5)
    s.e(0, 0, 4.4, 4.4, "glass", b=1.4), s.cut(s.M_e(0, 0, 1.7))


@o
def chip(s, a):
    for i in range(-9, 10, 6):
        for p in ((i - 1, -14, 2.4, 28), (-14, i - 1, 28, 2.4)):
            s.r(*p, "gold", b=1)
    s.r(-10.5, -10.5, 21, 21, "dark" if not a or a.startswith("t:") else a, b=2), s.r(-6, -6, 12, 12, "slate", b=1.2), s.d(-8.6, -8.6, "#ffd860", 2, 2)
    if a and a.startswith("t:"):
        s.t(0, 0, a[2:], "#7ef9ff")


@o
def ram(s, a):
    s.r(-15, -6, 30, 11, "dgreen", b=1.4)
    for i in range(4):
        s.r(-13 + i * 7, -4, 5.4, 6.4, "ink", b=1)
    for i in range(-14, 14, 2):
        s.r(i + 0.2, 5, 1.2, 3, "gold", b=0, c=0)


@o
def tape(s, a):
    s.r(-15, -9, 30, 19, a or "dark", b=1.8, rad=1), s.r(-12, -6, 24, 10, "paper", b=1), s.r(-8, -3.4, 16, 6, "ink", b=0, rad=2)
    for x in (-4.6, 4.6):
        s.e(x, -0.4, 2.3, 2.3, "white", b=1), s.d(x, -0.4, "ink")
    s.p([(-8, 10), (-6, 6), (6, 6), (8, 10)], a or "dark", b=1, t=0.8)


@o
def vhs(s, a):
    s.r(-15, -9, 30, 19, "dark", b=1.8), s.r(-12.6, -6.6, 25, 8.4, "slate", b=1)
    for x in (-8, 8):
        s.e(x, -2.4, 3, 3, "white", b=1), s.d(x, -3, "ink", 1, 2)
    s.r(-12.6, 3, 25, 6, a or "red", b=0), s.t(0, 6, "VHS", "#fff4e0")


@o
def reel(s, a):
    m = a or "steel"
    s.e(0, 0, 14, 14, m, b=2.4)
    for i in range(5):
        t = i * 2 * pi / 5 - pi / 2
        s.put(s.M_e(8 * cos(t), 8 * sin(t), 3.4), "ink", 0, c=0)
    s.e(0, 0, 2.6, 2.6, "gold", b=2)


@o
def film(s, a):
    s.r(-15, -9, 30, 18, "dark", b=1)
    for x in range(-14, 15, 4):
        s.r(x, -8, 2, 2.2, "paper", b=0, c=0), s.r(x, 5.6, 2, 2.2, "paper", b=0, c=0)
    for i, c in enumerate(("#ff8a50", "#50c8ff", "#ffe070")):
        s.r(-14 + i * 9.8, -4.4, 8.4, 8.6, c, b=0), s.put(s.M_e(-9.8 + i * 9.8, 3.4, 3.2, 4) & (s.V < 4.2), "#2a1c3c", 0, c=0)


@o
def clap(s, a):
    s.r(-14, -4, 28, 18, "dark", b=1.4), s.p([(-14, -7), (13, -14), (14, -9.6), (-13, -3)], "white", b=1)
    for i in range(4):
        s.tint(s.M_p([(-10 + i * 7, -3), (-6 + i * 7, -3), (-9 + i * 7, -17), (-13 + i * 7, -17)]) & (s.V < -3), "#1a1828", 0.9)
    s.r(-12, 0, 24, 1, "#8a90b8", b=0, c=0), s.t(0, 7, a or "1", "#f4f4ff", 1)


@o
def cam(s, a):
    s.r(-3, 6, 6, 8, "iron", b=1.4), s.r(-7, 12, 14, 3, "iron", b=1), s.r(-14, -8, 22, 14, "white", b=2, rad=1), s.p([(8, -5), (14, -8), (14, 6), (8, 3)], "iron", b=1.4)
    s.e(-4, -1, 4, 4, "ink", b=2), s.d(-5, -2, "#7ab4ff", 2, 2), s.d(4, -5, "#ff3355", 2, 2)


@o
def photo(s, a):
    s.r(-14, -7, 28, 19, "dark", b=2, rad=2), s.r(-7, -11, 12, 5, "iron", b=1.4), s.e(0, 3, 7.4, 7.4, "steel", b=1.6), s.e(0, 3, 5, 5, "navy", b=3), s.d(-2.4, 0.4, "#ffffff", 2, 2), s.r(8, -5, 4, 3, "#ffe890", b=0)


@o
def dish(s, a):
    s.p([(-3, 4), (3, 4), (6, 15), (-6, 15)], "iron", b=1.4), s.put(s.M_e(0, -3, 14, 11) & (s.U * 0.5 + s.V > -7), "white", 4), s.put(s.M_e(2.6, -6, 11, 6.4), "steel", 3), s.l(1, -5, 7, -13, 1.6, "silver"), s.e(7.4, -13.4, 2, 2, "red", b=2)


@o
def mast(s, a):
    s.path([(-7, 15), (0, -11), (7, 15)], 1.8, "red")
    for y, w in ((10, 5.6), (4, 4), (-2, 2.4)):
        s.l(-w, y, w, y, 1.4, "white"), s.l(-w, y, w * 0.6, y - 5.4, 1.2, "red")
    s.e(0, -12, 2, 2, "yellow", b=2)
    for r in (6, 10):
        s.a(0, -12, r, -40, 40, 1.4, a or "cyan"), s.a(0, -12, r, 140, 220, 1.4, a or "cyan")


@o
def phone(s, a):
    m = a or "red"
    s.p([(-12, 13), (-9, 1), (9, 1), (12, 13)], m, b=2.4), s.e(0, 7, 4.6, 4, "ink", b=0)
    for i in range(8):
        s.d(3 * cos(i * pi / 4), 7 + 2.6 * sin(i * pi / 4), "#e8ecf4")
    s.path([(-11, -5), (-6, -8.6), (6, -8.6), (11, -5)], 4.4, m, b=2.4), s.r(-15, -6, 7, 6, m, b=2, rad=2), s.r(8, -6, 7, 6, m, b=2, rad=2)


@o
def cell(s, a):
    s.r(3.4, -16, 2.6, 6, "ink", b=1), s.r(-7, -11, 14, 26, "iron", b=2, rad=1), s.r(-5, -8.6, 10, 6, "lime", b=0)
    for j in range(4):
        for i in range(3):
            s.r(-4.6 + i * 3.4, 0.4 + j * 3.2, 2.4, 2, "bone", b=0, c=0)


@o
def booth(s, a):
    s.r(-9, -15, 18, 30, "red", b=1.8), s.r(-7, -10, 14, 22, "#7ac8e8", b=0), s.r(-7, -14, 14, 3, "white", b=0)
    s.r(-0.6, -10, 1.4, 22, "red", b=0, c=0), s.r(-7, -4, 14, 1.4, "red", b=0, c=0), s.r(-7, 3, 14, 1.4, "red", b=0, c=0), s.r(-4, -3, 5, 8, "ink", b=1)


@o
def headset(s, a):
    s.a(0, 1, 11, 180, 360, 3, "iron"), s.r(-15, 0, 7, 11, a or "red", b=2.4, rad=2), s.r(8, 0, 7, 11, a or "red", b=2.4, rad=2), s.path([(12, 10), (9, 14), (2, 14)], 1.8, "iron"), s.e(0, 14, 2.4, 2, "ink", b=2)


@o
def kbd(s, a):
    s.r(-15, -7, 30, 16, "bone", b=1.8, rad=1), s.r(-13.4, -5.4, 27, 12.6, "ink", b=0, c=0)
    for j in range(3):
        for i in range(9):
            s.r(-13 + i * 3, -5 + j * 3, 2, 2, "white" if (i * 3 + j * 4) % 11 else "red", b=0, c=0)
    s.r(-8, 4, 16, 2, "white", b=0, c=0)


@o
def tv(s, a):
    s.path([(-7, -15), (0, -9), (7, -15)], 1.4, "steel"), s.r(-15, -10, 30, 23, "wood", b=2, rad=1), s.r(-12.6, -7.6, 19, 17.6, "ink", b=0, rad=2)
    s.r(-11.6, -6.6, 17, 15.6, "screen", b=0, rad=1, c=0)
    if a == "bars":
        for i, c in enumerate(("#f0f0f0", "#f0e040", "#40e0e0", "#40d050", "#e040c0", "#e04040", "#4060e0")):
            s.r(-11.6 + i * 2.43, -6.6, 2.5, 11, c, b=0, c=0, flat=True)
        s.r(-11.6, 4.4, 17, 4.6, "ink", b=0, c=0)
    elif a == "snow":
        for i in range(60):
            s.d(-11 + (i * 37 % 165) / 10, -6 + (i * 53 % 148) / 10, "#c8d0e8" if i % 3 else "#5a6488")
    for y in (-5, 0):
        s.e(10.4, y, 1.9, 1.9, "gold", b=2)
    for y in (4, 6, 8):
        s.r(8, y, 5, 1, "dwood", b=0, c=0)


@o
def radio(s, a):
    s.r(-15, -7, 30, 20, a or "dred", b=2, rad=1), s.a(0, -7, 9, 180, 360, 2, "steel"), s.e(-8, 4, 5.4, 5.4, "ink", b=1), s.e(-8, 4, 2.4, 2.4, "steel", b=2), s.e(8, 4, 5.4, 5.4, "ink", b=1), s.e(8, 4, 2.4, 2.4, "steel", b=2), s.r(-8, -5, 16, 3.4, "bone", b=0), s.d(2, -4, "#ff3355", 1, 2)


@o
def mic(s, a):
    s.l(-11, 13, -1, 1, 4, "iron"), s.e(4, -5, 7.4, 7.4, "silver", b=5)
    for i in range(-10, 10, 3):
        s.tint(s.M_l(i - 4, -16, i + 12, 4, 0.8), "#3a4468", 0.5)
    s.l(-3, 1, 3, 5, 2.6, "gold")


@o
def radar(s, a):
    s.e(0, 0, 14.6, 14.6, "iron", b=2), s.e(0, 0, 12.4, 12.4, "#062418", b=0)
    for r in (4, 8, 12):
        s.a(0, 0, r, 0, 360, 0.8, "#1c7a4c", b=0, c=0)
    s.put(s.M_p([(0, 0), (4, -13), (12, -7)]) & s.M_e(0, 0, 12), "#2aa868", 0, c=0), s.l(0, 0, 11, -6.4, 1, "#a8ffc8", c=0)
    for x, y in ((-5, 4), (3, 7), (6, -6)):
        s.d(x, y, "#e8ffd0", 2, 2)


@o
def scope(s, a):
    s.r(-15, -11, 30, 23, "steel", b=2, rad=1), s.r(-13, -9, 20, 18, "ink", b=0, rad=1), s.r(-12, -8, 18, 16, "#06281c", b=0, c=0)
    s.curve(lambda u: (u, 0 + 5 * sin(u * 0.72)), -12, 5.4, 1.2, a or "#6affa8", c=0)
    for y in (-6, 0, 6):
        s.e(11, y, 2, 2, "gold" if y else "red", b=2)


@o
def dial(s, a):
    s.e(0, 0, 14, 14, "steel", b=2.6), s.e(0, 0, 10, 10, "ink", b=1.4)
    for i in range(12):
        t = i * pi / 6
        s.d(8 * cos(t), 8 * sin(t), "#e8ecf4" if i % 3 else "#ffb000")
    s.e(0, 0, 5, 5, "silver", b=3), s.l(0, 0, 0, -6, 2, a or "red")


@o
def rotor(s, a):
    for x, m in ((-9, "copper"), (0, "gold"), (9, "copper")):
        s.r(x - 4.2, -13, 8.4, 26, m, b=3, rad=2)
        for y in range(-11, 12, 4):
            s.r(x - 4.2, y, 8.4, 1, "ink", b=0, c=0)
        s.r(x - 3, -3.4, 6, 6.6, "paper", b=0)
    for x, ch in ((-9, "A"), (0, "K"), (9, "7")):
        s.t(x, 0, ch, "#3a1c28")


@o
def cipher(s, a):
    s.e(0, 0, 14.6, 14.6, "gold", b=2), s.e(0, 0, 9.4, 9.4, "copper", b=2)
    for i in range(12):
        t = i * pi / 6
        s.d(12 * cos(t), 12 * sin(t), "#5a2c10", 2, 2), s.d(7.2 * cos(t + 0.25), 7.2 * sin(t + 0.25), "#ffe8b0")
    s.e(0, 0, 3.4, 3.4, "steel", b=3), s.l(0, 0, 0, -13, 1.4, "red")


# ------------------------------------------------------------------ carte
@o
def doc(s, a):
    m = a or "paper"
    s.p([(-10, -14), (5, -14), (10, -9), (10, 14), (-10, 14)], m, b=1.2), s.p([(5, -14), (10, -9), (5, -9)], m, b=1, t=-1.4)
    for i, y in enumerate(range(-6, 11, 4)):
        s.r(-7, y, [14, 11, 13, 8, 12][i], 1.4, "#8a86a8", b=0, c=0)


@o
def sheet(s, a):
    s.r(-10, -14, 20, 28, a or "white", b=1.2)


@o
def docs(s, a):
    for i, (x, y) in enumerate(((5, -4), (0, 0), (-5, 4))):
        s.r(x - 8, y - 11, 16, 21, "paper", b=1.2, t=(i - 2) * 0.5)
    for y in range(-3, 11, 4):
        s.r(-11, y, 11, 1.4, "#8a86a8", b=0, c=0)


@o
def scroll(s, a):
    s.r(-9, -11, 18, 23, "paper", b=1), s.r(-12, -14, 24, 5, "bone", b=2.4, rad=2), s.r(-12, 10, 24, 5, "bone", b=2.4, rad=2)
    for y in (-5, -1, 3):
        s.r(-6, y, 12, 1.4, "#8a7a68", b=0, c=0)
    if a:
        s.e(4.6, 8, 4, 4, a, b=2)


@o
def folder(s, a):
    m = a or "gold"
    s.p([(-14, -10), (-4, -10), (-1, -7), (14, -7), (14, 12), (-14, 12)], m, b=1.6, t=-1), s.r(-11, -8, 21, 12, "paper", b=1), s.p([(-14, -3), (14, -3), (12.6, 12.6), (-12.6, 12.6)], m, b=1.8)


@o
def folders(s, a):
    for i, m in enumerate(("blue", "red", "gold")):
        y = -9 + i * 7
        s.p([(-13 + i, y - 2), (-6 + i, y - 2), (-4 + i, y), (13 - i, y), (13 - i, y + 8), (-13 + i, y + 8)], m, b=1.6), s.r(-10, y + 2.6, 9, 3, "paper", b=0)


@o
def book(s, a):
    tx, _, m = (a or "").partition("/")
    s.r(-11, -14, 22, 28, m or "dred", b=2, rad=1), s.r(-11, 9.6, 21, 3.4, "paper", b=1), s.r(-9, -14, 2, 24, m or "dred", b=0, t=-1.4, c=0), s.r(-5, -9, 13, 9, "gold", b=1)
    if tx:
        s.t(1.6, -4.4, tx, "#4a2010")


@o
def openbook(s, a):
    s.p([(-15, -8), (-2, -6), (0, -4), (2, -6), (15, -8), (15, 10), (2, 11), (0, 13), (-2, 11), (-15, 10)], a or "dred", b=1.4)
    s.p([(-13.6, -10), (-3, -9), (0, -6), (0, 10), (-3, 8), (-13.6, 8)], "paper", b=1.6), s.p([(13.6, -10), (3, -9), (0, -6), (0, 10), (3, 8), (13.6, 8)], "paper", b=1.6, t=-0.4)
    for y in (-5, -1.4, 2.2):
        s.r(-11, y, 8, 1.2, "#8a86a8", b=0, c=0), s.r(3.4, y, 8, 1.2, "#8a86a8", b=0, c=0)


@o
def books(s, a):
    for x, w, h, m in ((-13, 6, 22, "navy"), (-7, 5, 26, "dred"), (-2, 7, 20, "dgreen"), (5, 5, 25, "gold"), (10, 4, 18, "violet")):
        s.r(x, 13 - h, w, h, m, b=1.6), s.r(x, 13 - h + 4, w, 1.4, "#ffe0a0", b=0, c=0), s.r(x, 8, w, 1.4, "#ffe0a0", b=0, c=0)


@o
def letter(s, a):
    m = a or "paper"
    s.r(-14, -9, 28, 19, m, b=1.4), s.path([(-13.6, -8.6), (0, 3), (13.6, -8.6)], 1.2, "#8a7a78", b=0, c=0), s.p([(-14, -9), (0, 2), (14, -9)], m, b=1.2, t=0.4), s.e(0, 2, 3.2, 3.2, "red", b=2)


@o
def mail(s, a):
    s.p([(-14, -3), (0, -14), (14, -3)], "bone", b=1.2, t=-1.2), s.r(-10, -12, 20, 17, "white", b=1)
    for y in (-9, -6, -3):
        s.r(-7, y, 14, 1.2, "#7a86b4", b=0, c=0)
    s.p([(-14, -3), (0, 7), (14, -3), (14, 13), (-14, 13)], "paper", b=1.6), s.l(-13, 12, -3, 5, 0.9, "#a89c88", c=0), s.l(13, 12, 3, 5, 0.9, "#a89c88", c=0)


@o
def paper(s, a):
    """Un giornale in prima pagina."""
    s.r(-12, -13, 24, 27, "paper", b=1.2), s.r(-10, -11, 20, 4, "ink", b=0, c=0), s.r(-10, -5, 9, 8, a or "#6a7aa8", b=0, c=0), s.put(s.M_e(-5.6, 2, 3, 4) & (s.V < 3), "#2a2848", 0, c=0)
    for y in range(-5, 12, 2):
        s.r(1 if y < 4 else -10, y, 9 if y < 4 else (18 if y % 4 else 15), 1, "#8a86a0", b=0, c=0)


@o
def clip(s, a):
    s.r(-11, -12, 22, 27, "wood", b=1.6, rad=1), s.r(-9, -9, 18, 22, "white", b=1), s.r(-5, -15, 10, 5, "steel", b=1.6, rad=1)
    for i, y in enumerate((-5, 0, 5)):
        s.path([(-7, y + 1), (-5.6, y + 2.4), (-3, y - 1)], 1.3, "green", c=0), s.r(-1, y, 8, 1.4, "#8a90b0", b=0, c=0)


@o
def pencil(s, a):
    s.l(-7, 7, 9, -9, 5, a or "yellow", b=2), s.l(9, -9, 12, -12, 5, "pink"), s.l(7.6, -7.6, 9, -9, 5, "silver"), s.p([(-11.4, 11.4), (-9.4, 4.8), (-4.8, 9.4)], "skin", b=1), s.d(-11.4, 10.4, "ink", 2, 2)


@o
def pen(s, a):
    s.l(-3, 3, 11, -11, 5.4, a or "navy", b=2.6), s.l(-3.4, 3.4, -1.6, 1.6, 6, "gold"), s.p([(-13, 13), (-8, 2), (-2, 8)], "silver", b=1.4), s.l(-13, 13, -7, 7, 0.8, "ink", c=0)


@o
def quill(s, a):
    s.p([(-6, 6), (-5, -4), (2, -12), (14, -15), (12, -4), (5, 4)], a or "white", b=2), s.path([(-12, 13), (-6, 6), (10, -11)], 1.3, "bone")
    for x in (-1, 3, 7):
        s.l(x, -x - 1, x - 3, -x - 4, 0.7, "#8a94b8", c=0)


@o
def stamp(s, a):
    s.r(-11, 6, 22, 5, "dwood", b=1.6), s.r(-10, 11, 20, 2.4, a or "red", b=1), s.p([(-4, 6), (-2.4, -4), (2.4, -4), (4, 6)], "wood", b=2), s.e(0, -8, 5.6, 5.6, "wood", b=5)


@o
def eraser(s, a):
    s.p([(-13, 5), (4, -11), (13, -3), (-4, 13)], "pink", b=2), s.p([(-13, 5), (-6, -1.4), (2.6, 7), (-4, 13)], "blue", b=2)


@o
def card(s, a):
    """Una tessera: colore, e una lettera se serve."""
    m, _, tx = (a or "cyan").partition("/")
    s.r(-14, -9, 28, 18, m, b=1.8, rad=2), s.r(-14, -5, 28, 3.4, "ink", b=0, c=0), s.r(-11, 2, 6, 4.6, "gold", b=1)
    s.t(6, 4.6, tx or "24", "#ffffff")


@o
def badge(s, a):
    m, _, tx = (a or "white").partition("/")
    s.path([(-6, -16), (0, -10), (6, -16)], 1.8, "magenta"), s.r(-9, -10, 18, 25, m, b=1.6, rad=2), s.r(-3, -8.6, 6, 2, "ink", b=0, c=0), s.r(-6, -4.4, 12, 10, "blue", b=0), s.put(s.M_e(0, -0.8, 2.4, 2.8), "skin", 2, c=0), s.put(s.M_e(0, 6, 5, 4.4) & (s.V < 5.6), "dred", 2, c=0)
    s.r(-6, 8, 12, 1.4, "#6a74a0", b=0, c=0), s.r(-4, 11, 8, 1.4, "#6a74a0", b=0, c=0)
    if tx == "star":
        s.p([(6 + 5 * (1 if i % 2 == 0 else 0.45) * sin(i * pi / 5), 12 - 5 * (1 if i % 2 == 0 else 0.45) * cos(i * pi / 5)) for i in range(10)], "gold", b=2)


@o
def passport(s, a):
    s.r(-11, -14, 22, 28, a or "dred", b=1.8, rad=1), s.e(0, -3, 6, 6, "gold", b=1), s.e(0, -3, 4.6, 4.6, a or "dred", b=1, c=0), s.e(0, -3, 2.4, 4.6, "gold", b=0, c=0), s.e(0, -3, 1.2, 4, a or "dred", b=0, c=0), s.r(-6, -3.4, 12, 1, "gold", b=0, c=0), s.r(-6, 6, 12, 1.6, "gold", b=0, c=0), s.r(-4, 9.4, 8, 1.4, "gold", b=0, c=0)


@o
def receipt(s, a):
    pts = [(-9, -14), (9, -14), (9, 12)] + [(9 - 3 * i, 15 if i % 2 else 12) for i in range(1, 7)]
    s.p(pts, "white", b=1), s.t(0, -10, "$", "#38b468")
    for y, w in ((-5, 6), (-2, 8), (1, 5)):
        s.r(-7, y, w, 1.2, "#8a90b0", b=0, c=0), s.r(4, y, 3, 1.2, "#8a90b0", b=0, c=0)
    s.r(-7, 5, 14, 2, a or "red", b=0, c=0)


@o
def cal(s, a):
    """Un calendario: il numero, e un colore per la testata."""
    tx, _, m = (a or "").partition("/")
    s.r(-13, -11, 26, 25, "white", b=1.4, rad=1), s.r(-13, -11, 26, 7, m or "red", b=1.4, rad=1), s.r(-9, -15, 3, 6, "steel", b=1.2), s.r(6, -15, 3, 6, "steel", b=1.2)
    if tx:
        s.t(0, 5, tx, "#2a2448", 2)
    else:
        for j in range(3):
            for i in range(4):
                s.r(-10 + i * 5.4, -1 + j * 4.6, 3.6, 3, "#a8b0cc", b=0, c=0)


@o
def tag(s, a):
    tx, _, m = (a or "").partition("/")
    s.p([(-14, 0), (-7, -8), (14, -8), (14, 8), (-7, 8)], m or "yellow", b=1.8), s.cut(s.M_e(-8.6, 0, 2)), s.path([(-9, 0), (-14, -7), (-10, -13)], 1.2, "bone")
    s.t(3.6, 0, tx or "$", "#4a2008", 1 if len(tx) > 2 else 2)


@o
def ticket(s, a):
    s.r(-15, -8, 30, 16, a or "orange", b=1.6), s.cut(s.M_e(-15, 0, 3) | s.M_e(15, 0, 3))
    for y in (-6, -2, 2, 6):
        s.d(6, y, "#5a2008", 1, 2)
    s.t(-3.6, 0, "N1", "#5a2008")


@o
def map(s, a):
    for i, x in enumerate((-15, -5, 5)):
        k = 2.6 if i % 2 else 0
        s.p([(x, -10 + k), (x + 10, -10 + (0 if i % 2 else 2.6)), (x + 10, 12 + (0 if i % 2 else 2.6)), (x, 12 + k)], "cheese" if a != "blue" else "blue", b=1, t=(-0.9 if i % 2 else 0.5))
    if a == "color":
        for x, y, r, c in ((-9, -3, 5, "red"), (0, 5, 5, "blue"), (9, -2, 5, "green"), (-8, 8, 4, "violet"), (2, -4, 4, "gold"), (10, 8, 3.6, "orange")):
            s.put(s.M_e(x, y, r, r * 0.8) & s.m, c, 1, c=0)
    else:
        s.put(s.M_e(-7, -2, 6, 5) & s.m, "olive", 1, c=0), s.put(s.M_e(7, 5, 6, 4) & s.m, "olive", 1, c=0)
    s.path([(-10, 7), (-4, 3), (2, 5), (7, -3)], 1.2, "dred", c=0), s.t(8, -5, "X", "#dc3448")


@o
def poster(s, a):
    """Un manifesto: scritta in alto e una faccia sotto."""
    tx, _, m = (a or "").partition("/")
    s.p([(-11, -15), (10, -14), (11, 14), (-10, 15)], "bone", b=1.2), s.t(0, -10.4, tx or "?", "#5a2818"), s.r(-7, -6, 14, 13, "sand", b=0)
    s.put(s.M_e(0, -1, 3.4, 4), m or "brown", 2, c=0), s.put(s.M_e(0, 8, 6.4, 5) & (s.V < 7), m or "brown", 2, c=0), s.r(-5, -5, 10, 1.6, "dwood", b=0, c=0), s.r(-3, -7.4, 6, 3, "dwood", b=0, c=0), s.r(-6, 9.4, 12, 2, "#8c2440", b=0, c=0)


# ------------------------------------------------------------------ soldi
@o
def coin(s, a):
    tx, _, m = (a or "").partition("/")
    m = m or "gold"
    s.e(0, 0, 13, 13, m, b=2.4), s.e(0, 0, 9.6, 9.6, m, b=1, t=-0.5), s.t(0, 0, tx or "$", "#6a3a08" if m == "gold" else "#3a2c40", 2)


@o
def coins(s, a):
    m = a or "gold"
    for x, n in ((-9, 3), (0, 6), (9, 4)):
        for i in range(n):
            y = 12 - i * 3.6
            s.e(x, y, 5.6, 2.8, m, b=1.4), s.e(x, y - 1.4, 5.6, 2.6, m, b=1.2, t=0.9, c=0)


@o
def cents(s, a):
    for x, y in ((-7, 5), (6, 7), (0, -5)):
        s.e(x, y, 6, 6, a or "copper", b=1.8), s.e(x, y, 3.6, 3.6, a or "copper", b=1, t=-0.7), s.d(x, y - 1, "#ffe0b0", 1, 3)


@o
def bill(s, a):
    s.r(-15, -8, 30, 16, a or "green", b=1.4), s.r(-12.6, -5.8, 25, 11.6, a or "green", b=0, t=1.2), s.e(0, 0, 4.8, 4.8, a or "green", b=2, t=-0.6), s.t(0, 0, "$", "#f4ffe8"), s.d(-11, -4.6, "#1c5a34", 2, 2), s.d(10, 3.4, "#1c5a34", 2, 2)


@o
def bills(s, a):
    for i in range(4):
        y = 7 - i * 4.4
        s.p([(-13, y), (2, y - 5), (14, y), (-1, y + 5)], "green", b=1, t=0.3), s.p([(-13, y), (-1, y + 5), (-1, y + 8), (-13, y + 3)], "dgreen", b=0, c=0), s.p([(-1, y + 5), (14, y), (14, y + 3), (-1, y + 8)], "dgreen", b=0, c=0, t=-0.7)
    y = -6.2
    s.p([(-6, y + 2.6), (8.4, y - 2.4), (11, y - 1.4), (-3.4, y + 3.8)], "white", b=0, c=0)


@o
def bars(s, a):
    for x, y in ((-8, 8), (8, 8), (0, -1)):
        s.p([(x - 6, y - 4), (x + 4, y - 4), (x + 7.4, y + 4.6), (x - 7.4, y + 4.6)], a or "gold", b=1.8), s.p([(x - 6, y - 4), (x + 4, y - 4), (x + 5, y - 1.6), (x - 6.6, y - 1.6)], a or "gold", b=0, t=2, c=0)


@o
def sack(s, a):
    tx, _, m = (a or "").partition("/")
    s.put(s.M_e(0, 4, 12, 10.6) | s.M_p([(-6, -6), (6, -6), (9, 2), (-9, 2)]), m or "sand", 6), s.p([(-7, -14), (-3, -11.6), (0, -14), (3, -11.6), (7, -14), (4.6, -6), (-4.6, -6)], m or "sand", b=2), s.r(-5.6, -7.4, 11.2, 2.4, "dred", b=1.2), s.t(0, 4.6, tx or "$", "#5a3410", 2)


@o
def safe(s, a):
    s.r(-14, -14, 28, 26, "slate", b=2.2, rad=1), s.r(-11, -11, 22, 20, "steel", b=1.6), s.r(-12, 12, 5, 3, "ink", b=0), s.r(7, 12, 5, 3, "ink", b=0), s.e(-1, -1, 6.4, 6.4, "iron", b=2), s.e(-1, -1, 3, 3, "gold", b=2)
    for i in range(3):
        t = i * 2 * pi / 3 - pi / 2
        s.l(-1, -1, -1 + 6.4 * cos(t), -1 + 6.4 * sin(t), 1.6, "gold", c=0)
    s.r(7, -4, 2.4, 7, "gold", b=1)


@o
def vault(s, a):
    s.e(0, 0, 14.8, 14.8, "steel", b=2.6), s.e(0, 0, 10.6, 10.6, "silver", b=2)
    for i in range(8):
        t = i * pi / 4
        s.d(12.4 * cos(t) - 0.4, 12.4 * sin(t) - 0.4, "#2a3050", 2, 2)
    for i in range(5):
        t = i * 2 * pi / 5 - pi / 2
        s.l(0, 0, 8.6 * cos(t), 8.6 * sin(t), 1.8, "gold"), s.e(8.6 * cos(t), 8.6 * sin(t), 1.9, 1.9, "gold", b=2)
    s.e(0, 0, 3, 3, "gold", b=3)


@o
def pig(s, a):
    m = a or "pink"
    for x in (-7, 5):
        s.r(x, 8, 4.4, 6, m, b=1.4, t=-0.7)
    s.e(-1, 2, 12, 9, m, b=7), s.p([(2, -8), (7, -12), (8, -5)], m, b=1.4), s.e(9, 2, 5, 5, m, b=4), s.r(11.6, 0, 3.4, 5.4, m, b=1, t=0.5), s.d(13, 1.6, "#8c2440", 1, 2), s.d(8, -1, "ink", 2, 2), s.r(-5, -7.4, 7, 1.6, "#6a2038", b=0, c=0), s.a(-13, 0, 2.4, 90, 330, 1.4, m)


@o
def register(s, a):
    s.r(-14, 6, 28, 8, "iron", b=1.6), s.r(-3, 9, 6, 2, "gold", b=0), s.p([(-13, 6), (-10, -5), (10, -5), (13, 6)], a or "dred", b=1.8), s.r(-9, -14, 18, 9, a or "dred", b=1.6), s.r(-7, -12.4, 14, 5.4, "#0c2418", b=0), s.t(0, -9.6, "99", "#6affa8")
    for j in range(2):
        for i in range(5):
            s.r(-8 + i * 3.4 - j * 0.6, -2.6 + j * 3.8, 2.6, 2.4, "bone", b=0, c=0)


@o
def cashbox(s, a):
    s.r(-13, -3, 26, 15, a or "dgreen", b=2, rad=1), s.r(-13, -3, 26, 3, "ink", b=0, c=0), s.a(0, -5, 5.4, 180, 360, 2.4, "steel"), s.r(-3, 2, 6, 6, "gold", b=1.4), s.d(0, 4, "ink", 1, 2)


@o
def purse(s, a):
    s.a(0, -7, 6, 180, 360, 2, "brown"), s.p([(-12, -7), (12, -7), (14, 14), (-14, 14)], a or "magenta", b=2.2), s.t(0, 4, "$", "#fff0f8", 2)


@o
def chest(s, a):
    if a != "open":
        s.put(s.M_e(0, -3, 14, 10) & (s.V < -1), "wood", 3), s.r(-14, -1, 28, 14, "wood", b=1.8)
        for x in (-10, 7):
            s.put((s.M_r(x, -14, 3, 27)) & s.m, "gold", 1)
        s.r(-14, -2.4, 28, 2.6, "gold", b=1), s.r(-3, -4, 6, 7, "gold", b=1.6), s.d(0, -1, "ink", 1, 2)
        return
    s.put(s.M_e(0, -7, 14, 8) & (s.V < -5), "dwood", 3), s.r(-14, 1, 28, 13, "wood", b=1.8), s.e(0, 0, 12.6, 5, "gold", b=1.4)
    for x, y in ((-8, -2), (-3, -4), (3, -3), (8, -1), (0, 0), (-6, 1), (6, 1)):
        s.e(x, y, 2.6, 2, "gold", b=1.2)
    s.r(-14, 1, 28, 3, "gold", b=1), s.r(-10, 1, 3, 13, "gold", b=1), s.r(7, 1, 3, 13, "gold", b=1), s.d(-4, -5, "#ff5c9a", 2, 2), s.d(5, -4, "#7ef9ff", 2, 2)


@o
def gem(s, a):
    m = a or "cyan"
    s.p([(-8, -10), (8, -10), (14, -3), (0, 13), (-14, -3)], m, b=1.6), s.p([(-8, -10), (8, -10), (5, -3), (-5, -3)], m, b=0, t=1.6, c=0), s.p([(-5, -3), (5, -3), (0, 13)], m, b=0, t=0.3, c=0), s.p([(5, -3), (14, -3), (0, 13)], m, b=0, t=-1.6, c=0), s.p([(-14, -3), (-5, -3), (0, 13)], m, b=0, t=-0.6, c=0), s.p([(-8, -10), (-5, -3), (-14, -3)], m, b=0, t=1, c=0)
    s.path([(-14, -3), (14, -3)], 0.7, "#ffffff", c=0), s.d(-7, -8, "#ffffff", 3, 1)


@o
def bank(s, a):
    m = a or "bone"
    s.p([(-15, -4), (0, -14), (15, -4)], m, b=1.8), s.r(-13, 10, 26, 4, m, b=1.2), s.r(-14, -4, 28, 2.6, m, b=1, t=-0.5)
    for x in (-11, -4, 3, 9):
        s.r(x - 0.6, -1, 3.6, 11, m, b=1.6)
    s.e(0, -8, 2, 2, "gold", b=2)


@o
def chart(s, a):
    s.r(-14, -13, 28, 26, "dark", b=1.4, rad=1)
    up = a != "down"
    for i in range(5):
        h = (3, 6, 5, 10, 14)[i if up else 4 - i]
        s.r(-11 + i * 4.8, 10 - h, 3.4, h, "teal" if up else "dred", b=1)
    p = [(-11, 5), (-5, 0), (-1, 3), (6, -6), (11, -10)] if up else [(-11, -9), (-5, -4), (0, -6), (6, 3), (11, 7)]
    s.path(p, 1.6, "lime" if up else "red")
    x, y = p[-1]
    s.p([(x - 5, y - (0 if up else 1)), (x + 1.4, y - (1.6 if up else 5)), (x + 1, y + (5 if up else 1.6))], "lime" if up else "red", b=1)


@o
def pie(s, a):
    s.e(0, 1, 13, 13, "blue", b=2), s.put(s.M_p([(0, 1), (0, -20), (22, -8), (18, 6)]) & s.M_e(0, 1, 13), "gold", 1.6), s.put(s.M_p([(0, 1), (18, 6), (6, 22)]) & s.M_e(0, 1, 13), "magenta", 1.6)
