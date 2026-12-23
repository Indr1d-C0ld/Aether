"""Gli oggetti delle icone, quarta parte: le scene che servono a un traguardo solo."""
from math import cos, pi, sin

from engine import N, Obj, rgb
from things3 import O, SILENT, o  # noqa: F401


@o
def bounce(s, a):
    """Una palla che rimbalza, con la scia tratteggiata."""
    for x0, w, h, n in ((-15, 9, 11, 5), (-6, 13, 19, 8)):
        for i in range(n):
            u = (i + 0.5) / n
            s.d(x0 + w * u - 1, 10 - h * 4 * u * (1 - u), "#ffffff" if x0 > -10 else "#d8b8e8", 2, 2)
    s.r(-15, 12.6, 30, 2.6, "slate", b=1), s.e(9, 5, 6.4, 6.4, a or "magenta", b=5), s.d(6, 1, "#ffffff", 2, 2)


@o
def hang(s, a):
    """Appeso a un cavo sopra il pavimento sorvegliato."""
    s.l(0, -17, 0, -3, 1, "white", b=0)
    s.path([(-4, -1), (-10, -4), (-15, -1)], 3.2, "slate", b=1.6), s.path([(-4, 1), (-9, 3), (-14, 6)], 3.2, "slate", b=1.6)
    s.path([(5, 0), (9, 5), (14, 6)], 2.8, "slate", b=1.4), s.l(-5, 0, 6, 0, 7, "slate", b=3), s.r(-2, -4, 4, 4, "silver", b=1)
    s.e(10, -2, 4.2, 4.4, "skin", b=3), s.put(s.M_e(10, -3.6, 4.8, 4) & (s.V < -3), "brown", 1.6), s.d(12, -2, "ink", 1, 2)
    s.r(-15, 12, 30, 3, "steel", b=1)
    for x in (-11, -3, 5, 12):
        s.d(x, 11, "#ff3355", 2, 1)


@o
def comma(s, a):
    s.put(s.M_e(0, 0, 6) | s.M_p([(5.8, 0), (4, 9), (-4, 14), (-2, 8), (0, 4)]), a or "red", 3)


@o
def colos(s, a):
    m = "sand"
    s.p([(-15, 12), (-14, -3), (-6, -10), (7, -11), (7, -5), (12, -4), (14, 0), (15, 12)], m, b=2.4)
    for y, xs in ((-6, (-6, -1, 4)), (0, (-11, -6, -1, 4, 9)), (6, (-11, -6, -1, 4, 9))):
        for x in xs:
            s.put(s.M_e(x + 0.6, y + 1, 1.7) | s.M_r(x - 1.1, y + 1, 3.4, 3.4), "ink", 0, c=0)
    s.tint(s.M_r(-15, 3.8, 30, 1), "#6a4a20", 0.5), s.tint(s.M_r(-15, -2.4, 30, 1), "#6a4a20", 0.5)


@o
def tight(s, a):
    """Un equilibrista, senza rete."""
    s.path([(-16, 8), (0, 10), (16, 8)], 1.2, "bone"), s.l(-0.6, 9, -1.6, 3, 2.4, "navy"), s.l(1, 9, 1.4, 3, 2.4, "navy"), s.r(-3, -4, 6.4, 8, a or "red", b=2), s.l(-13, 1, 13, -4, 1.4, "gold"), s.e(0.4, -8, 3.6, 3.8, "skin", b=2.6), s.put(s.M_e(0.4, -9.6, 4.2, 3.2) & (s.V < -8.6), "brown", 1.4), s.l(-3, -2, -6, 0, 2, a or "red"), s.l(3, -2, 6, -2.4, 2, a or "red")


@o
def laundry(s, a):
    """Panni stesi, e nemmeno tanto puliti."""
    s.path([(-16, -9), (0, -7), (16, -10)], 1, "bone")
    s.p([(-13, -9), (-5, -8), (-3, -4), (-5, -3), (-5, 6), (-13, 6), (-13, -3), (-15, -4)], "cyan", b=2), s.p([(1, -7), (11, -8), (11, 3), (12, 13), (7, 13), (6, 3), (5, 13), (0, 13)], "slate", b=2)
    for x, y, r in ((-9, 1, 2), (-7, -4, 1.2), (3, 0, 1.8), (9, 8, 1.4)):
        s.e(x, y, r, r * 0.8, "brown", b=0, c=0)
    for x, y in ((-12, -10), (-6, -9), (2, -8), (10, -9)):
        s.r(x, y, 1.6, 3, "red", b=0)


@o
def palette(s, a):
    s.e(0, 1, 14.4, 11.4, "wood", b=2.4), s.cut(s.M_e(5, 6, 3)), s.l(3, -4, 14, -15, 1.8, "gold")
    for x, y, c in ((-8, -2, "red"), (-3, -6, "yellow"), (4, -4, "cyan"), (-9, 4, "magenta"), (-3, 8, "green")):
        s.e(x, y, 2.6, 2.2, c, b=1.6)


@o
def copter(s, a):
    """Un cappello con l'elica."""
    m = "slate"
    s.r(-0.8, -12, 1.8, 7, "steel", b=0.8)
    for f in (-1, 1):
        s.p([(0, -13), (14 * f, -15), (15 * f, -12), (0, -11)], "silver", b=1)
    s.e(0, -12, 2, 2, "red", b=1.4), s.e(0, 9, 14, 4.4, m, b=2), s.p([(-8.6, 9), (-8, -2), (-3, -5), (0, -3), (3, -5), (8, -2), (8.6, 9)], m, b=4), s.p([(-8.6, 4), (8.6, 4), (8.6, 8), (-8.6, 8)], "ink", b=1)


@o
def ransom(s, a):
    """La lettera con le lettere ritagliate."""
    s.r(-12, -14, 24, 28, "paper", b=1.2)
    T = (("P", "#f4f4ff", "#c8304c"), ("A", "#ffe45a", "#2a1a40"), ("6", "#7ae8ff", "#1a2a60"), ("a", "#ff9ad0", "#4a1030"), ("$", "#b8ff9a", "#1a4a20"), ("X", "#2a2440", "#ffffff"), ("7", "#ffb05a", "#3a1a08"), ("Y", "#e8e8f8", "#3a50c8"), ("!", "#ff5a6a", "#ffffff"))
    for i, (ch, bg, fg) in enumerate(T):
        x, y = -7.4 + (i % 3) * 7.4, -8.6 + (i // 3) * 8.4 + (i % 2)
        s.r(x - 3, y - 3.4, 6, 7, bg, b=0), s.t(x, y, ch.upper(), fg)


@o
def confess(s, a):
    """Il confessionale."""
    s.p([(-15, -9), (0, -16), (15, -9)], "dwood", b=1.4), s.r(-15, -9, 30, 24, "wood", b=1.6), s.r(-13, -6, 8, 18, "dred", b=1.6), s.r(5, -6, 8, 18, "dred", b=1.6), s.r(-3.4, -6, 7, 18, "dwood", b=1.2)
    for x in (-11, -8, 7, 10):
        s.r(x, -5, 0.8, 16, "red", b=0, c=0)
    for y in (-4, -2, 0, 2):
        for x in (-2, 0, 2):
            s.d(x, y, "#120a08")
    s.r(-0.6, -15, 1.4, 5, "gold", b=0), s.r(-2, -13.8, 4.4, 1.4, "gold", b=0, c=0)


@o
def stall(s, a):
    m = a or "green"
    s.r(-13, -8, 2, 22, "wood", b=1), s.r(11, -8, 2, 22, "wood", b=1), s.r(-14, 3, 28, 11, "wood", b=1.8)
    for x, y, c in ((-9, 1, "red"), (-4, 1, "orange"), (1, 1, "lime"), (6, 1, "yellow"), (-6.6, -2, "red"), (-1.6, -2, "orange"), (3.6, -2, "lime")):
        s.e(x, y, 2.8, 2.8, c, b=2)
    for i in range(6):
        s.put(s.M_p([(-12 + i * 4, -14), (-8 + i * 4, -14), (-10 + i * 5, -7), (-15 + i * 5, -7)]) | s.M_e(-12.5 + i * 5, -7, 2.5), m if i % 2 == 0 else "white", 1, c=0)


@o
def zipf(s, a):
    """Una cartella chiusa da una cerniera."""
    O["folder"](s, None), s.r(-1.4, -9, 3, 19, "ink", b=0)
    for i in range(6):
        s.d(-1 if i % 2 else 0, -8 + i * 2.6, "#e8ecff", 2, 1)
    s.r(-2.6, 7, 5.4, 6, "silver", b=1.6)


@o
def pbag(s, a):
    s.l(0, -16, 0, -11, 1.4, "steel"), s.r(-7, -11, 14, 25, a or "red", b=5, rad=4), s.r(-7, -8, 14, 2, "white", b=0, c=0), s.r(-7, 9, 14, 2, "white", b=0, c=0), s.p([(8, -1), (11, -3), (11, -8), (14, -4), (18, -5), (15, -1), (17, 3), (13, 2), (11, 6), (11, 1)], "yellow", b=0)


@o
def postcard(s, a):
    m = a or "beach"
    s.r(-15, -11, 30, 22, "white", b=1.2)
    if m == "city":
        s.r(-13, -9, 26, 18, "#2a2060", b=0)
        for x, h in ((-12, 8), (-7, 13), (-2, 10), (3, 15), (8, 9)):
            s.r(x, 9 - h, 4.4, h, "slate", b=0), s.d(x + 1, 11 - h, "#ffe078", 1, 2), s.d(x + 3, 13 - h, "#ffe078")
        s.e(8, -6, 1.8, 1.8, "yellow", b=0, c=0)
    else:
        s.r(-13, -9, 26, 10, "ice", b=0), s.r(-13, 1, 26, 4, "blue", b=0, c=0), s.r(-13, 5, 26, 4, "sand", b=0, c=0), s.e(7, -4, 3, 3, "yellow", b=0, c=0), s.path([(-7, 7), (-6, 0), (-5, -3)], 1.4, "wood", c=0)
        for q in ([(-5, -3), (-10, -4)], [(-5, -3), (0, -4)], [(-5, -3), (-8, -7)], [(-5, -3), (-2, -7)]):
            s.path(q, 1.6, "green", c=0)


@o
def abacus(s, a):
    s.r(-14, -13, 28, 27, "wood", b=1.8), s.cut(s.M_r(-11, -10, 22, 21))
    for y, n, c in ((-7, 3, "red"), (-1.6, 5, "cyan"), (3.8, 2, "yellow"), (8.4, 4, "green")):
        s.r(-11, y - 0.5, 22, 1, "steel", b=0)
        for i in range(7):
            x = -9 + i * 2.7 + (4 if i >= n else 0)
            if x < 10:
                s.e(x, y, 1.6, 2.4, c, b=1, c=1)


@o
def mower(s, a):
    """Il tagliaerbe."""
    s.l(-13, -14, -2, 2, 2, "steel"), s.l(-15, -13, -10, -15, 2.2, "ink"), s.p([(-6, 2), (-3, -3), (9, -3), (13, 3), (13, 7), (-6, 7)], a or "red", b=2.6), s.r(0, -8, 7, 6, "iron", b=1.6)
    for x in (-3, 9):
        s.e(x, 8, 4, 4, "ink", b=1.6), s.e(x, 8, 1.6, 1.6, "silver", b=1)
    for i in range(10):
        x = -15 + i * 3.2
        s.p([(x, 15), (x + 1.4, 9 if x < -7 or x > 12 else 12), (x + 3, 15)], "green", b=0)


@o
def eyebush(s, a):
    O["bush"](s, a)
    for x in (-4, 3):
        s.e(x, 3, 2.4, 2.8, "white", b=1), s.d(x, 3, "ink", 1, 2)


@o
def cowboy(s, a):
    m = a or "leather"
    s.p([(-16, 0), (-12, 6), (0, 9), (12, 6), (16, 0), (10, 3), (0, 4), (-10, 3)], m, b=2), s.p([(-8, 4), (-8, -8), (-4, -11), (0, -8), (4, -11), (8, -8), (8, 4), (0, 6)], m, b=4), s.p([(-8, 0), (8, 0), (8, 3), (0, 5), (-8, 3)], "red", b=0)


@o
def wire(s, a):
    """Un cavo tranciato."""
    s.path([(-16, 5), (-10, 2), (-5, 4), (-2, 0)], 3, "red"), s.path([(16, -5), (10, -2), (6, -5), (3, -2)], 3, "red")
    for x, y in ((-1, -2), (0, 0), (0, 2)):
        s.l(-2, 0, x + 1.4, y * 1.6, 0.9, "copper", b=0)
    for x, y in ((1, -4), (1, -2), (2, 0)):
        s.l(3, -2, x - 1, y, 0.9, "copper", b=0)


@o
def tower2(s, a):
    """Una torre di guardia con l'occhio che gira."""
    s.p([(-6, 14), (-4, -3), (4, -3), (6, 14)], "steel", b=2.4), s.r(-8, -12, 16, 9, "iron", b=2), s.r(-6, -10, 12, 5, "#ffe890", b=0), s.p([(-9, -12), (0, -16), (9, -12)], "dred", b=1.4), s.e(0, -7.6, 2, 2, "ink", b=0, c=0)
    for y in (2, 7):
        s.d(-1, y, "#ffe890", 2, 2)


@o
def beam(s, a):
    """Due fasci di luce dalla torre."""
    m = (s.M_p([(-6, -9), (-24, -17), (-24, -2), (-6, -6)]) | s.M_p([(6, -9), (24, -17), (24, -2), (6, -6)]))
    s.ic.px[m] = s.ic.px[m] * 0.45 + rgb("#fff0a0") * 0.55


SILENT.add("beam")


@o
def clapl(s, a):
    """Il segno dell'applauso."""
    for x0, y0, x1, y1 in ((0, -8, 0, -14), (-5, -10, -8, -14), (5, -10, 8, -14)):
        s.l(x0, y0, x1, y1, 1.6, "yellow")


@o
def flats(s, a):
    """Un palazzo in sezione: tre piani, le luci accese, le scale in mezzo."""
    s.r(-13, -13, 26, 27, a or "bone", b=1.6), s.r(-14.6, -15, 29.2, 3, "dred", b=1)
    s.r(-1.6, -11.4, 3.2, 24, "slate", b=0, c=0)
    luci = ("#ffd870", "#2c3462", "#7ae0c8", "#ffb060", "#2c3462", "#ff9ac0")
    for i, c in enumerate(luci):
        x, y = (-11.2 if i % 2 == 0 else 2.6), -11.2 + (i // 2) * 8.2
        s.r(x, y, 8.6, 6.6, c, b=0, c=0), s.r(x, y + 5.2, 8.6, 1.4, "#6a4430", b=0, c=0)
        if c != "#2c3462":
            s.d(x + 3, y + 1.6, "#3a2438", 2, 2), s.d(x + 2.4, y + 3.4, "#3a2438", 3, 2)
        else:
            s.d(x + 1, y + 4, "#7a86c0", 4, 1)
    for k in range(6):
        s.d(-1 + (k % 2), 10 - k * 4, "#e8e0d0", 2, 1)


@o
def tumbler(s, a):
    """Un bicchiere: appoggiato al muro sente tutto."""
    s.p([(-9, -13), (9, -13), (6.6, 13), (-6.6, 13)], "ice", b=2), s.p([(-7, -11), (7, -11), (5.2, 9), (-5.2, 9)], a or "#a8d8f0", b=0, c=0), s.e(0, -12.6, 9, 2, "white", b=1), s.l(-5, -8, -3.6, 7, 1.6, "#ffffff", c=0), s.l(4.4, -8, 3.6, 2, 1, "#e8f8ff", c=0)


@o
def sofa(s, a):
    m = a or "red"
    s.r(-13, -8, 26, 12, m, b=3, rad=3), s.r(-16, -2, 6, 12, m, b=2, rad=2), s.r(10, -2, 6, 12, m, b=2, rad=2), s.r(-10.5, 1, 10.4, 6, m, b=2, rad=1.4, t=0.5), s.r(0.1, 1, 10.4, 6, m, b=2, rad=1.4, t=0.5), s.r(-11, 7, 22, 4, m, b=1.2), s.r(-13, 11, 3, 3, "dwood", b=1), s.r(10, 11, 3, 3, "dwood", b=1), s.r(-7, -4, 6, 6, "yellow", b=1.6, rad=1)


@o
def urn(s, a):
    """L'urna, con la scheda a metà."""
    s.p([(-5, -15), (6, -13), (5, 0), (-6, 0)], "paper", b=1), s.l(-2, -9, 0, -7, 1.6, "green", b=0), s.l(0, -7, 3.6, -11, 1.6, "green", b=0)
    s.r(-13, -3, 26, 17, a or "blue", b=2.2), s.r(-14, -4, 28, 4, a or "blue", b=1.2, t=0.6), s.r(-8, -3, 16, 1.6, "ink", b=0, c=0), s.r(-3, 4, 6, 5, "gold", b=1.4), s.d(-0.6, 6, "ink", 1, 2)


@o
def potplant(s, a):
    for x0, y0, x1, y1 in ((0, 2, -9, -8), (0, 2, 8, -9), (0, 2, -3, -14), (0, 2, 4, -13), (0, 2, -11, -1), (0, 2, 11, -2)):
        s.l(x0, y0, x1, y1, 3.6, "green", b=1.8)
    s.p([(-8, 2), (8, 2), (5.6, 14), (-5.6, 14)], a or "copper", b=2), s.r(-9.4, 1, 18.8, 3.6, a or "copper", b=1.2)


@o
def winv(s, a):
    """Un finestrino, e quello che passa fuori: alpi, mare, notte, deserto."""
    s.r(-15, -13, 30, 26, "dwood", b=2.4, rad=3), s.r(-12, -10, 24, 18, {"notte": "#141c48", "deserto": "#f0b060"}.get(a, "#6ab8f0"), b=0, c=0)
    if a == "mare":
        s.r(-12, -1, 24, 9, "#1c6aa0", b=0, c=0), s.p([(-4, -2), (5, -2), (3, 2), (-2, 2)], "white", b=0.8), s.p([(0, -9), (0, -3), (-5, -3)], "red", b=0.6), s.p([(1, -8), (6, -3), (1, -3)], "white", b=0.6)
        for x, y in ((-10, 4), (-3, 5), (6, 3)):
            s.d(x, y, "#a8e0ff", 4, 1)
    elif a == "notte":
        s.e(6, -5, 3, 3, "ice", b=1), s.p([(-12, 8), (-12, 3), (-3, 0), (4, 4), (12, 2), (12, 8)], "#1c2c3c", b=0, c=0)
        for x, y in ((-9, -7), (-4, -4), (0, -8), (10, -1)):
            s.d(x, y, "#ffffff")
        s.d(-8, 5, "#ffd870", 2, 2), s.d(6, 5, "#ffd870", 2, 2)
    elif a == "deserto":
        s.e(-5, -4, 3.4, 3.4, "#fff0b0", b=0), s.p([(-12, 8), (-12, 3), (-4, 1), (3, 4), (12, 0), (12, 8)], "#c87838", b=0, c=0), s.r(5, -5, 2, 8, "green", b=0.5), s.r(3, -3, 2, 3, "green", b=0.5), s.r(7, -2, 2, 3, "green", b=0.5)
    else:
        s.p([(-12, 5), (-6, -7), (0, 5)], "#7888b0", b=0, c=0), s.p([(-8.6, -2), (-6, -7), (-3.4, -2)], "#ffffff", b=0, c=0), s.p([(-3, 5), (5, -9), (12, 3), (12, 5)], "#5c6c98", b=0, c=0), s.p([(2, -4), (5, -9), (8, -4)], "#ffffff", b=0, c=0), s.r(-12, 4, 24, 4, "#4a9a50", b=0, c=0)
    s.r(-1, -10, 2, 18, "wood", b=0.8), s.r(-15, 9, 30, 4, "wood", b=1.4), s.l(-10, -8, -5, -3, 1.2, "#ffffff", c=0)


@o
def flapb(s, a):
    """Il tabellone delle partenze: quattro righe, un orario, un ritardo."""
    s.r(-16, -12, 32, 24, "iron", b=1.8), s.r(-14, -10, 28, 20, "#0c0f18", b=0, c=0)
    for i, (n, c) in enumerate(((11, "#ffc040"), (8, "#ffc040"), (10, "#ff6a5a"), (7, "#ffc040"))):
        y = -8.4 + i * 4.7
        for k in range(n):
            s.d(-12 + k * 1.6 + (k > 5) * 1.6, y, c if (k * 7 + i * 3) % 5 else "#7a5a20", 1, 2)
        s.d(8, y, c, 1, 2), s.d(10, y, c, 1, 2), s.d(12, y, c if i != 2 else "#ffffff", 1, 2)


@o
def headj(s, a):
    """Una testa di profilo, con lo spinotto e i dati dentro."""
    s.path([(-4, 11), (-9, 13), (-13, 9), (-15, 13)], 2.2, a or "cyan"), s.r(-7, 6, 5, 4, "silver", b=1)
    s.p([(-8, -4), (-6, -12), (3, -14), (10, -9), (10, -3), (13, 2), (10, 3), (10, 8), (4, 9), (4, 14), (-6, 14), (-6, 5)], "skin", b=3)
    s.p([(-6, -5), (-4, -10), (3, -11), (7, -8), (7, -4), (2, -1), (-4, -1)], "#16264a", b=0, c=0)
    for x, y, w in ((-3, -8, 4), (3, -8, 2), (-4, -5, 2), (0, -5, 5), (-2, -3, 3)):
        s.d(x, y, a if (a or "").startswith("#") else "#ff8af0" if a else "#5af4ff", w, 1)
    s.d(8, 0, "#3a2438", 1, 2), s.l(8, 5.6, 10, 5.6, 1, "#8a4438", c=0)


@o
def signp(s, a):
    """Un palo con troppe direzioni."""
    s.r(-1.6, -15, 3.2, 30, "dwood", b=1)
    for y, d, c in ((-13, 1, "red"), (-7, -1, "blue"), (-1, 1, "green"), (5, -1, "yellow")):
        s.p([(-6 * d, y), (9 * d, y), (13 * d, y + 2.4), (9 * d, y + 4.8), (-6 * d, y + 4.8)], c, b=1.2)
        for k in range(4):
            s.d(-3 * d + k * 3 * d - (d < 0), y + 2, "#ffffff", 2, 1)


@o
def railm(s, a):
    """I binari che vanno a finire nel sole."""
    s.r(-15, -13, 30, 27, "#3a2468", b=0, rad=2), s.r(-15, -7, 30, 7, "#e85a7a", b=0, c=0), s.e(0, -1, 8, 8, "#ffd060", b=1.4), s.r(-15, 0, 30, 14, a or "#2c5a40", b=0, c=0)
    for i, y in enumerate((2, 4, 6.6, 9.8)):
        w = min(13.6, 5 + y * 1.5)
        s.r(-w, y, w * 2, 1 + i * 0.4, "#8a6a4c", b=0, c=0)
    s.l(-1.4, 0, -13, 14, 1.8, "silver", b=0.6), s.l(1.4, 0, 13, 14, 1.8, "silver", b=0.6)


@o
def porth(s, a):
    """Un oblò: il mare, e qualcuno che guarda dentro."""
    s.e(0, 0, 15, 15, "copper", b=3), s.e(0, 0, 11, 11, "#1a5a94", b=0, c=0), s.p([(-10.6, -3), (10.6, -3), (8, -7.6), (0, -11), (-8, -7.6)], "#8ad0f4", b=0, c=0)
    for k in range(8):
        s.d(12.6 * cos(k * pi / 4) - 0.6, 12.6 * sin(k * pi / 4) - 0.6, "#5a3018", 2, 2)
    s.e(0, 3, 6, 3.4, a or "orange", b=1.6), s.p([(5, 3), (10, -1), (10, 7)], a or "orange", b=1), s.d(-4, 2, "#ffffff", 2, 2), s.d(-4, 3, "#101020"), s.d(-8, -1, "#d8f4ff", 2, 2), s.d(-7, -5, "#d8f4ff")


@o
def bindle(s, a):
    """Tutto quello che serve, in cima a un bastone."""
    s.l(-13, 13, 8, -10, 2.8, "wood", b=1.2), s.e(6, -4, 9, 8.6, a or "red", b=4), s.p([(4, -12), (0, -15), (2, -9)], a or "red", b=1), s.p([(9, -12), (14, -14), (11, -8)], a or "red", b=1)
    for x, y in ((2, -6), (7, -8), (10, -3), (5, -1), (1, -1), (8, 2)):
        s.d(x, y, "#ffffff", 2, 2)


@o
def capt(s, a):
    """Il cappello di chi controlla."""
    s.p([(-12, 1), (-15, -8), (0, -13), (15, -8), (12, 1)], a or "navy", b=3), s.r(-12, 0, 24, 5, a or "navy", b=1), s.r(-12, 0, 24, 2, "gold", b=0.8), s.p([(-10, 5), (10, 5), (13, 10), (0, 12), (-13, 10)], "ink", b=2), s.e(0, -4, 3.6, 3.6, "gold", b=1.6), s.d(-1, -5, "#7a2438", 2, 2)
