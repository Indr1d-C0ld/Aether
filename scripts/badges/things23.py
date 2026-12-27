"""Gli oggetti delle icone, ventitreesima parte: la Sala d'ascolto. Buste, rotoli, sughero, spicchi, dischi e un forno."""
from math import cos, pi, sin

from things22 import SILENT, O, o  # noqa: F401

INK = "#26345c"


@o
def pigh(s, a):
    """Il casellario, con le buste dentro."""
    s.r(-17, -17, 34, 34, "wood", b=2)
    for j in range(3):
        for i in range(3):
            s.r(-14 + i * 10, -14 + j * 10, 8, 8, "ink", b=0)
            if (i + j * 3) in ((4,) if a == "one" else (0, 2, 4, 5, 7)):
                s.r(-13 + i * 10, -10 + j * 10, 6, 4, a if a and a != "one" else "bone", b=0.8)


@o
def envr(s, a):
    """Una busta con il sigillo."""
    s.r(-17, -10, 34, 22, "bone", b=2), s.p([(-17, -10), (17, -10), (0, 4)], "paper", b=1.6), s.l(-17, 12, -5, 1, 1, "sand", b=0), s.l(17, 12, 5, 1, 1, "sand", b=0), s.e(0, 3, 4.6, 4.6, a or "red", b=1.6), s.d(-1, 2, "#ffffff", 2, 2)


@o
def rollb(s, a):
    """Il rotolo della notte, con i segni."""
    s.r(-18, -15, 36, 6, "steel", b=2), s.r(-15, -11, 30, 25, "bone", b=1.2), s.r(-18, 11, 36, 5, "steel", b=2)
    for x, y, w, h in ((-11, -7, 4, 1), (-4, -4, 1, 4), (-2, -4, 1, 4), (5, -7, 3, 3), (-9, 1, 3, 3), (0, 4, 5, 1), (8, 0, 1, 5), (4, 7, 3, 2), (-11, 7, 2, 2)):
        s.r(x, y, w, h, INK, b=0, c=0)
    if a:
        s.a(-7.5, 2.5, 5, 0, 360, 1.6, a, b=0)


@o
def sgnc(s, a):
    """Un foglietto a quadretti con un segno."""
    s.r(-14, -14, 28, 28, "bone", b=1.4)
    for i in range(1, 4):
        s.r(-14 + i * 7, -13, 1, 26, "#e0c49a", b=0, c=0), s.r(-13, -14 + i * 7, 26, 1, "#e0c49a", b=0, c=0)
    for x, y, w, h in {None: ((-9, -2, 18, 4),), "due": ((-6, -9, 4, 18), (2, -9, 4, 18)), "scala": ((-10, -9, 6, 3), (-6, -4, 6, 3), (-1, 1, 6, 3), (4, 6, 6, 3)), "blocco": ((-7, -7, 14, 14),), "punti": ((-9, -9, 4, 4), (-2, -9, 4, 4), (5, -9, 4, 4), (-9, 0, 4, 4), (5, 0, 4, 4), (-2, 6, 4, 4)), "elle": ((-7, -9, 4, 18), (-3, 5, 11, 4)), "onda": ((-11, 2, 4, 4), (-7, -3, 4, 4), (-3, -7, 5, 4), (2, -3, 4, 4), (6, 2, 5, 4))}[a]:
        s.r(x, y, w, h, INK, b=0, c=0)


@o
def pinr(s, a):
    """Uno spillo grosso."""
    s.l(0, 4, 0, 17, 1.6, "silver", b=0.4), s.r(-5, -6, 10, 9, a or "red", b=2, rad=1), s.e(0, 4, 8, 3, a or "red", b=1.4), s.e(0, -9, 8, 5, a or "red", b=2.4), s.d(-4, -11, "#ffffff", 3, 2)


@o
def corkc(s, a):
    """Il sughero, con i cartoncini e i fili: il disegno cambia."""
    s.r(-18, -16, 36, 32, "wood", b=2), s.r(-15, -13, 30, 26, "sand", b=0)
    P = [(-10, -8), (9, -8), (0, 0), (-10, 8), (9, 8)]
    for i, j in {None: ((2, 0), (2, 1), (2, 3), (2, 4)), "fila": ((0, 1), (1, 2), (2, 3), (3, 4)), "giro": ((0, 1), (1, 4), (4, 3), (3, 0)), "coro": ((0, 1), (0, 2), (1, 2), (2, 3), (3, 4), (2, 4), (0, 3), (1, 4)), "vuoto": ()}[a]:
        s.l(*P[i], *P[j], 1.2, "red", b=0)
    for i, (x, y) in enumerate(P):
        if a == "vuoto" and i != 2:
            continue
        s.r(x - 4, y - 2.6, 8, 5.4, "white", b=0.7), s.d(x - 2, y, "#5a5a70", 4, 1), s.d(x - 0.5, y - 4, ("#ff5a5a", "#4ac06a", "#4a8aff", "#ffc83a", "#c06aff")[i], 2, 2)


@o
def wedgm(s, a):
    """La carta con gli spicchi."""
    s.r(-17, -17, 34, 34, "bone", b=1.4), s.path([(-17, 6), (-6, 2), (2, 8), (17, 4)], 3, "cyan", b=0), s.r(-13, -13, 6, 4, "sand", b=0), s.r(6, 9, 7, 4, "sand", b=0)
    s.p([(-13, 13), (2, -12), (11, -7)], "red", b=0)
    if a != "una":
        s.p([(13, 13), (-3, -9), (6, -14)], "blue", b=0)
    if a in (None, "ok"):
        s.p([(-14, -4), (14, -10), (14, -1)], "green", b=0)
    s.e(4, -6, 3, 3, "gold" if a == "ok" else "white", b=1), s.d(-14, 12, INK, 3, 3)
    if a != "una":
        s.d(12, 12, INK, 3, 3)


@o
def dialc(s, a):
    """Il disco dei segni."""
    s.e(0, 0, 18, 18, a or "copper", b=2.4)
    for i in range(12):
        t = i * pi / 6
        s.r(15 * cos(t) - 1, 15 * sin(t) - 1, 2, 2, "ink", b=0)
    s.e(0, 0, 12, 12, "bone", b=1.6)
    for i in range(12):
        t = i * pi / 6 + 0.2
        s.r(9 * cos(t) - 1, 9 * sin(t) - 1, 2, 2, "red" if i == 9 else "navy", b=0)
    s.e(0, 0, 4, 4, "steel", b=1.4), s.p([(-1.6, -4), (0, -12), (1.6, -4)], "red", b=0.6)


@o
def hbars(s, a):
    """Le barre dei segni, con le lineette rosse."""
    s.r(-18, -16, 36, 32, "bone", b=1.4)
    for i, (h, m) in enumerate(((9, 20), (22, 11), (6, 8), (16, 16), (25, 25)) if a != "ok" else ((9, 9), (22, 22), (6, 6), (16, 16), (25, 25))):
        x = -15 + i * 6.2
        s.r(x, 13 - h, 4.6, h, "copper" if a != "ok" else "green", b=1), s.r(x - 0.6, 12.2 - m, 6, 1.6, "red", b=0)


@o
def calib(s, a):
    """La curva della fiducia, sulla sua diagonale."""
    s.r(-17, -17, 34, 34, "bone", b=1.4), s.l(-13, 13, 13, -13, 1, "sand", b=0), s.l(-13, -14, -13, 13, 1.4, "navy", b=0), s.l(-13, 13, 14, 13, 1.4, "navy", b=0)
    P = {"giu": [(-9, 11), (-1, 9), (6, 5), (12, 1)], "ok": [(-9, 9), (-2, 2), (5, -5), (11, -11)]}.get(a, [(-9, 7), (-1, 4), (5, -1), (11, -9)])
    s.path(P, 1.6, "red" if a == "giu" else "green", b=0)
    for x, y in P:
        s.e(x, y, 2.4, 2.4, "red" if a == "giu" else "green", b=0.8)


@o
def stepl(s, a):
    """La scala delle parole, sette gradini."""
    for i in range(7):
        s.r(-17 + i * 5, 11 - i * 4.2, 5, 5 + i * 4.2, ("red", "orange", "orange", "yellow", "lime", "green", "cyan")[i] if a != "grey" else "steel", b=1.2)


@o
def pctg(s, a):
    """Un cartellino con una percentuale."""
    s.r(-18, -9, 36, 19, "white", b=1.6, rad=2), s.r(-18, -9, 5, 19, a or "gold", b=1)
    s.e(-6, -3, 3.4, 3.4, "navy", b=0), s.e(-6, -3, 1.3, 1.3, "white", b=0), s.e(8, 5, 3.4, 3.4, "navy", b=0), s.e(8, 5, 1.3, 1.3, "white", b=0), s.l(9, -6, -6, 8, 2, "navy", b=0)


@o
def ovenl(s, a):
    """Un forno con la lucina, innocente fino a prova contraria."""
    s.r(-16, -17, 32, 34, a or "silver", b=2.4, rad=2), s.r(-13, -14, 26, 6, "iron", b=0.8), s.r(-12, -5, 24, 17, "ink", b=1.4, rad=2), s.r(-9, -2, 18, 11, "orange", b=0), s.e(0, 5, 6, 3.4, "brown", b=1.4), s.l(-9, 13.6, 9, 13.6, 1.6, "white", b=0.4)
    for x in (-10, -4, 2):
        s.d(x, -12, "#e8eef8", 2, 2)
    s.d(8, -12, "#ff4a4a", 3, 2)


@o
def ostr(s, a):
    """Lo struzzo scappato dal circo."""
    s.l(-2, 8, -4, 17, 2, "rose", b=0.5), s.l(4, 8, 7, 17, 2, "rose", b=0.5), s.e(-1, 4, 11, 7, a or "ink", b=3), s.e(-10, 1, 5, 4, "white", b=1.6), s.path([(7, 2), (10, -4), (8, -11)], 3, "rose", b=1), s.e(9, -13, 4, 3.4, "rose", b=1.2), s.p([(12, -14), (18, -12), (12, -11)], "orange", b=0.8), s.d(9, -15, "#ffffff", 3, 3), s.d(10, -14, "#101020", 1, 2), s.r(5, -17, 6, 2, "red", b=0.5)


@o
def hstrip(s, a):
    """La striscia battuta da una mano."""
    s.r(-19, -7, 38, 14, "bone", b=1.4)
    x = -16
    for w in {None: (2, 5, 2, 2, 6, 2), "largo": (6, 2, 7, 6), "fitto": (1, 2, 1, 3, 1, 1, 3, 1, 2), "uguale": (3, 3, 3, 3, 3, 3)}[a]:
        s.r(x, -3, w, 6, INK, b=0, c=0)
        x += w + {None: 3, "largo": 4, "fitto": 2, "uguale": 3}[a]


@o
def rackl(s, a):
    """L'armadio degli apparecchi."""
    s.r(-13, -18, 26, 36, "iron", b=2)
    for j, c in enumerate(("cyan", "copper", "gold", "green")):
        y = -15 + j * 8
        s.r(-10, y, 20, 6.4, "steel", b=1), s.r(-8, y + 1.6, 7, 3, "ink", b=0), s.d(-6 + j, y + 2, {"cyan": "#7ef9ff", "copper": "#ffb070", "gold": "#ffd23d", "green": "#7af0a0"}[c], 3, 2), s.e(3, y + 3.2, 1.9, 1.9, c, b=0.7), s.d(7, y + 2, "#ff5a5a" if j != 2 else "#7af0a0", 2, 2)


@o
def opseat(s, a):
    """Chi ascolta, di spalle, con la cuffia."""
    s.p([(-14, 17), (-12, 5), (-5, 1), (5, 1), (12, 5), (14, 17)], a or "green", b=3), s.r(-2.6, -3, 5.2, 6, "skin", b=1), s.e(0, -8, 7.4, 8, "brown", b=3), s.a(0, -8, 9, 180, 360, 2, "steel", b=0.8), s.r(-11, -11, 4, 8, "ink", b=1.2, rad=1), s.r(7, -11, 4, 8, "ink", b=1.2, rad=1)


@o
def enams(s, a):
    """Una targa smaltata, di quelle che insegnano."""
    s.r(-15, -17, 30, 34, "white", b=1.8, rad=2), s.r(-12, -14, 24, 28, a or "blue", b=0, rad=1), s.e(0, -4, 7, 7, "white", b=0), s.r(-1.4, -9, 2.8, 6, a or "blue", b=0), s.r(-1.4, -1.6, 2.8, 2.6, a or "blue", b=0), s.r(-9, 6, 18, 2, "white", b=0), s.r(-6, 9.6, 12, 2, "white", b=0)
    for x in (-13, 12):
        s.d(x, -15, "#a06a3a", 2, 2)


@o
def warcs(s, a):
    """Il mondo, con le righe di tutti."""
    s.e(0, 2, 16, 15, "navy", b=3), s.p([(-10, -4), (-3, -8), (0, -2), (-5, 5), (-9, 3)], "green", b=0), s.p([(3, -5), (10, -6), (12, 2), (6, 8), (4, 2)], "green", b=0)
    for c, p in (("gold", ((-12, 8), (-6, -12), (6, -2))), ("cyan", ((13, 8), (13, -9), (6, -2))), ("magenta", ((2, 16), (0, 4), (6, -2)))):
        s.curve(lambda t, p=p: tuple((1 - t) ** 2 * p[0][i] + 2 * t * (1 - t) * p[1][i] + t * t * p[2][i] for i in (0, 1)), 0, 1, 1.4, c, b=0)
    s.e(6, -2, 2.6, 2.6, "red", b=0.8)


@o
def rstars(s, a):
    """Una fila di stelle: quante, lo dice l'argomento."""
    n = int(a or 3)
    for i in range(5):
        x, y = -14 + i * 7, (3, 0, -2, 0, 3)[i]
        s.p([(x + (4.6 if k % 2 == 0 else 2) * sin(k * pi / 5), y - (4.6 if k % 2 == 0 else 2) * cos(k * pi / 5)) for k in range(10)], "gold" if i < n else "iron", b=1)


@o
def reprt(s, a):
    """Il rapporto, battuto a macchina, con il timbro."""
    s.r(-13, -17, 26, 34, "white", b=1.4), s.r(-9, -13, 12, 2, "navy", b=0)
    for i, w in enumerate((18, 15, 17, 11)):
        s.r(-9, -8 + i * 4, w, 1.4, "steel", b=0)
    s.a(5, 11, 4.4, 0, 360, 1.6, a or "red", b=0), s.l(2.6, 11, 7.4, 11, 1.2, a or "red", b=0)


@o
def leakd(s, a):
    """Un foglio che gocciola inchiostro."""
    s.r(-13, -17, 26, 25, "white", b=1.4)
    for i in range(4):
        s.r(-9, -13 + i * 4, (17, 12, 16, 9)[i], 1.4, "steel", b=0)
    for x, h in ((-10, 5), (-3, 9), (3, 4), (9, 7)):
        s.r(x - 1.6, 5, 3.2, h, a or "navy", b=0.8), s.e(x, 5 + h, 2.2, 2.6, a or "navy", b=1)


@o
def doorn(s, a):
    """Una porta, e chi ha bussato a quella sbagliata."""
    s.r(-14, -17, 20, 34, a or "teal", b=1.8), s.r(-11, -13, 14, 11, "ink", b=0), s.r(-9, -11, 10, 7, "yellow", b=0), s.e(-4, -7, 2.4, 2.8, "ink", b=0), s.e(2, 3, 1.6, 1.6, "gold", b=0.6), s.l(17, 9, 9, 3, 4, "navy", b=1.4), s.e(9, 3, 3.4, 3.4, "skin", b=1.2)
    for x, y in ((8, -5), (12, -3), (5, -1)):
        s.d(x, y, "#ffd23d", 2, 2)


@o
def acqul(s, a):
    """Un acquario che trasmette senza saperlo."""
    s.r(-17, -11, 34, 25, "cyan", b=1.4, rad=1), s.r(-15, -8, 30, 20, "blue", b=0), s.r(-17, 11, 34, 4, "sand", b=1), s.e(-3, 2, 6, 4, "orange", b=1.8), s.p([(2, 2), (8, -3), (8, 7)], "orange", b=0.8), s.d(-7, 0, "#101020", 2, 2), s.l(11, 10, 10, 0, 1.6, "green", b=0.4), s.r(-18, -15, 36, 5, "iron", b=1.4)
    for x, y in ((-10, -4), (-12, -7), (5, -6)):
        s.d(x, y, "#dffaff", 2, 2)


@o
def shrugb(s, a):
    """Un busto che allarga le braccia: non lo so."""
    s.path([(-7, 7), (-15, 10), (-15, 1)], 4, a or "violet", b=1.4), s.path([(7, 7), (15, 10), (15, 1)], 4, a or "violet", b=1.4), s.e(-15, -1, 3, 3, "skin", b=1), s.e(15, -1, 3, 3, "skin", b=1)
    s.p([(-9, 17), (-9, 6), (-4, 3), (4, 3), (9, 6), (9, 17)], a or "violet", b=2.6), s.e(0, -5, 6.6, 7.6, "skin", b=2.4), s.p([(-7, -6), (-6, -13), (0, -15), (6, -13), (7, -6), (4, -9), (-4, -9)], "brown", b=1.4)
    s.d(-3, -5, "#101020", 2, 2), s.d(2, -5, "#101020", 2, 2), s.d(-2, 0, "#8a3a3a", 4, 1)


@o
def bugfr(s, a):
    """La cimice con il fiocco: trasmette, ma non parla nessuno."""
    s.r(-12, -7, 24, 17, a or "iron", b=2, rad=2), s.l(8, -7, 13, -17, 1.6, "silver", b=0.4), s.e(-4, 1, 5, 5, "ink", b=1)
    for x, y in ((-6, -1), (-3, -1), (-6, 2), (-3, 2)):
        s.d(x, y, "#a8b8d8", 1, 1)
    s.d(6, -3, "#ff4a4a", 3, 3), s.r(4, 3, 6, 3, "gold", b=0.6)
    for r in (4, 7):
        s.a(13, -17, r, 90, 200, 1.3, "cyan", b=0)
