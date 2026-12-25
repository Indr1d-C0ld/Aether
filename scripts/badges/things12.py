"""Gli oggetti delle icone, dodicesima parte: il centralino. Il quadro, le spine, le spie, le cornette, i nastri, chi sta alle cuffie."""
from math import cos, pi, sin

from things11 import SILENT, O, o  # noqa: F401


@o
def swb(s, a):
    """Il quadro delle spine: tante spie accese quante indicate, e due cavi."""
    n = int(a or 3)
    s.r(-18, -17, 36, 29, "wood", b=2.2, rad=1), s.r(-15.4, -14.4, 30.8, 23, "#16141e", b=0, c=0)
    for i in range(6):
        s.e(-12.6 + i * 5.1, -11, 1.8, 1.8, "yellow" if i < n else "slate", b=1)
        if i < n:
            s.d(-13.2 + i * 5.1, -11.6, "#ffffff", 1, 1)
    for r in range(3):
        for i in range(6):
            x, y = -12.6 + i * 5.1, -5.6 + r * 4.6
            s.e(x, y, 1.8, 1.8, "gold", b=0.8), s.d(x, y, "#08070c", 1, 1)
    s.path([(-7.5, -5.6), (-9, 4), (-6, 12)], 1.8, "red", b=0.8), s.path([(7.8, -1), (10, 6), (5, 12)], 1.8, "green", b=0.8)
    s.r(-19, 11, 38, 5, "brown", b=1.6, rad=1)
    for x in (-13, -6, 1, 8, 14):
        s.r(x - 1.2, 8, 2.6, 5, "silver", b=0.8)


@o
def plugc(s, a):
    """Una spina con il suo cavo arrotolato."""
    m = a or "red"
    s.path([(-13, 14), (-17, 6), (-9, 2), (-3, 8), (-10, 13), (0, 15), (3, 8)], 2.8, m, b=1.2)
    s.p([(0, 9), (7, 9), (8, -2), (-1, -2)], m, b=2), s.r(0, -8, 7, 6.4, "silver", b=1.6), s.r(1.4, -16, 4.2, 8.4, "gold", b=1.4), s.e(3.5, -16.4, 2.6, 2.2, "gold", b=1.2), s.r(1.4, -12, 4.2, 1.2, "#2a1c10", b=0, c=0)


@o
def lampb(s, a):
    """Una spia del quadro, accesa del colore indicato; off: spenta."""
    off = a == "off"
    s.e(0, 0, 14, 14, "gold", b=2.6), s.e(0, 0, 10.4, 10.4, "slate" if off else (a or "yellow"), b=4)
    if off:
        s.a(-1, -1, 6, 190, 260, 1.4, "#c8d0e0", b=0)
    else:
        s.e(-3.4, -3.8, 2.8, 2.2, "#ffffff", b=0, c=0)
        for i in range(8):
            q = i * pi / 4 + pi / 8
            s.l(cos(q) * 15.6, sin(q) * 15.6, cos(q) * 19, sin(q) * 19, 1.8, a or "yellow", b=0.4)


@o
def rhand(s, a):
    """La cornetta staccata, con il cavo a riccioli."""
    m = a or "black"
    s.path([(-11, -9), (-6, 0), (0, 5), (9, 10)], 6, m, b=2.6), s.e(-11, -10, 6.6, 5.4, m, b=2.6), s.e(10, 10, 6.6, 5.4, m, b=2.6)
    for x, y in ((-12.6, -10), (-10, -11.6), (-9.6, -8.6)):
        s.d(x, y, "#c8ccd8", 1, 1)
    for i in range(5):
        s.a(12 - i * 0.6, -13 + i * 4, 2.8, 0, 360, 1.3, m if m != "black" else "iron", b=0.4)


@o
def rphone(s, a):
    """Il telefono a disco visto di fronte, con i dieci fori."""
    m = a or "black"
    s.r(-16, -15, 32, 7, m, b=2.4, rad=3), s.r(-18, -13, 9, 7, m, b=2.4, rad=2), s.r(9, -13, 9, 7, m, b=2.4, rad=2)
    s.p([(-9, -8), (9, -8), (16, 15), (-16, 15)], m, b=2.6), s.e(0, 4, 9, 9, "silver", b=1.8), s.e(0, 4, 3.2, 3.2, "paper", b=1)
    for i in range(10):
        q = -pi * 0.35 - i * pi * 0.165
        s.d(cos(q) * 6.2, 4 + sin(q) * 6.2, "#1a1824", 2, 2)
    s.d(6.4, 8.4, "#e83a3a", 2, 2)


@o
def ansm(s, a):
    """La segreteria: cassetta, altoparlante e una lucina che lampeggia."""
    s.r(-18, -11, 36, 23, a or "iron", b=2.4, rad=2), s.r(-14.6, -7.6, 18, 10.4, "bone", b=1), s.r(-12.4, -4.4, 13.6, 4.4, "#1a1824", b=0, c=0), s.e(-9, -2.2, 1.7, 1.7, "white", b=0.6), s.e(-2, -2.2, 1.7, 1.7, "white", b=0.6)
    for r in range(4):
        for i in range(4):
            s.d(7 + i * 2.6, -6.4 + r * 2.6, "#0a0a12", 1, 1)
    for i in range(3):
        s.r(-14 + i * 6.4, 5.6, 5, 3, ("silver", "silver", "red")[i], b=0.8)
    s.e(11, 6.8, 2.2, 2.2, "red", b=1), s.d(10.4, 6.2, "#ffffff", 1, 1)


@o
def gett(s, a):
    """Il gettone, con le sue due righe."""
    s.e(0, 0, 14, 14, a or "gold", b=2.6), s.a(0, 0, 11, 0, 360, 1.2, "brown", b=0.4), s.r(-3.4, -8.4, 2.2, 16.8, "brown", b=0.6), s.r(1.4, -8.4, 2.2, 16.8, "brown", b=0.6)


@o
def phrasb(s, a):
    """Il quaderno delle frasi: righe, virgolette, una macchia."""
    s.r(-13, -16, 27, 32, a or "violet", b=2, rad=1), s.r(-9, -14, 21.6, 28, "paper", b=1)
    for i in range(6):
        s.r(-10.6, -12 + i * 4.6, 3, 1.6, "silver", b=0.5)
    s.p([(-4, -10), (-0.6, -10), (-2.4, -5)], "red", b=0.6), s.p([(1, -10), (4.4, -10), (2.6, -5)], "red", b=0.6)
    for i in range(4):
        s.r(-5, -1.6 + i * 3.8, 14 - (i % 2) * 4, 1.3, "#6a6a9a", b=0, c=0)


@o
def wtap(s, a):
    """Un filo con una pinza e una cuffia: qualcuno ascolta."""
    s.path([(-19, -9), (0, -5), (19, -9)], 2.4, "black", b=0.8), s.path([(-19, -13), (0, -9), (19, -13)], 2.4, "iron", b=0.8)
    s.p([(-5, -9), (5, -9), (3, 2), (-3, 2)], "red", b=2), s.r(-6.4, -11, 4, 6, "silver", b=1), s.r(2.4, -11, 4, 6, "silver", b=1)
    s.path([(0, 2), (-1, 6), (3, 8)], 1.6, "red", b=0.5), s.a(3, 13, 8, 180, 360, 2.4, "iron", b=1), s.r(-7.4, 10, 5, 7, a or "blue", b=1.6, rad=1.4), s.r(8.4, 10, 5, 7, a or "blue", b=1.6, rad=1.4)


@o
def redch(s, a):
    """La sedia girevole del centralino."""
    m = a or "red"
    s.r(-9, -17, 18, 14, m, b=2.6, rad=3), s.r(-1.6, -4, 3.2, 6, "steel", b=1), s.r(-12, 0, 24, 6, m, b=2.4, rad=2), s.r(-1.8, 6, 3.6, 7, "steel", b=1)
    s.l(0, 12, -11, 16, 2.4, "iron", b=1), s.l(0, 12, 11, 16, 2.4, "iron", b=1), s.l(0, 12, 0, 17, 2.4, "iron", b=1)
    for x in (-11, 0, 11):
        s.e(x, 17.4, 2, 1.8, "black", b=0.8)


@o
def pbook(s, a):
    """L'elenco del telefono: grosso, giallo, con le orecchie."""
    s.p([(-15, -10), (9, -14), (15, 8), (-9, 13)], a or "yellow", b=2.4), s.p([(-9, 13), (15, 8), (15, 12.6), (-9, 17.4)], "paper", b=1), s.p([(-15, -10), (-9, 13), (-9, 17.4), (-15, -5.6)], "orange", b=1)
    s.l(-8, -6.4, 6, -8.8, 2.4, "black", b=0), s.e(1.4, 1.4, 4.6, 4.6, "black", b=0.6), s.e(1.4, 1.4, 2, 2, a or "yellow", b=0, c=0), s.l(-10, 14.6, 14, 9.8, 0.8, "#a8a090", b=0, c=0)


@o
def cross2(s, a):
    """Due cavi incrociati, ognuno nella spina dell'altro."""
    for x in (-10, 10):
        s.e(x, -11, 5.4, 5.4, "gold", b=1.6), s.e(x, -11, 2.8, 2.8, "ink", b=0, c=0), s.e(x, 13, 4, 3.4, "silver", b=1.2)
    s.path([(-10, 12), (-8, 3), (7, -3), (10, -10)], 3, "red", b=1.4), s.path([(10, 12), (8, 3), (-7, -3), (-10, -10)], 3, a or "cyan", b=1.4)
    s.r(8.4, -14, 3.2, 6, "silver", b=0.8), s.r(-11.6, -14, 3.2, 6, "silver", b=0.8)


@o
def board12(s, a):
    """Le dodici destinazioni, ognuna con il suo colore; un cavo pronto."""
    C = ("cyan", "red", "sand", "violet", "pink", "blue", "green", "silver", "yellow", "orange", "teal", "white")
    s.r(-18, -14, 36, 26, "dwood", b=2, rad=1), s.r(-16, -12, 32, 22, "#1c1a28", b=0, c=0)
    for i, c in enumerate(C):
        x, y = -14 + (i % 4) * 9.3, -9.4 + (i // 4) * 8.2
        s.r(x - 3, y - 3, 6, 1.8, c, b=0.6), s.e(x, y + 1.6, 2.2, 2.2, "gold", b=0.8), s.d(x, y + 1.6, "#08070c", 1, 1)
    if a:
        n = int(a) - 1
        x, y = -14 + (n % 4) * 9.3, -9.4 + (n // 4) * 8.2
        s.path([(x, y + 1.6), (x + 1, 10), (4, 17)], 2, "red", b=0.8), s.r(x - 1.3, y - 0.6, 2.8, 4.4, "silver", b=0.6)


@o
def opgirl(s, a):
    """Chi sta alle spine, di tre quarti: cuffia, microfono a cornetto, camicia del colore indicato."""
    s.p([(-15, 17), (-11, 6), (11, 6), (15, 17)], a or "teal", b=2.4), s.r(-3.4, 1, 6.8, 7, "skin", b=1), s.e(0, -5, 9, 10, "skin", b=2.4)
    s.p([(-10, -3), (-10, -13), (-4, -17), (5, -17), (10, -12), (10, -4), (7, -9), (-3, -10), (-7, -7)], "brown", b=2)
    s.a(0, -7, 11, 180, 360, 2.4, "black", b=1), s.e(-10, -4, 3.8, 4.8, "red", b=1.6), s.e(10, -4, 3.8, 4.8, "red", b=1.6), s.path([(10, 0), (8, 5), (3, 3)], 1.6, "iron", b=0.6), s.e(2.4, 2.4, 2, 1.8, "black", b=0.8)
    s.d(-3.6, -5, "#2a1c28", 2, 2), s.d(3.4, -5, "#2a1c28", 2, 2), s.r(-1.6, 0, 3.4, 1, "#b85a5a", b=0, c=0)


@o
def twop(s, a):
    """Due cornette che si parlano, con la voce in mezzo."""
    for d, m in ((-1, a or "red"), (1, "cyan")):
        s.path([(d * 15, -9), (d * 11, 0), (d * 15, 9)], 5, m, b=2.4), s.r(d * 13 - 5, -14, 8, 7, m, b=2, rad=2), s.r(d * 13 - 5, 7, 8, 7, m, b=2, rad=2)
    for i, h in enumerate((3, 7, 11, 6, 3)):
        s.r(-6.6 + i * 3, -h / 2, 1.8, h, "yellow", b=0.6)


@o
def maskp(s, a):
    """Una maschera con la cornetta all'orecchio."""
    s.p([(-15, -12), (7, -12), (6, 3), (-4, 13), (-14, 3)], a or "white", b=3), s.p([(-11, -5), (-6, -6), (-6, -2.6)], "ink", b=0, c=0), s.p([(3, -5), (-2, -6), (-2, -2.6)], "ink", b=0, c=0), s.a(-4, 1, 4.6, 20, 160, 1.6, "ink", b=0)
    s.path([(11, -11), (15, 0), (10, 11)], 4.4, "black", b=2), s.e(9.4, -12, 4.4, 4, "black", b=1.8), s.e(8, 12, 4.4, 4, "black", b=1.8)


@o
def curlc(s, a):
    """Un cavo a riccioli fra due spine."""
    m = a or "yellow"
    for i in range(6):
        s.a(-10 + i * 4, 0, 5, 0, 360, 1.9, m, b=0.8)
    s.r(-19, -3, 6, 6, "silver", b=1.4), s.r(13, -3, 6, 6, "silver", b=1.4), s.r(-21, -1.4, 3, 2.8, "gold", b=0.8), s.r(18, -1.4, 3, 2.8, "gold", b=0.8)


@o
def cairn(s, a):
    """Tre pietre una sull'altra, e un germoglio."""
    s.e(0, 11, 15, 6, "grey", b=2.4), s.e(-1, 2, 11, 5.4, "slate", b=2.4), s.e(1, -6, 7.4, 4.4, "grey", b=2.2), s.l(1, -10, 2, -15, 1.4, "green", b=0.4), s.e(-1, -15, 3, 1.8, "green", b=0.8), s.e(5, -16, 3, 1.8, "green", b=0.8)
