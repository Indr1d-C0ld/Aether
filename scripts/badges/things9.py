"""Gli oggetti delle icone, nona parte: l'agenzia. Sughero, filo rosso, impermeabili, spioncini, finestre accese e tutto quello che serve a seguire qualcuno."""
from math import cos, pi, sin

from engine import N, Obj  # noqa: F401
from things8 import SILENT, O, o  # noqa: F401


# ------------------------------------------------------------------ il pannello
def _pin(s, x, y, m="red"):
    s.e(x, y, 1.9, 1.9, m, b=1.6), s.d(x - 0.8, y - 0.9, "#ffffff")


@o
def cork(s, a):
    """Il sughero con le foto e il filo. net: una ragnatela; map: una rotta; one: un filo solo; mess: troppi."""
    s.r(-16, -13, 32, 26, "dwood", b=1.8, rad=1), s.r(-14, -11, 28, 22, "sand", b=0, c=0)
    for i in range(26):
        s.d(-13.4 + (i * 7.7) % 27, -10.4 + (i * 4.9) % 20.6, ("#b08a54", "#e8cc98", "#9a7444")[i % 3])
    P = [(-9, -6), (9, -7), (0, 0), (-9, 6), (9, 6)]
    for i, (x, y) in enumerate(P if a != "one" else [P[0], P[4]]):
        s.r(x - 3.4, y - 2.6, 6.8, 6.6, "white", b=0.8, t=0.4), s.r(x - 2.4, y - 1.6, 4.8, 3.6, ("#4a78a8", "#a85a48", "#c89838", "#5a8a5c", "#7a5aa0")[i], b=0, c=0), s.e(x, y + 0.6, 1.2, 1.5, "skin", b=1, c=0)
    T = {"net": [(0, 1), (0, 2), (1, 2), (2, 3), (2, 4), (3, 4), (0, 3), (1, 4)], "map": [(3, 0), (0, 2), (2, 1), (1, 4)], "one": [(0, 4)],
         "mess": [(0, 1), (0, 2), (0, 3), (0, 4), (1, 2), (1, 3), (1, 4), (2, 3), (2, 4), (3, 4)]}.get(a, [(0, 2), (2, 1), (2, 4)])
    for i, j in T:
        s.l(P[i][0], P[i][1] - 2.6, P[j][0], P[j][1] - 2.6, 1.1, "#e8283c", b=0)
    for i in sorted({k for t in T for k in t}):
        _pin(s, P[i][0], P[i][1] - 2.8, "red" if i % 2 == 0 else "yellow")


@o
def pinp(s, a):
    """La puntina grande."""
    m = a or "red"
    s.p([(-0.9, 4), (0.9, 4), (0.2, 16)], "silver", b=0.8), s.p([(-3.4, -8), (3.4, -8), (5.4, 1), (-5.4, 1)], m, b=2.6), s.r(-8, 0.6, 16, 4, m, b=1.8, rad=2), s.r(-6.6, -13, 13.2, 5.4, m, b=2.2, rad=2), s.d(-4.4, -11.6, "#ffffff", 4, 1), s.d(-2.4, -5, "#ffffff", 1, 4)


@o
def taut(s, a):
    """Un filo teso fra due puntine; knot: con un nodo; cut: spezzato."""
    if a == "cut":
        s.curve(lambda t: (-13 + 11 * t, -7 + 9 * t * t), 0, 1, 1.6, "red"), s.curve(lambda t: (13 - 10 * t, 6 + 5 * t * t), 0, 1, 1.6, "red")
        s.l(-2, 2, -0.4, 5, 1, "rose"), s.l(-2, 2, 0.4, 2.6, 1, "rose"), s.l(3, 11, 0.6, 12, 1, "rose")
    elif a == "knot":
        s.l(-13, -8, 13, 7, 1.7, "red"), s.a(-1, -3.6, 4, 100, 400, 1.9, "red"), s.a(3, 2.4, 4.2, 250, 560, 1.9, "red"), s.a(-3, 3, 3.4, 0, 300, 1.7, "dred"), s.e(0.4, -0.2, 2.8, 2.6, "red", b=2)
    else:
        s.l(-13, -8, 13, 7, 1.9, "red")
        for i in range(7):
            s.d(-10 + i * 3.4, -6.6 + i * 1.96, "#ff8a94")
    for x, y, m in ((-13, -8, "yellow"), (13, 7, "cyan")):
        s.e(x, y + 1, 3.6, 3.4, m, b=2.6), s.e(x, y - 0.6, 2.4, 2, m, b=1.6), s.d(x - 1.4, y - 1.4, "#ffffff")


@o
def weby(s, a):
    """Una ragnatela, ma di filo rosso."""
    R = [(15 * cos(k * pi / 3 + 0.3), 15 * sin(k * pi / 3 + 0.3)) for k in range(6)]
    for x, y in R:
        s.l(0, 0, x, y, 1.3, "white", b=0, t=-1.4)
    for r in (0.42, 0.86):
        for i in range(6):
            (x0, y0), (x1, y1) = R[i], R[(i + 1) % 6]
            mx, my = (x0 + x1) / 2 * r * 0.82, (y0 + y1) / 2 * r * 0.82
            s.path([(x0 * r, y0 * r), (mx, my), (x1 * r, y1 * r)], 1.6, "red", b=0.8)
    for i, (x, y) in enumerate(R):
        s.e(x, y, 2.3, 2.3, ("yellow", "cyan", "lime")[i % 3], b=1.6), s.d(x - 1, y - 1, "#ffffff")
    s.e(0, 0, 2.6, 2.6, "red", b=2), s.d(-1, -1, "#ffffff")


# ------------------------------------------------------------------ chi guarda
@o
def gumsh(s, a):
    """Un impermeabile con il bavero alzato e un cappello; back: di spalle."""
    m = a if a and a not in ("back", "wet") else "sand"
    s.put(s.M_p([(-13, 16), (-11, 3), (-5, -1), (5, -1), (11, 3), (13, 16)]), m, 3)
    if a == "back":
        s.l(0, 1, 0, 16, 1, "#8a6a3c", b=0, c=0), s.r(-10.6, 8, 21, 2.6, "leather", b=1), s.p([(-6, 1), (6, 1), (5, -5), (-5, -5)], m, b=1.6, t=0.4), s.e(0, -6.4, 4.4, 3.4, "brown", b=2.4)
    else:
        s.p([(-3, 0), (3, 0), (0, 10)], "white", b=0.8), s.p([(-1.4, 1), (1.4, 1), (0, 9)], "dred", b=0.8), s.e(0, -4.6, 4.8, 5.4, "skin", b=3)
        s.p([(-7.4, -3), (-1.4, 2), (-4, 7), (-9.4, 2)], m, b=1.6, t=0.5), s.p([(7.4, -3), (1.4, 2), (4, 7), (9.4, 2)], m, b=1.6, t=0.2)
        s.r(-4.8, -7.6, 9.6, 3, "#1a1020", b=0, c=0), s.d(-2.8, -5.6, "#ffffff"), s.d(1.8, -5.6, "#ffffff"), s.d(-1.6, -1.4, "#8a4a38", 3, 1)
    s.e(0, -8.6, 10.6, 2.6, "leather", b=1.6), s.p([(-6.4, -9), (-5.4, -15), (0, -14), (5.4, -15), (6.4, -9)], "leather", b=2.4), s.r(-6.2, -10.8, 12.4, 2, "ink", b=0, c=0)
    if a == "wet":
        for i in range(9):
            s.d(-14 + i * 3.5, -15 + (i * 7) % 26, "#a8dcff", 1, 3)


@o
def newsh(s, a):
    """Il giornale con due buchi, e chi c'è dietro."""
    s.e(0, -9, 8, 3, "leather", b=1.6), s.p([(-5, -9), (-4.4, -15), (4.4, -15), (5, -9)], "leather", b=2)
    s.p([(-15, -7), (-0.4, -5), (-0.4, 14), (-15, 12)], "paper", b=1.4, t=0.2), s.p([(15, -7), (0.4, -5), (0.4, 14), (15, 12)], "paper", b=1.4, t=-0.3)
    for x in (-13, 2.4):
        s.r(x, -4.4 if x < 0 else -3.4, 10.4, 1.8, "#3a3440", b=0, c=0)
        for i in range(4):
            s.r(x, 5.2 + i * 1.9, 10 - (i * 3) % 5, 0.8, "#8a8478", b=0, c=0)
    for x in (-7, 7):
        s.e(x, 1.6, 3.2, 2.6, "ink", b=0), s.e(x, 1.6, 2, 1.8, "#ffffff", b=0, c=0), s.d(x - 0.4, 0.8, "#1a3a6a", 2, 2)
    s.e(-15, 6, 2, 2.8, "skin", b=1.4), s.e(15, 6, 2, 2.8, "skin", b=1.4)


@o
def opera(s, a):
    """Il binocolo da teatro, con il manico."""
    m = a or "red"
    s.l(10, 2, 15, 15, 2.4, "gold", b=1.4)
    for x in (-7, 7):
        s.p([(x - 4, -10), (x + 4, -10), (x + 5.4, 6), (x - 5.4, 6)], m, b=2.6), s.r(x - 5, -12, 10, 3.6, "gold", b=1.4, rad=1), s.r(x - 6.2, 5, 12.4, 4.4, "gold", b=1.6, rad=1), s.e(x, 9, 4.8, 2, "navy", b=1), s.d(x - 2.4, 8.4, "#a8dcff", 3, 1)
    s.r(-3, -6, 6, 3, "gold", b=1.2), s.r(-3, 1, 6, 3, "gold", b=1.2), s.e(0, -1.4, 2.4, 3, "gold", b=1.6)


@o
def peeph(s, a):
    """Lo spioncino, con un occhio dall'altra parte."""
    s.r(-13, -15, 26, 30, a or "dgreen", b=2), s.r(-10, -12, 20, 24, a or "dgreen", b=1.2, t=-0.6), s.e(0, -2, 7.6, 7.6, "gold", b=2.4), s.e(0, -2, 5.4, 5.4, "ink", b=0, c=0), s.e(0, -2, 4.4, 2.8, "#ffffff", b=0, c=0), s.e(0, -2, 2.2, 2.6, "#3a78b0", b=0, c=0), s.d(-0.6, -2.6, "ink", 2, 2), s.d(-1.6, -3.6, "#ffffff")
    s.r(-4.6, 8, 9.2, 2.6, "gold", b=1), s.d(9, 2, "gold", 2, 3)


@o
def blinds(s, a):
    """La veneziana con due dita che la aprono, e uno sguardo in mezzo."""
    s.r(-15, -15, 30, 30, "#0c0a1c", b=0), s.r(-15, -15, 30, 3.4, "iron", b=1.2)
    for i in range(8):
        y = -10.6 + i * 3.4
        if i in (3, 4):
            s.path([(-15, y), (-7, y), (0, y + (-1.6 if i == 3 else 1.8)), (7, y), (15, y)], 1.9, a or "sand", b=1)
        else:
            s.r(-15, y - 1, 30, 2, a or "sand", b=0.9)
    s.e(-4.4, 1.3, 2.6, 1.5, "#ffffff", b=0), s.e(4.4, 1.3, 2.6, 1.5, "#ffffff", b=0), s.d(-5, 0.6, "ink", 2, 2), s.d(4, 0.6, "ink", 2, 2)
    s.l(11, -12, 11, 13, 0.8, "white", b=0), s.e(11, 13.4, 1.4, 1.8, "gold", b=1)


@o
def winl(s, a):
    """Una finestra accesa di notte, e una sagoma dietro. two: due sagome; many: una facciata con tante finestre."""
    if a == "many":
        s.r(-14, -16, 28, 32, "slate", b=1.8), s.r(-14, -16, 28, 2.6, "iron", b=1)
        for i, (x, y) in enumerate([(x, y) for y in (-11.4, -2.6, 6.2) for x in (-11, -3.4, 4.2)]):
            lit = i in (0, 2, 4, 5, 7)
            s.r(x, y, 6.8, 6.8, "#ffd870" if lit else "#1a2348", b=0, flat=lit), s.r(x, y, 6.8, 1, "#0c1028", b=0, c=0)
            if i in (0, 4, 7):
                s.r(x + 2, y + 3.4, 3, 3.4, "#5a2a1c", b=0, c=0), s.r(x + 2.6, y + 1.8, 1.8, 1.8, "#5a2a1c", b=0, c=0)
        return
    x, y = s.at(0, -1)
    s.ic.under(x, y, 20 * s.k, "#ffc850", 0.65)
    s.r(-13, -15, 26, 28, "dwood", b=1.6), s.r(-10.6, -12.6, 21.2, 22.6, "#ffdc78", b=0, flat=True), s.r(-10.6, -12.6, 21.2, 4, "#fff0b0", b=0, c=0, flat=True)
    for cx, k in (((-4.6, 0.9), (4.8, 1)) if a == "two" else ((1, 1.15),)):
        s.e(cx, -2.6, 3.2 * k, 3.8 * k, "#3a1c28", b=0, c=0), s.put(s.M_e(cx, 11, 5.6 * k, 9 * k) & (s.V < 10), "#3a1c28", 0, c=0)
    if a != "two":
        s.r(-0.8, -12.6, 1.4, 6, "dwood", b=0)
    s.p([(-10.6, -12.6), (-5.6, -12.6), (-8.4, 2), (-10.6, 10)], a if a and a != "two" else "dred", b=1, c=0), s.p([(10.6, -12.6), (5.6, -12.6), (8.4, 2), (10.6, 10)], a if a and a != "two" else "dred", b=1, c=0)
    s.r(-15, 12, 30, 3.4, "sand", b=1.4)


@o
def notep(s, a):
    """Il taccuino a quadretti, con la matita. full: pagina piena."""
    s.r(-11, -13, 22, 27, "navy", b=1.6, rad=1), s.r(-9.6, -11, 19, 24, "white", b=0.8)
    for i in range(5):
        s.r(-9.6, -7 + i * 4, 19, 0.7, "#9ac0e0", b=0, c=0), s.r(-7 + i * 3.8, -11, 0.7, 24, "#9ac0e0", b=0, c=0)
    for i in range(6):
        s.a(-8 + i * 3.2, -13, 1.6, 150, 390, 1.1, "silver")
    for i in range(6 if a == "full" else 3):
        s.path([(-7.4, -6 + i * 3.2), (-3, -6.8 + i * 3.2), (1, -5.6 + i * 3.2), (6.6 - (i * 4) % 6, -6.4 + i * 3.2)], 1.1, "#c02840" if i == 2 else "#28304c", b=0, c=0)
    s.l(4, 12, 13, -2, 3.2, "orange", b=1.4), s.p([(2.2, 15), (2.7, 10.6), (5.8, 12.8)], "sand", b=0.8), s.d(2.6, 13.6, "ink"), s.l(12.4, -1, 13.8, -3.2, 3.4, "pink", b=1.2)


@o
def shoew(s, a):
    """Le scarpe in una pozza."""
    x, y = s.at(0, 10)
    s.ic.under(x, y, 18 * s.k, "#4a90d0", 0.7, 6 * s.k), s.e(0, 11, 15, 4, "blue", b=1.2), s.e(-1, 10.6, 11, 2.2, "cyan", b=0, c=0)
    for dx, dy in ((-6, -2), (5, 0)):
        s.p([(dx - 5, dy - 10), (dx + 1, dy - 10), (dx + 2, dy + 1), (dx + 9, dy + 5), (dx + 9, dy + 9), (dx - 5, dy + 9)], a or "leather", b=2.4), s.r(dx - 5, dy + 7.6, 14, 2.2, "ink", b=0.6), s.r(dx - 5.4, dy - 11, 7, 2.6, "dwood", b=1)
        for i in range(3):
            s.d(dx + 0.6 + i * 1.8, dy - 1 + i * 1.8, "#f0e0c0", 2, 1)
    for x, y in ((-14, 5), (-15, 1), (14, 2), (15, 6), (0, -14)):
        s.d(x, y, "#a8e4ff", 1, 2)


# ------------------------------------------------------------------ l'ufficio
@o
def plaq(s, a):
    """La targa d'ottone alla porta, con i suoi due bulloni."""
    s.r(-15, -9, 30, 18, "gold", b=2.4, rad=2), s.r(-12.6, -6.6, 25.2, 13.2, "gold", b=0, t=-0.8, c=0)
    s.t(0, -1.4, a or "SPIA", "#4a2c08"), s.r(-7, 3.6, 14, 1, "#7a5010", b=0, c=0)
    for x in (-12.8, 12.8):
        s.e(x, -6.6, 1.2, 1.2, "copper", b=0.8), s.e(x, 6.6, 1.2, 1.2, "copper", b=0.8)


@o
def bankl(s, a):
    """La lampada da banchiere, con il suo cerchio di luce."""
    x, y = s.at(0, 6)
    s.ic.under(x, y, 19 * s.k, "#ffe08a", 0.75, 11 * s.k)
    s.r(-1.2, -6, 2.6, 18, "gold", b=1.2), s.e(0, 13, 8, 2.8, "gold", b=1.6), s.p([(-14, -3), (-11, -12), (11, -12), (14, -3)], a or "dgreen", b=3), s.r(-14, -4, 28, 2.4, "gold", b=1), s.r(-11, -1.8, 22, 1.6, "#fff4b8", b=0, flat=True), s.d(-9, -10, "#d8ffe8", 9, 1), s.l(7, -2, 7, 5, 0.8, "gold"), s.e(7, 5.6, 1.2, 1.2, "gold", b=1)


@o
def moka(s, a):
    """La moka che sbuffa."""
    for x in (-4, 1, 6):
        s.curve(lambda t, x=x: (x + 1.8 * sin(t * 5), -9 - 6 * t), 0, 1, 1.2, "white", c=0)
    s.p([(-7.6, 14), (7.6, 14), (5.4, 3), (-5.4, 3)], "silver", b=2.4), s.r(-6.4, 1.4, 12.8, 2.6, "steel", b=1.2), s.p([(-5.2, 1.6), (5.2, 1.6), (7.6, -8), (-9.6, -8)], "silver", b=2.4), s.p([(-7.4, -8), (7.4, -8), (4, -11), (-4, -11)], "steel", b=1.4), s.e(0, -12, 1.8, 1.8, "ink", b=1.2)
    s.path([(7, -6), (13, -5), (12, 4), (10.6, 6)], 2.6, a or "ink", b=1.4), s.l(-2, 5, -3.2, 13, 1, "#ffffff", b=0, c=0)


@o
def fbox(s, a):
    """La scatola d'archivio, con il numero sul fianco."""
    s.p([(-15, -5), (-11, -12), (15, -12), (12, -5)], "sand", b=1.2, t=0.8), s.r(-15, -5, 27, 19, "sand", b=1.8), s.p([(12, -5), (15, -12), (15, 7), (12, 14)], "sand", b=1, t=-1.4), s.r(-16, -6.4, 29, 4, "sand", b=1.2, t=0.4)
    s.r(-8, 1, 13, 9, "white", b=0.8), s.t(-1.4, 5.6, a or "42", "#a82038"), s.e(8.6, 5, 1.8, 1.2, "ink", b=0, c=0)


@o
def idc(s, a):
    """La scheda di cartoncino, con il ritratto e le righe. full: compilata tutta."""
    sk, _, ex = (a or "violet").partition("/")
    s.p([(-15, -8), (-13, -11), (-5, -11), (-3, -8)], "sand", b=1), s.r(-15, -9, 30, 20, "paper", b=1.4), s.r(-15, -9, 30, 2.6, "red", b=0, c=0)
    s.r(-12.6, -4.6, 10, 12.4, "#88b8d0", b=0), s.put(s.M_e(-7.6, 8, 4.8, 5) & (s.V < 7.8), sk if sk in ("violet", "red", "green", "blue", "orange", "teal") else "violet", 2, c=0), s.e(-7.6, 0.4, 2.8, 3.5, "skin", b=2), s.put(s.M_e(-7.6, -1.4, 3.4, 2.6) & (s.V < -0.6), "brown", 1.2, c=0), s.d(-9, 0.2, "ink"), s.d(-6.6, 0.2, "ink")
    for i in range(5):
        s.r(0.4, -4.4 + i * 2.7, 11 - (i * 5) % 6, 1.2, "#6a6478" if ex == "full" or i < 2 else "#cfc6ae", b=0, c=0)
        if ex == "full":
            s.d(12.4, -4.6 + i * 2.7, "#28a058", 2, 2)


@o
def cardr(s, a):
    """Il cassetto delle schede, aperto."""
    s.p([(-13, -2), (-10, -8), (13, -8), (13, 6), (10, 12)], "wood", b=1.2, t=-1.2)
    for i, m in enumerate(("paper", "sand", "white", "paper", "sand")):
        s.r(-9.6 + i * 1.4, -11.6 + i * 2.2, 18, 10, m, b=0.8), s.r(-7 + (i * 5) % 11 + i, -13 + i * 2.2, 5, 2.4, ("red", "cyan", "yellow", "green", "violet")[i], b=0.6)
    s.r(-14, -1.4, 25, 14.6, "wood", b=2), s.r(-5.4, 2, 8, 3.6, "white", b=0.8), s.e(-1.4, 9, 3.4, 1.8, "gold", b=1.2)


@o
def armch(s, a):
    """La poltrona dei clienti, di pelle, con le borchie."""
    m = a or "dred"
    s.r(-9, -14, 18, 20, m, b=3, rad=5), s.r(-14, -3, 6.4, 15, m, b=2.4, rad=3), s.r(7.6, -3, 6.4, 15, m, b=2.4, rad=3), s.r(-8.6, 3, 17.2, 7, m, b=2.4, rad=2, t=0.5)
    for y in (-9.4, -4):
        for x in (-4.6, 0, 4.6):
            s.d(x, y, "#2a0c14", 1, 1), s.d(x - 1, y - 1, "#f0a0a0", 1, 1)
    for x in (-11.4, 9.6):
        s.r(x, 12, 2.6, 3.4, "dwood", b=0.8), s.d(x - 0.4, 1, "gold"), s.d(x - 0.4, 4.4, "gold"), s.d(x - 0.4, 7.8, "gold")


@o
def raven(s, a):
    """Il corvo che sa tre parole."""
    s.p([(5, 2), (15, 9), (11, 11), (3, 7)], "black", b=1.4), s.e(0, 2, 8.4, 9, a or "black", b=5), s.e(-5, -8, 5.8, 5.4, a or "black", b=3.6), s.p([(-9.6, -9.4), (-17, -5.6), (-9.6, -5)], "iron", b=1.4), s.p([(-1, -3), (9, 2), (8, 9), (0, 7)], "navy", b=2)
    s.e(-6.4, -8.8, 1.6, 1.6, "yellow", b=0), s.d(-6.8, -9.2, "ink")
    for x in (-3, 2):
        s.l(x, 10, x, 14, 1.2, "iron"), s.l(x - 2.4, 14.4, x + 2, 14.4, 1.2, "iron")


@o
def neonw(s, a):
    """L'insegna al neon alla finestra, con un occhio."""
    c = a or "magenta"
    x, y = s.at(0, 0)
    s.ic.under(x, y, 20 * s.k, {"magenta": "#ff50b8", "cyan": "#40d8ff", "lime": "#90ff50", "orange": "#ffa040"}.get(c, "#ff50b8"), 0.7)
    s.r(-15, -11, 30, 22, "ink", b=1.4, rad=2), s.a(0, 5, 12, 208, 332, 1.8, c, b=0, flat=True), s.a(0, -7, 12, 28, 152, 1.8, c, b=0, flat=True), s.a(0, -1, 3.8, 0, 360, 1.6, "cyan" if c != "cyan" else "yellow", b=0, flat=True), s.d(-0.8, -1.8, "#ffffff", 2, 2)
    s.l(-9, -11, -9, -16, 0.9, "iron"), s.l(9, -11, 9, -16, 0.9, "iron")


# ------------------------------------------------------------------ per strada
@o
def alley(s, a):
    """Un vicolo con un lampione, e un'ombra lunga. two: chi segue e chi è seguito."""
    s.r(-15, -15, 30, 30, "#1a2148", b=0), s.p([(-15, 15), (-5, 1), (5, 1), (15, 15)], "#5a5276", b=0, c=0), s.p([(-15, -15), (-15, 15), (-5, 1), (-5, -9)], "#6a3c58", b=0, c=0), s.p([(15, -15), (15, 15), (5, 1), (5, -9)], "#38386a", b=0, c=0)
    for x, y in ((-13.4, -9), (-9.4, -5.6), (-13.4, 0)):
        s.r(x, y, 2.6, 3.8, "#ffce60", b=0, c=0, flat=True)
    s.e(1, -11.6, 2.2, 2.2, "ice", b=1.2, c=0)
    if a == "two":
        for x, y, k, m, h in ((-3.4, 0.6, 0.72, "red", "skin"), (5, 5, 1.25, "sand", "leather")):
            s.put(s.M_p([(x - 3.4 * k, y + 7.6 * k), (x + 3.4 * k, y + 7.6 * k), (x + 2.8 * k, y - 1.4 * k), (x - 2.8 * k, y - 1.4 * k)]), m, 1.6), s.e(x, y - 3.4 * k, 2.5 * k, 2.5 * k, h, b=1.4)
            if h == "leather":
                s.r(x - 4.4 * k, y - 4.4 * k, 8.8 * k, 1.6 * k, "leather", b=0.8), s.r(x - 2.9 * k, y + 2 * k, 5.8 * k, 1.2 * k, "leather", b=0, c=0)
            else:
                s.r(x - 2.4 * k, y - 6 * k, 4.8 * k, 2.4 * k, "brown", b=0.8)
        return
    s.p([(3, 13), (15, 13), (10.6, -3), (9.4, -3)], "#b09a64", b=0, c=0), s.r(9.4, -4, 1.4, 16, "iron", b=0.8), s.e(10, -5, 2.2, 2.4, "#fff4b0", b=0, flat=True)
    s.p([(-4, 9), (3, 9), (-3, 15), (-13, 15)], "#120e28", b=0, c=0), s.p([(-4.6, 10), (4, 10), (3.2, -1), (-3.8, -1)], "sand", b=1.6), s.e(-0.2, -3.4, 2.9, 2.9, "leather", b=1.4), s.r(-5, -4.6, 9.6, 1.8, "leather", b=0.8), s.r(-3.8, 3, 7.4, 1.4, "leather", b=0, c=0)


@o
def dirs(s, a):
    """Un cappello che gira l'angolo: di chi segui resta solo la falda."""
    s.r(-15, -15, 19, 30, "copper", b=1.4)
    for j in range(7):
        s.r(-15, -11.6 + j * 4.2, 19, 0.8, "#6a3018", b=0, c=0)
        for i in range(3):
            s.r(-12 + i * 6.4 + (j % 2) * 3, -15 + j * 4.2, 0.8, 3.6, "#6a3018", b=0, c=0)
    s.p([(4, 15), (4, 1), (9, 2.6), (11.4, 15)], a or "sand", b=2), s.e(6, -1.4, 3, 3.8, "skin", b=2, c=1), s.p([(4, -4), (13, -3.4), (9.6, -5.6), (8, -10), (4, -10)], "leather", b=1.6)
    s.a(12, 8, 3, 300, 60, 1.1, "white", c=0), s.a(12, 8, 5.4, 310, 50, 1.1, "white", c=0)


@o
def platf(s, a):
    """Il cartello del binario, con il treno che parte."""
    s.r(-15, 3, 30, 9, "red", b=2, rad=2), s.r(-13, 5, 26, 3, "#ffe890", b=0, c=0, flat=True)
    for x in (-7, 0, 7):
        s.r(x - 0.6, 5, 1.2, 3, "dred", b=0, c=0)
    s.r(-15, 12, 30, 2.4, "iron", b=1), s.l(-9, -5, -9, 3, 1.4, "iron"), s.l(9, -5, 9, 3, 1.4, "iron"), s.r(-12, -15, 24, 11, "blue", b=1.6, rad=1), s.r(-10.4, -13.4, 7.6, 7.8, "white", b=0.6), s.t(-6.4, -9.4, a or "6", "#1c3478"), s.r(-0.6, -12, 9.4, 1.6, "#ffffff", b=0, c=0), s.r(-0.6, -8.8, 6, 1.6, "#a8c8ff", b=0, c=0)


# ------------------------------------------------------------------ dentro
@o
def torchp(s, a):
    """La torcia accesa, e nel cerchio di luce una cosa. key, hair, none."""
    x, y = s.at(6, 6)
    s.ic.under(x, y, 13 * s.k, "#ffe89a", 0.9)
    s.e(6, 6, 9.4, 8.4, "#ffeeb0", b=0, flat=True), s.p([(-7, -11), (-11, -7), (0, 12), (11, -1)], "#f8dc88", b=0, c=0, flat=True), s.e(6, 6, 7.4, 6.4, "#fffbe0", b=0, c=0, flat=True)
    if a == "hair":
        s.curve(lambda t: (2 + 8 * t, 6 + 3 * sin(t * 6)), 0, 1, 1, "#7a2418", b=0, c=0)
    elif a == "none":
        s.d(5, 5, "#c8a860", 3, 1)
    else:
        s.e(3.4, 6, 2.6, 2.6, "gold", b=1.2, c=0), s.e(3.4, 6, 1, 1, "#fffbe0", b=0, c=0), s.r(5.4, 5.2, 6, 1.6, "gold", b=0.6, c=0), s.r(9.4, 6, 1.4, 2.4, "gold", b=0.6, c=0)
    s.p([(-15, -11), (-11, -15), (-5, -10), (-10, -5)], "iron", b=1.8), s.p([(-10.6, -4), (-4, -10.6), (-2.6, -6), (-6, -2.6)], "steel", b=1.4), s.d(-12, -11.6, "red", 2, 2)


@o
def btnp(s, a):
    """Un bottone, con un filo ancora attaccato."""
    m = a or "orange"
    s.e(0, 0, 13, 13, m, b=3), s.e(0, 0, 9, 9, m, b=0, t=-1, c=0), s.a(0, 0, 9, 0, 360, 1, m, b=0, t=-2, c=0)
    for x in (-3, 3):
        for y in (-3, 3):
            s.e(x, y, 1.9, 1.9, "#1a0e20", b=0, c=0)
    s.l(-3, -3, 3, 3, 1.6, "white", b=0.8), s.path([(3, 3), (8, 8), (12, 7), (15, 13)], 1.3, "white", b=0.7)


@o
def ashtr(s, a):
    """Il bicchiere con il segno del rossetto, e la cenere nel posacenere."""
    s.p([(-2, -15), (13, -15), (10.6, 9), (0.4, 9)], "ice", b=1.8), s.p([(-0.6, -4), (11.6, -4), (10, 7.4), (1, 7.4)], "orange", b=1.6, c=0), s.r(3, -1.4, 5, 4.4, "ice", b=1, c=0), s.p([(-1.6, -14.4), (0.4, -14.4), (1.6, 6), (0.6, 6)], "#ffffff", b=0, c=0)
    s.p([(3.4, -12.6), (5.6, -13.8), (7, -13), (8.4, -13.8), (10.6, -12.6), (7, -9.6)], "red", b=0.8, c=0), s.r(3.8, -12.4, 6.4, 0.7, "#6a1020", b=0, c=0)
    s.e(-6, 11, 9.6, 4.4, "steel", b=1.8), s.e(-6, 9.8, 7, 2.6, "ink", b=0, c=0), s.e(-7, 10, 4.4, 1.6, "grey", b=1, c=0), s.d(-9, 9, "#dcdce8", 2, 1), s.d(-5, 9.6, "#dcdce8", 2, 1)


@o
def doorch(s, a):
    """La porta con la catenella: si apre di quattro dita. shut: chiusa, con un campanello."""
    s.r(-12, -16, 24, 32, "iron", b=1.6)
    if a == "shut":
        s.r(-9, -13, 18, 29, "dred", b=2), s.r(-6.4, -10, 12.8, 9, "dred", b=1, t=-0.7), s.r(-6.4, 3, 12.8, 9, "dred", b=1, t=-0.7), s.e(6, 1, 1.6, 1.6, "gold", b=1.2), s.r(-3.4, -0.4, 6.8, 2, "gold", b=0.6)
        for x, y, c in ((-14, -6, 0), (-15, 0, 0), (14, -6, 1), (15, 0, 1)):
            s.l(x, y, x + (3 if c else -3) * 0.4, y - 2, 1.2, "white", c=0)
        return
    s.r(-9, -13, 18, 29, "#ffe6a0", b=0, flat=True), s.e(-3.4, -2, 3.4, 5, "skin", b=2.4), s.put(s.M_e(-3.4, -5, 4.4, 3.4) & (s.V < -3.6), "silver", 1.4), s.d(-4, -2, "ink", 1, 2), s.put(s.M_e(-4, 15, 5.4, 12) & (s.V < 15.6), "violet", 2)
    s.p([(9, -13), (-1, -11), (-1, 18), (9, 16)], "dred", b=1.6), s.path([(-8, 5), (-4, 8), (1, 6)], 1.6, "gold", b=0.9), s.e(1.4, 2, 1.4, 1.4, "gold", b=1)


@o
def buzzp(s, a):
    """La pulsantiera dei campanelli, con tutti i nomi."""
    s.r(-10, -15, 20, 30, a or "gold", b=2, rad=2)
    for x in (-5, -2, 1, 4):
        s.r(x - 0.4, -12, 1.2, 4.4, "ink", b=0, c=0)
    for i in range(4):
        y = -4.6 + i * 4.6
        s.r(-7.4, y, 9.4, 2.8, "white", b=0.5), s.r(-6.4, y + 0.9, 5 + (i * 3) % 4, 0.9, "#50486a", b=0, c=0), s.e(5.6, y + 1.4, 1.8, 1.8, "red" if i == 2 else "silver", b=1.4)


@o
def liar(s, a):
    """Un viso con il naso che si allunga; short: appena cominciato."""
    s.e(-5, 0, 9.4, 11.6, a if a and a.startswith("skin") else "skin", b=7), s.put(s.M_e(-5, -8, 10, 6) & (s.V < -5), "brown", 2.4), s.d(-8, -2, "ink", 2, 3), s.d(-2, -2, "ink", 2, 3), s.l(-9, -5, -6, -5.6, 1.1, "brown"), s.l(-3, -5.6, 0, -5, 1.1, "brown")
    s.l(-3, 2.4, (3 if a == "short" else 14), (1.6 if a == "short" else -0.6), 3.2, "skin", b=1.8, t=0.5)
    s.a(-5, 4.6, 3.6, 20, 160, 1.2, "#8a3c38", b=0, c=0)
    if a != "short":
        s.l(9, 0, 11, -4.4, 1, "leather"), s.e(12, -5.4, 2, 1.4, "green", b=1)


@o
def anon(s, a):
    """La busta senza mittente, legata con un filo rosso."""
    s.r(-15, -9, 30, 20, "paper", b=1.6), s.path([(-15, -9), (0, 3), (15, -9)], 1.2, "#a09880", b=0, c=0), s.l(-15, 1.6, 15, 1.6, 1.5, "red", b=0.8), s.l(-1, -9, -1, 11, 1.5, "red", b=0.8)
    s.a(-4, -0.6, 3.2, 90, 400, 1.4, "red", b=0.8), s.a(2.4, -0.6, 3.2, 130, 440, 1.4, "red", b=0.8), s.l(-1, 2, -4, 7, 1.3, "red", b=0.7), s.l(-1, 2, 3, 7.4, 1.3, "red", b=0.7), s.e(-1, 1.4, 1.6, 1.6, "dred", b=1.2)
    s.t(9, 6.4, a or "?", "#5a4a68")


@o
def pullt(s, a):
    """Una mano che tira un filo dal gomitolo."""
    m = a or "red"
    s.e(-6, 5, 9.4, 9.4, m, b=6)
    q = s.M_e(-6, 5, 8.4, 8.4)
    for i in range(3):
        s.put(q & s.M_a(-14 + i, 13 - i, 7 + i * 3.4, 270, 360, 0.9), "#ffb0b4", 0, c=0), s.put(q & s.M_a(3, 14 - i, 8 + i * 3.4, 180, 270, 0.9), "#7a1428", 0, c=0)
    s.path([(0, -1.6), (4, -5), (2, -8), (8, -10)], 1.5, m, b=0.8), s.r(9, -16, 7, 8, "navy", b=1.6), s.e(8.6, -9.6, 4, 3.6, "skin", b=2.4), s.l(5.4, -10.4, 8, -9, 2.4, "skin", b=1.4), s.l(5.4, -8, 8, -7.6, 2.2, "skin", b=1.4)


@o
def cinet(s, a):
    """Il biglietto del cinema: ultima fila, spettacolo delle nove."""
    s.p([(-15, -5), (13, -10), (16, 5), (-12, 10)], a or "rose", b=1.6), s.p([(-13, -3.6), (6, -7), (8.4, 5), (-10.6, 8.4)], a or "rose", b=0, t=0.9, c=0), s.t(-2, 0, "21", "#5a1028")
    for i in range(4):
        s.d(8.4 + i * 0.7, -7 + i * 3.6, "#fff0f0", 1, 2)
    s.p([(11, -5), (12.2, -2.4), (14.4, -2.2), (12.8, -0.4), (13.4, 2), (11.4, 1), (9.4, 2.4), (10, -0.2), (8.4, -1.8), (10.4, -2.4)], "yellow", b=0.8)


@o
def trophy(s, a):
    """La targhetta dell'agenzia della settimana: una lente dorata su un piedistallo."""
    s.r(-9, 9, 18, 6, "dwood", b=1.6), s.r(-5, 10.6, 10, 2.8, "gold", b=0.6), s.r(-1.4, 2, 3, 8, a or "gold", b=1.2), s.a(0, -5, 8.4, 0, 360, 3.2, a or "gold", b=1.8), s.e(0, -5, 6.8, 6.8, "ice", b=3), s.p([(-3, -9), (-1, -9), (-5, -2), (-6, -4)], "#ffffff", b=0, c=0)
    for k in range(3):
        s.l(-13 - k * 0.2, 4 - k * 5, -9.4, 2 - k * 4.4, 2, "green", b=1), s.l(13 + k * 0.2, 4 - k * 5, 9.4, 2 - k * 4.4, 2, "green", b=1)


@o
def tenner(s, a):
    """La parcella: una fattura con il timbro «pagato»."""
    s.r(-11, -15, 22, 29, "white", b=1.4), s.r(-8, -12, 9, 2.4, "navy", b=0, c=0)
    for i in range(4):
        s.r(-8, -7 + i * 3, 9, 1.2, "#9aa4b8", b=0, c=0), s.r(4, -7 + i * 3, 4, 1.2, "#5a6478", b=0, c=0)
    s.r(-8, 5.4, 16, 0.8, "#5a6478", b=0, c=0), s.p([(-6, 7), (9, 2.6), (11, 9), (-4, 13.4)], a or "green", b=0.8), s.p([(-4.6, 7.8), (8, 4), (9.4, 8.4), (-3, 12.2)], "white", b=0, c=0), s.t(2.4, 8.2, "OK", "#187a40")
