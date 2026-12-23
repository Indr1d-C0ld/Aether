"""Gli oggetti delle icone, quinta parte: l'etere. Ricevitori, antenne, telecomandi, reti e chi le cerca."""
from math import cos, pi, sin

from things4 import SILENT, O, o  # noqa: F401


@o
def cascade(s, a):
    """Lo schermo di un ricevitore: la cascata, con una traccia che va a spasso."""
    c = a or "#39ff88"
    s.r(-15, -12, 30, 25, "steel", b=2, rad=2), s.r(-13, -10, 26, 21, "#04140e", b=0, c=0)
    for i in range(70):
        s.d(-12.5 + (i * 41 % 250) / 10, -9.5 + (i * 67 % 200) / 10, "#0e3a2a")
    for y in range(-9, 11):
        x = 3 * sin(y * 0.42) - 4
        s.r(x, y, 5, 1.1, c, b=0, c=0), s.r(x + 1.5, y, 1.6, 1.1, "#f0fff4", b=0, c=0)
        if (y + 9) % 7 < 4:
            s.r(8, y, 2.4, 1.1, c, b=0, c=0)


@o
def rig(s, a):
    """Il ricevitore da banco."""
    s.r(-15, -9, 30, 20, a or "slate", b=2.2, rad=1), s.r(-13, -7, 17, 11, "#04140e", b=0, c=0)
    for y in range(-6, 4):
        s.r(-8 + 2.2 * sin(y * 0.7), y, 3, 1.1, "#39ff88", b=0, c=0), y % 4 < 2 and s.r(0, y, 1.8, 1.1, "#8affc0", b=0, c=0)
    s.r(5.6, -7, 7.6, 3.4, "#3a1a08", b=0, c=0), s.d(7, -6, "#ffb42a", 2, 1), s.d(10, -6, "#ffb42a", 2, 1), s.e(9.4, 1.4, 4, 4, "silver", b=3), s.d(9.4, -1.4, "ink", 1, 2)
    for i, c in enumerate(("#d8dee6", "#ffe03a", "#d8dee6", "#ff3a4a")):
        s.r(-12.6 + i * 4.4, 6, 3, 2.6, c, b=0.6, c=0)
    s.r(-12, 11, 4, 2, "ink", b=0), s.r(8, 11, 4, 2, "ink", b=0)


@o
def yagi(s, a):
    """L'antenna direttiva: guarda da una parte sola."""
    m = a or "silver"
    s.l(0, 15, 0, 1, 2.4, "iron"), s.l(-15, 5, 15, -5, 2, m)
    for i, h in enumerate((9, 8, 7, 6, 5)):
        x = -13 + i * 6.4
        y = 4.3 - i * 2.13
        s.l(x, y - h, x, y + h, 1.5, "orange" if i == 1 else m)


@o
def discone(s, a):
    s.l(0, 15, 0, -8, 2.2, "iron")
    for i in range(7):
        s.l(0, -7, -13 + i * 4.33, 7 - abs(i - 3) * 1.1, 1.2, a or "silver")
    s.l(-11, -9, 11, -9, 1.6, a or "silver"), s.e(0, -9, 2.6, 1.6, "gold", b=1), s.l(0, -10, 0, -15, 1.2, a or "silver")


@o
def wifi(s, a):
    """Tre archi e un punto."""
    m = a or "cyan"
    for r in (6, 11, 16):
        s.a(0, 9, r, 222, 318, 3, m)
    s.e(0, 8, 2.6, 2.6, m, b=2)


@o
def fob(s, a):
    """Il telecomando di un cancello."""
    s.r(-7, -9, 14, 24, a or "dark", b=2.4, rad=4), s.e(0, -3, 3.4, 3.4, "red", b=2), s.e(0, 5, 3.4, 3.4, "green", b=2), s.a(0, -10, 3, 180, 360, 1.8, "silver"), s.r(-3, 10.4, 6, 1.4, "silver", b=0)
    for r in (6, 9.4):
        s.a(0, -8, r, 215, 325, 1.4, "yellow")


@o
def rfid(s, a):
    """Un'etichetta con la sua spirale di rame."""
    s.r(-13, -13, 26, 26, a or "cyan", b=2, rad=3)
    for k in (10, 7, 4):
        s.path([(-k, -k), (k, -k), (k, k), (-k, k), (-k, -k + 2.6)], 1.3, "copper", c=0)
    s.r(-2, -2, 4, 4, "ink", b=0.8), s.d(-1, -1, "#ffe8a0", 1, 1)


@o
def buds(s, a):
    """Due auricolari che escono dal loro astuccio."""
    m = a or "white"
    s.r(-12, 1, 24, 14, m, b=3, rad=5), s.r(-12, 4.4, 24, 1, "grey", b=0, c=0), s.d(-1, 9, "#39ff88", 2, 2)
    for x in (-6, 6):
        s.r(x - 1.6, -8, 3.4, 10, m, b=1.4, rad=1), s.e(x + (1 if x < 0 else -1), -9, 4.4, 4, m, b=3), s.e(x + (3.4 if x < 0 else -3.4), -9.4, 1.6, 2, "ink", b=0)


@o
def fox(s, a):
    """La volpe, di fronte: sa di essere cercata."""
    for d in (-1, 1):
        s.p([(d * 4, -7), (d * 12, -16), (d * 13, -3)], "orange", b=2), s.p([(d * 7, -7.6), (d * 11, -12.6), (d * 11.4, -5)], "ink", b=0)
    s.p([(-13, -4), (-8, -9), (8, -9), (13, -4), (9, 5), (2, 13), (-2, 13), (-9, 5)], "orange", b=4)
    for d in (-1, 1):
        s.p([(d * 13, -3), (d * 9, 5), (d * 2, 13), (d * 1.4, 7), (d * 6, 2)], "white", b=1.4, c=0), s.p([(d * 3, -1), (d * 8, -3.4), (d * 7, 0.6)], "ink", b=0, c=0), s.d(d * 5.4 - 0.6, -1.8, "#ffe03a", 1, 1)
    s.e(0, 12, 2.4, 1.9, "ink", b=1)


@o
def van(s, a):
    """Un furgone grigio, con un'antenna di troppo."""
    s.r(-15, -7, 21, 16, a or "grey", b=2, rad=1), s.p([(5, -4), (11, -4), (15, 2), (15, 9), (5, 9)], a or "grey", b=2), s.p([(7, -2), (10, -2), (12.8, 2), (7, 2)], "ice", b=0), s.r(-15, 1, 21, 1.4, "ink", b=0, c=0)
    s.l(-6, -7, -6, -12, 1.6, "iron"), s.a(-6, -16, 6, 20, 160, 2, "white"), s.e(-6, -13, 1.4, 1.4, "red", b=1)
    for x in (-9, 9):
        s.e(x, 9.6, 3.8, 3.8, "ink", b=2), s.e(x, 9.6, 1.6, 1.6, "silver", b=1)


@o
def morsek(s, a):
    """Il tasto del telegrafo."""
    s.r(-15, 8, 30, 5, "dwood", b=1.6, rad=1), s.r(-11, 4, 5, 5, "gold", b=1.4), s.r(6, 4, 5, 5, "gold", b=1.4), s.l(-13, 3, 11, -2, 2.8, "gold"), s.e(9, -4, 5, 2.4, "ink", b=2), s.e(9, -6.4, 2.6, 1.8, "ink", b=2), s.e(-8.6, 2, 2.2, 2.2, "silver", b=1)
    for i, w in enumerate((2, 6, 2, 6)):
        s.r(-13 + sum((2, 6, 2, 6)[:i]) + i * 2.4, -12, w, 2.2, "yellow", b=0.6)


@o
def raster(s, a):
    """L'immagine arriva una riga alla volta: metà è già al suo posto."""
    s.r(-14, -13, 28, 27, "ink", b=1.6), s.r(-12.4, -11.4, 24.8, 23.8, "#0a1c2c", b=0, c=0)
    for j in range(12):
        y = -11 + j * 2
        w = 11 * sin(pi * (j + 1) / 13)
        off = 0 if j < 6 else ((j * 7) % 11) - 5
        s.r(max(-12, -w + off), y, min(12, w + off) - max(-12, -w + off), 1.5, "#7ad8ff" if j % 3 else "#e8faff", b=0, c=0)
    s.r(-12.4, 0.2, 24.8, 1, "#ff3a6a", b=0, c=0)


@o
def cyclone(s, a):
    """Un ciclone, visto da un satellite."""
    s.e(0, 0, 15, 15, "blue", b=5), s.p([(6, 8), (12, 4), (14, 8), (8, 12)], "green", b=1, c=0)
    for q in range(3):
        for i in range(16):
            t = q * 2 * pi / 3 + i * 0.24
            r = 2.4 + i * 0.66
            s.e(r * cos(t), r * sin(t) * 0.9, 2.5 - i * 0.085, 2.1 - i * 0.075, "white", b=1.6, c=0)
    s.e(0, 0, 1.6, 1.5, "navy", b=0, c=0)


@o
def nagra(s, a):
    """Un registratore a bobine."""
    s.r(-15, -11, 30, 25, a or "slate", b=2, rad=1)
    for x, r in ((-7, 6), (7, 6)):
        s.e(x, -3.4, r, r, "silver", b=2), s.e(x, -3.4, 1.6, 1.6, "ink", b=0)
        for k in range(3):
            s.e(x + 3.4 * cos(k * 2.09 + x), -3.4 + 3.4 * sin(k * 2.09 + x), 1.3, 1.3, "ink", b=0, c=0)
    s.path([(-11, 2), (-4, 6), (4, 6), (11, 2)], 1, "brown", c=0), s.r(-3, 4.6, 6, 4, "iron", b=1), s.d(-12, 10, "#ff3a4a", 3, 2), s.r(-7, 10, 4, 2, "bone", b=0.6), s.r(-1, 10, 4, 2, "bone", b=0.6), s.r(6, 9, 7, 3.4, "bone", b=0.6), s.l(9.4, 12, 11, 9.6, 0.8, "red", c=0)


@o
def bigknob(s, a):
    """La manopola della sintonia, con le sue tacche."""
    for i in range(11):
        t = pi * (0.75 + i * 0.15)
        s.l(12.4 * cos(t), 12.4 * sin(t), 15.4 * cos(t), 15.4 * sin(t), 1.5, "red" if i > 8 else "white")
    s.e(0, 0, 11, 11, "iron", b=3), s.e(0, 0, 8.4, 8.4, a or "silver", b=5), s.l(1.6, -1.8, 5.2, -6, 2, "red", c=0)


@o
def groups(s, a):
    """Un foglio di numeri, a gruppi."""
    s.p([(-12, -14), (12, -14), (12, 12), (8, 15), (-12, 15)], "paper", b=1.4)
    for j in range(4):
        for i in range(2):
            s.t(-5.6 + i * 11.4, -9.6 + j * 6.6, ("39", "07", "51", "84", "26", "90", "13", "65")[j * 2 + i], "#b0284a" if j == 2 and i else "#3a4468", 1)


@o
def toaster(s, a):
    """Un tostapane con un'opinione sulle tue abitudini."""
    for x in (-6, 2):
        s.r(x - 2, -13, 9, 10, "sand", b=2, rad=2)
    s.r(-14, -5, 28, 17, a or "silver", b=3, rad=4), s.r(-10, -5, 20, 1.6, "ink", b=0, c=0), s.r(13, 0, 3, 3, "red", b=1), s.e(-5, 3.4, 2, 2, "ink", b=0), s.e(5, 3.4, 2, 2, "ink", b=0), s.d(-5, 3, "#5af0ff"), s.d(5, 3, "#5af0ff"), s.a(0, 5, 3, 30, 150, 1.2, "ink", c=0), s.r(-11, 12, 4, 2, "ink", b=0), s.r(7, 12, 4, 2, "ink", b=0)


@o
def crossmap(s, a):
    """Due direzioni sulla mappa: dove si incrociano, lì."""
    s.r(-15, -14, 30, 28, "dgreen", b=1.2, rad=1)
    for k in (-10, -5, 0, 5, 10):
        s.r(-15, k - 0.4, 30, 1, "#5a8a6a", b=0, c=0), s.r(k - 0.4, -14, 1, 28, "#5a8a6a", b=0, c=0)
    s.p([(-15, -14), (-9, -14), (-4, 14), (-10, 14)], "blue", b=0, c=0)
    s.tint(s.M_p([(-12, 11), (14, -13), (15, -3)]), "#ffb0f0", 0.62), s.tint(s.M_p([(12, 12), (0, -14), (12, -14)]), "#a0f0ff", 0.62)
    for x, y in ((-12, 11), (12, 11)):
        s.e(x, y, 2.4, 2.4, "ink", b=0), s.d(x - 0.5, y - 0.5, "#ffffff", 1, 1)
    s.a(7.4, -7, 4, 0, 360, 1.6, "red"), s.d(6.8, -7.4, "#ffffff", 2, 2)


@o
def qslc(s, a):
    """La cartolina di conferma, con il nominativo."""
    tx, _, m = (a or "AE1").partition("/")
    s.r(-15, -11, 30, 22, "paper", b=1.4), s.r(-13, -9, 26, 12, m or "blue", b=0, c=0), s.p([(-13, 3), (-6, -4), (0, 1), (6, -5), (13, 3)], "dgreen", b=0, c=0), s.t(0, -3.6, tx, "#fff2a8", 2)
    s.r(-12, 5, 13, 1.2, "#8a86a8", b=0, c=0), s.r(-12, 8, 10, 1.2, "#8a86a8", b=0, c=0), s.r(6, 4.4, 6, 5.4, "red", b=0.8)


@o
def iono(s, a):
    """Un segnale che rimbalza sul cielo e scende dall'altra parte."""
    s.a(0, 22, 25, 210, 330, 9, "blue", b=3), s.a(0, 22, 23.6, 236, 262, 5, "green", c=0), s.a(0, 22, 23, 284, 304, 5, "green", c=0), s.a(0, 22, 36, 236, 304, 1.6, "violet")
    s.path([(-13, 2), (-6, -12.4), (1, -2.4), (8, -12.6), (14, 1)], 1.8, "yellow"), s.l(-13, 4, -13, -4, 1.6, "white"), s.e(-13, -5, 1.6, 1.6, "red", b=1)


@o
def router(s, a):
    s.r(-14, 3, 28, 10, a or "dark", b=2, rad=2)
    for x in (-11, 0, 11):
        s.l(x, 3, x * 1.16, -11, 2.4, "ink")
    for i, c in enumerate(("#39ff88", "#39ff88", "#ffb42a", "#39ff88")):
        s.d(-9 + i * 5, 7, c, 2, 2)
    s.a(0, -9, 5, 215, 325, 1.4, "cyan"), s.a(0, -9, 8, 215, 325, 1.4, "cyan")


@o
def chan8(s, a):
    """Otto canali, otto colori: si salta dall'uno all'altro."""
    for i, c in enumerate(("#ff4a62", "#ff9a3a", "#ffe03a", "#5af05a", "#3ae0d8", "#4a90ff", "#a86aff", "#ff5ad0")):
        t = i * pi / 4 - pi / 2
        s.e(10.6 * cos(t), 10.6 * sin(t), 4, 4, c, b=3)
    pts = [(10.6 * cos(i * pi / 4 - pi / 2), 10.6 * sin(i * pi / 4 - pi / 2)) for i in (0, 3, 6, 1)]
    s.path(pts, 1.6, "white")


@o
def whale(s, a):
    """Qualcuno canta, molto più in basso."""
    s.p([(-15, -2), (-8, -8), (3, -8), (9, -2), (12, -8), (16, -11), (15, -4), (11, 3), (3, 9), (-7, 9), (-14, 5)], "navy", b=4), s.p([(-14, 3), (-6, 4), (3, 3), (6, 6), (2, 9), (-7, 9), (-13, 6)], "ice", b=1.4, c=0)
    for x in (-10, -7, -4, -1):
        s.l(x, 4.6, x + 0.8, 8, 0.7, "#5a7aa8", c=0)
    s.d(-9, 0, "#ffffff", 2, 1), s.d(-9, 0, "ink"), s.p([(-3, 6), (2, 13), (-4, 11)], "navy", b=1)
