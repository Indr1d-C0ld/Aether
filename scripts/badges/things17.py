"""Gli oggetti delle icone, diciassettesima parte: il meteo. Anemometri, banderuole, fronti, palloni, nubi, sacchi di sabbia."""
from math import cos, pi, sin

from things16 import SILENT, O, o  # noqa: F401


@o
def anemo(s, a):
    """L'anemometro a coppe."""
    s.l(0, -6, 0, 17, 2.6, "silver", b=1), s.r(-6, 14, 12, 4, "iron", b=1.4, rad=1), s.r(-3, -1, 6, 6, "iron", b=1.4, rad=1)
    for x, y in ((-13, -6), (12, -10), (4, 0)):
        s.l(0, -7, x, y, 1.8, "steel", b=0.5)
    for x, y in ((-13, -6), (12, -10), (5, 0)):
        s.e(x, y, 5.4, 5, a or "red", b=3), s.e(x + 1.6, y + 0.6, 3, 3.2, "dred", b=0.6)
    s.e(0, -8, 2.8, 2.8, "gold", b=1.6)


@o
def vane(s, a):
    """La banderuola: un gallo e quattro direzioni."""
    m = a or "gold"
    s.l(0, -2, 0, 18, 2.2, "iron", b=0.8), s.l(-14, 8, 14, 8, 1.6, "iron", b=0.4), s.t(-15, 1, "O", "#dfe6f2"), s.t(15, 1, "E", "#dfe6f2")
    s.l(-15, -3, 14, -3, 2, m, b=0.7), s.p([(11, -7.4), (18, -3), (11, 1.4)], m, b=1.4)
    s.p([(-8, -5), (-12, -15), (-5, -11), (0, -9), (3, -17), (8, -15), (7, -9), (3, -4)], m, b=2.4), s.p([(3, -17), (4, -20), (6, -18), (8, -19), (8, -15)], "red", b=1), s.p([(8, -15), (12, -13.4), (8, -12.4)], "orange", b=0.6), s.d(6, -15, "#1a1828", 1, 1)


@o
def rainb(s, a):
    """L'arcobaleno, con una nuvola per piede."""
    for r, m in ((17, "red"), (14.6, "orange"), (12.2, "yellow"), (9.8, "green"), (7.4, "blue"), (5, "violet")):
        s.a(0, 8, r, 180, 360, 2.6, m, b=0.6, c=0)
    for x in (-11, 11):
        s.put(s.M_e(x - 4, 10, 4) | s.M_e(x + 1, 7.4, 5) | s.M_e(x + 5, 10.4, 3.6) | s.M_r(x - 5, 9.6, 11, 4.6), "white", 3)


@o
def rainc(s, a):
    """Una nuvola con quello che lascia cadere: pioggia, neve, grandine, fulmini."""
    k = a or "rain"
    s.put(s.M_e(-8, -4, 6.6) | s.M_e(0, -9, 8.4) | s.M_e(8.4, -4, 6.4) | s.M_r(-9, -4, 18, 7), "slate" if k in ("bolt", "hail") else "grey", 5)
    if k == "bolt":
        s.p([(2, 2), (-6, 11), (-1, 11), (-4, 19), (7, 8), (1.6, 8), (6, 2)], "yellow", b=1.4)
    for i, (x, y) in enumerate(((-9, 7), (-3, 11), (3, 7), (9, 11), (-6, 15), (6, 16))):
        if k == "rain":
            s.l(x + 1, y - 2.4, x - 1, y + 2.4, 1.8, "cyan", b=0.4)
        elif k == "snow":
            s.l(x - 2, y, x + 2, y, 1.2, "white", b=0, c=0), s.l(x, y - 2, x, y + 2, 1.2, "white", b=0, c=0)
        elif k == "hail":
            s.e(x, y, 2.2, 2.2, "ice", b=1.4)


@o
def cbnb(s, a):
    """Il cumulonembo con la sua incudine."""
    s.p([(-18, -15), (-11, -18), (12, -18), (18, -14), (9, -10), (4, -7), (-5, -7), (-9, -11)], "ice", b=2, c=0)
    s.put(s.M_e(-1, -5, 5.4), "white", 4, c=0), s.put(s.M_e(4, -1, 5.6), "white", 4, c=0), s.put(s.M_e(-5, 1, 5.8), "white", 4, c=0), s.put(s.M_e(7, 5, 6), "silver", 4, c=0), s.put(s.M_e(-9, 7, 5.4), "silver", 4, c=0), s.put(s.M_e(0, 6, 6.4), "silver", 4, c=0)
    s.r(-15, 9, 30, 4.4, "slate", b=1.8, rad=2, c=0), s.p([(1, 12), (-3, 16), (0, 16), (-2, 20), (4, 15), (1, 15), (3, 12)], "yellow", b=0.8)


@o
def front(s, a):
    """Un fronte sulla carta: denti blu e mezze lune rosse."""
    s.r(-18, -15, 36, 30, "teal" if a else "navy", b=1.4, rad=1), s.p([(-18, -4), (-9, -11), (1, -8), (6, 0), (-2, 9), (-12, 7)], "olive", b=1, c=0)
    c = [(-15 + i * 5, 7 - i * 1.6) for i in range(4)]
    s.path([(-16, 9), (-8, 4), (0, 1)], 2, "blue", b=0.3), s.path([(0, 1), (8, 1), (16, 6)], 2, "red", b=0.3)
    for x, y in c[:3]:
        s.p([(x, y - 1), (x + 4, y - 2.8), (x + 3, y + 3)], "cyan", b=0.4)
    for x, y in ((5, 2), (12, 4)):
        s.a(x, y, 2.4, 180, 360, 2.4, "red", b=0.3)
    s.e(0, -6, 5, 5, "red", b=1.4), s.t(0, -8, "B", "#ffffff")


@o
def isob(s, a):
    """Le isobare intorno a un'alta pressione."""
    m = a or "blue"
    s.r(-18, -16, 36, 32, "paper", b=1.4, rad=1)
    for r in (13.4, 9.6, 6):
        s.a(0, 0, r, 0, 360, 1.2, "slate", b=0, c=0)
    s.e(0, 0, 4.6, 4.6, m, b=1.6), s.t(0, -2, "A" if m == "blue" else "B", "#ffffff")


@o
def raing(s, a):
    """Il pluviometro."""
    s.p([(-10, -17), (10, -17), (5, -10), (-5, -10)], "silver", b=1.6), s.r(-6, -10, 12, 25, "glass", b=1.4, rad=1), s.r(-4.6, {None: 2, "full": -8}.get(a, 2), 9.2, 12 if a != "full" else 22, "blue", b=1), s.r(-9, 14, 18, 4, "iron", b=1.4, rad=1)
    for i in range(5):
        s.d(3, -7 + i * 4, "#ffffff", 2, 1)


@o
def sonde(s, a):
    """Il pallone sonda con la sua scatola."""
    s.e(0, -8, 9.4, 10, a or "white", b=6), s.p([(-2, 1), (2, 1), (0, 4)], "grey", b=0.6), s.l(0, 4, 0, 11, 1, "ink", b=0, c=0), s.p([(-4, 6), (4, 6), (2, 9), (-2, 9)], "orange", b=0.8), s.r(-4.6, 11, 9.2, 7.6, "bone", b=1.4), s.r(-3, 13, 3, 2, "red", b=0.4), s.d(2, 14, "#3a3024", 2, 2)


@o
def aurob(s, a):
    """L'aurora sopra i tetti."""
    for i in range(9):
        x, h = -16 + i * 4, 15 + 5 * sin(i * 1.1)
        s.p([(x - 2, -14 + 3 * cos(i)), (x + 2, -14 + 3 * cos(i + 1)), (x + 2, -14 + h), (x - 2, -14 + h - 2)], ("green", "teal", "cyan", "violet")[(i // 2) % 4], b=0.8, c=0)
    s.p([(-18, 16), (-18, 9), (-12, 5), (-6, 9), (-2, 6), (4, 10), (10, 4), (18, 10), (18, 16)], "dark", b=1.4)
    for x, y in ((-12, 10), (3, 12), (11, 9)):
        s.d(x, y, "#ffd880", 2, 1)


@o
def parh(s, a):
    """Il sole con l'alone e i suoi due cani."""
    s.a(0, 0, 14.6, 0, 360, 2, "ice", b=0.5), s.e(0, 0, 5.4, 5.4, "yellow", b=3)
    for x in (-14.6, 14.6):
        s.e(x, 0, 3.6, 3.6, "orange", b=2), s.d(x, 0, "#fff8d0", 1, 1)


@o
def sock(s, a):
    """La manica a vento."""
    s.l(-13, -16, -13, 18, 2.4, "silver", b=0.8), s.a(-9, -10, 4.4, 0, 360, 1.6, "iron", b=0.4)
    for i in range(5):
        x, h = -8 + i * 5, 5.4 - i * 0.7
        s.p([(x, -10 - h + i * 0.9), (x + 5, -10 - h + 0.7 + (i + 1) * 0.9), (x + 5, -10 + h - 0.7 + (i + 1) * 0.9), (x, -10 + h + i * 0.9)], "white" if i % 2 else (a or "orange"), b=1.8, c=0)


@o
def sandb(s, a):
    """Un argine di sacchi."""
    for y, l in ((11, (-12, 0, 12)), (4, (-6, 6)), (-3, (0,))) if a != "wall" else ((11, (-12, 0, 12)), (4, (-7, 6)), (-3, (-12, 0, 12)), (-10, (-6, 7))):
        for x in l:
            s.r(x - 6.4, y - 3.4, 12.8, 7, "sand", b=2.8, rad=3), s.d(x - 1, y - 1, "#8a6a40", 3, 1)


@o
def chasec(s, a):
    """L'auto di chi insegue, con l'antenna e il portapacchi."""
    m = a or "yellow"
    s.r(-17, 0, 34, 10, m, b=2.4, rad=2), s.p([(-11, 1), (-7, -7), (7, -7), (12, 1)], m, b=1.8), s.p([(-8, 0), (-5.6, -5), (-1, -5), (-1, 0)], "glass", b=0.8), s.p([(1, 0), (1, -5), (6, -5), (9, 0)], "glass", b=0.8), s.r(-7, -10, 14, 2.6, "iron", b=0.8), s.l(-10, -4, -13, -17, 1.2, "silver", b=0), s.e(4, -13, 4, 3.4, "white", b=2)
    for x in (-10, 10):
        s.e(x, 10, 4.8, 4.8, "ink", b=2), s.e(x, 10, 2, 2, "silver", b=1)
    s.d(15, 3, "#fff8c0", 2, 2)


@o
def turtp(s, a):
    """La sonda da strada: una tartaruga di metallo con le spie."""
    s.p([(-17, 12), (-10, 0), (10, 0), (17, 12)], a or "orange", b=3.4), s.r(-18, 11, 36, 4, "iron", b=1.4, rad=1), s.e(0, -1, 5, 3, "silver", b=1.4), s.l(0, -3, 0, -14, 1.6, "silver", b=0.4), s.e(0, -15, 2.4, 2.4, "red", b=1.4)
    for x, c in ((-7, "#4affa0"), (0, "#ffe060"), (7, "#ff6a4a")):
        s.d(x, 6, c, 2, 2)


@o
def cyclo(s, a):
    """Una tempesta vista da sopra."""
    m = a or "white"
    for k in range(3):
        t0 = k * 2 * pi / 3
        s.path([(cos(t0 + i * 0.36) * (3.6 + i * 2.2), sin(t0 + i * 0.36) * (3.6 + i * 2.2)) for i in range(7)], 5.6, m, b=2.4, c=0)
    s.e(0, 0, 6.4, 6.4, m, b=2.4, c=0), s.e(0, 0, 2.6, 2.6, "navy", b=0.6)


@o
def frogl(s, a):
    """La rana dei proverbi, sulla sua foglia."""
    s.e(0, 13, 17, 4.4, "dgreen", b=1.6), s.e(0, 6, 11, 7.4, "green", b=4), s.e(0, -2, 9, 6.4, "green", b=3.4)
    for x in (-5.6, 5.6):
        s.e(x, -7.6, 3.6, 3.6, "green", b=2), s.e(x, -7.6, 2.2, 2.2, "white", b=0.6), s.d(x, -7, "#1a1828", 1, 2)
    s.a(0, -2, 5.4, 20, 160, 1.2, "dgreen", b=0, c=0), s.e(0, 4, 4.4, 3.4, "lime", b=2)


@o
def nestw(s, a):
    """Il nido, con quattro uova azzurre."""
    for x in (-6, -2, 2.6, 6.6):
        s.e(x, 0, 3.2, 4.4, "ice", b=2)
    s.p([(-16, 1), (16, 1), (11, 12), (-11, 12)], "brown", b=3)
    for i in range(9):
        s.l(-15 + i * 3.4, 2 + i % 3 * 2, -9 + i * 3, 6 + i % 2 * 4, 1.1, "sand" if i % 2 else "dwood", b=0, c=0)
