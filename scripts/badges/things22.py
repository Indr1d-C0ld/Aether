"""Gli oggetti delle icone, ventiduesima parte: il traffico. Aerei, code, tetti, tracce, e luci che non dicono il nome."""
from math import cos, pi, sin

from things21 import SILENT, O, o  # noqa: F401


@o
def airl(s, a):
    """Un aereo di linea, di profilo, che sale."""
    c = a or "white"
    s.p([(6, 1), (-3, 12), (-8, 12), (-3, 1)], "steel", b=1.2), s.p([(-11, -2), (-17, -12), (-12, -12), (-5, -3)], c if a else "red", b=1.4)
    s.p([(-16, -2), (-8, -5), (9, -5), (15, -2), (17, 1), (14, 4), (-6, 4), (-14, 1)], c, b=2.6), s.p([(9, -4), (13, -2.4), (14.6, -0.6), (9.6, -0.6)], "ink", b=0)
    for i in range(6):
        s.d(-8 + i * 2.6, -1, "#1c2c58", 1, 2)
    s.p([(4, 1), (-6, 9), (-10, 9), (-4, 1)], "silver", b=1.2), s.e(1, 6, 3.6, 2, "iron", b=0.8), s.l(-13, 2.4, 12, 2.4, 1, "red" if not a else "white", b=0)


@o
def tailf(s, a):
    """Una coda con il suo simbolo."""
    c = a or "blue"
    s.p([(-15, 15), (-6, -14), (6, -16), (9, 8), (16, 12), (16, 16)], c, b=2.6), s.l(5, -14, 8, 9, 1.2, "white", b=0), s.p([(-15, 12), (16, 12), (16, 16), (-15, 16)], "white", b=1.4)
    s.e(0, -2, 5, 5, "white", b=0.8), s.p([(-2.8, 1), (0, -5.6), (3, 1), (0, -0.6)], c, b=0)
    for i in range(5):
        s.d(-10 + i * 5, 13, "#1c2c58", 2, 2)


@o
def swp(s, a):
    """Lo schermo tondo, con la lancetta che gira."""
    g = "#ffb84a" if a == "amber" else "#4affa0"
    s.e(0, 0, 17, 17, "steel", b=2.6), s.e(0, 0, 14, 14, "#2a1a08" if a == "amber" else "#082418", b=0)
    s.p([(0, 0), (4, -13), (9.5, -10), (12.6, -5)], "#5a3c10" if a == "amber" else "#14603c", b=0)
    for r in (5, 10):
        s.a(0, 0, r, 0, 2 * pi, 0.9, "#7a5a20" if a == "amber" else "#1c7a50", b=0)
    s.l(0, 0, 12, -5.4, 1.5, g, b=0)
    for x, y in ((-6, -6), (4, 7), (-8, 4), (7, -8)):
        s.d(x, y, g, 2, 2)


@o
def roofan(s, a):
    """L'antenna sul tetto, accanto al comignolo."""
    c = a or "orange"
    s.r(7, -3, 6, 12, "brown", b=1), s.r(6, -5, 8, 3, "dwood", b=0.8), s.p([(-18, 15), (-5, 2), (6, 2), (18, 15)], c, b=2)
    for j in range(3):
        for i in range(5):
            s.d(-9 + i * 5 - j * 2 + (j % 2) * 2, 5 + j * 4, "#5a2418", 2, 1)
    s.l(-3, 4, -3, -17, 2, "silver", b=0.8)
    for y, w in ((-15, 5), (-10, 7), (-5, 9)):
        s.l(-3 - w, y, -3 + w, y, 1.7, "plat", b=0.4)


@o
def heli(s, a):
    """Un elicottero."""
    c = a or "red"
    s.l(-16, -10, 17, -10, 2, "silver", b=0.6), s.r(0, -10, 2, 5, "iron", b=0), s.p([(-2, -4), (-17, -2), (-17, 0), (-2, 4)], c, b=1.2), s.e(-16, -3, 3.4, 4, "steel", b=0.6)
    s.e(4, 1, 11, 7.4, c, b=2.8), s.p([(6, -5), (12, -2), (14, 2), (6, 2)], "glass", b=0.8), s.l(-3, 8, -3, 12, 1.4, "iron", b=0), s.l(8, 8, 8, 12, 1.4, "iron", b=0), s.l(-8, 12.6, 14, 12.6, 1.9, "steel", b=0.4)
    s.r(-2, -1, 5, 4, "white", b=0)


@o
def glid(s, a):
    """Un aliante, da sotto, con le ali lunghissime."""
    s.p([(-18, 6), (-18, 4), (0, -5), (18, -13), (18, -11), (2, 0)], a or "white", b=1.6), s.p([(-9, -14), (-6, -14), (4, 2), (9, 13), (4, 9), (-3, 0)], "silver", b=1.8), s.p([(-13, -10), (-4, -15), (-4, -13), (-12, -8)], a or "white", b=0.8), s.e(5, 7, 2, 3, "glass", b=0), s.d(-17, 4, "#e04838", 3, 2), s.d(15, -12, "#e04838", 3, 2)


@o
def bipl(s, a):
    """Un biplano, di fronte."""
    c = a or "yellow"
    s.r(-17, -10, 34, 4, c, b=1.4, rad=1.4), s.r(-15, 4, 30, 4, c, b=1.4, rad=1.4)
    for x in (-11, 11):
        s.l(x, -7, x, 5, 1.4, "wood", b=0)
        s.l(x, -7, x * 0.45, 5, 0.9, "iron", b=0)
    s.e(0, -1, 6.4, 6.8, "red", b=2.4), s.e(0, -1, 3, 3, "iron", b=0.8), s.l(-8, -9, 8, 7, 2, "wood", b=0.4), s.e(0, -1, 1.7, 1.7, "gold", b=0), s.l(-3, 8, -6, 13, 1.4, "iron", b=0), s.l(3, 8, 6, 13, 1.4, "iron", b=0), s.e(-6, 14, 2.4, 2.8, "ink", b=0.6), s.e(6, 14, 2.4, 2.8, "ink", b=0.6)


@o
def propl(s, a):
    """Un'elica a tre pale."""
    for k in range(3):
        t = -pi / 2 + k * 2 * pi / 3
        x, y, u, v = cos(t), sin(t), -sin(t), cos(t)
        s.p([(x * 3 + u * 2, y * 3 + v * 2), (x * 10 + u * 4.6, y * 10 + v * 4.6), (x * 17 + u * 1.6, y * 17 + v * 1.6), (x * 17 - u * 1.8, y * 17 - v * 1.8), (x * 4 - u * 2, y * 4 - v * 2)], a or "steel", b=1.8)
        s.p([(x * 13 + u * 3.6, y * 13 + v * 3.6), (x * 17 + u * 1.6, y * 17 + v * 1.6), (x * 17 - u * 1.8, y * 17 - v * 1.8), (x * 13.6 - u * 2, y * 13.6 - v * 2)], "yellow", b=0)
    s.e(0, 0, 5, 5, "red", b=2), s.d(-2, -2, "#ffd0c0", 2, 1)


@o
def pcard(s, a):
    """La scheda di un apparecchio, con la figurina."""
    s.r(-13, -16, 26, 32, "bone", b=1.8, rad=1.6), s.r(-10, -13, 20, 13, {"red": "#c85040", "green": "#4a9a5a", "gold": "#d8a030", "cyan": "#2a9ab0"}.get(a or "", "#4a8ac8"), b=0)
    s.p([(-8, -6), (4, -8), (8, -6), (4, -4), (-6, -4)], "white", b=0), s.p([(-7, -6), (-9, -11), (-6, -11), (-4, -7)], "white", b=0), s.p([(1, -5), (-4, -1), (-6, -1), (-3, -5)], "silver", b=0)
    for j in range(3):
        s.d(-9, 3 + j * 4, "#6a5c48", (17, 12, 15)[j], 1)


@o
def ctow(s, a):
    """La torre di controllo."""
    s.p([(-4, -3), (4, -3), (6, 16), (-6, 16)], a if a == "gold" else "bone", b=2), s.p([(-11, -11), (11, -11), (8, -2), (-8, -2)], "glass", b=1.4), s.r(-12, -13.6, 24, 3.4, a or "red", b=1), s.r(-9, -2.6, 18, 2.6, "steel", b=0.8), s.l(0, -13, 0, -18, 1.2, "silver", b=0), s.e(0, -18, 1.5, 1.5, "red", b=0)
    for x in (-5, 0, 5):
        s.l(x, -10, x * 0.85, -3, 0.9, "steel", b=0)
    s.r(-1.6, 10, 3.4, 6, "dwood", b=0)


@o
def pwin(s, a):
    """La finestra, con un aereo che passa."""
    n = a == "night"
    s.r(-16, -16, 32, 30, "wood", b=2), s.r(-13, -13, 26, 24, "#0e1840" if n else "#5aa8e0", b=0), s.r(-13, 3, 26, 8, "#1c2850" if n else "#a8d8f0", b=0)
    if n:
        for x, y in ((-10, -10), (-3, -6), (8, -11), (10, 0), (-8, 2)):
            s.d(x, y, "#f0f4ff", 1, 1)
    c = "#8a98c8" if n else "#ffffff"
    s.p([(-9, 0), (4, -5), (8, -5), (5, -2), (-6, 2)], c, b=0), s.p([(-8, 0), (-11, -5), (-8, -5), (-5, -1)], c, b=0), s.p([(1, -3), (2, 4), (0, 4), (-3, -1)], c, b=0)
    if n:
        s.d(7, -5, "#ff5a4a", 2, 2), s.d(0, 4, "#5aff9a", 2, 2)
    s.r(-1, -13, 2, 24, "wood", b=0), s.r(-13, -1, 26, 1.6, "wood", b=0), s.r(-18, 13, 36, 4, "sand", b=1.2)


@o
def chkb(s, a):
    """La lavagna, con gli aerei attesi."""
    s.r(-17, -14, 34, 27, a or "wood", b=1.8), s.r(-14, -11, 28, 21, "#1e4432", b=0)
    for j in range(3):
        y = -7 + j * 6
        s.p([(-12, y), (-6, y - 2), (-4, y - 1), (-6, y + 1), (-11, y + 1)], "white", b=0), s.d(-1, y - 1, "#d8f0dc", (9, 6, 8)[j], 1), s.d(10, y - 1, ("#7af0a0", "#ffd23d", "#ff8a7a")[j], 2, 2)
    s.r(-9, 13, 18, 3, "dwood", b=0.8), s.d(-5, 13, "#ffffff", 4, 1)


@o
def proll(s, a):
    """Il rullo di carta che scrive da solo."""
    s.r(-15, -13, 30, 10, a or "steel", b=2.4, rad=2), s.r(-11, -5, 22, 21, "bone", b=1), s.e(-15, -8, 3, 4.4, "gold", b=1), s.e(15, -8, 3, 4.4, "gold", b=1)
    s.path([(-9, -1), (-5, 1), (-2, -2), (1, 4), (4, 0), (9, 2)], 1.2, "#c83a34", b=0), s.path([(-9, 8), (-4, 6), (0, 10), (3, 7), (9, 9)], 1.2, "#34529a", b=0), s.d(-9, 13, "#a89a80", 18, 1)


@o
def blotm(s, a):
    """Una macchia di disturbo sulla carta."""
    s.r(-16, -14, 32, 28, "sand" if a else "#c8d8c0", b=1.4)
    for x in range(-12, 16, 6):
        s.l(x, -13, x, 13, 0.6, "#98a890", b=0)
        s.l(-15, x - 1, 15, x - 1, 0.6, "#98a890", b=0)
    s.e(1, 0, 12, 10, "#e8b040", b=0), s.e(-4, 4, 8, 7, "#e8b040", b=0), s.e(1, 0, 8, 7, "#e07030", b=0), s.e(0, 0, 4.4, 4, "#c02c34", b=0)


@o
def bpass(s, a):
    """La carta d'imbarco."""
    s.r(-17, -10, 34, 20, "bone", b=1.6, rad=1.4), s.r(-17, -10, 34, 6, a or "blue", b=0.8), s.p([(-13, -6), (-7, -9), (-5, -7), (-10, -5)], "white", b=0)
    for j in range(3):
        s.d(-14, -1 + j * 3, "#6a5c48", (13, 9, 11)[j], 1)
    for i in range(6):
        s.d(8, -2 + i * 2, "#a89a80", 1, 1)
    for i in range(3):
        s.r(10.5 + i * 2, -2, 1, 9, "ink", b=0)
    s.t(3, 3, "7", "#c83a34", k=1)


@o
def trail(s, a):
    """Una traccia sulla carta, e chi l'ha disegnata."""
    s.r(-17, -15, 34, 30, "#9ac0c8", b=1.4), s.p([(-17, 6), (-8, 3), (-2, 9), (6, 7), (17, 12), (17, 15), (-17, 15)], "#a8c890", b=0)
    if a == "heart":
        p = [(0, 11), (-10, 1), (-11, -6), (-6, -10), (0, -5), (6, -10), (11, -6), (10, 1), (0, 11)]
    elif a == "star":
        p = [(sin(i * pi * 4 / 5) * 12, -cos(i * pi * 4 / 5) * 12 + 1) for i in range(6)]
    else:
        p = [(-14, 9), (-6, 2), (-9, -5), (-1, -10), (8, -5), (4, 3), (-3, 2), (3, -4), (13, -11)]
    s.path(p, 1.9, "red", b=0), s.p([(p[-1][0] - 3, p[-1][1] + 3), (p[-1][0] + 3, p[-1][1] - 2), (p[-1][0] + 1, p[-1][1] + 4)], "white", b=0)


@o
def runw(s, a):
    """La pista, di notte, con le luci."""
    s.r(-17, -15, 34, 11, "navy", b=0), s.r(-17, -5, 34, 20, "#1c3428", b=0), s.p([(-3, -5), (3, -5), (13, 15), (-13, 15)], "iron", b=0.8)
    for j in range(4):
        y = -3 + j * 5
        w = 4.6 + j * 2.7
        s.d(-1, y, "#f4f4e0", 2, 2 + j // 2)
        for q in (-1, 1):
            s.d(q * w - 1, y, "#ffd23d" if a else "#5ad8ff", 2, 2)
    s.p([(-6, -11), (0, -13), (6, -11), (0, -9)], "white", b=0), s.d(-7, -11, "#ff5a4a", 2, 1), s.d(6, -11, "#5aff9a", 2, 1)


@o
def trnsp(s, a):
    """Il risponditore: quattro cifre e una manopola."""
    s.r(-17, -11, 34, 22, "iron", b=2.2, rad=1.6), s.r(-14, -8, 28, 10, "ink", b=0), s.t(0, -3, a or "4271", "#ff9a3a", k=1), s.e(-10, 6, 2.6, 2.6, "silver", b=1), s.e(-2, 6, 2.6, 2.6, "silver", b=1), s.r(5, 4, 9, 4, "red", b=0.8), s.d(12, -7, "#5affa0", 2, 2)


@o
def horn2(s, a):
    """La tromba che ascolta."""
    s.p([(-15, 5), (-12, 1), (4, -11), (14, 6), (-10, 9), (-14, 9)], a or "wood", b=2.4), s.e(9, -3, 5.4, 11, "dwood" if not a else "orange", b=1.6), s.e(9.6, -3, 3, 7.4, "ink", b=0), s.l(-6, 6, -10, 16, 2, "iron", b=0.6), s.l(-2, 5, 4, 16, 2, "iron", b=0.6), s.path([(-15, 7), (-18, 11), (-16, 15)], 1.6, "ink", b=0)


@o
def orbl(s, a):
    """Una luce nel cielo, senza altro intorno."""
    c = {"cyan": ("#1c4a78", "#3a9ad8", "#b0f0ff"), "white": ("#3a4878", "#a8b8e8", "#ffffff")}.get(a or "", ("#6a3a18", "#f0982c", "#fff0b0"))
    s.e(0, 0, 14, 14, c[0], b=0), s.e(0, 0, 10, 10, c[1], b=0), s.e(0, 0, 6, 6, c[2], b=0), s.e(0, 0, 3, 3, "#ffffff", b=0)
    for t in range(4):
        x, y = cos(t * pi / 2), sin(t * pi / 2)
        s.l(x * 9, y * 9, x * 17, y * 17, 1.4, c[2], b=0)


@o
def tril(s, a):
    """Un triangolo buio con tre luci."""
    s.p([(0, -15), (17, 13), (-17, 13)], "ink", b=2.4)
    for x, y in ((0, -7), (10, 9), (-10, 9)):
        s.e(x, y, 3.6, 3.6, "#2a7ab8" if a else "#a86a20", b=0), s.e(x, y, 2.2, 2.2, "#c8f8ff" if a else "#fff0b0", b=0)
    s.e(0, 4, 2, 2, "#ff5a4a", b=0)


@o
def catr(s, a):
    """Il gatto sul davanzale della soffitta."""
    s.p([(-17, 15), (-17, -4), (0, -17), (17, -4), (17, 15)], "wood", b=2), s.p([(-13, 11), (-13, -3), (0, -13), (13, -3), (13, 11)], "#1c2c5c", b=0), s.e(6, -4, 3, 3, "#fff0b0", b=0), s.e(-2, 7, 6, 5.4, "ink", b=1), s.e(-5, 0, 4, 3.8, "ink", b=1), s.p([(-9, 0), (-8.6, -6), (-5.6, -3)], "ink", b=0), s.p([(-1, 0), (-1.6, -6), (-4.6, -3)], "ink", b=0), s.d(-7, 0, "#ffd23d", 1, 1), s.d(-4, 0, "#ffd23d", 1, 1), s.path([(4, 9), (9, 8), (9, 3)], 1.8, "ink", b=0), s.r(-17, 12, 34, 4, "sand", b=1)


@o
def sunr(s, a):
    """Il sole basso dietro l'orizzonte."""
    s.r(-17, -14, 34, 20, "#e87a4a", b=0), s.r(-17, -14, 34, 8, "#8a4a88", b=0), s.e(0, 5, 9, 9, "yellow", b=0), s.r(-17, 5, 34, 10, "navy", b=0.6)
    for j in range(3):
        s.d(-6 + j, 7 + j * 3, "#ffc060", 12 - j * 3, 1)


@o
def ruler2(s, a):
    """La squadra e il righello, per misurare una rotta."""
    s.p([(-16, 13), (-16, -13), (10, 13)], a or "cyan", b=1.8), s.p([(-12, 9), (-12, -3), (0, 9)], "#1c2848", b=0), s.p([(-10, -9), (-6, -14), (17, 4), (13, 9)], "yellow", b=1.6)
    for i in range(6):
        s.d(-5 + i * 3.4, -11 + i * 2.7, "#5a4010", 1, 2)


@o
def drawer6(s, a):
    """Uno schedario con un cassetto aperto."""
    s.r(-14, -16, 28, 32, "steel", b=2), s.r(-11, -13, 22, 7, "silver", b=1), s.r(-11, 9, 22, 5, "silver", b=1), s.r(-3, -10, 6, 1.6, "ink", b=0), s.r(-16, -3, 32, 11, "silver", b=1.6), s.p([(-12, -3), (-10, -8), (-4, -8), (-3, -5), (10, -5), (10, -3)], "orange", b=0.8), s.r(-4, 1, 8, 2.4, "ink", b=0)
    if a:
        s.t(8, 2, "?", "#c83a34", k=1)


@o
def feather6(s, a):
    """Una piuma, davanti al fosforo."""
    s.e(0, 0, 17, 17, "#0c3020", b=0), s.a(0, 0, 11, 0, 2 * pi, 0.9, "#1c7a50", b=0), s.p([(-10, 13), (-9, 3), (0, -10), (11, -14), (10, -4), (3, 6), (-6, 9)], "white", b=2), s.l(-11, 14, 9, -11, 1.3, "steel", b=0), s.l(-5, 2, -3, 6, 1, "steel", b=0), s.l(2, -5, 5, 0, 1, "steel", b=0)


@o
def planet6(s, a):
    """La stella della sera sopra un tetto."""
    s.r(-17, -16, 34, 32, "#2a2c60", b=0), s.r(-17, 0, 34, 10, "#a8587a", b=0), s.r(-17, 6, 34, 5, "#e8945a", b=0), s.p([(-17, 16), (-17, 9), (-7, 3), (3, 9), (3, 16)], "ink", b=0), s.r(3, 11, 14, 5, "ink", b=0), s.e(6, -7, 3, 3, "white", b=0)
    for t in range(4):
        x, y = cos(t * pi / 2), sin(t * pi / 2)
        s.l(6, -7, 6 + x * 7, -7 + y * 7, 1, "#fff0c0", b=0)
    s.d(-9, 9, "#ffd23d", 3, 3)
