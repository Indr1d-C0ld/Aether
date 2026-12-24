"""Gli oggetti delle icone, sesta parte: i palazzi veri. Teche, tastierini, grate, torce, e chi ci cammina in mezzo."""
from math import cos, pi, sin

from things5 import SILENT, O, o  # noqa: F401


@o
def vitrine(s, a):
    """Una teca con dentro qualcosa che vale: gem, cup, coin, none (vuota)."""
    s.r(-12, 8, 24, 7, "dwood", b=2, rad=1), s.r(-14, 13, 28, 3, "dwood", b=1.4), s.r(-10, -14, 20, 22, "#1c3a5c", b=0, c=0)
    s.r(-7, 4, 14, 4, "dred", b=1.6, rad=1)
    if a in (None, "gem"):
        s.p([(-5, -4), (5, -4), (7, -1), (0, 5), (-7, -1)], "cyan", b=2), s.d(-3, -3, "#ffffff", 2, 1)
    elif a == "cup":
        s.p([(-5, -8), (5, -8), (3, 0), (-3, 0)], "gold", b=2), s.r(-1, 0, 2, 3, "gold", b=0.6), s.r(-4, 2.4, 8, 2, "gold", b=1)
    elif a == "coin":
        s.e(0, -2, 5.4, 5.4, "gold", b=2), s.e(0, -2, 3, 3, "orange", b=1)
    else:
        s.e(0, 4.4, 5, 1.4, "ink", b=0)
    for x in (-10, 9):
        s.r(x, -14, 1.4, 22, "silver", b=0.5)
    s.r(-11, -16, 22, 2.6, "silver", b=1), s.l(-7, -6, -3, -11, 1.2, "#cfeaff", c=0), s.l(-7, -2, -5, -4.6, 1.2, "#cfeaff", c=0)


@o
def blueprt(s, a):
    """La pianta di un palazzo, su carta blu."""
    s.r(-15, -11, 30, 22, "blue", b=1.6, rad=1), s.r(-15, -12, 3.4, 24, "ice", b=1.4, rad=1), s.r(12, -12, 3.4, 24, "ice", b=1.4, rad=1)
    w = "#e4f0ff"
    for x, y, q, h in ((-10, -8, 20, 1), (-10, 7, 20, 1), (-10, -8, 1, 16), (9, -8, 1, 16), (-2, -8, 1, 6), (-2, 2, 1, 6), (-10, 0, 5, 1), (3, 0, 7, 1)):
        s.r(x, y, q, h, w, b=0, c=0)
    s.path([(-7, 5), (-7, 3), (0, 3), (0, -5), (6, -5)], 1.2, a or "yellow", c=0), s.d(5, -6, "#ff5a5a", 3, 3)


@o
def grate(s, a):
    """Una grata dell'aria, con due occhi (eyes) o aperta (open)."""
    s.r(-14, -10, 28, 21, "silver", b=2, rad=1), s.r(-11, -7, 22, 15, "ink", b=0)
    if a == "open":  # la grata pende da una vite, e dal buio esce una mano
        s.p([(-11, 4), (6, 11), (4, 17), (-13, 10)], "steel", b=1.4), s.l(-9, 7.4, 3, 12.4, 1, "ink", c=0), s.l(-10, 9.6, 2, 14.6, 1, "ink", c=0)
        s.e(3, -1, 4, 4.4, "skin", b=2)
        for k in range(4):
            s.l(1 + k * 1.9, -1, 0.4 + k * 2.4, 5.6 - abs(k - 1.4), 1.8, "skin")
    else:
        for y in (-5, -1.6, 1.8, 5.2):
            s.r(-11, y, 22, 1.5, "steel", b=0.6)
    if a == "eyes":
        for x in (-5, 5):
            s.e(x, 0.4, 3.6, 3.2, "white", b=1), s.e(x + 0.6, 0.6, 1.6, 1.8, "ink", b=0, c=0)
    for x in (-12.6, 11.2):
        for y in (-8.6, 8.2):
            s.d(x, y, "#4a5068", 2, 2)


@o
def keypad(s, a):
    """Un tastierino accanto a una porta: quattro tasti sono più consumati."""
    s.r(-9, -15, 18, 30, "slate", b=2.4, rad=2), s.r(-6.6, -12.6, 13.2, 6, "#06180e", b=0, c=0)
    s.t(0, -9.6, a or "**", "#4aff9a")
    for i in range(9):
        x, y = -6 + (i % 3) * 4.6, -3.6 + (i // 3) * 4.6
        s.r(x, y, 3.4, 3.4, "gold" if i in (0, 4, 5, 7) else "white", b=0.8, rad=0.5)
    s.d(-5, 11, "#ff4a4a", 2, 2), s.d(3.6, 11, "#3aff7a", 2, 2)


@o
def thermos(s, a):
    """Il termos della camomilla."""
    s.r(-6, -8, 12, 23, a or "dgreen", b=3, rad=2), s.r(-6, -2, 12, 1.6, "silver", b=0, c=0), s.r(-6, 9, 12, 1.6, "silver", b=0, c=0), s.r(-5, -14, 10, 6, "silver", b=2, rad=1)
    s.e(0, 4, 3, 3, "white", b=1), s.d(-1, 3, "#ffd23a", 2, 2)
    for x in (-3, 2):
        s.path([(x, -16), (x + 1.4, -18), (x, -20)], 1.2, "#cfe0ff", c=0)


@o
def biscuit(s, a):
    """Un bocconcino a forma d'osso."""
    m = a or "sand"
    s.r(-9, -3, 18, 6, m, b=2)
    for x in (-10, 10):
        for y in (-3.4, 3.4):
            s.e(x, y, 4, 4, m, b=2.4)
    for x, y in ((-5, 0), (0, 1), (4, -1), (9, 3), (-10, -3)):
        s.d(x, y, "#7a4e24", 1, 1)


@o
def rappel(s, a):
    """Qualcuno che si cala da una corda, a testa in giù (down) o in piedi."""
    s.l(0, -20, 0, -4, 1.4, "sand")
    if a == "down":
        s.l(-3, -2, -1, -9, 3.4, "dark"), s.l(3, -2, 1, -9, 3.4, "dark"), s.r(-4.6, -4, 9.2, 10, "dark", b=2.4, rad=2), s.e(0, 9.4, 4.4, 4.2, "dark", b=2.6), s.r(-3.4, 8.6, 6.8, 2.4, "skin", b=0.6), s.d(-2.4, 9, "#101020", 1, 1), s.d(1.4, 9, "#101020", 1, 1), s.l(-4, 4, -10, 9, 2.6, "dark"), s.l(4, 4, 10, 9, 2.6, "dark")
    else:
        s.e(0, -5, 4.4, 4.4, "dark", b=2.6), s.r(-3.4, -6, 6.8, 2.4, "skin", b=0.6), s.d(-2.4, -5.4, "#101020", 1, 1), s.d(1.4, -5.4, "#101020", 1, 1), s.r(-4.6, -1, 9.2, 10, "dark", b=2.4, rad=2), s.l(-3, 1, -1, -9, 2.4, "dark"), s.l(3, 1, 1, -12, 2.4, "dark"), s.l(-2.4, 8, -5, 15, 3.4, "dark"), s.l(2.4, 8, 4, 14, 3.4, "dark"), s.r(-4.6, 5, 9.2, 1.6, "gold", b=0, c=0)


@o
def sentry(s, a):
    """Chi fa la guardia, con la torcia accesa. zz: dorme; run: corre."""
    if a != "zz":
        s.p([(5, 1), (17, -7), (17, 9)], "#ffe9a0", b=0, c=0)
    s.l(-2.4, 7, -3 - (3 if a == "run" else 0), 15, 3.4, "navy"), s.l(2.4, 7, 3 + (3 if a == "run" else 0), 14, 3.4, "navy"), s.r(-5.4, -4, 10.8, 12.6, "blue", b=2.6, rad=2), s.r(-5.4, 5, 10.8, 1.8, "ink", b=0, c=0), s.d(-3, -1, "#ffd23a", 2, 2)
    s.e(0, -8.6, 4.8, 4.8, "skin", b=2.6), s.p([(-6, -9), (-4.6, -14), (4.6, -14), (6, -9)], "navy", b=2), s.r(-6.4, -10, 12.8, 1.8, "ink", b=0.6), s.d(-1, -12.4, "#ffd23a", 2, 2)
    if a == "zz":
        s.r(-3, -7.4, 2, 1, "#3a2030", b=0, c=0), s.r(1, -7.4, 2, 1, "#3a2030", b=0, c=0)
    else:
        s.d(-2.4, -8, "#201828", 1, 2), s.d(1.6, -8, "#201828", 1, 2), s.l(3, 0, 6.4, 1.4, 2.8, "blue"), s.r(5, 0, 4, 2.6, "ink", b=0.8)


@o
def lasers(s, a):
    """Un corridoio di raggi."""
    s.r(-15, -14, 4, 28, "iron", b=1.4, rad=1), s.r(11, -14, 4, 28, "iron", b=1.4, rad=1)
    for y in (-10, -3, 4, 11):
        s.r(-11, y - 0.9, 22, 2.6, "#7a1024", b=0, c=0), s.r(-11, y, 22, 0.9, "#ff5a5a", b=0, c=0), s.d(-13, y - 0.4, "#ffd0c0", 2, 2), s.d(11.6, y - 0.4, "#ffd0c0", 2, 2)


@o
def monwall(s, a):
    """La parete dei monitor della guardiola. snow: nevica."""
    for i in range(6):
        x, y = -15 + (i % 3) * 10.2, -12 + (i // 3) * 11
        s.r(x, y, 9.4, 10, "slate", b=1.4, rad=1), s.r(x + 1.4, y + 1.4, 6.6, 6, "#0a2a26", b=0, c=0)
        if a == "snow":
            for k in range(14):
                s.d(x + 1.6 + (k * 37 % 60) / 10, y + 1.6 + (k * 23 % 52) / 10, ("#e8f0ff", "#8a98b8")[k % 2], 1, 1)
        else:
            s.r(x + 1.8, y + 5, 5.8, 1, "#2a7a5a", b=0, c=0), i in (1, 3) and s.r(x + 3.8, y + 2.4, 1.8, 3.2, "#8affc0", b=0, c=0), i == 4 and s.r(x + 1.4, y + 1.4, 6.6, 6, "#c23a3a", b=0, c=0)
    s.r(-13, 11, 26, 3, "dwood", b=1.2, rad=1)


@o
def firebell(s, a):
    """La campana dell'antincendio."""
    s.r(-11, -11, 22, 22, "dred", b=2, rad=2), s.e(0, 0, 8.4, 8.4, "red", b=4), s.e(0, 0, 2.6, 2.6, "gold", b=1.4), s.d(-4, -5, "#ffd8d0", 2, 1)
    for d in (-1, 1):
        for r in (14, 17.4):
            s.a(0, 0, r, -24 if d > 0 else 156, 24 if d > 0 else 204, 1.6, "yellow")


@o
def ladderr(s, a):
    """Un tetto di notte, con la botola aperta."""
    s.p([(-16, 4), (0, -6), (16, 4), (16, 15), (-16, 15)], "slate", b=2)
    for y in (6.5, 10.5):
        s.r(-16, y, 32, 0.9, "#2a3450", b=0, c=0)
    s.p([(-5, 4), (5, 4), (7, 11), (-7, 11)], "yellow", b=0), s.p([(-6, 3), (4, 3), (1, -5), (-9, -5)], "wood", b=1.4)


@o
def lockers(s, a):
    """Tre armadietti: da uno spunta una manica."""
    for i in range(3):
        x = -15 + i * 10.2
        s.r(x, -14, 9.6, 28, a or "steel", b=1.4, rad=1), s.d(x + 7, 1, "#ffd23a", 1, 3)
        for y in (-11, -9, -7):
            s.r(x + 2, y, 5, 0.9, "#2a3048", b=0, c=0)
    s.p([(-1, 3), (6, 3), (9, 10), (6, 12), (3, 7), (-1, 8)], "orange", b=1.6)


@o
def hamper(s, a):
    """La cesta della biancheria, con due occhi dentro."""
    s.p([(-13, -2), (13, -2), (10, 14), (-10, 14)], "sand", b=2)
    for i in range(5):
        s.l(-10 + i * 5, 0, -8.4 + i * 4.2, 13, 0.9, "#8a6434", c=0)
    for y in (4, 9):
        s.r(-12, y, 24, 0.9, "#8a6434", b=0, c=0)
    s.p([(-14, -6), (-6, -12), (2, -9), (10, -12), (14, -5), (12, -1), (-12, -1)], "white", b=2.6), s.r(-6, -5, 12, 3.6, "ink", b=0)
    for x in (-3, 3):
        s.e(x, -3.4, 1.7, 1.5, "white", b=0), s.d(x - 0.5, -3.8, "#101020", 1, 1)


@o
def coinroll(s, a):
    """Una moneta che rotola via, e il rumore che fa."""
    s.path([(-15, 11), (-9, 8), (-4, 11), (2, 7)], 1.2, "#7a88b8", c=0), s.e(7, 1, 7, 7.4, "gold", b=2.4), s.e(7, 1, 4, 4.4, "orange", b=1), s.d(4, -3, "#fff8d0", 2, 2)
    for r in (11, 14.4):
        s.a(7, 1, r, 200, 250, 1.4, "yellow")


@o
def wsign(s, a):
    """La freccia che indica l'uscita."""
    s.r(-15, -9, 30, 18, "dgreen", b=2, rad=1), s.r(-13, -7, 26, 14, "green", b=0, c=0), s.p([(3, -5), (10, 0), (3, 5), (3, 2), (-2, 2), (-2, -2), (3, -2)], "white", b=0, c=0)
    s.e(-7, -4.4, 1.7, 1.7, "white", b=0, c=0), s.l(-7, -2, -8, 2, 2, "white", c=0), s.l(-8, 2, -11, 5, 1.5, "white", c=0), s.l(-8, 2, -5, 5, 1.5, "white", c=0), s.l(-7, -1.4, -3.6, 0, 1.4, "white", c=0)


@o
def shelfw(s, a):
    """Una mensola con i pezzi forti: quanti ce ne sono (1-9)."""
    n = int(a or 3)
    s.r(-16, -15, 32, 31, "dwood", b=1.6, rad=1)
    for i in range(9):
        x, y = -10.4 + (i % 3) * 10.4, -9 + (i // 3) * 10
        if i % 3 == 0:
            s.r(-14, y + 4, 28, 1.8, "wood", b=0.6)
        if i < n:
            k = i % 5
            if k == 0:
                s.e(x, y, 3.4, 3.4, "gold", b=1.6)
            elif k == 1:
                s.p([(x - 3.4, y - 1), (x, y - 4), (x + 3.4, y - 1), (x, y + 4)], "cyan", b=1.4)
            elif k == 2:
                s.r(x - 3, y - 3.4, 6, 7, "blue", b=1), s.r(x - 1.6, y, 3.4, 3, "white", b=0, c=0)
            elif k == 3:
                s.e(x, y + 1, 3, 3, "red", b=1.6), s.r(x - 0.6, y - 4, 1.2, 3, "silver", b=0)
            else:
                s.p([(x - 3, y - 3.4), (x + 3, y - 3.4), (x + 1.4, y + 4), (x - 1.4, y + 4)], "violet", b=1.4)


_ = (cos, pi, sin)
