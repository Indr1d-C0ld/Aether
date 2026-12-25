"""Gli oggetti delle icone, undicesima parte: la radio pirata. L'insegna, il banco, il trasmettitore, gli scaffali, i furgoni che cercano."""
from math import cos, pi, sin

from engine import N, Obj  # noqa: F401
from things10 import SILENT, O, o  # noqa: F401


def righe(s, t, x, y, col, passo=4):
    """Lettere di tre punti per cinque, punti che scalano con l'oggetto."""
    F = {"O": "757", "N": "", "A": ""}
    G = {"O": ["111", "101", "101", "101", "111"], "N": ["111", "101", "101", "101", "101"], "A": ["111", "101", "111", "101", "101"], "I": ["010", "010", "010", "010", "010"], "R": ["110", "101", "110", "101", "101"], "F": ["111", "100", "110", "100", "100"], "M": ["101", "111", "111", "101", "101"], " ": ["000"] * 5}
    del F
    for i, c in enumerate(t):
        for r, riga in enumerate(G[c]):
            for q, b in enumerate(riga):
                if b == "1":
                    s.r(x + (i * passo + q) * 1.5, y + r * 1.8, 1.6, 1.9, col, b=0, c=0)


@o
def onairs(s, a):
    """L'insegna ON AIR: accesa di rosso, o del colore indicato; off: spenta."""
    off = a == "off"
    m = "slate" if off else (a or "red")
    s.r(-9, -13, 2, 5, "silver", b=0.6), s.r(7, -13, 2, 5, "silver", b=0.6), s.r(-19, -9, 38, 18, "black", b=2, rad=2), s.r(-16.6, -6.6, 33.2, 13.2, m, b=1.6, rad=1)
    righe(s, "ON", -14.4, -4.4, "#5a6480" if off else "#fff4e8"), righe(s, "AIR", -1.6, -4.4, "#5a6480" if off else "#fff4e8")


@o
def boomm(s, a):
    """Il microfono sul braccio snodato, con la spugna del colore indicato."""
    s.r(-18, 14, 14, 4, "slate", b=1.2), s.l(-13, 14, -15, -4, 2.6, "steel", b=1), s.l(-15, -4, 0, -14, 2.6, "steel", b=1), s.e(-15, -4, 2.4, 2.4, "gold", b=1.2), s.e(0, -14, 2, 2, "gold", b=1), s.l(0, -14, 5, -7, 2, "steel", b=1)
    s.r(-1, -8, 15, 6, "silver", b=1.6, rad=2), s.e(6.5, 5, 8.4, 10, a or "red", b=4), s.r(-1.6, -1.4, 16.4, 2.4, "gold", b=0.8)
    for y in range(3):
        for x in range(4):
            s.r(1.6 + x * 3 + (y % 2), 3 + y * 3.6, 1.1, 1.1, "#ffffff", b=0, c=0, t=0.5) if False else s.d(1.6 + x * 3 + (y % 2), 3 + y * 3.6, "#ffd8d8")


@o
def vum(s, a):
    """La lancetta del volume: green, red o low."""
    s.r(-18, -13, 36, 27, "black", b=2, rad=2), s.r(-15, -10, 30, 17, "paper", b=1, rad=1)
    for i in range(11):
        q = pi * (1.14 - i * 0.128 + 0.0) - 0.0
        q = pi - (0.18 + i * 0.064) * pi
        c = "#d83a3a" if i > 7 else "#2a9a4a" if i > 3 else "#5a5468"
        s.l(cos(q) * 13, 8 - sin(q) * 15, cos(q) * 10.4, 8 - sin(q) * 12, 1.5, c, b=0, c=0)
    k = {"green": 0.45, "red": 0.21, "low": 0.76}.get(a or "green", 0.45) * pi
    s.l(0, 7, cos(k) * 12, 8 - sin(k) * 14, 1.5, "#c81e2e", b=0, c=0), s.e(0, 7, 3, 3, "slate", b=1.4), s.e(-9, 11, 1.8, 1.8, "red" if a == "red" else "green", b=0.8), s.r(-3, 9.6, 14, 2, "gold", b=0.6)


@o
def txbox(s, a):
    """Il trasmettitore con le valvole accese; cold: spento."""
    acc = a != "cold"
    s.r(-14, -17, 28, 34, "steel", b=2, rad=1), s.r(-11, -14, 22, 12, "#0a0e18", b=0, c=0)
    for i in range(4):
        x = -8.4 + i * 5.6
        s.e(x, -9.4, 2, 3.6, "orange" if acc else "glass", b=1.4), s.r(x - 1.6, -6, 3.2, 2.6, "black", b=0.6)
        if acc:
            s.d(x, -10, "#fff4c0", 1, 2)
    s.e(-5.6, 3, 4.4, 4.4, "paper", b=1), s.e(5.6, 3, 4.4, 4.4, "paper", b=1), s.l(-5.6, 5, -3.4, 0.4, 1, "#c81e2e", b=0, c=0), s.l(5.6, 5, 7.8, 0.4, 1, "#c81e2e", b=0, c=0)
    for i in range(3):
        s.e(-7 + i * 7, 11.6, 2, 2, ("red", "gold", "cyan")[i], b=1)


@o
def recs(s, a):
    """Lo scaffale dei dischi: tante coste, una copertina di fronte."""
    s.r(-18, -15, 36, 31, "dwood", b=1.8), s.r(-15.6, -12.6, 31.2, 11.6, "#1a1018", b=0, c=0), s.r(-15.6, 1.4, 31.2, 12, "#1a1018", b=0, c=0)
    C = ["red", "cyan", "yellow", "violet", "white", "green", "orange", "blue", "pink", "teal", "sand"]
    n = int(a or 99)
    for i in range(22):
        if i < n:
            r = i // 11
            s.r(-15 + (i % 11) * 2.8, -11.6 + r * 14 + (i * 7) % 3 * 0.6, 2.4, 10.2 - (i * 7) % 3 * 0.6, C[(i * 5 + r) % 11], b=0.6)


@o
def cover(s, a):
    """La copertina di un disco, con il vinile che esce. L'argomento è la musica."""
    g = a or "sintetica"
    s.e(7, 0, 12, 12, "black", b=2), s.e(7, 0, 4, 4, "red", b=1), s.d(7, 0, "#ffffff", 1, 1)
    m = {"sintetica": "violet", "notturna": "navy", "ballata": "pink", "punk": "yellow", "jazz": "blue", "disco": "magenta", "orchestra": "bone", "popolare": "green", "rap": "orange", "industriale": "slate"}[g]
    s.r(-18, -13, 26, 26, m, b=1.6)
    if g == "sintetica":
        s.e(-5, -2, 7, 7, "orange", b=2), [s.r(-12, 0 + i * 2.6, 14, 1, "#3a1a6a", b=0, c=0) for i in range(3)], s.r(-16, 8, 22, 1.4, "cyan", b=0, c=0)
    elif g == "notturna":
        s.e(-2, -5, 5, 5, "yellow", b=1.6), s.e(0.4, -6.6, 4.2, 4.2, "navy", b=0, c=0), [s.r(-16 + i * 4.6, 5 - i * 3 % 5, 4, 7 + i * 3 % 5, "black", b=0.4) for i in range(5)]
    elif g == "ballata":
        s.e(-8.4, -3, 4.4, 4.4, "red", b=2), s.e(-1.6, -3, 4.4, 4.4, "red", b=2), s.p([(-12.6, -1.6), (2.6, -1.6), (-5, 8)], "red", b=2)
    elif g == "punk":
        s.l(-14, -9, 4, 9, 3.4, "black", b=0.6), s.l(4, -9, -14, 9, 3.4, "black", b=0.6), s.r(-14, -3, 18, 6, "red", b=0.8)
    elif g == "jazz":
        s.p([(-12, -9), (-9, -9), (-7, 4), (-2, 6), (0, 0), (3, -1), (2, 8), (-5, 11), (-10, 7)], "gold", b=1.6)
    elif g == "disco":
        s.e(-5, 0, 8, 8, "silver", b=4), [s.r(-12 + i * 3.4, -1 + (i % 2) * 3, 2, 2, ("#ffffff", "#ff8ad8", "#8ae0ff")[i % 3], b=0, c=0) for i in range(5)]
    elif g == "orchestra":
        [s.r(-15, -7 + i * 3.4, 20, 0.9, "#4a4050", b=0, c=0) for i in range(5)], s.e(-10, 5, 2.6, 2, "black", b=0.6), s.r(-8.4, -6, 1.4, 11, "black", b=0.4), s.e(-1, 2, 2.6, 2, "black", b=0.6), s.r(0.6, -9, 1.4, 11, "black", b=0.4)
    elif g == "popolare":
        s.e(-5, 4, 6, 6, "wood", b=2), s.e(-5, -2, 4.4, 4, "wood", b=2), s.r(-6, -12, 2, 11, "dwood", b=0.8), s.e(-5, 3, 1.8, 1.8, "#1a1018", b=0, c=0)
    elif g == "rap":
        s.r(-15, -5, 20, 11, "black", b=1.4, rad=1), s.e(-10, 0.6, 3.6, 3.6, "silver", b=1), s.e(0, 0.6, 3.6, 3.6, "silver", b=1), s.r(-13, -8.6, 16, 1.6, "silver", b=0.6)
    else:
        s.e(-5, 0, 7, 7, "steel", b=2), [s.r(-5 + cos(i * pi / 3) * 7.6 - 1.6, sin(i * pi / 3) * 7.6 - 1.6, 3.2, 3.2, "steel", b=0.8) for i in range(6)], s.e(-5, 0, 2.4, 2.4, "#1a2028", b=0, c=0)


@o
def sched(s, a):
    """Il palinsesto appeso: ventiquattro caselle, piene quelle indicate."""
    n = int(a or 24)
    s.r(-18, -14, 36, 30, "wood", b=1.8), s.r(-15.6, -11.6, 31.2, 25.2, "dwood", b=0.8, c=0)
    C = ["cyan", "red", "yellow", "green", "violet", "orange", "white", "pink"]
    for i in range(24):
        x, y = -14.6 + (i % 6) * 5, -10.4 + i // 6 * 6
        if i < n:
            s.r(x, y, 4.2, 4.8, C[(i * 5 + i // 6) % 8], b=0.7)
        else:
            s.r(x, y, 4.2, 4.8, "#2a1a14", b=0, c=0)
    s.e(0, -16, 1.8, 1.8, "red", b=0.8)


@o
def dfvan(s, a):
    """Il furgone della Guardia con l'antenna ad anello sul tetto."""
    s.e(-3, -11, 6.4, 6.4, "gold", b=1.4), s.e(-3, -11, 4, 4, "#101626", b=0, c=0), s.r(-4, -5.4, 2, 3.4, "steel", b=0.6)
    s.r(-18, -3, 27, 15, a or "white", b=2, rad=1), s.p([(9, 1), (14, 1), (18, 7), (18, 12), (9, 12)], a or "white", b=1.6), s.p([(10.4, 2.6), (13.4, 2.6), (15.8, 7), (10.4, 7)], "glass", b=0.8), s.r(-18, 4, 27, 3, "blue", b=0.8), s.r(-14, -1, 6, 4, "glass", b=0.8)
    for x in (-11, 10):
        s.e(x, 13, 4, 4, "black", b=1.6), s.e(x, 13, 1.6, 1.6, "silver", b=0.6)
    s.r(4, -5.6, 5, 2.8, "red", b=0.8)


@o
def ringc(s, a):
    """La cartina della città con il cerchio della Guardia: largo, o quanto indicato."""
    r = float(a or 14)
    s.r(-18, -17, 36, 34, "slate", b=1.6), s.r(-16, -15, 32, 30, "#26344a", b=0, c=0)
    for i in range(4):
        for j in range(4):
            s.r(-15 + i * 7.6, -14 + j * 7.4, 6, 5.6, ("#3e5270", "#465a7a", "#38486a")[(i * 2 + j) % 3], b=0, c=0)
    s.p([(-16, 3), (-4, -1), (6, 4), (16, 0), (16, 4), (6, 8), (-4, 3), (-16, 7)], "#3aa0d8", b=0, c=0)
    for i in range(28):
        q = i / 28 * 2 * pi
        s.r(cos(q) * r - 1.1, sin(q) * r - 1.1, 2.2, 2.2, "#ff9a3a", b=0, c=0)
    s.r(-0.8, -4, 1.8, 6, "white", b=0.4), s.e(0, -5, 1.6, 1.6, "red", b=0.6)


@o
def mast(s, a):
    """Il traliccio sul tetto, con le onde. L'argomento è il colore delle onde."""
    s.p([(-15, 18), (-15, 11), (0, 7), (15, 11), (15, 18)], "red", b=1.4), s.l(-5, 9, -0.6, -13, 1.8, "steel", b=0.8), s.l(5, 9, 0.6, -13, 1.8, "steel", b=0.8)
    for y in (4, -1, -6):
        w = 0.6 + (y + 13) * 0.2
        s.r(-w, y, w * 2, 1.3, "silver", b=0.4)
    s.e(0, -14.6, 2.2, 2.2, "red", b=1)
    for r in (6.4, 11, 15.6):
        for d in (0, pi):
            pts = [(cos(d + q * 0.17) * r, -14 + sin(d + q * 0.17) * r) for q in range(-4, 5)]
            s.path(pts, 1.7, a or "cyan", b=0.5)


@o
def earw(s, a):
    """Un orecchio e le onde che gli arrivano."""
    s.e(-4, -2, 9, 12, a or "skin", b=3), s.e(-6, 9, 5, 5, a or "skin", b=2), s.e(-4, -3, 5.4, 8, "#b06a50", b=0, c=0), s.e(-2.6, -1.6, 4, 6, a or "skin", b=1.4)
    for r in (5, 9, 13):
        s.path([(5 + r * 0.7 - 2 + cos(q * 0.22) * r * 0.5, -2 + sin(q * 0.22) * r * 0.9) for q in range(-4, 5)], 1.8, "cyan", b=0.5)


@o
def wins(s, a):
    """La facciata di sera: accese tante finestre quante indicate."""
    n = int(a or 6)
    s.r(-16, -17, 32, 35, "navy", b=2), s.r(-18, -18.4, 36, 3, "slate", b=0.8)
    for i in range(12):
        x, y = -13 + (i % 4) * 7, -12.6 + i // 4 * 9.6
        k = (i * 7 + 3) % 12 < n
        s.r(x, y, 5, 6.6, "#ffd86a" if k else "#1a2040", b=0, c=0)
        if k and i % 3 == 0:
            s.r(x + 1.2, y + 3.4, 2.6, 3.2, "#7a3a2a", b=0, c=0)


@o
def jarc(s, a):
    """Il barattolo delle offerte, pieno quanto indicato (0-9)."""
    n = int(a or 6)
    s.r(-10, -9, 20, 25, "glass", b=2, rad=3), s.r(-11, -13, 22, 4.6, "dred", b=1.2, rad=1), s.r(-4, -11.6, 8, 1.4, "#1a0a10", b=0, c=0)
    for i in range(n * 3):
        s.e(-6.4 + (i * 5) % 14, 13 - i // 4 * 2.8, 2.3, 1.7, "gold" if i % 3 else "copper", b=0.8)
    s.r(-7, -4, 14, 6, "paper", b=0.6), s.r(-5, -2, 10, 1.4, "#7a5a8a", b=0, c=0)


@o
def sackm(s, a):
    """Il sacco della posta, con le buste che escono."""
    s.p([(-9, -5), (-6, -15), (6, -13), (4, -4)], "white", b=1), s.p([(1, -5), (6, -14), (14, -9), (9, -2)], "sand", b=1), s.e(0, -11, 1.8, 1.8, "red", b=0.6)
    s.e(0, 7, 14, 11, "cheese", b=5), s.p([(-10, 0), (-11, -6), (11, -6), (10, 0)], "cheese", b=1.6), s.r(-11, -1.4, 22, 2, "red", b=0.6), s.r(-6, 4, 12, 8, "paper", b=0.8), s.path([(-6, 4), (0, 9), (6, 4)], 1, "#7a6a50", b=0)


@o
def carav(s, a):
    """La roulotte, con la tenda e il filo dell'antenna."""
    s.r(-17, -9, 32, 20, a or "cyan", b=2.4, rad=4), s.r(-17, 2, 32, 3, "white", b=0.6), s.r(-13, -5, 9, 6, "yellow", b=0.8), s.r(3, -6, 7, 17, "white", b=1), s.r(4.6, -4, 4, 5, "glass", b=0.6), s.e(-6, 12, 4.4, 4.4, "black", b=1.6), s.e(-6, 12, 1.8, 1.8, "silver", b=0.6), s.r(14, 8, 6, 2, "steel", b=0.6)
    s.l(-12, -9, -12, -18, 1.2, "silver", b=0.4), s.l(-12, -17, 12, -10, 0.9, "#c8d0e0", b=0, c=0)


@o
def wtower(s, a):
    """La torre dell'acqua con l'antenna in cima."""
    s.l(-8, 0, -12, 18, 2.2, "steel", b=0.8), s.l(8, 0, 12, 18, 2.2, "steel", b=0.8), s.l(0, 0, 0, 18, 2, "steel", b=0.8), s.l(-10, 10, 10, 10, 1.4, "steel", b=0.5), s.l(-9, 4, 11, 16, 1, "steel", b=0.4)
    s.r(-11, -10, 22, 13, a or "copper", b=3, rad=1), s.p([(-12, -10), (12, -10), (0, -16)], "slate", b=1.4), s.r(-11, -5, 22, 1.2, "#5a2a1a", b=0, c=0), s.l(0, -15, 0, -20, 1.2, "silver", b=0.4), s.d(0, -20, "#ff4a4a", 2, 1)


@o
def belltw(s, a):
    """Il campanile, con la campana nell'arco."""
    s.p([(-9, -9), (9, -9), (0, -19)], "red", b=1.4), s.r(-8, -9, 16, 27, "sand", b=2), s.r(-10, 3, 20, 2.4, "bone", b=0.8), s.e(0, -3, 4.6, 4.6, "#241a2a", b=0, c=0), s.r(-4.6, -3, 9.2, 6, "#241a2a", b=0, c=0), s.p([(-1.6, -5), (1.6, -5), (3.4, 1), (-3.4, 1)], "gold", b=1), s.e(0, 1.6, 1.1, 1.1, "copper", b=0.4), s.r(-2.6, 10, 5.2, 8, "dwood", b=0.8)


@o
def linesb(s, a):
    """La cassetta delle linee: tre spie e la cornetta."""
    s.r(-15, -7, 30, 22, "green", b=2, rad=2), s.e(-10, -11, 5, 4.4, "dgreen", b=2), s.e(10, -11, 5, 4.4, "dgreen", b=2), s.r(-10, -14, 20, 5, "dgreen", b=1.8, rad=2)
    for i in range(3):
        s.r(-11 + i * 8, -2, 6, 5, ("yellow", "red", "white")[i], b=1), s.r(-10 + i * 8, 6.4, 4, 3, "silver", b=0.8)


@o
def ribc(s, a):
    """Due dischi che si scambiano di posto."""
    s.e(-8, -4, 9, 9, "black", b=1.8), s.e(-8, -4, 3.2, 3.2, "red", b=0.8), s.e(8, 5, 9, 9, "black", b=1.8), s.e(8, 5, 3.2, 3.2, "cyan", b=0.8)
    s.path([(0, -13), (8, -14), (13, -9)], 2.2, "yellow", b=0.6), s.p([(9.4, -8), (16.4, -9.4), (13.6, -3.4)], "yellow", b=0.6), s.path([(0, 14), (-8, 15), (-13, 10)], 2.2, "yellow", b=0.6), s.p([(-9.4, 9), (-16.4, 10.4), (-13.6, 4.4)], "yellow", b=0.6)


@o
def dialst(s, a):
    """La scala delle stazioni con la lancetta."""
    s.r(-19, -9, 38, 19, "wood", b=2, rad=2), s.r(-16, -6, 32, 11, "#ffe8b0", b=0, c=0)
    for i in range(11):
        s.r(-14.6 + i * 2.9, -4, 1, 5 if i % 5 == 0 else 3, "#6a4020", b=0, c=0)
    x = {"left": -9, "right": 9}.get(a or "", 2)
    s.r(x, -7, 1.8, 13, "red", b=0.4), s.e(-12, 7.4, 1.6, 1.6, "gold", b=0.6), s.e(12, 7.4, 1.6, 1.6, "gold", b=0.6)


@o
def news(s, a):
    """Il giornale piegato, con la testata e la foto."""
    s.p([(-15, -13), (12, -16), (15, 13), (-12, 16)], "paper", b=1.8), s.l(-11, -9, 9, -11, 3, "#2a2438", b=0, c=0), s.p([(-11, -4), (-1, -5), (0, 4), (-10, 5)], a or "#5a8ac0", b=0, c=0), s.e(-6, 1, 2.4, 2.4, "#ffd88a", b=0, c=0)
    for i in range(6):
        s.l(2 + i * 0.1, -5 + i * 3, 11 + i * 0.1, -5.8 + i * 3, 0.9, "#7a7488", b=0, c=0)
    for i in range(3):
        s.l(-9.4, 8 + i * 2.6, -0.6, 7.2 + i * 2.6, 0.9, "#7a7488", b=0, c=0)
