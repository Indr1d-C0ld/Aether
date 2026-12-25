"""Gli oggetti delle icone, quattordicesima parte: il tribunale. Toghe, banchi, fascicoli con il nastro, bilance storte, una giuria intera."""
from math import cos, pi, sin

from things13 import SILENT, O, o  # noqa: F401


@o
def togar(s, a):
    """La toga appesa, con la pettorina."""
    s.p([(-7, -13), (7, -13), (17, -5), (14, 6), (10, 3), (12, 16), (-12, 16), (-10, 3), (-14, 6), (-17, -5)], a or "ink", b=2.8), s.l(-5, -8, -7, 15, 1.2, "slate", b=0.2), s.l(5, -8, 7, 15, 1.2, "slate", b=0.2)
    s.p([(-4, -13), (4, -13), (2, -9), (-2, -9)], "white", b=0.8), s.p([(-2, -9), (0, -9), (-1, 1), (-5, 1)], "white", b=1), s.p([(0, -9), (2, -9), (5, 1), (1, 1)], "white", b=1)


@o
def wstand(s, a):
    """Il banco di chi testimonia, con il microfono."""
    s.r(-16, -2, 32, 18, "wood", b=2.4), s.r(-18, -6, 36, 5, "brown", b=1.6), s.r(-12, 3, 10, 9, "dwood", b=1.4), s.r(2, 3, 10, 9, "dwood", b=1.4)
    s.path([(8, -6), (8, -12), (4, -15)], 1.4, "silver", b=0.4), s.e(2, -16, 3.2, 2.8, a or "iron", b=1.2)


@o
def jbench(s, a):
    """Lo scranno: alto, con la bilancia intagliata."""
    s.r(-9, -18, 18, 15, "dred", b=2.4, rad=4), s.r(-19, -5, 38, 5, "brown", b=1.6), s.r(-17, 0, 34, 16, "wood", b=2.4), s.l(0, 3, 0, 12, 1.4, a or "gold", b=0.4), s.l(-7, 5, 7, 5, 1.4, a or "gold", b=0.4)
    s.a(-7, 7, 3, 0, 180, 1.4, a or "gold", b=0.4), s.a(7, 7, 3, 0, 180, 1.4, a or "gold", b=0.4)


@o
def dossr(s, a):
    """Il fascicolo: cartella con la linguetta, fogli che sporgono, un laccio."""
    m = a or "sand"
    s.p([(-15, -13), (-4, -13), (-1, -9), (14, -9), (14, 16), (-15, 16)], m, b=1.6), s.r(-12, -14, 23, 12, "white", b=0.8), s.r(-9, -16, 22, 12, "paper", b=0.8)
    s.l(-6, -12, 9, -12, 1, "grey", b=0), s.l(-6, -9, 6, -9, 1, "grey", b=0), s.r(-16, -5, 31, 22, m, b=2.2, rad=1), s.r(-9, 1, 16, 7, "white", b=0.6), s.l(-6, 4, 4, 4, 1.2, "red", b=0)
    s.l(11, -5, 11, 17, 1.4, "dred", b=0.2), s.e(11, 6, 2.2, 2.2, "dred", b=0.8)


@o
def verd(s, a):
    """La sentenza: si o no, con il timbro."""
    ok = a != "no"
    s.r(-13, -17, 26, 34, "paper", b=1.4), s.r(-9, -13, 18, 2, "ink", b=0, c=0)
    for i in range(3):
        s.l(-9, -8 + i * 3.4, 8 - i * 3, -8 + i * 3.4, 1.1, "grey", b=0)
    s.a(2, 7, 7, 0, 360, 1.8, "green" if ok else "red", b=0.5), s.t(2.4, 7, "SI" if ok else "NO", "#1e8a4a" if ok else "#b02034")


@o
def wigw(s, a):
    """La parrucca della Corte."""
    m = a or "bone"
    s.e(0, -7, 12, 9, m, b=3)
    for x in (-13, 13):
        for i in range(4):
            s.e(x + (1 if x < 0 else -1) * (i % 2), -4 + i * 5, 4.4, 3.2, m, b=1.6)
    for i in range(4):
        s.a(-7 + i * 4.6, -9, 3, 180, 360, 0.9, "grey", b=0)
    s.e(0, 2, 7, 6, "ink", b=0, c=0)


@o
def jury7(s, a):
    """Sette teste in due file, dietro il loro banco."""
    H = ("brown", "black", "yellow", "grey", "red", "ink", "bone")
    S = ("skin", "skin2", "skin", "skin2", "skin", "skin", "skin2")
    for i in range(7):
        x, y = (-12 + i * 8, -10) if i < 4 else (-8 + (i - 4) * 8, -1)
        s.r(x - 3.8, y + 3, 7.6, 7, ("teal", "violet", "orange", "blue", "green", "magenta", "navy")[i], b=1.4, rad=2), s.e(x, y, 3.4, 3.6, S[i], b=1.4), s.a(x, y - 0.4, 3.4, 180, 360, 2, H[i], b=0.6)
    s.r(-18, 6, 36, 10, a or "wood", b=2.2), s.r(-19, 4, 38, 3, "brown", b=1)


@o
def lawb(s, a):
    """Il codice, con il paragrafo d'oro."""
    s.r(-13, -16, 26, 32, a or "blue", b=2.4, rad=2), s.r(-13, -16, 5, 32, "navy", b=1.6), s.r(-8, 13, 20, 3, "paper", b=0.4)
    s.a(3, -5, 4, 160, 400, 2.2, "gold", b=0.7), s.a(3, 2, 4, -20, 220, 2.2, "gold", b=0.7), s.l(-1, -4, 7, 1, 2.2, "gold", b=0.7)


@o
def quot(s, a):
    """Le virgolette, grandi."""
    m = a or "white"
    for x in (-8, 7):
        s.e(x, 3, 6, 6, m, b=2.6), s.p([(x - 6, 3), (x - 5, -7), (x + 3, -13), (x + 3, -8), (x - 1, -3)], m, b=1.8)


@o
def bubx(s, a):
    """Una frase spezzata in due."""
    m = a or "white"
    s.p([(-18, -14), (0, -14), (-4, -7), (2, -3), (-3, 7), (-8, 7), (-14, 15), (-13, 7), (-18, 7)], m, b=2), s.p([(5, -14), (18, -14), (18, 7), (2, 7), (7, -3), (1, -7)], m, b=2)
    for x, y, w in ((-14, -9, 8), (-14, -4, 8), (-14, 1, 7), (9, -9, 6), (11, -4, 4), (9, 1, 6)):
        s.r(x, y, w, 1.6, "slate", b=0, c=0)


@o
def cuffo(s, a):
    """Manette aperte."""
    m = a or "silver"
    s.a(-9, 4, 8, 0, 360, 3, m, b=1), s.a(9, 2, 8, 100, 390, 3, m, b=1), s.l(-3, -2, 3, -4, 2, "steel", b=0.5), s.r(-14, -7, 9, 5, m, b=1), s.p([(12, -8), (17, -14), (19, -10), (15, -5)], m, b=0.8)


@o
def bowt(s, a):
    """Il papillon a pois."""
    m = a or "magenta"
    s.p([(-17, -9), (-2, -2), (-2, 4), (-17, 11)], m, b=2.4), s.p([(17, -9), (2, -2), (2, 4), (17, 11)], m, b=2.4), s.r(-3.6, -4, 7.2, 10, m, b=2, rad=2)
    for x, y in ((-13, -3), (-9, 3), (-13, 6), (13, -3), (9, 3), (13, 6)):
        s.d(x, y, "#fff4e0", 2, 2)


@o
def jackt(s, a):
    """Una giacca, camicia e cravatta."""
    m = a or "grey"
    s.p([(-7, -14), (7, -14), (17, -8), (18, 14), (12, 14), (11, 16), (-11, 16), (-12, 14), (-18, 14), (-17, -8)], m, b=2.6), s.p([(-5, -14), (5, -14), (0, 3)], "white", b=0.8), s.p([(-1.6, -12), (1.6, -12), (2.4, -3), (0, 1), (-2.4, -3)], "red", b=0.8)
    s.l(-6, -14, 0, 4, 1.6, "ink", b=0.2), s.l(6, -14, 0, 4, 1.6, "ink", b=0.2), s.l(0, 4, 0, 15, 1, "ink", b=0), s.d(1, 7, "#ffd23d", 2, 2), s.d(1, 11, "#ffd23d", 2, 2)


@o
def rackt(s, a):
    """L'attaccapanni con le toghe."""
    s.r(-19, -16, 38, 4, "wood", b=1.4)
    for i, m in enumerate(("ink", a or "dred", "navy")):
        x = -12 + i * 12
        s.e(x, -11, 1.8, 1.8, "gold", b=0.8), s.p([(x - 3, -9), (x + 3, -9), (x + 6, 14), (x - 6, 14)], m, b=1.8), s.p([(x - 1.6, -9), (x + 1.6, -9), (x + 2, -2), (x - 2, -2)], "white", b=0.5)


@o
def scalt(s, a):
    """La bilancia che pende tutta da una parte."""
    m = a or "gold"
    s.l(0, -14, 0, 13, 2.6, m, b=1), s.r(-8, 12, 16, 4, m, b=1.4), s.l(-15, -4, 15, -12, 2.2, m, b=0.8), s.e(0, -14, 2.6, 2.6, m, b=1.2)
    for x, y in ((-15, -4), (15, -12)):
        s.l(x, y, x - 5, y + 11, 0.9, m, b=0), s.l(x, y, x + 5, y + 11, 0.9, m, b=0), s.p([(x - 6, y + 11), (x + 6, y + 11), (x + 3, y + 15), (x - 3, y + 15)], m, b=1)
    s.e(-15, 4, 3.4, 3, "red", b=1.4)


@o
def benchw(s, a):
    """La panca del corridoio."""
    for y in (-10, -5):
        s.r(-19, y, 38, 4, a or "wood", b=1.2)
    s.r(-20, 2, 40, 5, "brown", b=1.6)
    for x in (-16, 13):
        s.r(x, -11, 3, 26, "dwood", b=0.8)


@o
def cdoor(s, a):
    """Il portone dell'aula; colore: la luce sopra."""
    s.p([(-18, -11), (0, -19), (18, -11)], "bone", b=2), s.r(-17, -11, 34, 28, "bone", b=1.6), s.r(-13, -8, 12.6, 25, "wood", b=1.8), s.r(0.4, -8, 12.6, 25, "wood", b=1.8)
    for x in (-10.6, 3):
        s.r(x, -5, 7.6, 7, "dwood", b=1), s.r(x, 5, 7.6, 9, "dwood", b=1)
    s.d(-3, 3, "#ffd23d", 2, 3), s.d(2, 3, "#ffd23d", 2, 3), s.r(-4, -14, 8, 3, a or "red", b=0.6)


@o
def balot(s, a):
    """L'urna di vetro con le palline bianche e nere."""
    s.r(-12, -9, 24, 24, "glass", b=1.4, rad=3), s.r(-13, -13, 26, 5, "gold", b=1.4, rad=1)
    for i, (x, y) in enumerate(((-7, 11), (0, 11), (7, 11), (-4, 5), (4, 5), (0, -1), (0, -17))):
        s.e(x, y, 3.4, 3.4, "ink" if i in (a == "no" and (0, 1, 2, 4, 6) or (1,)) else "white", b=1.4)


@o
def noose(s, a):
    """La sedia vuota del testimone sparito, con il cartello."""
    s.r(-9, -15, 18, 17, a or "teal", b=2, rad=3), s.r(-11, 1, 22, 6, a or "teal", b=1.8), s.r(-10, 7, 3, 10, "wood", b=0.7), s.r(7, 7, 3, 10, "wood", b=0.7), s.r(-6, -11, 12, 8, "paper", b=0.6), s.t(0, -7, "...", "#2a2838")


@o
def vest(s, a):
    """La pettorina arancione dei lavori utili."""
    m = a or "orange"
    s.p([(-11, -15), (-5, -15), (0, -6), (5, -15), (11, -15), (13, 15), (-13, 15)], m, b=2.4)
    for y in (0, 7):
        s.r(-13, y, 26, 3, "lime", b=0.6)
    s.l(0, -6, 0, 15, 1, "ink", b=0)


@o
def crackd(s, a):
    """Una testimonianza che crolla: la colonna si spezza."""
    m = a or "bone"
    s.r(-9, 4, 18, 12, m, b=2), s.r(-12, 14, 24, 4, m, b=1.2), s.p([(-9, 4), (-4, 0), (0, 5), (5, 1), (9, 4), (9, 7), (-9, 7)], m, b=1)
    s.p([(-3, -6), (0, -2), (5, -5), (9, -1), (17, -13), (4, -19)], m, b=2), s.p([(1, -20), (18, -12), (16, -9), (-1, -17)], m, b=1), s.d(-9, -4, "#d8d0c0", 3, 2), s.d(-13, 1, "#d8d0c0", 2, 2), s.d(12, 1, "#d8d0c0", 2, 2)


@o
def spk(s, a):
    """Raggi: qualcuno ha appena avuto ragione."""
    for i in range(12):
        q = i * pi / 6 + 0.26
        s.l(cos(q) * 13, sin(q) * 13, cos(q) * (18 if i % 2 else 21), sin(q) * (18 if i % 2 else 21), 1.8, a or "yellow", b=0.4)


@o
def fount(s, a):
    """La fontana frizzante."""
    s.e(0, 11, 17, 5, "slate", b=2), s.e(0, 9, 14, 3, a or "pink", b=0.8), s.r(-3, -4, 6, 13, "slate", b=1.4), s.e(0, -5, 8, 2.8, "slate", b=1.2)
    for d in (-1, 1):
        s.path([(0, -8), (d * 5, -14), (d * 9, -9), (d * 10, 5)], 2, a or "pink", b=0.6)
    s.l(0, -7, 0, -17, 2.2, a or "pink", b=0.7), s.d(-13, -6, "#ffffff", 2, 2), s.d(13, -11, "#ffffff", 2, 2), s.d(5, -18, "#ffffff", 2, 2)


@o
def jchair(s, a):
    """Una sedia di legno della giuria."""
    m = a or "wood"
    s.r(-9, -17, 3, 34, m, b=0.8), s.r(6, -17, 3, 17, m, b=0.8), s.r(-9, -16, 18, 5, m, b=1.2), s.r(-9, -8, 18, 3, m, b=0.8), s.r(-11, -1, 22, 6, "dred", b=1.8, rad=2), s.r(8, 4, 3, 13, m, b=0.8), s.r(-11, 4, 3, 13, m, b=0.8)


@o
def stairs(s, a):
    """La scalinata del palazzo."""
    for i in range(4):
        s.r(-19 + i * 3.4, 9 - i * 6, 38 - i * 6.8, 7, a or "bone", b=1.4)
