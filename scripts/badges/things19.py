"""Gli oggetti delle icone, diciannovesima parte: il robot. Barattoli, pezzi, vernici, la fila dei comandi, il ring e lo scolapasta."""
from math import cos, pi, sin

from things18 import SILENT, O, o  # noqa: F401


def _faccia(s, x, y, k=1.0, dead=False):
    for d in (-1, 1):
        s.e(x + d * 4 * k, y, 2.9 * k, 2.9 * k, "dark", b=0.6)
        if dead:
            s.l(x + d * 4 * k - 1.5, y - 1.5, x + d * 4 * k + 1.5, y + 1.5, 0.9, "white", b=0)
        else:
            s.d(round(x + d * 4 * k) - 1, round(y) - 1, "#bff6ff", 2, 2)


@o
def rbt(s, a):
    """Il robot intero, da vetrina; dead: con le croci al posto degli occhi."""
    dead = a == "dead"
    m = "grey" if dead else (a or "teal")
    s.l(0, -14, 3 if dead else 0, -18, 1.4, "silver", b=0.3), s.e(3 if dead else 0, -18.4, 1.9, 1.9, "red", b=0.8)
    for d in (-1, 1):
        s.l(d * 8, 0, d * 13, 5, 2.6, "steel", b=0.8), s.l(d * 13, 5, d * 12, 9, 2.4, "steel", b=0.8), s.e(d * 12, 10.4, 2.7, 2.4, "red", b=1)
        s.r(d * 5 - 2, 11, 4, 5, "iron", b=0.8), s.r(d * 5 - 3.4, 15, 7, 3.6, m, b=1.2, rad=1.2)
    s.r(-8, -2, 16, 14, m, b=2.4, rad=2), s.r(-5, 1.4, 10, 6.6, "bone", b=0.8, rad=1), s.l(-3, 6, 1.6, 3, 0.9, "red", b=0), s.d(-4, 9, "#ffd23d", 2, 2), s.d(0, 9, "#5aff9a", 2, 2)
    s.r(-9, -14, 18, 11, m, b=2.4, rad=2.4), _faccia(s, 0, -9.4, 1, dead), s.r(-3.4, -5.6, 6.8, 1.4, "ink", b=0)


@o
def rbh(s, a):
    """La testa a televisorino."""
    for d in (-1, 1):
        s.l(d * 1.5, -9, d * 8, -17, 1.3, "silver", b=0.2), s.e(d * 8.4, -17.6, 1.8, 1.8, "gold", b=0.8)
    s.r(-15, -10, 30, 23, a or "violet", b=3, rad=3), s.r(-12, -7, 19, 16, "screen", b=0.8, rad=2.4), s.e(11, -3, 2, 2, "gold", b=0.8), s.e(11, 3, 2, 2, "gold", b=0.8), s.r(-9, 13, 5, 3, "iron", b=0.8), s.r(4, 13, 5, 3, "iron", b=0.8)
    for x in (-7, 0):
        s.d(x, -2, "#8affd8", 3, 4)
    s.d(-5, 5, "#8affd8", 6, 1)


@o
def canh(s, a):
    """Il barattolo del caffè con due bottoni per occhi."""
    s.r(-11, -12, 22, 26, a or "bone", b=3, rad=1.6), s.r(-12.4, -15, 24.8, 4.6, "silver", b=1.4, rad=1.4), s.r(-11, 6, 22, 5, "red", b=0.8), s.r(-12, 12, 24, 3, "silver", b=1.1, rad=1)
    for d, m in ((-1, "blue"), (1, "red")):
        s.e(d * 5, -3, 4, 4, m, b=1), s.d(d * 5 - 2, -4, "#fff8e0", 1, 1), s.d(d * 5 + 1, -4, "#fff8e0", 1, 1), s.d(d * 5 - 2, -1, "#fff8e0", 1, 1), s.d(d * 5 + 1, -1, "#fff8e0", 1, 1)


@o
def boxp(s, a):
    """La scatola dei pezzi, che non si chiude."""
    s.l(-7, 0, -10, -13, 2.2, "steel", b=0.8), s.p([(-13, -12), (-10, -17), (-6, -13), (-9, -10)], "red", b=1), s.path([(5 + cos(i * 0.9) * 3.4, 0 - i * 1.05) for i in range(15)], 1.6, "silver", b=0.3), s.e(-1, -5, 5.2, 5.2, "gold", b=1.4), s.e(-1, -5, 1.9, 1.9, "dark", b=0)
    s.p([(-15, 0), (15, 0), (13, 16), (-13, 16)], a or "wood", b=2.2), s.p([(-15, 0), (-19, -5), (-6, -2), (-3, 1)], "sand", b=0.9), s.p([(15, 0), (19, -4), (9, -2), (6, 1)], "sand", b=0.9), s.r(-6, 5, 12, 6, "paper", b=0.4), s.l(-4, 8, 4, 8, 1, "ink", b=0)


@o
def cartw(s, a):
    """La rotella di un carrello, quella che gira per conto suo."""
    s.r(-8, -16, 16, 5, "silver", b=1.4, rad=1), s.r(-2.4, -12, 4.8, 6, "steel", b=1), s.p([(-7, -7), (7, -7), (10, 7), (5, 7), (0, -1), (-5, 7), (-10, 7)], a or "blue", b=1.8), s.e(0, 7, 10, 10, "black", b=2.6), s.e(0, 7, 5, 5, "silver", b=1.6), s.e(0, 7, 1.7, 1.7, "dark", b=0)


@o
def btns(s, a):
    """Tre bottoni spaiati."""
    for x, y, r, m in ((-6, -6, 8.4, "blue"), (7, -1, 7.4, "red"), (-2, 9, 7, "gold")):
        s.e(x, y, r, r, m, b=1.6), s.e(x, y, r - 2.6, r - 2.6, m, b=0.5, t=-0.35)
        for dx, dy in ((-2, -2), (1, -2), (-2, 1), (1, 1)):
            s.d(x + dx, y + dy, "#1a1828", 1, 1)


@o
def pnts(s, a):
    """Un barattolo di vernice che cola."""
    m = a or "teal"
    s.a(0, -7, 11, pi, 2 * pi, 1.5, "silver", b=0.3), s.r(-11, -8, 22, 23, "silver", b=3, rad=1.6), s.r(-11, -2, 22, 10, "paper", b=0.8), s.e(0, -8, 11, 4, m, b=1)
    s.p([(-9, -8), (-3, -8), (-3, 4), (-5, 7), (-7, 3), (-9, 0)], m, b=1), s.e(4, 3, 3.6, 3.6, m, b=0.8)


@o
def oilc(s, a):
    """L'oliatore, con una goccia in punta."""
    m = a or "red"
    s.p([(-12, 14), (12, 14), (8, 0), (-8, 0)], m, b=2.6), s.r(-5, -5, 10, 5, m, b=1.4, rad=1), s.l(0, -5, 13, -15, 2.4, "silver", b=0.8), s.a(-9, 5, 6, pi * 0.5, pi * 1.5, 2, "steel", b=0.6), s.p([(15, -14), (17.4, -9), (15, -7), (12.8, -9)], "yellow", b=0.8), s.r(-5, 5, 10, 5, "paper", b=0.3)


@o
def sprg(s, a):
    """Una molla."""
    s.r(-10, -16, 20, 3.4, "steel", b=1.2, rad=1), s.r(-10, 13, 20, 3.4, "steel", b=1.2, rad=1), s.path([(sin(i * 0.52) * 9, -12 + i * 0.5) for i in range(50)], 2.6, a or "silver", b=0.9)


@o
def bent3(s, a):
    """Tre viti storte."""
    for x, d, m in ((-9, -2, "gold"), (0, 3, "silver"), (9, -3, "copper")):
        s.path([(x, -9), (x + d * 0.2, -3), (x + d, 4), (x + d * 0.4, 13)], 3.2, m, b=0.9), s.e(x, -11, 4.4, 3, m, b=1.2), s.d(x - 2, -12, "#1a1828", 5, 1)


@o
def barsr(s, a):
    """Sei barre, una più alta dell'altra."""
    for i, (h, m) in enumerate(((12, "green"), (18, "orange"), (22, "cyan"), (15, "violet"), (26, "yellow"), (30, "pink"))):
        s.r(-15 + i * 5.2, 14 - h, 4.2, h, a or m, b=1)
    s.r(-17, 14, 34, 2.4, "iron", b=0.6)


@o
def bench(s, a):
    """Una panchina."""
    for y in (-6, -1):
        s.r(-16, y, 32, 3.6, a or "wood", b=1)
    s.p([(-17, 5), (17, 5), (18, 8.6), (-18, 8.6)], a or "wood", b=1.2)
    for x in (-12, 12):
        s.l(x, -7, x, 5, 2, "iron", b=0.6), s.l(x, 8, x, 15, 2.4, "iron", b=0.7), s.l(x - 3, 15, x + 3, 15, 1.8, "iron", b=0.4)


@o
def pincr(s, a):
    """La chela del luna park."""
    s.l(0, -18, 0, -9, 2.6, "silver", b=0.8), s.r(-6, -10, 12, 6, a or "red", b=1.6, rad=2)
    for d in (-1, 1):
        s.path([(d * 3, -4), (d * 12, 2), (d * 10, 9), (d * 3.4, 14)], 3, "steel", b=1)
    s.l(0, -4, 0, 6, 2.4, "steel", b=0.9)


@o
def windk(s, a):
    """La chiave a molla."""
    m = a or "gold"
    for d in (-1, 1):
        s.e(d * 8.5, -7, 8, 7, m, b=2.4), s.e(d * 8.5, -7, 3.6, 3, "dark", b=0)
    s.e(0, -6, 3, 3, m, b=1), s.r(-2.4, -4, 4.8, 18, "silver", b=1.2), s.r(-5, 13, 10, 3.4, "steel", b=1, rad=1)


@o
def doorb2(s, a):
    """Lo zerbino con una testa che spunta."""
    s.r(-13, -18, 26, 30, "wood", b=2), s.r(-9, -14, 18, 26, "dark", b=0.3), s.r(-6, -5, 12, 9, "teal", b=1.6, rad=2), _faccia(s, 0, -1, 0.75), s.r(-6, 4, 12, 8, "teal", b=1.4), s.p([(-16, 12), (16, 12), (18, 17), (-18, 17)], a or "red", b=1)


@o
def tcup(s, a):
    """La tazza da tè, fumante."""
    for x in (-5, 1, 7):
        s.path([(x + sin(i * 0.7) * 1.6, -6 - i * 1.1) for i in range(9)], 1.4, "white", b=0)
    s.a(11, 3, 5, -pi / 2, pi / 2, 2.2, a or "white", b=0.6), s.p([(-12, -3), (12, -3), (8, 11), (-8, 11)], a or "white", b=2.6), s.e(0, -3, 12, 3, "brown", b=0.6), s.e(0, 14, 16, 3.2, "blue", b=1), s.e(-2, 4, 2.4, 2.4, "red", b=0.4)


@o
def marbl(s, a):
    """Una biglia con dentro un'onda."""
    s.e(0, 0, 14, 14, a or "glass", b=5), s.path([(-9, 4), (-4, -3), (1, 2), (6, -5), (9, -3)], 3.6, "orange", b=0.5), s.path([(-7, 7), (-2, 2), (4, 6), (8, 1)], 2, "white", b=0.2), s.d(-7, -8, "#ffffff", 4, 2), s.d(-8, -6, "#ffffff", 2, 3)


@o
def shelr(s, a):
    """La mensola dei cimeli."""
    m = a or "wood"
    for y in (-2, 13):
        s.r(-17, y, 34, 3, m, b=1)
    s.e(-11, -6, 3.8, 3.8, "gold", b=1.2), s.r(-5, -11, 5, 9, "cyan", b=1), s.p([(4, -2), (8, -10), (12, -2)], "red", b=1), s.r(-14, 5, 7, 8, "violet", b=1), s.e(-1, 9, 4, 4, "glass", b=1.4), s.l(6, 12, 12, 3, 2.2, "silver", b=0.6), s.e(13, 3, 2.4, 2.4, "gold", b=0.8)


@o
def foldn(s, a):
    """Un biglietto piegato in quattro."""
    s.p([(-14, -10), (0, -13), (0, 11), (-14, 13)], a or "paper", b=0.8), s.p([(0, -13), (14, -10), (14, 13), (0, 11)], a or "paper", b=0.8, t=-0.18)
    for y, x in ((-6, 10), (-2, 8), (2, 10), (6, 5)):
        s.l(-11, y + 1, -11 + x, y, 1, "ink", b=0)
    s.l(3, -6, 11, -5, 1, "ink", b=0), s.l(3, -2, 9, -1, 1, "ink", b=0), s.e(8, 6, 2.6, 2.6, "red", b=0.4)


@o
def gratr(s, a):
    """La griglia di un condotto, con due occhi dietro."""
    s.r(-16, -14, 32, 28, a or "steel", b=2.6, rad=1.6), s.r(-12, -10, 24, 20, "ink", b=0)
    for x in (-5, 3):
        s.d(x, -3, "#8affd8", 3, 3)
    for y in (-8, -5, 1, 4, 7):
        s.r(-12, y, 24, 1.6, "silver", b=0.5)
    for x, y in ((-14, -12), (13, -12), (-14, 11), (13, 11)):
        s.d(x, y, "#ffe8a8", 2, 2)


@o
def tmap(s, a):
    """La pianta di un posto, a caselle."""
    s.r(-15, -15, 30, 30, "dark", b=0.6, rad=1)
    W = ("11101", "10111", "11010", "01111", "11001")
    for j, r in enumerate(W):
        for i, c in enumerate(r):
            if c == "1":
                s.r(-13.4 + i * 5.5, -13.4 + j * 5.5, 4.8, 4.8, a or "sand", b=0.7)
    s.d(-12, 9, "#5aff9a", 3, 3), s.d(10, -12, "#ffd23d", 3, 3), s.d(0, -1, "#5ac8ff", 3, 3)


@o
def torcr(s, a):
    """La torcia di chi fa la ronda."""
    s.p([(0, -2), (18, -14), (18, 10)], "yellow", b=0, flat=True), s.p([(-3, -6), (4, -9), (4, 5), (-3, 2)], "silver", b=1.4), s.r(-17, -5, 15, 6, a or "navy", b=1.6, rad=1.4), s.d(-11, -5, "#ff5a4a", 3, 1), s.e(4, -2, 1.8, 7, "white", b=0.4)


@o
def lemb(s, a):
    """Un limone che fa da pila."""
    s.e(0, 3, 14, 10.5, a or "yellow", b=4), s.p([(12, 0), (18, 3), (12, 6)], a or "yellow", b=1), s.r(-7, -11, 3, 10, "copper", b=0.8), s.r(3, -11, 3, 10, "silver", b=0.8), s.path([(-5.5, -11), (-9, -16), (-15, -12)], 1.5, "red", b=0.2), s.path([(4.5, -11), (8, -16), (15, -13)], 1.5, "blue", b=0.2)


@o
def cmdq(s, a):
    """La fila dei comandi."""
    for i, k in enumerate("uur"):
        x = -12 + i * 12
        s.r(x - 5.4, -6, 10.8, 12, a or ("blue", "teal", "orange")[i], b=1.6, rad=1.4)
        s.p([(x, -3.6), (x + 3.6, 2.6), (x - 3.6, 2.6)] if k == "u" else [(x + 3.6, 0), (x - 2.6, -3.6), (x - 2.6, 3.6)], "white", b=0.2)


@o
def paph(s, a):
    """Il cappello di carta di giornale."""
    s.p([(-18, 9), (0, -15), (18, 9)], a or "paper", b=1.4), s.p([(-18, 9), (18, 9), (15, 14), (-15, 14)], "white", b=0.9), s.l(0, -14, 0, 8, 0.8, "grey", b=0)
    for y, x in ((-3, 4), (1, 7), (5, 10)):
        s.l(-x, y, -2, y, 1, "slate", b=0), s.l(2, y, x, y, 1, "slate", b=0)


@o
def clashr(s, a):
    """Due robot fronte contro fronte."""
    for d, m in ((-1, "teal"), (1, a or "orange")):
        s.r(d * 10 - 6, 1, 12, 11, m, b=1.8, rad=1.6), s.r(d * 8 - 6, -11, 12, 10, m, b=1.8, rad=2), s.d(round(d * 5) - 1, -8, "#fff8d0", 2, 3), s.r(d * 12 - 2.4, 12, 5, 4, "iron", b=0.8), s.r(d * 7 - 2.4, 12, 5, 4, "iron", b=0.8), s.l(d * 9, 5, d * 1.5, 3, 2.4, "steel", b=0.6)
    for i in range(5):
        t = -pi / 2 + (i - 2) * 0.5
        s.l(cos(t) * 3, -12 + sin(t) * 2, cos(t) * 7, -12 + sin(t) * 6, 1.5, "yellow", b=0)


@o
def ringp(s, a):
    """La pedana, con le corde."""
    for x in (-15, 15):
        s.r(x - 1.8, -11, 3.6, 18, "red", b=1), s.e(x, -12, 2.6, 2.2, "gold", b=0.8)
    for y in (-8, -3):
        s.l(-14, y, 14, y, 1.3, "white", b=0.2)
    s.p([(-14, 3), (14, 3), (18, 9), (-18, 9)], a or "wood", b=1), s.r(-18, 9, 36, 6, "navy", b=1)
    for i in range(5):
        s.d(-13 + i * 6, 11, "#ffd23d", 2, 2)


@o
def gongr(s, a):
    """Il gong."""
    s.l(-15, 16, -15, -14, 2.6, "wood", b=0.8), s.l(15, 16, 15, -14, 2.6, "wood", b=0.8), s.l(-17, -14, 17, -14, 2.8, "wood", b=0.8), s.l(-6, -13, -6, -7, 1, "bone", b=0), s.l(6, -13, 6, -7, 1, "bone", b=0), s.e(0, 2, 11.5, 11.5, a or "gold", b=2.4), s.e(0, 2, 5, 5, a or "gold", b=1.6, t=0.15), s.l(6, 14, 14, 5, 1.8, "brown", b=0.3), s.e(5, 14, 3, 3, "red", b=1)


@o
def rams(s, a):
    """La testa d'ariete."""
    for d in (-1, 1):
        s.path([(d * 5, -8), (d * 13, -11), (d * 17, -3), (d * 13, 4), (d * 9, 1), (d * 11, -3)], 4, "gold", b=1.3)
    s.p([(-8, -9), (8, -9), (6, 6), (3, 14), (-3, 14), (-6, 6)], a or "steel", b=2.6), s.e(0, 12, 3.4, 2.6, "iron", b=0.8), s.d(-5, -3, "#ff5a4a", 3, 2), s.d(3, -3, "#ff5a4a", 3, 2)


@o
def scorb(s, a):
    """Il tabellone dei punti."""
    s.r(-17, -11, 34, 22, a or "navy", b=2, rad=1.4), s.r(-14, -8, 13, 14, "ink", b=0), s.r(1, -8, 13, 14, "ink", b=0), s.t(-7.5, -1, "3", "#ffd23d", k=2), s.t(7.5, -1, "1", "#ff7a5a", k=2), s.l(-11, 11, -11, 17, 2, "iron", b=0.4), s.l(11, 11, 11, 17, 2, "iron", b=0.4)


@o
def seesw(s, a):
    """Un'asse in bilico su una biglia, con un robot in cima."""
    s.e(0, 11, 5.6, 5.6, "red", b=1.8), s.l(-16, 8, 16, 1, 3, a or "wood", b=0.9), s.r(3, -8, 10, 8, "teal", b=1.4, rad=1.4), s.r(2, -17, 12, 9, "teal", b=1.4, rad=1.8), _faccia(s, 8, -13, 0.7), s.l(3, -5, -3, -8, 1.8, "steel", b=0.4), s.l(13, -5, 18, -9, 1.8, "steel", b=0.4)


@o
def icecubr(s, a):
    """Un frigorifero che cade."""
    s.p([(-14, 0), (2, -16), (15, -3), (-1, 13)], a or "white", b=2.6), s.l(-7, -7, 6, 6, 1.4, "grey", b=0), s.l(-8, -2, -5, 1, 1.8, "steel", b=0.3), s.l(-13, 16, 14, 16, 1.6, "iron", b=0.2)
    for x in (-14, 9, 14):
        s.l(x, 13, x + (2 if x > 0 else -2), 9, 1.4, "yellow", b=0)


@o
def coland(s, a):
    """Lo scolapasta, che è il trofeo della Lega."""
    m = a or "silver"
    for d in (-1, 1):
        s.a(d * 14, -3, 4.4, 0, 2 * pi, 2, m, b=0.6)
    s.p([(-14, -5), (14, -5), (11, 5), (5, 10), (-5, 10), (-11, 5)], m, b=3), s.r(-15.4, -8, 30.8, 3.6, m, b=1.2, rad=1.4), s.r(-6, 10, 12, 4, m, b=1, rad=1)
    for y, n in ((-2, 5), (2, 4), (6, 3)):
        for i in range(n):
            s.d(round(-(n - 1) * 2.5 + i * 5) - 1, y, "#3a3450", 2, 2)


@o
def forkr(s, a):
    """Due forchette incrociate."""
    for d in (-1, 1):
        s.l(d * 11, 15, -d * 4, -5, 2.6, a or "silver", b=0.8)
        for k in (-1, 0, 1):
            s.l(-d * 4 + k * 2.6, -5 + d * k * 1.4, -d * 9 + k * 2.6, -15 + d * k * 1.4, 1.6, a or "silver", b=0.4)
