"""Gli oggetti delle icone, quindicesima parte: le identità. Maschere, parrucche su teste di legno, grucce, tessere, fili rossi, foglietti nella manica."""
from math import cos, pi, sin

from things14 import SILENT, O, o  # noqa: F401


@o
def maskd(s, a):
    """Due maschere: una ride, l'altra no."""
    s.e(7, -4, 9, 11, "blue", b=3), s.d(4, -7, "ink", 3, 2), s.d(10, -7, "ink", 3, 2), s.a(7, 5, 4, 200, 340, 1.4, "ink", b=0, c=0)
    s.e(-5, 2, 10, 12, a or "gold", b=3.4), s.d(-9, -1, "ink", 3, 3), s.d(-2, -1, "ink", 3, 3), s.a(-5, 3, 5.4, 20, 160, 1.8, "dred", b=0, c=0), s.d(-10, 4, "#ffb0a0", 2, 1), s.d(0, 4, "#ffb0a0", 2, 1)


@o
def wighd(s, a):
    """Una testa di legno con la parrucca."""
    m = a or "brown"
    s.r(-9, 13, 18, 4, "dwood", b=1.4), s.r(-2.4, 6, 4.8, 8, "sand", b=1.2), s.e(0, -1, 7.4, 9, "sand", b=4)
    s.e(0, -8, 9.6, 6.6, m, b=3), s.r(-10, -7, 4.4, 15, m, b=1.6, rad=2), s.r(5.6, -7, 4.4, 15, m, b=1.6, rad=2)
    for i in range(3):
        s.a(-5 + i * 5, -8, 3, 190, 350, 0.9, "white", b=0, c=0)
    s.d(-3, -1, "#8a6038", 2, 1), s.d(3, -1, "#8a6038", 2, 1)


@o
def hangs(s, a):
    """Una giacca sulla gruccia."""
    m = a or "navy"
    s.a(0, -15, 3, 180, 450, 1.3, "silver", b=0.4), s.p([(0, -13), (13, -5), (-13, -5)], "wood", b=1)
    s.p([(-6, -10), (6, -10), (14, -4), (13, 11), (9, 11), (9, 16), (-9, 16), (-9, 11), (-13, 11), (-14, -4)], m, b=2.6)
    s.p([(-4, -10), (4, -10), (0, 1)], "white", b=0.8), s.p([(-1.4, -8), (1.4, -8), (1.8, -1), (0, 2), (-1.8, -1)], "red", b=0.6), s.l(0, 2, 0, 16, 1, "ink", b=0, c=0), s.d(3, 6, "#ffe8a0", 2, 2), s.d(3, 11, "#ffe8a0", 2, 2)


@o
def namet(s, a):
    """L'etichetta: «ciao, sono»."""
    s.r(-17, -11, 34, 22, a or "red", b=2, rad=3), s.r(-15, -4, 30, 12, "white", b=0.6), s.t(0, -7.6, "CIAO", "#ffffff")
    s.path([(-11, 4), (-8, -1), (-5, 4), (-2, -1), (1, 4), (4, 0), (7, 4), (11, 1)], 1.6, "navy", b=0)


@o
def sleev(s, a):
    """Una manica con il foglietto che spunta."""
    s.p([(-18, 0), (-2, -12), (8, 2), (-8, 16), (-18, 16)], a or "slate", b=3), s.p([(-3, -13), (1, -15), (12, 1), (8, 4)], "white", b=1)
    s.p([(3, -12), (15, -17), (19, -8), (8, -2)], "paper", b=0.8), s.l(8, -11, 15, -14, 1, "ink", b=0, c=0), s.l(10, -7, 16, -10, 1, "ink", b=0, c=0), s.e(9, 0, 4, 4, "skin", b=2)


@o
def redst(s, a):
    """Due foto appuntate, e un filo rosso teso."""
    for x, y, c in ((-10, -6, "sky"), (10, 4, "mint")):
        s.r(x - 8, y - 9, 16, 19, "white", b=0.8), s.r(x - 6, y - 7, 12, 11, "blue" if c == "sky" else "green", b=0, c=0), s.e(x, y - 2, 3, 3.4, "skin", b=1.6), s.r(x - 4, y + 1.4, 8, 3, "dred", b=0.6)
    s.path([(-10, -14), (-3, -3), (4, -6), (10, -4)], 1.8, a or "red", b=0.6), s.e(-10, -15, 2.4, 2.4, "red", b=1.4), s.e(10, -5, 2.4, 2.4, "red", b=1.4)


@o
def burnc(s, a):
    """Una tessera che prende fuoco da un angolo."""
    s.r(-15, -7, 28, 20, a or "paper", b=1), s.r(-12, -3, 9, 11, "blue", b=0.6), s.e(-7.5, 1, 2.8, 3.2, "skin", b=1.4), s.r(-11, 4.4, 7, 3.6, "dred", b=0.6), s.l(0, -1, 7, -1, 1.2, "ink", b=0, c=0), s.l(0, 3, 5, 3, 1.2, "ink", b=0, c=0)
    s.p([(4, 14), (2, 5), (7, -2), (6, -12), (12, -6), (14, -15), (18, -3), (18, 8), (14, 15)], "orange", b=2.6), s.p([(8, 13), (8, 6), (12, -1), (15, 6), (13, 13)], "yellow", b=1.4)


@o
def twinf(s, a):
    """La stessa faccia due volte."""
    for x, c in ((-8, "blue"), (8, a or "dred")):
        s.e(x, 15, 9, 7, c, b=3), s.e(x, -1, 6.4, 7.6, "skin", b=4), s.e(x, -7, 7, 4.4, "brown", b=2.4), s.d(x - 3, -1, "ink", 1, 2), s.d(x + 3, -1, "ink", 1, 2), s.l(x - 2, 3.4, x + 2, 3.4, 1.2, "dred", b=0, c=0)


@o
def valis(s, a):
    """Una valigia che non si chiude: ne spunta una cravatta."""
    s.r(-17, -5, 34, 20, a or "brown", b=2.6, rad=2), s.a(0, -6, 5, 180, 360, 2, "dwood", b=0.8), s.r(-11, -5, 3, 20, "sand", b=0.8), s.r(8, -5, 3, 20, "sand", b=0.8), s.p([(-3, 2), (3, 2), (4, 14), (0, 18), (-4, 14)], "red", b=1), s.r(-6, 0, 12, 3, "gold", b=0.8)


@o
def bizc(s, a):
    """Un biglietto da visita, e un altro sotto con un nome diverso."""
    s.p([(-10, -12), (17, -6), (14, 8), (-13, 2)], a or "pink", b=1), s.r(-17, -3, 30, 18, "white", b=1), s.r(-14, 1, 14, 3, "navy", b=0, c=0), s.l(-14, 7, 4, 7, 1.1, "grey", b=0, c=0), s.l(-14, 11, -2, 11, 1.1, "grey", b=0, c=0), s.e(7, 7, 3, 3, "gold", b=1.2)


@o
def ringm(s, a):
    """Un cerchio di sedie viste di fronte: la gente che parla di te."""
    for i in range(6):
        q = i * pi / 3 + 0.5
        s.e(cos(q) * 13, sin(q) * 10, 4.4, 4.8, ("skin", "brown", "skin2", "skin", "sand", "skin2")[i], b=2.4), s.e(cos(q) * 13, sin(q) * 10 - 3, 4.6, 2.6, ("dwood", "ink", "grey", "orange", "ink", "dred")[i], b=1.4)
    s.t(0, 0, "?", a or "#ffe08a", 2)


@o
def cakeb(s, a):
    """Una torta a due piani, con le candeline."""
    s.r(-16, 3, 32, 13, "white", b=2, rad=2), s.r(-16, 3, 32, 4, a or "pink", b=1.2, rad=2), s.r(-10, -7, 20, 10, "white", b=1.8, rad=2), s.r(-10, -7, 20, 4, a or "pink", b=1.2, rad=2)
    for x in (-6, 0, 6):
        s.r(x - 1, -14, 2, 7, "cyan" if x else "gold", b=0.4), s.e(x, -16, 1.8, 2.6, "orange", b=1), s.d(x, -16, "#fff4b0", 1, 1)
    s.r(-18, 15, 36, 2, "silver", b=0.8)
