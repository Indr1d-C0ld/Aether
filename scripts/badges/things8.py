"""Gli oggetti delle icone, ottava parte: il banco delle riparazioni. Radio di cuoio, giradischi, pezzi da circuito, viti, barattoli, bancarelle."""
from math import cos, pi, sin

from engine import N, Obj  # noqa: F401
from things7 import SILENT, O, o  # noqa: F401


# ------------------------------------------------------------------ gli apparecchi
@o
def merla(s, a):
    """La radio di cuoio con il manico."""
    m = a or "leather"
    s.path([(-9, -9), (-7, -14), (7, -14), (9, -9)], 2.2, "dwood"), s.r(-15, -9, 30, 22, m, b=2.4, rad=2)
    for i in range(9):
        s.d(-13.4 + i * 3.2, -7.8, "#f0d8a8"), s.d(-13.4 + i * 3.2, 11, "#f0d8a8")
    s.e(-6, 2, 7, 7, "dwood", b=1.4), s.e(-6, 2, 5.6, 5.6, "ink", b=0, c=0)
    for i in range(4):
        for j in range(4):
            s.d(-10 + i * 2.6, -2 + j * 2.6, "gold")
    s.r(3.6, -6, 9.4, 6.4, "#fff0b8", b=0, rad=1), s.l(9, -5.6, 9, 0, 0.8, "#d83040", c=0), s.d(5, -2, "#6a5030"), s.d(7, -2, "#6a5030"), s.d(11, -2, "#6a5030"), s.e(5.6, 6, 2.7, 2.7, "gold", b=2), s.e(11, 6, 2, 2, "gold", b=1.6)


@o
def gira(s, a):
    """Il giradischi a valigetta: il coperchio alzato, il disco che gira."""
    m = a or "yellow"
    s.p([(-14, -15), (14, -15), (15, -3), (-15, -3)], m, b=2), s.p([(-11.6, -13), (11.6, -13), (12.4, -5), (-12.4, -5)], "dwood", b=1)
    for i in range(8):
        s.l(-10.6 + i * 3, -12.4, -11 + i * 3.1, -5.4, 0.7, "sand", c=0)
    s.p([(-15, -2), (15, -2), (16, 9), (-16, 9)], m, b=2), s.r(-16, 9, 32, 4.4, "dwood", b=1.2), s.e(-3, 3.4, 10, 4.8, "ink", b=1.4), s.a(-3, 3.4, 6.4, 190, 260, 0.8, "#8a90b0", c=0), s.e(-3, 3.4, 3.2, 1.7, "red", b=0), s.d(-3.5, 3, "#ffffff")
    s.e(11, 0.4, 2, 2, "silver", b=1.6), s.path([(11, 0.4), (11.6, 5), (5, 6)], 1.4, "silver"), s.d(9, 11, "#ffd860", 2, 1)


@o
def cubo(s, a):
    """Il televisorino portatile, con l'antenna a V. bars, snow, line: che cosa si vede."""
    s.l(-1, -10, -8, -17, 1.2, "silver"), s.l(1, -10, 9, -17, 1.2, "silver"), s.e(0, -10, 4, 2, "ink", b=1)
    s.r(-15, -10, 30, 23, "orange", b=2.6, rad=5), s.r(-12, -7, 18.4, 16.6, "ink", b=1, rad=4), s.r(-10.6, -5.6, 15.6, 13.8, "#0c2430", b=0, rad=3, c=0)
    q = s.M_r(-10.6, -5.6, 15.6, 13.8, 3)
    if a == "snow":
        for i in range(46):
            s.d(-10 + (i * 37 % 146) / 10, -5 + (i * 53 % 128) / 10, "#d0d8ec" if i % 3 else "#5a6488")
    elif a == "line":
        s.put(q & (abs(s.V - 1.4) < 0.7), "#ffffff", 0, c=0), s.put(q & (abs(s.V - 1.4) > 0.7) & (abs(s.V - 1.4) < 1.8), "#4a90a8", 0, c=0)
    else:
        for i, c in enumerate(("#f0f0f0", "#f0e040", "#40e0e0", "#40d050", "#e040c0", "#e04040", "#4060e0")):
            s.put(q & s.M_r(-10.6 + i * 2.24, -5.6, 2.3, 10.4), c, 0, c=0)
    s.e(10.4, -3, 2.4, 2.4, "ink", b=1.6), s.e(10.4, 3, 2.4, 2.4, "ink", b=1.6), s.d(10, -4.4, "#ffffff"), s.d(10, 1.6, "#ffffff"), s.r(8, 7, 5, 1, "ink", b=0, c=0), s.r(8, 9, 5, 1, "ink", b=0, c=0), s.r(-10, 13, 5, 2, "ink", b=0), s.r(5, 13, 5, 2, "ink", b=0)


@o
def walkm(s, a):
    """Il lettore da cintura, con le cuffie."""
    s.a(0, -1, 14.4, 200, 340, 2, "silver"), s.e(-13.6, 2, 3.4, 4.6, "orange", b=2.6), s.e(13.6, 2, 3.4, 4.6, "orange", b=2.6)
    s.r(-9, -8, 18, 23, a or "red", b=2.2, rad=1), s.r(-6.6, -5, 13.2, 10, "ink", b=1, rad=1), s.r(-5.4, -3.4, 10.8, 6.6, "white", b=0.8), s.e(-2.6, 0, 1.5, 1.5, "ink", b=0), s.e(2.8, 0, 1.5, 1.5, "ink", b=0), s.r(-5.4, -3.4, 10.8, 1.6, "cyan", b=0, c=0)
    for i in range(3):
        s.r(-6 + i * 4.4, 8.6, 3.2, 3.4, "silver", b=0.8)


@o
def handh(s, a):
    """Il gioco tascabile, con lo schermo verde."""
    s.r(-10, -15, 20, 30, a or "bone", b=2.2, rad=2), s.r(-7.6, -12.4, 15.2, 13, "slate", b=1, rad=1), s.r(-5.8, -10.6, 11.6, 9.4, "#a8c040", b=0), s.d(-3, -4, "#33461a", 3, 3), s.d(2, -8, "#33461a", 2, 2), s.l(-5.4, -2, 5.4, -2, 1, "#33461a", c=0)
    s.l(-7, 6, -1.6, 6, 2.4, "ink"), s.l(-4.3, 3.4, -4.3, 8.6, 2.4, "ink"), s.e(3, 7.4, 1.9, 1.9, "magenta", b=1.6), s.e(6.8, 4.8, 1.9, 1.9, "magenta", b=1.6)
    for i in range(3):
        s.l(2 + i * 2, 13, 3.4 + i * 2, 10.6, 0.8, "slate", c=0)


@o
def calcp(s, a):
    """La calcolatrice da tavolo, con il numero verde."""
    s.p([(-12, -13), (12, -13), (14, 14), (-14, 14)], a or "bone", b=2.4), s.r(-10, -11, 20, 7, "ink", b=1, rad=1), s.t(3, -7.6, "1705" if s.k > 0.8 else "17", "#5affb0")
    for j in range(4):
        for i in range(4):
            s.r(-11 + i * 5.8, -1.6 + j * 3.8, 4.4, 2.8, "orange" if i == 3 else "slate" if j else "red" if i == 0 else "slate", b=0.8)


# ------------------------------------------------------------------ dentro
@o
def pcb(s, a):
    """La scheda con le piste. crack: attraversata da una crepa. sand: di cartone pressato."""
    s.r(-15, -12, 30, 24, "sand" if a == "sand" else "dgreen", b=1.4, rad=1)
    k = "#c89858" if a == "sand" else "#5ad08a"
    for p in (((-13, 7), (-6, 7), (-6, 1), (-1, 1)), ((4, -4), (9, -4), (9, -9), (13, -9)), ((-9, -9), (-9, -3), (-5, -3)), ((3, 3), (3, 8), (11, 8)), ((-3, -9), (2, -9))):
        s.path(p, 0.9, k, c=0)
    for x, y in ((-13, 7), (13, -9), (11, 8), (-9, -9), (2, -9), (-13, -9.6), (13, 10)):
        s.d(x - 0.6, y - 0.6, "gold", 2, 2)
    s.r(-5, -4.6, 10, 8, "ink", b=1.2)
    for i in range(4):
        s.d(-4 + i * 2.5, -6.4, "silver", 1, 2), s.d(-4 + i * 2.5, 3.6, "silver", 1, 2)
    s.d(-3.6, -3.4, "#8a90b0"), s.e(8.4, 3, 2.6, 2.6, "copper", b=1.6), s.r(-13, 0.6, 4.6, 2.2, "blue", b=0.8)
    if a == "crack":
        s.path([(-2, -13), (1, -7), (-3, -2), (2, 3), (-1, 8), (1, 13)], 1.8, "#120a1c", c=0), s.path([(-1, -13), (2, -7), (-2, -2), (3, 3), (0, 8), (2, 13)], 0.6, "#c8f0d8", c=0)


@o
def resis(s, a):
    """La resistenza, con le sue fasce. cut: un filo si è staccato."""
    s.l(-16, 0, -9, 0, 1.6, "silver"), s.l(9, 0, 13 if a == "cut" else 16, 3 if a == "cut" else 0, 1.6, "silver"), s.r(-10, -5, 5, 10, "sand", b=2.4, rad=2), s.r(5, -5, 5, 10, "sand", b=2.4, rad=2), s.r(-7, -4, 14, 8, "sand", b=2.6)
    for x, c in ((-6, "#8a4a28"), (-2.6, "#1c1a2c"), (0.8, "#e8752a"), (5.6, "#ffcc40")):
        s.put(s.M_r(x, -5, 2, 10) & s.m, c, 0, c=0)
    if a == "cut":
        s.p([(3 + (5 if i % 2 == 0 else 2) * cos(i * pi / 5) + 9, -4 + (5 if i % 2 == 0 else 2) * sin(i * pi / 5)) for i in range(10)], "#ffe060", b=0, flat=True)


@o
def capac(s, a):
    """Il condensatore elettrolitico. old: gonfio, e perde."""
    if a == "old":
        s.e(3, 13, 11, 3, "olive", b=1.2), s.e(-6, 14, 5, 2, "olive", b=1)
    s.l(-3, 9, -3, 16, 1.4, "silver"), s.l(3, 9, 3, 14, 1.4, "silver"), s.r(-9, -11, 18, 21, a if a and a != "old" else "navy", b=3.4), s.e(0, 10, 9, 3, a if a and a != "old" else "navy", b=1.6), s.r(4, -10, 4, 19, "white", b=0.6, c=0)
    for y in (-7, -2, 3):
        s.r(5, y, 2, 1, "ink", b=0, c=0)
    s.e(0, -11, 9, 4.6 if a == "old" else 3.4, "silver", b=1.8), s.l(-4, -11, 4, -11, 0.8, "slate", c=0), s.l(0, -13, 0, -9, 0.8, "slate", c=0)


@o
def fusev(s, a):
    """Il fusibile di vetro. blown: bruciato."""
    s.r(-9, -4.6, 18, 9.2, "#3a3440" if a == "blown" else "ice", b=2.4)
    if a == "blown":
        s.path([(-9, 0), (-4, 1), (-2, 3)], 0.9, "silver", c=0), s.path([(9, 0), (5, -1), (3, 1.6)], 0.9, "silver", c=0), s.e(0, 0, 4.4, 3.6, "#181420", b=0, c=0)
    else:
        s.curve(lambda u: (u, 1.4 * sin(u * 0.7)), -9, 9, 0.9, "slate", c=0), s.l(-7, -2.6, 6, -2.6, 0.9, "#ffffff", c=0)
    s.r(-15, -5.6, 7, 11.2, "gold", b=2.6), s.r(8, -5.6, 7, 11.2, "gold", b=2.6)


@o
def transi(s, a):
    """Il transistor, sulle sue tre gambe."""
    for x, q in ((-5, -8), (0, 0), (5, 8)):
        s.path([(x, 4), (x, 9), (q, 15)], 1.6, "gold")
    s.put(s.M_e(0, -2, 10, 11) & (s.V < 5), a or "ink", 3.4), s.r(-10, 1, 20, 4, a or "ink", b=1.4), s.t(0, -2.6, "C6", "#c8d0e8"), s.a(0, -2, 8, 200, 250, 1, "#ffffff", c=0)


@o
def valve(s, a):
    """La valvola accesa. off: spenta."""
    x, y = s.at(0, -2)
    if a != "off":
        s.ic.under(x, y, 19 * s.k, "#ff9a40", 0.8)
    s.p([(-8, 6), (-8, -8), (-4, -13), (0, -16), (4, -13), (8, -8), (8, 6)], "glass" if a != "off" else "slate", b=3), s.r(-3.4, -7, 6.8, 12, "iron", b=1.2, c=0)
    if a != "off":
        s.l(-5.4, 4, -5.4, -4, 1.2, "#ffb050", c=0), s.l(5.4, 4, 5.4, -4, 1.2, "#ffb050", c=0), s.l(-1, -5, -1, 3, 0.9, "#fff0a0", c=0), s.l(1.4, -5, 1.4, 3, 0.9, "#ff8a30", c=0)
    s.l(-5.6, -7, -4, -11, 1, "#ffffff", c=0), s.r(-9, 5, 18, 6, "dwood", b=1.8, rad=1)
    for x in (-6, -2, 2, 6):
        s.l(x, 11, x, 14.4, 1.4, "gold")


@o
def beltp(s, a):
    """La cinghia fra due pulegge. slack: molle."""
    s.e(-8, 0, 8, 8, "ink", b=1.6), s.e(9, 0, 5.4, 5.4, "ink", b=1.4)
    s.l(-8, -7.4, 9, -4.8, 1.8, "ink")
    s.path([(-8, 7.4), (0, 11), (9, 4.8)] if a == "slack" else [(-8, 7.4), (9, 4.8)], 1.8, "ink")
    s.e(-8, 0, 6.6, 6.6, "bone", b=2), s.e(9, 0, 4, 4, "bone", b=1.6), s.e(-8, 0, 2, 2, "gold", b=1.4), s.e(9, 0, 1.4, 1.4, "gold", b=1)
    for i in range(5):
        s.e(-8 + 4.4 * cos(i * 1.257), 4.4 * sin(i * 1.257), 1, 1, "slate", b=0, c=0)


@o
def battp(s, a):
    """Due pile. crust: con la crosta verde ai poli."""
    for y, f in ((-6.4, 1), (5.4, -1)):
        s.r(-13, y - 5, 24, 10, "red" if f > 0 else "navy", b=3, rad=1), s.r(-13 if f > 0 else 4, y - 5, 7, 10, "gold", b=3), s.r(11 if f > 0 else -15.4, y - 2, 2.6, 4, "silver", b=1), s.t(3 * f, y, "+" if f > 0 else "-", "#ffffff")
    if a == "crust":
        for x, y, r in ((11, -7, 3), (13, -4, 2.4), (9, -10, 2), (-14, 5, 3), (-12, 8.6, 2.2), (-15, 2, 2)):
            s.e(x, y, r, r, "teal", b=1.6), s.d(x - 0.6, y - 0.8, "#c8fff0")


# ------------------------------------------------------------------ il lavoro
@o
def mmeter(s, a):
    """Il tester, con il numero che si legge."""
    s.path([(-4, 13), (-10, 16), (-14, 8), (-15, -4)], 1.6, "red"), s.path([(4, 13), (10, 16), (14, 8), (15, -4)], 1.6, "ink"), s.l(-15, -4, -15, -10, 2.6, "red"), s.l(15, -4, 15, -10, 2.6, "ink"), s.l(-15, -10, -15, -14, 1, "silver"), s.l(15, -10, 15, -14, 1, "silver")
    s.r(-10, -15, 20, 29, "yellow", b=2.4, rad=2), s.r(-7.6, -12.6, 15.2, 8, "#b8d08a", b=0, rad=1), s.t(0, -8.4, a or "1.5", "#23361a") if s.k > 0.7 else s.l(-4, -8.4, 4, -8.4, 1.4, "#23361a", c=0), s.e(0, 3, 6, 6, "ink", b=1.8), s.l(0, 3, 3, -1, 1.4, "#ffffff", c=0)
    for i in range(5):
        s.d(7.6 * cos(-2.6 + i * 0.5) - 0.4, 3 + 7.6 * sin(-2.6 + i * 0.5), "#7a5a10")


@o
def jointp(s, a):
    """La saldatura vista da vicino. cold: grigia e storta. burnt: nera. crack: crepata."""
    s.r(-16, 6, 32, 8, "dgreen", b=1.4), s.e(0, 7, 13, 3.6, "copper", b=1.4), s.l(0, -15, 0, 0, 3, "silver")
    m = {"cold": "grey", "burnt": "ink", "crack": "steel"}.get(a or "", "silver")
    if a == "cold":
        s.p([(-10, 7), (-7, 0), (-5, -5), (3, -7), (7, -1), (6, 3), (10, 7)], m, b=3)
        for x, y in ((-4, 0), (2, 3), (3, -3), (-6, 4)):
            s.d(x, y, "#4a5268", 2, 1)
    else:
        s.p([(-11, 7), (-7, 5), (-3.6, -1), (-1.8, -8), (1.8, -8), (3.6, -1), (7, 5), (11, 7)], m, b=4)
        if a == "crack":
            s.path([(-9, 5), (-4, 3), (-3, 0), (1, 1), (4, 4), (9, 5)], 1.3, "#140c20", c=0)
        elif a == "burnt":
            s.e(-3, -11, 3, 2.4, "grey", b=2), s.e(3, -14, 4, 3, "slate", b=2)
        else:
            s.l(-3.4, 3, -1.6, -4, 1.5, "#ffffff", c=0), s.d(4, 4, "#e8f0ff")


@o
def spool(s, a):
    """Il rocchetto dello stagno, con il filo che scappa."""
    s.path([(6, -4), (14, -8), (15, -13), (11, -15)], 1.2, "silver"), s.e(0, 9, 12, 4.4, a or "blue", b=1.4), s.r(-8, -8, 16, 17, "silver", b=3.6)
    for y in range(-6, 9, 2):
        s.l(-8, y, 8, y + 0.8, 0.6, "slate", c=0)
    s.e(0, -8, 12, 4.4, a or "blue", b=1.4), s.e(0, -8, 4, 1.7, "ink", b=0), s.a(0, -8, 9, 190, 250, 0.8, "#ffffff", c=0)


@o
def screwp(s, a):
    """Una vite. m: il metallo."""
    m = a or "silver"
    s.p([(-3, -5), (3, -5), (2.4, 12), (0, 16), (-2.4, 12)], m, b=2)
    for y in range(-3, 13, 3):
        s.l(-4, y + 1.4, 4, y, 1.4, m)
    s.put(s.M_e(0, -7, 9, 7) & (s.V < -5), m, 3), s.l(-5, -10.4, 5, -10.4, 1.8, "#241a30", c=0)


@o
def jarp(s, a):
    """Il barattolo delle viti avanzate."""
    s.r(-11, -9, 22, 24, "glass", b=2.4, rad=3), s.r(-9, -1, 18, 14, "slate", b=1, rad=2, c=0)
    for i, (x, y, r) in enumerate(((-6, 3, 0), (0, 1, 1), (6, 3, 0), (-3, 7, 1), (4, 8, 0), (-7, 10, 1), (1, 11, 0), (7, 11, 1))):
        m = ("silver", "gold", "copper")[i % 3]
        s.l(x - 2, y - 1 + r * 2, x + 2, y + 1 - r * 2, 1.5, m, c=0), s.e(x - 2, y - 1 + r * 2, 1.7, 1.7, m, b=1, c=0)
    s.r(-12, -14, 24, 6, a or "red", b=1.6, rad=1), s.l(-8.6, -5, -8.6, 9, 1.2, "#ffffff", c=0)


@o
def swabp(s, a):
    """Il cotton fioc e lo spray per i contatti."""
    s.r(-13, -6, 12, 20, "cyan", b=2.6, rad=1), s.r(-12, -10, 10, 4, "white", b=1.4), s.r(-9, -14, 5, 4, "red", b=1), s.r(-12, 1, 10, 7, "white", b=0, c=0), s.t(-7, 4.4, "OK", "#2a72b8") if s.k > 0.9 else s.d(-7.6, 3.4, "#2a72b8", 2, 3), s.l(3, 13, 12, -9, 1.6, "white"), s.e(13, -11, 3, 3.6, "white", b=2.6), s.e(2.4, 14, 2.6, 2, "teal", b=1.6)


@o
def tweez(s, a):
    """Le pinzette con un pezzetto in punta."""
    s.p([(-3, -15), (0, -16), (-1, 0), (-2, 8), (-4.4, 0)], "silver", b=1.6), s.p([(3, -15), (0, -16), (1, 0), (2, 8), (4.4, 0)], "steel", b=1.6), s.r(-4, 7, 8, 6, a or "ink", b=1.4)
    for x in (-3, 0, 3):
        s.l(x, 13, x, 16, 1.1, "gold")


@o
def thermi(s, a):
    """Quello che vede la termocamera."""
    s.r(-15, -12, 30, 24, "orange", b=2, rad=2), s.r(-12.4, -9.4, 24.8, 18.8, "#1c0c4a", b=0, rad=1)
    q = s.M_r(-12.4, -9.4, 24.8, 18.8, 1)
    for r, c in ((11.6, "#5a1a8a"), (8.8, "#c83a6a"), (6, "#f08a2a"), (3.4, "#f8e05a"), (1.6, "#ffffff")):
        s.put(q & s.M_e(2, -1, r * 1.15, r), c, 0, c=0)
    s.l(-8, -1, -4, -1, 0.8, "#ffffff", c=0), s.l(8, -1, 12, -1, 0.8, "#ffffff", c=0)


@o
def zapf(s, a):
    """La faccia di chi ha preso la scossa."""
    for i in range(9):
        t = -pi + i * pi / 8
        s.p([(5 * cos(t - 0.25), -4 + 5 * sin(t - 0.25)), ((14 + i % 2 * 3) * cos(t), -4 + (12 + i % 2 * 3) * sin(t)), (5 * cos(t + 0.25), -4 + 5 * sin(t + 0.25))], "ink", b=1.4)
    s.e(0, 1, 8, 9.4, a or "skin", b=5), s.e(-3.4, 0, 2.6, 2.6, "white", b=0), s.e(3.4, 0, 2.6, 2.6, "white", b=0), s.d(-3.8, -0.4, "ink"), s.d(3, -0.4, "ink"), s.e(0, 6.4, 2.4, 2.2, "#401828", b=0), s.l(-6, -4.4, -2, -5.4, 1, "brown", c=0), s.l(6, -4.4, 2, -5.4, 1, "brown", c=0)


@o
def matb(s, a):
    """Il tappetino con la griglia."""
    m = a or "dgreen"
    s.p([(-11, -9), (11, -9), (16, 11), (-16, 11)], m, b=1.4)
    for i in range(1, 6):
        k = i / 6
        s.l(-11 + 22 * k, -8, -16 + 32 * k, 10, 0.7, "#8ae0b0", c=0)
    for y, w in ((-5, 11.6), (-0.6, 13), (5, 14.4)):
        s.l(-w, y, w, y, 0.7, "#8ae0b0", c=0)


@o
def benchp(s, a):
    """Il banco: il piano, la lampada, un lavoro aperto."""
    s.r(-16, 5, 32, 4, "wood", b=1.2), s.r(-14, 9, 4, 7, "dwood", b=1), s.r(10, 9, 4, 7, "dwood", b=1), s.r(-8, 9, 16, 4, "dwood", b=1), s.r(-2, 10.2, 4, 1.4, "gold", b=0)
    s.path([(-12, 4.6), (-14, -6), (-5, -13)], 1.6, "red"), s.p([(-7, -15), (-1, -14), (2, -7), (-7, -8)], "red", b=1.6), s.p([(-7, -8), (2, -7), (8, 4.6), (-9, 4.6)], "#fff0a8", b=0, flat=True) if a != "off" else s
    s.r(0, -1, 11, 6, "orange", b=1.4, rad=1), s.e(3.4, 2, 2, 2, "ink", b=0), s.r(7, 0.4, 3, 3, "bone", b=0)


@o
def wallsh(s, a):
    """La mensola con tre cose accese."""
    O["cubo"](Obj2(s, -7, -3, 0.62), None)
    O["merla"](Obj2(s, 9, -2, 0.5), None)
    s.r(-16, 6, 32, 3.4, "wood", b=1), s.p([(-12, 9.4), (-9, 9.4), (-12, 15)], "iron", b=1), s.p([(12, 9.4), (9, 9.4), (12, 15)], "iron", b=1)


class Obj2:
    """Un oggetto dentro un altro oggetto: stesse forme, spostate e più piccole."""

    def __init__(self, s, x, y, k):
        self._s, self._x, self._y, self._k = s, x, y, k
        self.U, self.V, self.k = (s.U - x) / k, (s.V - y) / k, s.k * k
        self.ic = s.ic

    @property
    def m(self):
        return self._s.m

    def at(self, x, y):
        return self._s.at(self._x + x * self._k, self._y + y * self._k)

    def put(self, mask, mat, b=2.0, t=0.0, c=1, flat=False):
        return self._s.put(mask, mat, max(0, b * self._k) if b else b, t, c, flat)

    def d(self, x, y, col, w=1, h=1):
        self._s.d(self._x + x * self._k, self._y + y * self._k, col, w, h)
        return self

    def __getattr__(self, n):
        f = getattr(Obj, n)
        return lambda *a, **k: f(self, *a, **k)


# ------------------------------------------------------------------ in piazza, in discarica, in bottega
@o
def heap(s, a):
    """La montagna di rottami. top: qualcosa brilla in cima."""
    s.p([(-17, 14), (-12, 4), (-6, 0), (-2, -7), (4, -8), (8, -1), (13, 4), (17, 14)], "iron", b=2.4)
    for x, y, w, h, m in ((-11, 6, 7, 6, "orange"), (-3, 3, 8, 7, "slate"), (6, 5, 7, 7, "teal"), (-5, -4, 6, 5, "sand"), (2, -4, 6, 5, "dred"), (-1, 10, 6, 4, "yellow")):
        s.r(x, y, w, h, m, b=1.2)
    s.e(-8, 12, 3, 3, "ink", b=1), s.e(-8, 12, 1.2, 1.2, "silver", b=0), s.path([(4, 2), (7, -3), (12, 0), (14, 6)], 1.2, "copper"), s.d(-9, 8, "ink", 3, 1), s.d(8, 7, "#a8ffe0", 2, 1)
    if a == "top":
        s.p([(1 + (7 if i % 2 == 0 else 2) * cos(i * pi / 4), -13 + (7 if i % 2 == 0 else 2) * sin(i * pi / 4)) for i in range(8)], "#fff0a0", b=0, flat=True)


@o
def bootsp(s, a):
    """Gli stivali di gomma."""
    m = a or "green"
    for x, y in ((2, -1), (-9, 1)):
        s.p([(x, y - 14), (x + 8, y - 14), (x + 8, y + 5), (x + 14, y + 8), (x + 14, y + 13), (x, y + 13)], m, b=2.6), s.r(x - 0.4, y - 14, 8.8, 3, "white", b=0.8), s.r(x - 0.6, y + 11, 15, 3, "dwood", b=0.8)
    s.e(-12, 14.4, 5, 1.8, "brown", b=0.8), s.d(-5, 5, "#c8a070", 2, 1)


@o
def dtruck(s, a):
    """Il camion che scarica: il cassone ribaltato, la roba che scivola giù."""
    m = a or "yellow"
    s.l(-3, 6, 4, -4, 2.2, "silver"), s.p([(-7, -15), (-3, -16), (15, 2), (12, 8), (-1, 1)], m, b=2.2), s.p([(-3, -16), (-1, -17), (16, 0), (15, 2)], "dwood", b=0.8)
    for i in range(3):
        s.l(-2.4 + i * 4.4, -10 + i * 4.4, -0.6 + i * 4.4, -2.6 + i * 3.2, 0.9, "dwood", c=0)
    s.r(-16, -6, 10, 14, "orange", b=2, rad=2), s.r(-15, -4, 6, 5, "ice", b=1, rad=1), s.d(-15.4, 4, "#fff0a0", 2, 2), s.r(-16, 7, 27, 3, "iron", b=1)
    for x in (-10, 5):
        s.e(x, 11, 4.2, 4.2, "ink", b=1.8), s.e(x, 11, 1.7, 1.7, "silver", b=0)
    for x, y, w, q in ((14.4, 7, 3.6, "red"), (16, 11.6, 3.2, "cyan"), (12, 13.4, 3.4, "sand"), (4, -13, 4, "teal"), (9, -9, 3.4, "magenta")):
        s.r(x - w / 2, y - w / 2, w, w, q, b=1)


@o
def pcan(s, a):
    """Il barattolo di vernice, che cola."""
    m = a or "cyan"
    s.a(0, -7, 12, 190, 350, 1.2, "steel"), s.r(-10, -7, 20, 21, "silver", b=3), s.e(0, 14, 10, 2.6, "silver", b=1), s.e(0, -7, 10, 3.4, m, b=1.2)
    for x, h in ((-8, 8), (-4, 13), (0, 6), (4, 10), (7, 5)):
        s.r(x - 1.6, -6, 3.4, h, m, b=1, rad=1.6, c=0)
    s.a(0, -7, 7, 190, 250, 1, "#ffffff", c=0)


@o
def brushp(s, a):
    """Il pennello."""
    s.l(6, -8, 14, -15, 4, "wood", b=1.8), s.p([(-3, -3), (3, -9), (9, -3), (3, 3)], "silver", b=1.6), s.p([(-3, -3), (3, 3), (-3, 10), (-13, 13), (-9, 3)], a or "magenta", b=2), s.l(-3, 0, -9, 8, 0.8, "#ffffff", c=0)


@o
def shpris(s, a):
    """Il cartellino del prezzo barrato."""
    s.p([(-15, -4), (-7, -11), (15, -11), (15, 11), (-7, 11), (-15, 4)], a or "yellow", b=2), s.e(-9, 0, 2, 2, "ink", b=0), s.path([(-9, 0), (-15, -8), (-12, -15)], 1, "white"), s.path([(-9, 0), (-15, -8), (-12, -15)], 1, "white", c=0)
    if a == "green":
        s.t(4, 0, "0", "#f4fff0", 3)
    elif s.k < 0.75:
        s.t(4, 0, "30", "#fff0c0")
    else:
        s.t(4, -4.6, "60", "#3a2410"), s.l(-2, -3, 11, -6.6, 1.5, "red", c=0), s.t(4, 5, "30", "#c02038", 2)


@o
def duckp(s, a):
    """La papera di gomma."""
    s.e(1, 6, 14, 8.4, a or "yellow", b=5), s.p([(11, 3), (17, -3), (15, 7)], a or "yellow", b=1.6), s.e(-5, -5, 7.6, 7.6, a or "yellow", b=5), s.p([(-11, -6), (-17, -4), (-15.6, -1.4), (-10.6, -2)], "orange", b=1.4), s.d(-8, -8, "ink", 2, 2), s.d(-8, -8, "#ffffff"), s.e(4, 5, 5.4, 3.4, "orange", b=1.2, t=1)


@o
def parcel(s, a):
    """Il pacco con il filo, pronto da consegnare."""
    s.r(-13, -7, 26, 20, "sand", b=2.2), s.r(-1.4, -7, 2.8, 20, a or "red", b=0.8), s.r(-13, 1, 26, 2.8, a or "red", b=0.8), s.e(-4, -9, 4, 2.8, a or "red", b=1.2), s.e(4, -9, 4, 2.8, a or "red", b=1.2), s.e(0, -8, 1.8, 1.8, a or "red", b=1), s.r(4, 6, 7, 5, "white", b=0), s.l(5, 7.6, 10, 7.6, 0.7, "slate", c=0), s.l(5, 9.4, 8, 9.4, 0.7, "slate", c=0)


@o
def servb(s, a):
    """Il campanello da banco."""
    s.r(-14, 9, 28, 4, "dwood", b=1.2, rad=1), s.put(s.M_e(0, 9, 12.4, 14) & (s.V < 9), a or "gold", 5), s.r(-1.4, -9, 2.8, 5, "silver", b=1), s.e(0, -9.6, 3, 2, "silver", b=1.6), s.a(0, 9, 9.4, 205, 245, 1.4, "#ffffff", c=0)


@o
def oldtag(s, a):
    """La targhetta con la matricola."""
    s.r(-15, -8, 30, 16, a or "silver", b=2, rad=2), s.t(0, -3.4, "NO", "#2a3050"), s.t(0, 3.4, "003", "#b82038")
    for x in (-12.4, 12.4):
        s.e(x, 0, 1.4, 1.4, "ink", b=0), s.d(x - 0.6, -0.6, "#ffffff")


@o
def flipn(s, a):
    """Il marchio stampato a rovescio."""
    s.r(-14, -10, 28, 20, a or "teal", b=2.2, rad=3)
    for i, (x, w) in enumerate(((-9, 6), (-1, 4), (5, 6))):
        s.r(x, -4, w, 1.8, "gold", b=0), s.r(x, 2.6, w, 1.8, "gold", b=0), s.r(x + (w - 1.8 if i % 2 else 0), -4, 1.8, 8, "gold", b=0)
    s.path([(-8, 13.6), (0, 16), (8, 13.6)], 1.4, "white"), s.p([(8, 11), (12.6, 13), (8, 16)], "white", b=0)
