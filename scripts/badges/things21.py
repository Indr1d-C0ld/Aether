"""Gli oggetti delle icone, ventunesima parte: le immagini a scansione lenta. Monitor, note, tavoli di luce, cartoline, e chi risponde."""
from math import cos, pi, sin

from things20 import SILENT, O, o  # noqa: F401


def _vista(s, x, y, w, h, a):
    """Un quadretto piccolo: il cielo, la terra, e una cosa sola in mezzo."""
    sky, low, what = {"mare": ("#3a78c0", "#1c4a78", "#e8f4ff"), "luna": ("#141c3c", "#2a3458", "#f0ecd0"), "gatto": ("#e8c070", "#a86a3a", "#e87a2a"), "neve": ("#8ab0d8", "#f0f6ff", "#c83a3a"), "prato": ("#8ad0f0", "#4a9a4a", "#ffe060"), "fuoco": ("#3a1c3c", "#6a2a2a", "#ff9a3a")}.get(a or "mare", ("#3a78c0", "#1c4a78", "#ffffff"))
    s.r(x, y, w, h, sky, b=0), s.r(x, y + h * 0.62, w, h * 0.38, low, b=0), s.e(x + w * 0.5, y + h * 0.48, h * 0.2, h * 0.2, what, b=0.6)


@o
def slowm(s, a):
    """Il monitor lento: l'immagine è scesa fino a metà."""
    s.r(-17, -14, 34, 27, "silver", b=2.4, rad=2), s.r(-14, -11, 23, 20, "ink", b=0, rad=1.4)
    _vista(s, -13, -10, 21, 11, a), s.l(-13, 1.6, 8, 1.6, 1.6, "#fff8c0", b=0), s.e(13, -7, 1.9, 1.9, "ink", b=0.4), s.e(13, -1, 1.9, 1.9, "ink", b=0.4), s.d(12, 6, "#5affa0", 3, 2), s.r(-11, 13, 6, 3, "iron", b=0.4), s.r(5, 13, 6, 3, "iron", b=0.4)


@o
def brack(s, a):
    """La nota fra le due staffe."""
    s.r(-17, -13, 34, 26, "navy", b=1.4, rad=1.4)
    for j in range(8):
        x = sin(j * 0.8) * 4
        s.d(round(x) - 3, -11 + j * 3, a if a and a[0] == "#" else "#58d090", 7, 2), s.d(round(x) - 1, -11 + j * 3, "#ffe060", 2, 2)
    for k in (-1, 1):
        s.path([(k * 7, -8), (k * 11, -8), (k * 11, 8), (k * 7, 8)], 2, "white", b=0)


@o
def ltab(s, a):
    """Il tavolo di luce, con sei diapositive."""
    s.p([(-13, -10), (13, -10), (17, 12), (-17, 12)], "steel", b=2), s.p([(-11, -8), (11, -8), (14, 9.4), (-14, 9.4)], "white", b=0)
    for j in range(2):
        for i in range(3):
            c = ("#d8683a", "#3a88c8", "#58a858", "#c85a98", "#e0b040", "#7a5ac8")[j * 3 + i]
            s.r(-10 + i * 7 - j, -5 + j * 7, 6, 5, "ink", b=0), s.r(-9 + i * 7 - j, -4 + j * 7, 4, 3, c, b=0)


@o
def shotp(s, a):
    """Un'immagine ricevuta, con il suo bordo; l'argomento dice che cosa si vede."""
    s.r(-16, -12, 32, 24, "bone", b=1.8, rad=1), _vista(s, -13, -9, 26, 18, a)


@o
def snowp(s, a):
    """Un'immagine piena di neve: sotto c'è una forma."""
    s.r(-16, -12, 32, 24, "bone", b=1.8, rad=1), s.r(-13, -9, 26, 18, "#2a3454", b=0), s.e(0, 1, 6, 5, a or "#5a78a8", b=0)
    for i in range(64):
        s.d(-13 + (i * 11) % 25, -9 + (i * 7) % 17, ("#e8f0ff", "#8a98c0", "#141c34")[i % 3], 1 + i % 2, 1)


@o
def leanp(s, a):
    """Un'immagine storta, e il filo a piombo."""
    s.p([(-15, -11), (7, -11), (15, 11), (-7, 11)], "bone", b=1.6), s.p([(-12, -9), (5, -9), (12, 9), (-5, 9)], a or "#3a88c0", b=0), s.p([(-7, 3), (9, 3), (12, 9), (-5, 9)], "#2a6a48", b=0), s.l(0, -17, 0, 11, 1.3, "red", b=0), s.p([(-2.4, 11), (2.4, 11), (0, 17)], "gold", b=0.8)


@o
def rgb3(s, a):
    """Le tre tinte, una sopra l'altra."""
    for x, y, c in ((-10, -9, "#e0503a"), (-3, -4, "#48b858"), (4, 1, "#3a88e0")):
        s.r(x - 5, y - 4, 18, 14, "bone", b=1.2, rad=0.6), s.r(x - 3, y - 2, 14, 10, c, b=0), s.e(x + 4, y + 3, 3, 3, "white", b=0)


@o
def tvcam(s, a):
    """La telecamera sul cavalletto."""
    s.l(-1, 4, -10, 16, 2, "iron", b=0.4), s.l(0, 4, 9, 16, 2, "iron", b=0.4), s.l(0, 4, 0, 15, 2, "iron", b=0.4), s.r(-14, -10, 21, 14, a or "steel", b=2.4, rad=1.2), s.r(7, -7, 6, 8, "ink", b=1), s.e(14, -3, 2, 4.6, "cyan", b=0.6), s.r(-10, -15, 10, 5, "iron", b=1), s.d(-12, -8, "#ff4a3a", 3, 2)


@o
def easel(s, a):
    """Il cartello sul cavalletto: un gatto a righe."""
    s.l(-6, 6, -11, 17, 2, "wood", b=0.4), s.l(6, 6, 11, 17, 2, "wood", b=0.4), s.r(-14, -15, 28, 21, "bone", b=1.6), s.r(-12, -13, 24, 17, a or "teal", b=0)
    s.p([(-6, -5), (-6, -12), (-2, -8), (2, -8), (6, -12), (6, -5)], "orange", b=0.6), s.e(0, -4, 6.4, 5.4, "orange", b=1.2), s.d(-3, -6, "#1a1424", 2, 2), s.d(2, -6, "#1a1424", 2, 2), s.d(-1, -3, "#ff9ab0", 2, 1), s.r(-14, 6, 28, 2, "wood", b=0.4)


@o
def cellsg(s, a):
    """La scheda di una serie: nove caselle, quasi tutte piene."""
    s.r(-15, -15, 30, 30, "bone", b=1.8, rad=1)
    n = 9 if a == "piena" else 6
    for i in range(9):
        x, y = -12 + (i % 3) * 8.6, -12 + (i // 3) * 8.6
        s.r(x, y, 7, 7, ("#e8a040", "#4a98d0", "#5ab068", "#d0609a", "#8a68d0", "#d85a48", "#40b0a8", "#c8b040", "#7088b0")[i] if i < n else "#c8bc9c", b=0)
        if i < n:
            s.e(x + 3.5, y + 3.2, 1.7, 1.7, "white", b=0)


@o
def diplo(s, a):
    """L'attestato, con il timbro storto."""
    s.r(-16, -12, 32, 23, "bone", b=1.8, rad=0.6), s.r(-13, -9, 26, 1.4, a or "gold", b=0), s.r(-13, 7, 26, 1.4, a or "gold", b=0)
    for j in range(3):
        s.d(-9 + j * 2, -5 + j * 3, "#6a5a48", 18 - j * 4, 1)
    s.e(8, 8, 5.4, 5.4, "red", b=1.4), s.p([(4, 12), (7, 12), (5, 17), (3, 16)], "dred", b=0.6), s.p([(9, 12), (12, 12), (13, 16), (11, 17)], "dred", b=0.6)


@o
def ligh(s, a):
    """Il faro."""
    s.p([(-1, -10), (-17, -15), (-17, -5)], "#ffe890", b=0), s.p([(1, -10), (17, -15), (17, -5)], "#ffe890", b=0), s.p([(-5, -5), (5, -5), (7, 14), (-7, 14)], "white", b=2)
    for j in (0, 7):
        s.r(-5.4 - j * 0.1, -2 + j, 11 + j * 0.2, 3.4, a or "red", b=0)
    s.r(-4, -12, 8, 7, "yellow", b=0.8), s.p([(-6, -12), (6, -12), (0, -17)], "dred", b=1), s.r(-13, 13, 26, 3, "slate", b=1)


@o
def polob(s, a):
    """La baracca al polo, sotto l'aurora."""
    s.r(-16, -14, 32, 28, "navy", b=1.2, rad=1.4)
    for i in range(14):
        s.d(-14 + i * 2, -11 + round(sin(i * 0.7) * 2.4), "#5affb0", 2, 5), s.d(-14 + i * 2, -6 + round(sin(i * 0.7) * 2.4), "#2a8a88", 2, 2)
    s.r(-15, 7, 30, 6, "#e8f4ff", b=0), s.r(-7, 1, 14, 8, "red", b=1), s.p([(-9, 1), (9, 1), (6, -3), (-6, -3)], "white", b=0.6), s.d(-4, 3, "#ffe080", 3, 3), s.d(2, 3, "#ffe080", 3, 3)


@o
def tailw(s, a):
    """Una coda di balena che saluta."""
    s.r(-16, 6, 32, 9, a or "#2a68a8", b=0, rad=1), s.p([(-3, 8), (3, 8), (2, -4), (-2, -4)], "slate", b=1), s.p([(0, -3), (-15, -12), (-12, -3), (-3, 0)], "slate", b=1.6), s.p([(0, -3), (15, -12), (12, -3), (3, 0)], "slate", b=1.6)
    for i in range(6):
        s.d(-14 + i * 5, 7 + (i % 2) * 3, "#a8d8ff", 4, 1)


@o
def copies(s, a):
    """Una copia di una copia di una copia: sempre più pallide."""
    for i, c in enumerate(("#c8ccd4", "#a8b8cc", "#4a88c0")):
        s.r(-15 + i * 5, -14 + i * 5, 20, 15, "bone", b=1.2, rad=0.6), s.r(-13 + i * 5, -12 + i * 5, 16, 11, c, b=0), s.e(-5 + i * 5, -7 + i * 5, 3, 3, ("#d8dce0", "#d8d0b0", "#ffd860")[i], b=0)


@o
def patchp(s, a):
    """Un pezzo rifatto, con la grana diversa."""
    s.r(-16, -12, 32, 24, "bone", b=1.8, rad=1), s.r(-13, -9, 26, 18, "#8a94a4", b=0)
    for i in range(46):
        s.d(-13 + (i * 11) % 25, -9 + (i * 7) % 17, ("#6a7484", "#aab4c4")[i % 2])
    s.r(0, -5, 10, 9, "#9aa4b4", b=0), s.path([(0, -5), (10, -5), (10, 4), (0, 4), (0, -5)], 1.4, a or "yellow", b=0)


@o
def undpic(s, a):
    """L'angolo che si solleva: sotto c'è un'altra figura."""
    s.r(-16, -12, 32, 24, "bone", b=1.8, rad=1), s.r(-13, -9, 26, 18, "#3a1c4c", b=0), s.e(6, 3, 4.4, 4.4, a or "cyan", b=0), s.p([(-13, -9), (13, -9), (-1, 9), (-13, 9)], "#58a8d8", b=0), s.p([(13, -9), (-1, 9), (1, -3)], "white", b=0.8)


@o
def slots(s, a):
    """Le caselle della posta, con le cartoline di chi risponde."""
    s.r(-16, -15, 32, 30, "wood", b=2)
    for i in range(9):
        x, y = -13 + (i % 3) * 9, -12 + (i // 3) * 9
        s.r(x, y, 8, 7, "ink", b=0)
        if (i * 5) % 9 < 6:
            s.r(x + 1, y + 3, 6, 4, ("#e8d8b0", "#c8dce8", "#f0c0b8")[i % 3], b=0), s.d(round(x) + 5, round(y) + 4, a if a and a[0] == "#" else "#d8483a")


@o
def testc(s, a):
    """Il monoscopio."""
    s.r(-16, -13, 32, 26, "slate", b=1.4, rad=1), s.e(0, 0, 12, 12, "white", b=0)
    for i, c in enumerate(("#f0e040", "#40d0e0", "#48c050", "#d050c8", "#e04838", "#3858d0")):
        s.r(-9 + i * 3, -6, 3, 6, c, b=0)
    s.r(-9, 1, 18, 4, "ink", b=0), s.d(-1, -11, "#14182c", 2, 22), s.d(-6, 7, "#14182c", 12, 1)


@o
def singw(s, a):
    """Il canto: le note che diventano righe di colore."""
    s.path([(-16, 0), (-12, -7), (-8, 6), (-4, -9), (0, 3)], 2.2, a or "yellow", b=0.4)
    for j in range(5):
        s.r(2, -11 + j * 4.6, 14, 3.4, ("#3a78c0", "#58a8d8", "#e8c070", "#48a058", "#2a6a48")[j], b=0)


@o
def eleph(s, a):
    """Un elefante che si scusa."""
    s.e(-9, -3, 7.6, 9, "slate", b=1.8), s.e(9, -3, 7.6, 9, "slate", b=1.8), s.e(-9, -3, 4.6, 6, "pink", b=0), s.e(9, -3, 4.6, 6, "pink", b=0), s.e(0, -3, 8.4, 9.4, "steel", b=2.4)
    s.path([(0, 0), (0, 9), (3, 13), (7, 11)], 5, "steel", b=1.4), s.d(-5, -5, "#14121e", 2, 3), s.d(3, -5, "#14121e", 2, 3), s.p([(-6, 4), (-3, 4), (-5, 10)], "white", b=0.6), s.p([(6, 4), (3, 4), (5, 9)], "white", b=0.6)


@o
def ufo(s, a):
    """Il piatto volante di chi ha visto qualcosa."""
    s.p([(-7, 3), (7, 3), (13, 16), (-13, 16)], "#7affc0", b=0), s.e(0, -5, 7.4, 7.4, "cyan", b=1.6), s.e(0, 0, 16, 5.4, a or "silver", b=2)
    for i in range(5):
        s.d(-11 + i * 5, 1, ("#ff5a4a", "#ffd23d")[i % 2], 2, 2)
