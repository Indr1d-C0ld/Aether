"""Gli oggetti delle icone, sedicesima parte: il registro. Quadranti, valvole, bobine, diapason, pennini, planetari."""
from math import cos, pi, sin

from things15 import SILENT, O, o  # noqa: F401


@o
def gaug(s, a):
    """Un indicatore ad ago; l'argomento è la vernice."""
    m = {"brass": "gold"}.get(a, a) or "black"
    s.r(-17, -13, 34, 27, m, b=2.2, rad=3), s.r(-13, -10, 26, 16, "paper", b=0.7)
    for i in range(9):
        t = -1.05 + i * 0.262
        s.d(round(sin(t) * 12), round(5 - cos(t) * 13), "#c02838" if i > 6 else "#3a3024", 1, 2)
    s.a(0, 5, 9.6, 215, 325, 1, "ink", b=0, c=0), s.l(0, 5, 6, -6, 1.7, "red", b=0.3), s.e(0, 5, 3, 2.4, "ink", b=1), s.r(-6, 9, 12, 3, "white", b=0.4)
    for x in (-14, 14):
        s.d(x, 10, "#f0f4fa", 1, 1)


@o
def nixt(s, a):
    """Tre valvole con la cifra accesa."""
    for i, n in enumerate(a or "042"):
        x = -12 + i * 12
        s.r(x - 5, -12, 10, 22, "dark", b=1.6, rad=4), s.r(x - 1, -16, 2, 5, "silver", b=0.5), s.t(x, -5, n, "#ff9a3a", 2), s.l(x - 3.4, -9, x - 3.4, 6, 1, "glass", b=0, c=0)
    s.r(-18, 9, 36, 7, "wood", b=1.6, rad=1)


@o
def reelt(s, a):
    """Due bobine e il nastro in mezzo."""
    m = a or "silver"
    s.r(-18, -12, 36, 25, "slate", b=2, rad=2)
    for x, k in ((-8.6, 5.6), (8.6, 7)):
        s.e(x, -2, 8, 8, "ink", b=0.6), s.e(x, -2, k, k, "brown", b=0.6)
        for i in range(3):
            t = i * 2 * pi / 3 + 0.4
            s.l(x, -2, x + cos(t) * 6.6, -2 + sin(t) * 6.6, 2.4, m, b=0.6)
        s.e(x, -2, 2, 2, "white", b=0.6)
    s.l(-6, 6, 6, 6, 1.2, "brown", b=0, c=0), s.r(-3, 5, 6, 5, "iron", b=1), s.d(14, 9, "#ff4a5a", 2, 2)


@o
def forkt(s, a):
    """Il diapason, con le onde."""
    m = a or "silver"
    s.a(0, 0, 6.4, 0, 180, 3.4, m, b=1), s.l(-6.4, 0, -6.4, -16, 3.4, m, b=1), s.l(6.4, 0, 6.4, -16, 3.4, m, b=1), s.l(0, 6, 0, 15, 3.4, m, b=1), s.e(0, 16, 2.8, 2.8, m, b=1.4)
    for k in (11, 15):
        s.a(0, -8, k, 150, 210, 1.3, "cyan", b=0, c=0), s.a(0, -8, k, -30, 30, 1.3, "cyan", b=0, c=0)


@o
def striprt(s, a):
    """Il foglio del pennino, con la curva."""
    s.r(-17, -13, 34, 26, "paper", b=0.8)
    for i in range(6):
        s.d(-15 + i * 6, -11, "#6a6250", 2, 1), s.d(-15 + i * 6, 11, "#6a6250", 2, 1)
    for x in range(-13, 16, 5):
        s.l(x, -8, x, 8, 0.7, "sand", b=0, c=0)
    s.path([(-15, 5), (-10, 1), (-6, 3), (-1, -5), (4, 0), (8, -6)], 1.8, {"paper": "navy", None: "red"}.get(a, a), b=0), s.l(8, -6, 17, -14, 1.8, "ink", b=0.3), s.e(17, -14, 2.2, 2.2, "silver", b=1)


@o
def thermt(s, a):
    """Un termometro da parete."""
    s.r(-7, -18, 14, 36, a or "wood", b=1.8, rad=3), s.r(-4.6, -15, 9.2, 28, "white", b=0.4), s.r(-1.6, -13, 3.2, 22, "glass", b=0.4), s.l(0, -4, 0, 9, 2, "red", b=0), s.e(0, 10, 3.6, 3.6, "red", b=1.8)
    for i in range(5):
        s.d(3, -12 + i * 4, "#3a3a4a", 2, 1)


@o
def hourg(s, a):
    """Una clessidra che brilla."""
    m = a or "cyan"
    s.p([(-9, -13), (9, -13), (1.4, 0), (9, 13), (-9, 13), (-1.4, 0)], "dark", b=1), s.p([(-6.4, -8), (6.4, -8), (0.8, -1), (-0.8, -1)], m, b=1), s.p([(-7, 12), (7, 12), (3, 6), (-3, 6)], m, b=1), s.l(0, -1, 0, 8, 1.2, m, b=0, c=0)
    for y in (-15, 15):
        s.r(-12, y - 2.4, 24, 4.8, "gold", b=1.6, rad=1)
    s.l(-11, -13, -11, 13, 1.8, "gold", b=0.5), s.l(11, -13, 11, 13, 1.8, "gold", b=0.5), s.d(-5, -11, "#ffffff", 1, 3)


@o
def segd(s, a):
    """Un display a segmenti."""
    s.r(-18, -10, 36, 21, "sand", b=2.2, rad=2), s.r(-15, -7, 30, 12, "ink", b=0.4), s.t(0, -5.4, a or "888", "#ff4a5a", 2), s.r(-7, 7, 14, 2.6, "white", b=0.3)


@o
def wallg(s, a):
    """Una parete di strumenti: sei, piccoli."""
    s.r(-18, -15, 36, 30, a or "slate", b=1.6, rad=1)
    for i in range(6):
        x, y = -11 + i % 3 * 11, -7 + i // 3 * 14
        if i in (0, 4):
            s.e(x, y, 4.6, 4.6, "white", b=0.8), s.l(x, y + 1, x + 2.4, y - 2.4, 1.3, "red", b=0, c=0)
        elif i in (1, 5):
            s.r(x - 4.6, y - 3.4, 9.2, 7, "ink", b=0.5), s.t(x, y - 2, "42" if i == 1 else "07", "#ff6a4a" if i == 1 else "#4affa0")
        elif i == 2:
            s.e(x, y, 4.6, 4.6, "ink", b=0.5), s.a(x, y, 2.8, 0, 300, 1, "green", b=0, c=0), s.d(x, y, "#b8ffd0", 1, 1)
        else:
            for k in range(4):
                s.l(x - 3.6 + k * 2.4, y + 4, x - 3.6 + k * 2.4, y + 4 - (3, 6, 5, 8)[k], 1.5, "gold", b=0, c=0)


@o
def bboxr(s, a):
    """La scatola nera, che nera non è."""
    m = a or "orange"
    s.r(-15, -9, 30, 20, m, b=2.6, rad=2), s.a(0, -9, 6, 180, 360, 2.4, "iron", b=0.8), s.r(-10, -4, 20, 4, "white", b=0.3), s.r(-10, 3, 20, 3, "white", b=0.3), s.e(9.5, 7.4, 2, 2, "red", b=1)
    for x in (-12, 12):
        for y in (-6, 8):
            s.d(x, y, "#3a2010", 1, 1)


@o
def wavef(s, a):
    """L'oscilloscopio con due onde che battono."""
    m = a or "green"
    s.r(-18, -13, 36, 26, "iron", b=2, rad=2), s.r(-15, -10, 30, 20, "screen", b=0.4)
    s.curve(lambda t: (t, sin(t * 1.5) * 8 * abs(cos(t / 4.8))), -14, 14, 1.5, m, n=70, b=0)


@o
def podiu(s, a):
    """Il podio: su tutti e tre i gradini c'è la stessa persona."""
    m = a or "blue"
    for x, y, n in ((-12, 4, "2"), (0, -2, "1"), (12, 7, "3")):
        s.r(x - 6, y, 12, 16 - y, "silver" if x else "gold", b=1.2), s.t(x, y + 3, n, "#3a3024"), s.r(x - 3, y - 7, 6, 7, m, b=1.2, rad=1), s.e(x, y - 10, 3, 3, "skin", b=1.6)


@o
def radr(s, a):
    """Lo schermo radar con la sagoma di chi sei."""
    m = a or "green"
    s.e(0, 0, 17, 17, "iron", b=2), s.e(0, 0, 14.6, 14.6, "screen", b=0.5), s.a(0, 0, 9.6, 0, 360, 0.8, "teal", b=0, c=0)
    q = [13, 7, 10, 4, 12, 8, 5, 9]
    pts = [(sin(i * pi / 4) * r, -cos(i * pi / 4) * r) for i, r in enumerate(q)]
    for x, y in pts:
        s.l(0, 0, x, y, 0.7, "teal", b=0, c=0)
    s.path(pts + pts[:1], 1.7, m, b=0)
    for x, y in pts:
        s.d(round(x), round(y), "#ffffff", 1, 1)


@o
def drumb(s, a):
    """Il barografo: un tamburo, un foglio, un braccio."""
    s.r(-18, 10, 36, 6, a or "wood", b=1.6, rad=1), s.r(-12, -12, 20, 21, "paper", b=3.4), s.r(-13, -14, 22, 3, "gold", b=1), s.r(-13, 8, 22, 3, "gold", b=1)
    s.path([(-11, 2), (-7, -3), (-3, 1), (2, -6), (6, -2)], 1.6, "violet", b=0), s.l(6, -2, 15, 0, 1.6, "ink", b=0.2), s.l(15, -8, 15, 11, 2, "gold", b=0.8), s.r(11.6, 3, 7, 5, "gold", b=1)


@o
def orryp(s, a):
    """Il planetario da scrivania."""
    s.r(-9, 13, 18, 4, "gold", b=1.4, rad=1), s.l(0, 0, 0, 14, 2.2, "gold", b=0.8)
    for r in (9, 16.5):
        s.a(0, -3, r, 0, 360, 1.1, "gold", b=0.2)
    s.e(0, -3, 5, 5, "yellow", b=3), s.e(-8, -6.6, 2.6, 2.6, "blue", b=1.6), s.e(14, 6, 3.4, 3.4, "red", b=2), s.e(-12, 8.4, 3, 3, "green", b=1.8), s.e(5, -18.6, 2, 2, "silver", b=1.2)
