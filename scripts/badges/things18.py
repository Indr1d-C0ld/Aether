"""Gli oggetti delle icone, diciottesima parte: le orbite. Satelliti, antenne, la cupola, la cascata, la Rondine, le stazioni dei numeri."""
from math import cos, pi, sin

from things17 import SILENT, O, o  # noqa: F401


@o
def satl(s, a):
    """Un satellite di sbieco, con i pannelli; dead: spento, storto e ammaccato."""
    dead = a == "dead"
    m, p = ("brown", "slate") if dead else (a or "gold", "blue")
    s.l(-15, 7, 15, -7, 2, "silver", b=0.5)
    for k in (-1, 1):
        x, y = k * 11, -k * 5
        if dead and k == 1:
            s.p([(6, -7), (13, -12), (15, -6), (9, -2)], p, b=1.2)
        else:
            s.p([(x - 6, y - 2.4), (x + 2.6, y - 6.6), (x + 6, y + 2.4), (x - 2.6, y + 6.6)], p, b=1.4), s.l(x - 4, y + 2, x + 4, y - 2, 0.9, "cyan" if not dead else "grey", b=0, c=0), s.l(x - 1.8, y - 4.2, x + 1.8, y + 4.2, 0.9, "cyan" if not dead else "grey", b=0, c=0)
    s.p([(-5, -3), (2, -7), (6, 2), (-1, 6)], m, b=2.6), s.l(1, 5, 5, 13, 1.4, "silver", b=0.2), s.e(6, 14, 3.4, 2.6, "white", b=1.4)
    if not dead:
        s.d(0, -2, "#fff8c0", 2, 2)


@o
def quad(s, a):
    """L'antenna a pettine, che guarda in su."""
    s.l(0, 2, 0, 18, 2.4, "iron", b=0.8), s.l(-14, 9, 14, -9, 2.2, a or "orange", b=0.8)
    for i in range(6):
        x, y, k = -13 + i * 5.2, 8.4 - i * 3.3, 7.4 - i * 0.8
        s.l(x - k * 0.5, y - k * 0.86, x + k * 0.5, y + k * 0.86, 1.6, "gold" if i == 1 else "silver", b=0.3)
    s.r(-7, 15, 14, 3.4, "iron", b=1.2, rad=1)


@o
def spir(s, a):
    """L'antenna a molla."""
    s.r(-9, 10, 18, 3, "silver", b=1), s.l(0, 12, 0, 19, 2.4, "iron", b=0.8), s.l(0, -17, 0, 10, 1.8, "bone", b=0.5)
    s.path([(cos(i * 0.62) * 7.4, 8 - i * 0.52) for i in range(46)], 2.2, a or "copper", b=0.7)


@o
def pdom(s, a):
    """La cupola con la strada di un passaggio, e il cerchio dell'antenna."""
    s.e(0, 0, 18, 18, "gold", b=2.4), s.e(0, 0, 15.4, 15.4, "navy", b=0.8), s.a(0, 0, 9.6, 0, 360, 0.9, "slate", b=0, c=0), s.l(-15, 0, 15, 0, 0.8, "slate", b=0, c=0), s.l(0, -15, 0, 15, 0.8, "slate", b=0, c=0)
    s.path([(-13, 7), (-6, -2), (3, -6), (12, -8)], 1.4, "yellow", b=0, c=0), s.a(3, -6, 5.6, 0, 360, 1.4, a or "green", b=0.2, c=0), s.e(3, -6, 2, 2, "white", b=0.6)


@o
def wfal(s, a):
    """La cascata: una riga chiara che scivola, e l'ago."""
    s.r(-17, -16, 34, 32, "iron", b=1.8, rad=2), s.r(-14.4, -13.4, 28.8, 26.8, "navy", b=0.4)
    for i in range(34):
        s.d(-14 + (i * 37) % 28, -13 + (i * 17) % 26, "#2c4a7a", 1, 1)
    s.path([(-9 + 18 / (1 + 2.718 ** (-(i - 6) * 0.7)), -13 + i * 2.2) for i in range(13)], 2.4, a or "green", b=0.2, c=0), s.l(1, -13, 1, 13, 0.9, "red", b=0, c=0)


@o
def qsls(s, a):
    """La cartolina di chi ascolta: la Terra, un satellite, il bollo."""
    s.r(-18, -13, 36, 26, a or "white", b=1.6, rad=1), s.r(-16, -11, 32, 22, "navy", b=0.4), s.put((s.M_e(-4, 16, 18, 12)) & s.M_r(-16, -11, 32, 22), "blue", 1.4, c=0), s.put((s.M_e(-8, 9, 6, 3)) & s.M_r(-16, -11, 32, 22), "green", 0.6, c=0)
    s.r(-7, -5, 5, 5, "gold", b=0.8, c=0), s.r(-13, -4, 5, 3, "cyan", b=0.4, c=0), s.r(-1, -4, 5, 3, "cyan", b=0.4, c=0), s.r(9, -10, 6, 7, "red", b=0.6, c=0)
    for x, y in ((-12, -9), (4, -8), (13, 2), (6, 1)):
        s.d(x, y, "#ffffff", 1, 1)


@o
def strp(s, a):
    """Una fotografia a strisce: una sta ancora fuori posto."""
    s.r(-18, -14, 36, 28, "ink", b=1, rad=1)
    for i in range(6):
        y = 0 if a == "ok" or i != 3 else -5
        x = -17 + i * 5.7
        s.r(x, -13 + y, 5, 26, "blue", b=0.5, c=0), s.r(x, -1 + y - 3 * sin(i * 0.9), 5, 8 + 2 * cos(i), "green", b=0.4, c=0), s.r(x, 1 + y - 3 * sin(i * 0.9), 5, 2, "sand", b=0, c=0)


@o
def swal(s, a):
    """La Rondine: ali azzurre, becco rosso, la coda ad antenna."""
    w = a or "blue"
    s.p([(-2, -1), (6, -18), (13, -15), (5, 1)], w, b=1.8), s.p([(0, 3), (12, 16), (16, 10), (6, 1)], w, b=1.8), s.l(3, -4, 9, -15, 0.9, "cyan", b=0, c=0), s.l(5, 5, 13, 12, 0.9, "cyan", b=0, c=0)
    s.l(6, 0, 18, -4, 1.2, "silver", b=0.2), s.l(6, 1, 18, 3, 1.2, "silver", b=0.2), s.p([(-11, 0), (6, -3), (8, 2), (-9, 5)], "white", b=2), s.p([(-17, 4), (-10, -0.6), (-8.6, 5)], "red", b=1.4), s.e(-4, 0.6, 1.8, 1.8, "gold", b=0.5)


@o
def belvd(s, a):
    """Il Belvedere: moduli in croce, pannelli, un oblò acceso."""
    s.l(-18, 0, 18, 0, 2, "silver", b=0.6)
    for x in (-15, 15):
        for y in (-9, 9):
            s.r(x - 3.4, y - 7, 6.8, 14, "blue", b=0.8), s.l(x, y - 6, x, y + 6, 0.8, "cyan", b=0, c=0)
    s.r(-4, -17, 8, 34, "white", b=2.6, rad=3), s.r(-10, -4, 20, 8, "silver", b=2.4, rad=2), s.e(0, 0, 4.4, 4.4, "gold", b=1), s.e(0, 0, 2.8, 2.8, a or "yellow", b=0.4)


@o
def padn(s, a):
    """Il blocco con i gruppi di cinque cifre."""
    s.r(-13, -16, 26, 33, "paper", b=1.6), s.r(-13, -17, 26, 5, a or "red", b=1)
    for i, t in enumerate(("4625", "8180", "3307")):
        s.t(0, -8 + i * 8, t, "#2a3a6a" if i else "#a83a2a")


@o
def swrad(s, a):
    """La radio a onde corte, con la scala accesa."""
    s.r(-18, -10, 36, 24, a or "wood", b=2.6, rad=2), s.r(-15, -7, 11, 17, "sand", b=0.8), s.r(-1, -7, 16, 8, "yellow", b=0.6), s.l(6, -7, 6, 1, 1, "red", b=0, c=0)
    for i in range(5):
        s.l(-14 + i * 2.2, -6, -14 + i * 2.2, 9, 0.7, "brown", b=0, c=0)
    for x in (2, 12):
        s.e(x, 7, 2.8, 2.8, "bone", b=1.2)
    s.l(12, -10, 17, -19, 1.2, "silver", b=0.2)


@o
def metr(s, a):
    """Il metronomo."""
    s.p([(-6, -17), (6, -17), (13, 14), (-13, 14)], a or "wood", b=2.6), s.p([(-3.6, -13), (3.6, -13), (6, 6), (-6, 6)], "bone", b=0.8), s.r(-15, 13, 30, 4, "dwood", b=1.2, rad=1), s.l(0, 8, 11, -15, 1.8, "silver", b=0.3), s.r(5, -9, 6, 4.4, "gold", b=1)


@o
def cari(s, a):
    """Il carillon con la ballerina."""
    s.r(-15, 4, 30, 13, a or "dred", b=2.2, rad=1), s.r(-12, 9, 24, 1.6, "gold", b=0, c=0), s.r(15, 8, 4, 2, "gold", b=0.4), s.e(0, 4, 10, 2.6, "pink", b=0.8), s.l(0, -8, 0, 4, 1.8, "skin", b=0.2), s.p([(-8, -4), (8, -4), (3, 0), (-3, 0)], "white", b=1), s.l(0, -8, -4, -16, 1.6, "skin", b=0.1), s.l(0, -8, 4, -16, 1.6, "skin", b=0.1), s.e(0, -11, 2.6, 3, "skin", b=0.8), s.e(0, -14, 2.6, 1.8, "brown", b=0.5)
