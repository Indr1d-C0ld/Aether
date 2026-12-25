"""Gli oggetti delle icone, tredicesima parte: il furgone. Carrozzerie, strade, volante, tanica, il finestrino di una veglia, e la rivista dei tre."""
from math import cos, pi, sin

from things12 import SILENT, O, o  # noqa: F401


def _wheels(s, xs, y=11, r=5):
    for x in xs:
        s.e(x, y, r, r, "black", b=1.6), s.e(x, y, r * 0.48, r * 0.48, "silver", b=1)


@o
def panv(s, a):
    """Il furgone del pane, di fianco: cassone bombato, muso corto, una fascia."""
    m = a or "sand"
    s.r(-20, -13, 27, 23, m, b=3, rad=4), s.p([(6, -8), (13, -8), (17, 0), (20, 2), (20, 10), (6, 10)], m, b=2.4)
    s.p([(8, -6), (12, -6), (15, 0), (8, 0)], "glass", b=1), s.r(-20, 2, 40, 3, "red", b=0.8)
    s.e(-7, -5, 6.4, 3.8, "orange", b=1.6), s.l(-10, -6, -8, -3, 1, "brown", b=0.2), s.l(-6, -7, -4, -4, 1, "brown", b=0.2)
    s.d(19, 5, "#fff4c0", 2, 2), _wheels(s, (-11, 11))


@o
def icev(s, a):
    """Il furgone dei gelati, con il cono sul tetto."""
    m = a or "pink"
    s.r(-19, -8, 28, 18, "white", b=2.6, rad=2), s.r(-19, 1, 28, 9, m, b=1.4), s.p([(8, -5), (14, -5), (18, 2), (19, 10), (8, 10)], m, b=2.2), s.p([(10, -3), (13, -3), (16, 2), (10, 2)], "glass", b=1)
    s.r(-15, -5, 16, 6, "ink", b=0, c=0)
    for i in range(5):
        s.r(-16 + i * 3.8, -8, 3.8, 3, "red" if i % 2 else "white", b=0.6)
    s.p([(-7, -11), (-1, -11), (-4, -4)], "sand", b=1.2), s.e(-4, -13, 4.6, 4, m, b=1.8), s.d(-5, -17, "#dc3448", 2, 2), _wheels(s, (-11, 11))


@o
def campv(s, a):
    """Il camper con il tetto alzato e le tendine."""
    m = a or "teal"
    s.p([(-15, -9), (5, -9), (2, -17), (-15, -13)], "sand", b=1.6), s.r(-19, -9, 34, 19, "bone", b=3, rad=4), s.r(-19, 1, 35, 9, m, b=1.8, rad=2)
    for x in (-15, -5):
        s.r(x, -6, 8, 6, "glass", b=1), s.r(x, -6, 2.4, 6, "red", b=0.5), s.r(x + 5.6, -6, 2.4, 6, "red", b=0.5)
    s.p([(6, -6), (11, -6), (14, 0), (6, 0)], "glass", b=1), s.d(14, 4, "#fff4c0", 2, 2), _wheels(s, (-10, 9))


@o
def loneb(s, a):
    """Il furgone della rivista: muso tondo, due colori, antenne storte."""
    s.l(-8, -12, -10, -20, 1.2, "silver", b=0.3), s.l(2, -12, 5, -19, 1.2, "silver", b=0.3)
    s.r(-19, -12, 37, 22, "bone", b=3, rad=5), s.r(-19, 0, 38, 10, a or "slate", b=1.8, rad=2), s.l(-19, 0, 19, 0, 1.4, "silver", b=0.3)
    for x in (-15, -4):
        s.r(x, -8, 8.4, 6.4, "orange", b=1), s.l(x + 4, -8, x + 4, -2, 1, "brown", b=0.2)
    s.p([(8, -8), (13, -8), (16, -1), (8, -1)], "glass", b=1), s.d(17, 4, "#fff4c0", 2, 2), s.d(-3, 4, "#ffd23d", 2, 2), s.d(-1, 6, "#ffd23d", 2, 2), _wheels(s, (-11, 10))


@o
def roadr(s, a):
    """La strada che va all'orizzonte; colore: il cielo."""
    s.r(-19, -16, 38, 15, a or "cyan", b=0), s.e(8, -6 if a in ("navy", "ink") else -5, 4 if a in ("navy", "ink") else 5, None, "ice" if a in ("navy", "ink") else "yellow", b=1.2), s.r(-19, -2, 38, 18, "dgreen", b=1)
    s.p([(-3, -2), (3, -2), (15, 16), (-15, 16)], "iron", b=1.4)
    for y, h, w in ((0, 2, 1), (4, 3, 1.6), (10, 5, 2.4)):
        s.r(-w / 2, y, w, h, "white", b=0.2)


@o
def stwh(s, a):
    """Il volante, grande come una teglia."""
    s.a(0, 0, 15, 0, 360, 4, a or "black", b=1.8)
    for q in (0.12, 0.88, 1.5):
        s.l(0, 0, cos(q * pi) * 13, sin((q if q < 1 else 0.5) * pi) * 13, 3, "silver", b=1)
    s.e(0, 1, 5.4, 5, a or "black", b=2), s.d(-1, 0, "#ffd23d", 2, 2)


@o
def odo(s, a):
    """Il contachilometri a rulli."""
    s.r(-18, -8, 36, 16, "iron", b=2.4, rad=2)
    for i, c in enumerate(a or "00100"):
        s.r(-15.4 + i * 6.3, -5, 5.6, 10, "white" if i < 4 else "red", b=1), s.t(-12.6 + i * 6.3, 0, c, "#16141e")


@o
def jerry(s, a):
    """La tanica."""
    m = a or "red"
    s.r(-12, -10, 24, 26, m, b=3, rad=3), s.a(-3, -11, 5, 180, 360, 2.6, m, b=1), s.l(8, -10, 14, -17, 4, "yellow", b=1.2), s.l(-8, -5, 8, 11, 2, m, b=0.9), s.l(8, -5, -8, 11, 2, m, b=0.9)


@o
def tire(s, a):
    """Una gomma, vista di tre quarti."""
    s.e(0, 0, 16, 16, "black", b=3.4), s.e(0, 0, 9, 9, a or "silver", b=2), s.e(0, 0, 3, 3, "iron", b=1)
    for i in range(12):
        q = i * pi / 6
        s.l(cos(q) * 13.4, sin(q) * 13.4, cos(q) * 16, sin(q) * 16, 1.4, "ink", b=0)


@o
def airfr(s, a):
    """L'alberello profumato."""
    m = a or "green"
    s.a(0, -16, 3, 0, 360, 1, "white", b=0.2), s.p([(0, -14), (7, -5), (4, -5), (10, 3), (6, 3), (13, 12), (-13, 12), (-6, 3), (-10, 3), (-4, -5), (-7, -5)], m, b=2.4), s.r(-3, 12, 6, 5, "brown", b=1)


@o
def kmst(s, a):
    """La pietra miliare."""
    s.r(-10, -14, 20, 28, "white", b=2.6, rad=8), s.r(-10, -8, 20, 4, a or "red", b=0.8), s.t(0, 2, "KM", "#2a2838"), s.e(0, 15, 15, 3, "dgreen", b=1)


@o
def winb(s, a):
    """Il finestrino del furgone di notte: una strada, una finestra accesa del colore indicato."""
    s.r(-19, -14, 38, 27, "iron", b=2.4, rad=5), s.r(-15.6, -11, 31.2, 20.6, "navy", b=0, c=0), s.r(-13, -5, 11, 14.6, "dark", b=0.8), s.r(1, -8, 12, 17.6, "slate", b=0.8)
    s.r(4, -5, 5.4, 6, a or "yellow", b=0.8), s.d(-10, -2, "#5a6a9a", 2, 2), s.d(-6, 3, "#5a6a9a", 2, 2), s.d(-11, -9, "#ffffff", 1, 1), s.d(-2, -8, "#ffffff", 1, 1), s.r(-19, 11, 38, 4, "wood", b=1.2)


@o
def magz(s, a):
    """Un numero della rivista."""
    s.r(-12, -17, 25, 34, "bone", b=1.6), s.r(-10, -15, 21, 6, "ink", b=0, c=0), s.r(-8, -13.4, 17, 2.6, "bone", b=0), s.r(-10, -8, 21, 18, a or "teal", b=0.8)
    s.e(0.5, 0, 5, 6, "ink", b=0, c=0), s.r(-3.4, -2, 8, 2, "bone", b=0), s.r(-7, 6, 15, 4, "ink", b=0, c=0), s.r(-9, 12, 8, 2.4, "ink", b=0, c=0), s.d(7, 12, "#dc3448", 3, 2)


@o
def pressm(s, a):
    """La macchina da stampa: rulli, carta che esce, una leva."""
    s.r(-16, 5, 32, 8, "iron", b=2), s.r(-14, 13, 4, 4, "black", b=0.8), s.r(10, 13, 4, 4, "black", b=0.8), s.r(-13, -12, 5, 18, a or "dgreen", b=1.8), s.r(8, -12, 5, 18, a or "dgreen", b=1.8)
    s.r(-9, -10, 18, 6, "silver", b=2.4), s.r(-9, -2, 18, 6, "black", b=2.4), s.p([(-6, 2), (6, 2), (9, 13), (-9, 13)], "paper", b=1), s.l(-4, 6, 4, 6, 1.2, "ink", b=0), s.l(-5, 9, 5, 9, 1.2, "ink", b=0)
    s.l(13, -8, 19, -15, 2, "steel", b=0.6), s.e(19, -15, 2.6, 2.6, "red", b=1.2)


@o
def d20(s, a):
    """Il dado di Ringo, con il suo numero."""
    m = a or "violet"
    pts = [(cos(-pi / 2 + i * pi / 3) * 16, sin(-pi / 2 + i * pi / 3) * 16) for i in range(6)]
    s.p(pts, m, b=3), s.p([(0, -9), (8.6, 6), (-8.6, 6)], m, b=1.6)
    for p, q in ((0, 0), (1, 1), (2, 1), (3, 1), (3, 2), (4, 2), (5, 2), (5, 0), (1, 0)):
        t = [(0, -9), (8.6, 6), (-8.6, 6)][q]
        s.l(pts[p][0] * 0.94, pts[p][1] * 0.94, t[0], t[1], 0.9, "ink", b=0)
    s.t(0, 1.6, "20", "#fff6d8")


@o
def bandt(s, a):
    """La maglietta del gruppo, con il fulmine."""
    s.p([(-7, -14), (7, -14), (18, -7), (13, 0), (10, -2), (10, 15), (-10, 15), (-10, -2), (-13, 0), (-18, -7)], a or "black", b=2.4), s.a(0, -14, 5, 0, 180, 1.6, "ink", b=0)
    s.p([(2, -7), (-5, 3), (-1, 3), (-3, 11), (5, 0), (1, 0)], "yellow", b=1)


@o
def rollr(s, a):
    """Il rullo da carrozziere e la sua striscia."""
    m = a or "magenta"
    s.p([(-17, -3), (3, -3), (3, 13), (0, 10), (-3, 15), (-7, 11), (-11, 16), (-14, 11), (-17, 13)], m, b=1.4), s.r(-18, -13, 24, 10, m, b=3, rad=3), s.path([(6, -8), (13, -8), (13, 0), (9, 3)], 2, "steel", b=0.7), s.r(6.4, 3, 5, 14, "wood", b=1.4, rad=1)


@o
def ferry(s, a):
    """Il traghetto, con la bocca aperta."""
    s.p([(-19, 1), (18, 1), (14, 11), (-15, 11)], a or "navy", b=2.6), s.r(-14, -6, 24, 7, "white", b=1.8), s.r(-9, -12, 12, 6, "white", b=1.4), s.r(5, -15, 5, 9, "red", b=1.4), s.d(6, -13, "#1a1828", 3, 2)
    for i in range(6):
        s.d(-12 + i * 3.8, -4, "#2a4a7c", 2, 2)
    s.path([(-20, 13), (-14, 11), (-8, 14), (-2, 11), (4, 14), (10, 11), (16, 14), (20, 12)], 2.4, "cyan", b=0.8)


@o
def lplate(s, a):
    """La targa: quattro lettere."""
    s.r(-19, -8, 38, 16, "white", b=2, rad=2), s.r(-19, -8, 5, 16, "blue", b=0.8), s.t(2.4, 0, a or "AE51", "#1a1828"), s.d(-16, -5, "#ffd23d", 1, 1)


@o
def twov(s, a):
    """Due furgoni muso contro muso, piccoli."""
    s.r(-20, -5, 13, 11, "sand", b=2, rad=2), s.p([(-7, -2), (-4, -2), (-1, 3), (-1, 6), (-7, 6)], "sand", b=1.2), s.r(7, -5, 13, 11, "slate", b=2, rad=3), s.p([(7, -3), (4, -3), (1, 2), (1, 6), (7, 6)], "bone", b=1.2)
    for x in (-15, -5, 5, 15):
        s.e(x, 7, 2.8, 2.8, "black", b=1)


@o
def shelfv(s, a):
    """L'interno del furgone: caselle piene."""
    s.r(-19, -13, 38, 27, "iron", b=2.4, rad=3)
    for i, m in enumerate(("red", "teal", "yellow", "violet", "orange", "green", "blue", "sand")):
        x, y = -16 + (i % 4) * 8.2, -10 + (i // 4) * 11
        s.r(x, y, 7, 9.4, "dark", b=0, c=0)
        if i < int(a or 8):
            s.r(x + 1, y + 1.6, 5, 7, m, b=1.4, rad=1)


@o
def tiles(s, a):
    """Lettere sparse che cambiano ordine."""
    for i, (x, y) in enumerate(((-17, -12), (-5, -15), (7, -11), (-13, 2), (0, 0), (9, 4))):
        s.r(x, y, 10, 10, "bone", b=1.6, rad=1), s.t(x + 5, y + 5, (a or "RETICO")[i], "#2a1c30")
