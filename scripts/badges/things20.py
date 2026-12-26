"""Gli oggetti delle icone, ventesima parte: le stazioni di numeri. Cifre, fasce, blocchi, consegne, e chi ascolta."""
from math import cos, pi, sin

from things19 import SILENT, O, o  # noqa: F401


@o
def fallr(s, a):
    """La cascata, con una riga di trattini tutti uguali; l'argomento è il suo colore."""
    s.r(-16, -15, 32, 30, "screen", b=1.4, rad=1.6)
    for i in range(26):
        s.d(-14 + (i * 11) % 28, -13 + (i * 7) % 26, "#2a5a7a", 2, 1)
    for j in range(5):
        s.d(-2, -12 + j * 5, a if a and a[0] == "#" else "#ffd23d", 4, 3)
    for j in range(8):
        s.d(-10 + (j % 3), -12 + j * 3, "#3a9ac0", 2, 2), s.d(8 - (j % 2), -12 + j * 3, "#2a7a90", 2, 1)


@o
def digc(s, a):
    """Un cartellino con una cifra sola, grande."""
    s.r(-11, -15, 22, 30, "bone", b=2, rad=1.6), s.r(-8, -12, 16, 24, "white", b=0, rad=1), s.t(0, 0, a or "7", "#a83a34", k=4)


@o
def nslip(s, a):
    """Il foglietto copiato a matita: cinque righe di cifre."""
    s.p([(-13, -14), (11, -16), (14, 13), (-10, 16)], "bone", b=1.6)
    q = s.k < 0.62
    for j in range(4 if q else 5):
        for i in range(3 if q else 4):
            s.d(-8 + i * 7 if q else -9 + i * 5 + j // 2, -9 + j * 6.4 if q else -10 + j * 5 - i // 2, a or "#34529a", 2 if q else 3, 1 if q else 2)


@o
def holep(s, a):
    """Un foglio di cifre con i buchi al posto di quelle perse."""
    s.r(-13, -15, 26, 30, "bone", b=1.6)
    for j in range(4):
        for i in range(4):
            if (i * 3 + j * 5) % 4 == 1:
                s.e(-8.5 + i * 6, -9.5 + j * 6.5, 2.3, 2.3, "ink", b=0)
            else:
                s.d(-10 + i * 6, -11 + round(j * 6.5), "#34529a", 3, 3)


@o
def zeros(s, a):
    """Cinque zeri."""
    s.r(-17, -9, 34, 18, a or "navy", b=2, rad=2), s.r(-15, -7, 30, 14, "ink", b=0, rad=1)
    for i in range(5):
        s.t(-12 + i * 6, 0, "0", "#7affc0", k=1)


@o
def loopa(s, a):
    """L'antenna a telaio, sul suo piede."""
    for k in (15, 11):
        s.path([(0, -3 - k), (k, -3), (0, -3 + k), (-k, -3), (0, -3 - k)], 2, a or "gold", b=0.6)
    s.l(-14, -3, 14, -3, 2, "wood", b=0.6), s.l(0, -17, 0, 14, 2, "wood", b=0.6), s.r(-7, 13, 14, 4, "dwood", b=1.2, rad=1)


@o
def gonio(s, a):
    """Il goniometro di bordo, con l'ago."""
    s.e(0, 0, 16, 16, a or "gold", b=3), s.e(0, 0, 12, 12, "bone", b=0.8)
    for i in range(12):
        t = i * pi / 6
        s.l(cos(t) * 9.4, sin(t) * 9.4, cos(t) * 11.2, sin(t) * 11.2, 1.1, "ink", b=0)
    s.p([(7, -8), (2, 2), (-2, -2)], "red", b=0.8), s.p([(-7, 8), (2, 2), (-2, -2)], "steel", b=0.8), s.e(0, 0, 2, 2, "gold", b=0.8)


@o
def fanb(s, a):
    """La fascia di un rilevamento, che si allarga."""
    s.r(-16, -14, 32, 28, "dgreen", b=1.2, rad=1), s.p([(-13, 10), (14, -13), (14, 0)], a or "yellow", b=0), s.l(-13, 10, 14, -7, 1.2, "white", b=0), s.e(-12, 9.4, 2.8, 2.8, "red", b=1.2)


@o
def fans(s, a):
    """Tre fasce che si incrociano."""
    s.r(-16, -14, 32, 28, "navy", b=1.2, rad=1)
    for p, c in (([(-14, 11), (15, -9), (12, -13)], "yellow"), ([(14, 12), (-13, -8), (-9, -13)], "cyan"), ([(-1, -13), (-3, 13), (6, 13)], "pink")):
        s.p(p, c, b=0)
    s.e(1, -1, 3.4, 3.4, a or "red", b=1.4)


@o
def pinmap(s, a):
    """Uno spillo piantato sulla carta."""
    s.p([(-16, 2), (-5, -3), (6, 2), (16, -3), (16, 12), (6, 16), (-5, 12), (-16, 16)], "dgreen", b=1.4), s.l(-5, -3, -5, 12, 1, "olive", b=0), s.l(6, 2, 6, 16, 1, "olive", b=0), s.l(1, 6, 4, -8, 1.6, "silver", b=0.4), s.e(4.6, -11, 6, 6, a or "red", b=2.6)


@o
def antf(s, a):
    """Una collina con troppe antenne."""
    for x, h in ((-11, 14), (-3, 22), (5, 18), (12, 12)):
        s.l(x, 9, x, 9 - h, 1.6, "steel", b=0.5), s.l(x - 3, 11 - h, x + 3, 11 - h, 1.1, "silver", b=0), s.e(x, 8 - h, 1.6, 1.6, a or "red", b=0.6)
    s.e(0, 17, 18, 9, "olive", b=2), s.r(-4, 7, 8, 6, "brown", b=0.8), s.d(-2, 9, "#ffd23d", 3, 2)


@o
def calg(s, a):
    """Il calendario con le stesse caselle piene, ogni settimana."""
    s.r(-15, -13, 30, 28, "bone", b=1.6), s.r(-15, -14, 30, 7, a or "blue", b=1.2)
    for d in (-8, 8):
        s.l(d, -17, d, -11, 1.8, "steel", b=0.4)
    for j in range(4):
        for i in range(5):
            on = (i + j) % 5 == 2 or i == 4
            s.d(-12 + i * 5, -4 + j * 5, "#d8432e" if on else "#b8ae90", 3, 3)


@o
def roost2(s, a):
    """Il gallo che nessuno aveva invitato alla radio."""
    s.p([(-15, -8), (-8, -2), (2, 2), (6, -9), (12, -6), (10, 8), (2, 13), (-8, 11), (-13, 3)], a or "orange", b=3), s.p([(-15, -8), (-9, 0), (-8, 8), (-14, 4), (-17, -2)], "dgreen", b=1.2), s.e(8, -10, 4.4, 4.4, a or "orange", b=1.6)
    for x, y in ((5, -15), (8.4, -16.4), (11.4, -14.6)):
        s.e(x, y, 2, 2.4, "red", b=0.8)
    s.p([(12, -11), (17, -9), (12, -7.4)], "yellow", b=0.6), s.e(11.4, -5, 1.6, 2.6, "red", b=0.6), s.d(8, -12, "#1a1828", 2, 2), s.l(-1, 12, -1, 17, 1.4, "yellow"), s.l(4, 12, 4, 17, 1.4, "yellow")


@o
def handw(s, a):
    """Una mano che scrive."""
    s.p([(-16, 6), (12, 3), (16, 14), (-12, 17)], "bone", b=1.2), s.l(-12, 10, -3, 9, 1.2, "blue", b=0), s.l(-10, 13.4, 2, 12.4, 1.2, "blue", b=0), s.l(3, 8, 13, -15, 2.8, a or "yellow", b=0.8), s.p([(1.6, 11), (2, 6), (5, 7.4)], "wood", b=0.4)
    s.p([(5, 6), (3, 0), (8, -5), (17, -3), (18, 8), (11, 10)], "skin", b=2.4), s.l(4, 1, 11, -1, 2.6, "skin", b=0.8), s.l(5, 5, 12, 3, 2.6, "skin", b=0.8)


@o
def otp(s, a):
    """Una pagina strappata dal blocco, con un angolo bruciato."""
    s.p([(-12, -15), (12, -15), (12, 6), (7, 10), (4, 15), (-12, 15)], a or "pink", b=1.6), s.path([(12, 6), (7, 10), (4, 15)], 2, "ink", b=0)
    for i in range(6):
        s.d(-11 + i * 4, -16, "#1a1828", 2, 2)
    for j in range(4):
        s.d(-8, -9 + j * 5, "#5a2438", 6 if s.k > 0.6 else 3, 2 if s.k > 0.6 else 1), s.d(1, -9 + j * 5, "#5a2438", (6 if s.k > 0.6 else 3) if j < 3 else 2, 2 if s.k > 0.6 else 1)
    s.d(8, 8, "#ff8a2a", 2, 2)


@o
def strips2(s, a):
    """Due strisce di cifre, una scivola sotto l'altra."""
    s.r(-17, -10, 28, 9, "bone", b=1.2), s.r(-10, 1, 28, 9, a or "ice", b=1.2)
    for i in range(6):
        s.d(-15 + i * 4, -8, "#34529a", 2, 5), s.d(-8 + i * 4, 3, "#a83a34", 2, 5)
    s.l(-15, 13, -5, 13, 1.4, "gold", b=0), s.p([(-6, 10), (-1, 13), (-6, 16)], "gold", b=0.4)


@o
def colsw(s, a):
    """Tre colonne di lettere, due che si scambiano."""
    for i, (x, y, c) in enumerate(((-15, -7, "bone"), (-5, -4, a or "gold"), (5, -7, "bone"))):
        s.r(x, y, 9, 22, c, b=1.4, rad=1), s.t(x + 4.5, y + 5, "ROM"[i], "#34305a"), s.t(x + 4.5, y + 12, "ALI"[i], "#34305a"), s.t(x + 4.5, y + 18, "MAO"[i], "#34305a")
    s.a(-1, -10, 9, 200, 340, 1.6, "red", b=0), s.p([(5, -15), (10, -13), (6, -9)], "red", b=0)


@o
def histo(s, a):
    """Dieci barre, una fuori misura."""
    s.r(-17, -15, 34, 31, "paper", b=1.4)
    for i, h in enumerate((9, 11, 8, 10, 9, 23, 10, 8, 11, 9)):
        s.r(-15 + i * 3, 13 - h, 2, h, (a or "red") if i == 5 else "navy", b=0)
    s.l(-16, 13.5, 16, 13.5, 1.2, "ink", b=0)


@o
def hcoin(s, a):
    """La moneta cava, con il messaggio arrotolato dentro."""
    s.e(6, 6, 10, 10, a or "silver", b=2.4), s.e(6, 6, 7, 7, "ink", b=0), s.r(2, 4, 8, 4, "bone", b=0.8, rad=1), s.e(-6, -6, 10, 10, a or "silver", b=2.6), s.e(-6, -6, 6.6, 6.6, a or "silver", b=0.8), s.t(-6, -6, "5", "#34305a", k=1)


@o
def stump(s, a):
    """Il tronco cavo, e quello che ci hanno lasciato dentro."""
    s.p([(-11, -9), (11, -9), (13, 10), (17, 15), (-17, 15), (-13, 10)], "brown", b=3), s.e(0, -10, 11, 4.4, "wood", b=1.2), s.e(0, -10, 6, 2.2, "dwood", b=0), s.e(0, 4, 6.4, 7.4, "ink", b=0), s.r(-4, 3, 9, 6, a or "bone", b=0.8), s.l(-4, 3, 0.5, 6, 0.8, "grey", b=0), s.l(5, 3, 0.5, 6, 0.8, "grey", b=0)


@o
def undrd(s, a):
    """Una busta che passa sotto la porta."""
    s.r(-13, -17, 26, 26, a or "teal", b=2), s.r(-9, -13, 18, 8, "dark", b=0.6), s.r(-9, -2, 18, 8, "dark", b=0.6), s.e(9, -3.4, 1.7, 1.7, "gold", b=0.6), s.r(-17, 9, 34, 2, "ink", b=0), s.p([(-9, 9), (9, 9), (12, 17), (-12, 17)], "white", b=1), s.path([(-9, 10), (0, 14), (9, 10)], 1, "grey", b=0)


@o
def buzzr(s, a):
    """L'altoparlante che ronza da cinquant'anni."""
    s.r(-12, -15, 24, 30, a or "dwood", b=2.4, rad=1.6), s.e(0, 2, 9, 9, "iron", b=1.4), s.e(0, 2, 4, 4, "ink", b=0), s.r(-7, -12, 14, 3, "gold", b=0.4)
    for d in (-1, 1):
        s.path([(d * 14, -6), (d * 17, -3), (d * 14, 0), (d * 17, 3), (d * 14, 6)], 1.4, "yellow", b=0)


@o
def owlh(s, a):
    """Un gufo con le cuffie: il turno di notte."""
    s.e(0, 2, 11.4, 13.4, a or "brown", b=3.4), s.e(0, 7, 6.6, 7.4, "sand", b=0.8)
    for d in (-1, 1):
        s.p([(d * 4, -9), (d * 10, -14), (d * 10, -5)], a or "brown", b=1), s.e(d * 4.4, -3.4, 4.4, 4.4, "white", b=0.8), s.e(d * 4.4, -3.4, 2, 2, "ink", b=0)
        s.r(d * 13 - 2.6, -6, 5.2, 9, "red", b=1.6, rad=1.6)
    s.a(0, -4, 13, 190, 350, 2.4, "iron", b=0.8), s.p([(-1.8, -0.6), (1.8, -0.6), (0, 3)], "yellow", b=0.4), s.l(-4, 15, -4, 17, 1.6, "yellow"), s.l(4, 15, 4, 17, 1.6, "yellow")


@o
def arcenv(s, a):
    """La busta d'archivio, con lo spago e il timbro; open: aperta."""
    if a == "open":
        s.p([(-9, -6), (-7, -17), (9, -17), (10, -6)], "white", b=1), s.l(-4, -13, 6, -13, 1, "grey", b=0), s.l(-4, -10, 6, -10, 1, "grey", b=0)
    s.r(-15, -8, 30, 23, "sand", b=2), s.p([(-15, -8), (15, -8), (0, 3)], "cheese" if a != "open" else "wood", b=0.8), s.e(0, 2, 2.4, 2.4, "red", b=0.8), s.l(0, 2, 5, 9, 1, "red", b=0), s.r(-12, 8, 9, 4, "dred", b=0), s.d(-11, 9, "#f0c8c0", 7, 1)


@o
def clubp(s, a):
    """La spilla del Circolo: un orecchio e tre onde."""
    s.e(0, 0, 16, 16, a or "navy", b=3), s.a(0, 0, 13.4, 0, 2 * pi, 1.4, "gold", b=0), s.a(-3, -2, 5.4, 150, 400, 2.4, "skin", b=0.6), s.path([(1, 1), (-1, 5), (-4, 8), (-6, 5)], 2.4, "skin", b=0.6), s.e(-3, -1, 1.7, 2, "skin2", b=0)
    for k in (4, 7, 10):
        s.a(0, 0, k + 1, -32, 32, 1.4, "gold", b=0)


@o
def globh(s, a):
    """Il mondo con le cuffie."""
    s.e(0, 2, 12.4, 12.4, a or "blue", b=4), s.p([(-7, -5), (0, -8), (3, -2), (-3, 3), (-8, 1)], "green", b=0.8), s.p([(3, 4), (9, 2), (7, 9), (2, 11)], "green", b=0.8), s.a(0, 0, 14.6, 180, 360, 2.6, "iron", b=0.8)
    for d in (-1, 1):
        s.r(d * 14 - 2.8, -3, 5.6, 11, "red", b=1.8, rad=1.8)


@o
def utc(s, a):
    """L'orologio da stazione con ventiquattro tacche."""
    s.e(0, 0, 16, 16, a or "iron", b=2.6), s.e(0, 0, 13, 13, "white", b=0.6)
    for i in range(24):
        t = i * pi / 12
        k = 9.4 if i % 6 == 0 else 11
        s.l(cos(t) * k, sin(t) * k, cos(t) * 12, sin(t) * 12, 1, "red" if i % 6 == 0 else "ink", b=0)
    s.l(0, 0, -5, -5, 2, "ink", b=0), s.l(0, 0, 8, -3, 1.6, "ink", b=0), s.e(0, 0, 1.8, 1.8, "red", b=0.4)


@o
def fogd(s, a):
    """Una sagoma nel fruscio: forse c'è."""
    for i in range(70):
        s.d(-16 + (i * 13) % 32, -15 + (i * 19) % 30, ("#5a6a94", "#8a9ac0", "#3a4874")[i % 3], 2, 1)
    s.path([(-14, 2), (-8, 2), (-5, -8), (0, 10), (5, -6), (8, 2), (14, 2)], 1.8, a or "yellow", b=0)


@o
def umbr(s, a):
    """L'ombrello rosso degli appuntamenti."""
    s.l(0, -14, 0, 12, 1.8, "wood", b=0.4), s.a(-3, 12, 3, 0, 180, 1.8, "wood", b=0.4), s.p([(-16, 0), (-13, -8), (-6, -13), (0, -14.4), (6, -13), (13, -8), (16, 0), (11, -2.4), (5.4, 0), (0, -2.4), (-5.4, 0), (-11, -2.4)], a or "red", b=2.6), s.l(0, -14, -5.4, -1, 0.9, "dred", b=0), s.l(0, -14, 5.4, -1, 0.9, "dred", b=0)


@o
def organ(s, a):
    """L'organetto con la manovella."""
    s.r(-15, -7, 25, 21, a or "red", b=2.4, rad=1), s.r(-12, 0, 19, 9, "gold", b=0.8), s.l(10, 4, 16, 4, 1.8, "steel", b=0.4), s.l(16, 4, 16, -3, 1.8, "steel", b=0.4), s.e(16, -4, 2, 2, "wood", b=0.8)
    for i in range(6):
        s.r(-14 + i * 4, -10 - (i * 5) % 7, 3, 7 + (i * 5) % 7, "silver", b=0.6)
    for i in range(4):
        s.d(-10 + i * 4, 3, "#5a2438", 2, 4)
