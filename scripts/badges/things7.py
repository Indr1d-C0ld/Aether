"""Gli oggetti delle icone, settima parte: la fotografia. Istantanee, rullini, vaschette, davanzali, e quello che ci passa davanti."""
from math import cos, pi, sin

from engine import N, Obj
from things6 import SILENT, O, o  # noqa: F401


def _scena(s, a, x, y, w, h):
    """Un quadretto dentro un rettangolo: serve a istantanee, mirini e schermi."""
    q = s.M_r(x, y, w, h)
    cx, cy, b = x + w / 2, y + h / 2, y + h
    if a == "star":
        s.put(q, "navy", 0, c=0), s.p([(cx + 6.6 * (1 if i % 2 == 0 else 0.44) * sin(i * pi / 5), cy + 0.6 - 6.6 * (1 if i % 2 == 0 else 0.44) * cos(i * pi / 5)) for i in range(10)], "gold", b=2.4)
    elif a == "heart":
        s.put(q, "#ffd8e4", 0, c=0), s.put(q & (s.M_e(cx - 2.7, cy - 1.8, 3.3) | s.M_e(cx + 2.7, cy - 1.8, 3.3) | s.M_p([(cx - 5.6, cy - 0.4), (cx, cy - 3), (cx + 5.6, cy - 0.4), (cx, cy + 6)])), "red", 3)
    elif a in ("cat", "dog"):
        s.put(q, "#8ad0f0", 0, c=0), s.put(q & (s.V > b - 4), "#4a9a5c", 0, c=0)
        m = "orange" if a == "cat" else "leather"
        s.put(q & s.M_e(cx, b, 5, 5), m, 2), s.e(cx, cy, 4.8, 4.4, m, b=3)
        if a == "cat":
            s.p([(cx - 4.8, cy - 1), (cx - 4.6, cy - 6.4), (cx - 0.8, cy - 3.6)], m, b=1), s.p([(cx + 4.8, cy - 1), (cx + 4.6, cy - 6.4), (cx + 0.8, cy - 3.6)], m, b=1)
        else:
            s.p([(cx - 4, cy - 4), (cx - 7, cy - 1), (cx - 5.6, cy + 4), (cx - 3.6, cy)], "brown", b=1.2), s.p([(cx + 4, cy - 4), (cx + 7, cy - 1), (cx + 5.6, cy + 4), (cx + 3.6, cy)], "brown", b=1.2), s.e(cx, cy + 2, 2.6, 2, "sand", b=1)
        s.d(cx - 2.6, cy - 1, "ink", 1, 2), s.d(cx + 1.8, cy - 1, "ink", 1, 2), s.d(cx - 0.6, cy + 1.4, "#5a2030", 1, 1)
    elif a == "face" or a == "blur":
        s.put(q, "#7ac0d8", 0, c=0), s.put(q & s.M_e(cx, b + 1, 7, 6), "violet", 2), s.e(cx, cy - 0.4, 3.8, 4.6, "skin", b=3), s.put(q & s.M_e(cx, cy - 3, 4.6, 3.4) & (s.V < cy - 1.8), "brown", 1.6)
        if a == "blur":
            for i in range(4):
                for j in range(4):
                    s.r(cx - 4.8 + i * 2.4, cy - 5 + j * 2.4, 2.4, 2.4, ("#c08a68", "#8a5a48", "#e0b090", "#6a4a50")[(i * 3 + j * 5 + i * j) % 4], b=0, c=0)
        else:
            s.d(cx - 2, cy - 0.6, "ink", 1, 2), s.d(cx + 1.2, cy - 0.6, "ink", 1, 2), s.d(cx - 1, cy + 2.4, "#a03848", 2, 1)
    elif a in ("city", "night"):
        s.put(q, "#23285c" if a == "night" else "#8ad4f4", 0, c=0)
        if a == "night":
            s.put(q & s.M_e(cx + w * 0.26, y + 4, 2.4), "#ffeeb0", 0, c=0)
        else:
            s.put(q & s.M_e(cx - w * 0.24, y + 4, 2.4), "#fff2b0", 0, c=0)
        for i, (px, k) in enumerate(((0, 0.42), (0.2, 0.66), (0.4, 0.5), (0.58, 0.8), (0.8, 0.46))):
            s.put(q & s.M_r(x + px * w, b - h * k, w * 0.2, h * k), ("slate", "navy")[i % 2] if a == "night" else ("copper", "sand")[i % 2], 1), s.d(x + px * w + 1.4, b - h * k + 2.4, "#ffe078", 1, 1), s.d(x + px * w + 1.4, b - h * k + 5, "#ffe078" if i % 2 else "#3a5a7a", 1, 1)
    elif a in ("sun", "sea"):
        s.put(q, "#ffb45a", 0, c=0), s.put(q & (s.V < cy - 3), "#ff7e5a", 0, c=0), s.put(q & (s.V < y + 3), "#c8508a", 0, c=0), s.put(q & s.M_e(cx, cy + 2, 4.2), "#fff2b0", 0, c=0), s.put(q & (s.V > cy + 2.4), "blue", 0, c=0)
        for i in range(3):
            s.put(q & s.M_r(cx - 3 + i, cy + 3.6 + i * 1.8, 6 - i * 2, 0.9), "#ffe0a0", 0, c=0)
    elif a == "tree":
        s.put(q, "#9ad8f4", 0, c=0), s.put(q & (s.V > b - 4), "#58a85c", 0, c=0), s.r(cx - 1, cy, 2.2, 6, "dwood", b=1), s.e(cx, cy - 2, 5.4, 4.8, "green", b=3)
    elif a == "key":
        s.put(q, "wood", 0, c=0), s.put(q & s.M_r(cx - 7, cy - 4, 6.4, 6.4), "#ffe45a", 0), s.d(cx - 6, cy - 2.4, "#6a5a20", 4, 1), s.d(cx - 6, cy - 0.4, "#6a5a20", 3, 1), s.e(cx + 3, cy, 2.6, 2.6, "gold", b=1.6), s.l(cx + 3, cy + 1, cx + 3, cy + 6, 1.8, "gold"), s.d(cx + 4, cy + 4, "gold", 2, 1)
    elif a == "rain":
        s.put(q, "#6a7a98", 0, c=0), s.put(q & (s.V > b - 3), "#3c4866", 0, c=0)
        for i in range(6):
            s.l(x + 2 + i * 3.4, y + 2 + (i * 5) % 7, x + 1 + i * 3.4, y + 6 + (i * 5) % 7, 0.8, "#d0e4ff", c=0)
        s.put(q & s.M_e(cx, cy + 2, 6, 5) & (s.V < cy + 2), "red", 2), s.l(cx, cy + 1, cx, b - 1, 1, "ink", c=0)
    elif a == "gone":  # la sagoma di chi non c'è
        s.put(q, "#cfd6e6", 0, c=0), s.put(q & (s.M_e(cx, b + 1, 7, 6) | s.M_e(cx, cy - 0.4, 4.2, 5)), "#8e98b4", 0, c=0)
    else:
        s.put(q, "#3a4260", 0, c=0), s.t(cx, cy, "?", "#ffffff", 2)


@o
def polar(s, a):
    """Un'istantanea, con il suo bordo bianco."""
    s.r(-12, -14, 24, 28, "white", b=1.6, rad=1), _scena(s, a or "sun", -9.6, -11.6, 19.2, 18.4), s.l(-9, -11, -9, -6, 0.9, "#ffffff", c=0)


@o
def refl(s, a):
    """La macchina fotografica: metallo sopra, pelle sotto. flash: il lampo è partito."""
    if a == "flash":
        s.p([(9 + (12 if i % 2 == 0 else 5) * cos(i * pi / 8), -12 + (12 if i % 2 == 0 else 5) * sin(i * pi / 8)) for i in range(16)], "#fff6c0", b=0, flat=True)
    s.p([(-6, -8), (-4, -13), (4, -13), (6, -8)], "silver", b=1.6), s.r(-12.6, -10.4, 5, 3, "steel", b=1, rad=1), s.r(8.4, -10.6, 4, 3, "red", b=1, rad=1)
    s.r(-15, -8, 30, 6, "silver", b=1.6, rad=1), s.r(-15, -3, 30, 13, a if a and a != "flash" else "brown", b=1.8, rad=1), s.r(-15, 9, 30, 3, "silver", b=1.2, rad=1)
    s.e(0, 1.6, 8.6, 8.6, "steel", b=1.8), s.e(0, 1.6, 6.4, 6.4, "ink", b=1.4), s.e(0, 1.6, 4.4, 4.4, "blue", b=3), s.d(-2.6, -1.4, "#ffffff", 2, 2), s.d(1.6, 3.4, "#a8c8ff", 1, 1), s.r(-3, -11.4, 6, 2.6, "ice", b=0), s.d(-12.6, -5.8, "#ff4a5a", 2, 2)


@o
def instc(s, a):
    """La macchina che sputa la foto già fatta."""
    s.r(-8.6, 6, 17, 11, "white", b=1), _scena(s, a or "heart", -6.8, 5, 13.6, 9)
    s.r(-13, -12, 26, 19, "bone", b=2, rad=3), s.r(-13, 3, 26, 5, "ink", b=1.2, rad=1)
    for i, c in enumerate(("red", "orange", "yellow", "green", "blue")):
        s.r(-2.4 + i, -12 + 0.4, 1, 5, MATC[c], b=0, c=0), s.r(-2.4 + i, 1.4, 1, 2, MATC[c], b=0, c=0)
    s.e(0, -3, 6, 6, "ink", b=1.6), s.e(0, -3, 3.8, 3.8, "blue", b=2.4), s.d(-2.2, -5.4, "#ffffff", 2, 2), s.r(6.6, -10, 5, 4, "ice", b=0), s.d(-10.6, -9, "#ff4a5a", 3, 3)


MATC = {"red": "#e83a4a", "orange": "#f08a2c", "yellow": "#f4d03c", "green": "#44b868", "blue": "#3c86dc"}


@o
def tripod(s, a):
    """La macchina sul cavalletto."""
    for x in (-10, 0, 10):
        s.l(0, -1, x, 15, 2, "iron"), s.d(x - 1, 14, "#101018", 2, 2)
    s.r(-3, -3, 6, 4, "steel", b=1.2), s.r(-9, -14, 18, 11, a or "ink", b=2, rad=1), s.r(-4, -16.4, 8, 3, "iron", b=1), s.e(0, -8.4, 4.4, 4.4, "steel", b=1.4), s.e(0, -8.4, 2.6, 2.6, "blue", b=2), s.d(-1.6, -10, "#ffffff", 1, 1), s.d(6, -12, "#ff4a5a", 1, 1)


@o
def filmcan(s, a):
    """Un rullino con la lingua di pellicola fuori. Colore, e la sensibilità scritta."""
    m, _, tx = (a or "yellow").partition("/")
    s.p([(4, -8), (16, -8), (16, 4), (13, 8), (4, 8)], "dwood", b=1)
    for i in range(3):
        s.r(6 + i * 3.6, -7, 1.8, 1.8, "#e8d8b8", b=0, c=0), s.r(6 + i * 3.4, 5, 1.8, 1.8, "#e8d8b8", b=0, c=0)
    s.r(-5, -15, 6, 4, "ink", b=1), s.r(-11, -12, 17, 24, "ink", b=2, rad=2), s.r(-11, -9, 17, 18, m, b=4), s.r(-11, 2, 17, 4, "white", b=2, c=0), s.r(-5, 11, 6, 4, "ink", b=1), s.t(-2.6, -4, tx or "200", "#201828" if m in ("yellow", "white", "cyan", "sand", "lime") else "#ffffff")


@o
def pocket(s, a):
    """Il telefono in tasca, con qualcosa sullo schermo."""
    s.r(-9, -16, 18, 32, "ink", b=2, rad=3), s.r(-7.4, -13, 14.8, 25, "#10203c", b=0, c=0), s.r(-2, -14.8, 4, 0.9, "#5a6280", b=0, c=0), s.d(-0.6, 13.4, "#5a6280", 2, 1)
    if a in ("bub", "bang"):
        s.r(-6, -10, 9, 5, "white", b=0, rad=1), s.r(-3, -3, 9, 5, "cyan", b=0, rad=1), s.r(-6, 4, 7, 5, "white", b=0, rad=1), s.d(-4, -8, "#50587a", 5, 1), s.d(-1, -1, "#104a5a", 5, 1), s.d(-4, 6, "#50587a", 3, 1)
        if a == "bang":
            s.e(7, -13, 5.4, 5.4, "red", b=2), s.t(7, -13, "!", "#ffffff")
    elif a == "lock":
        s.a(0, -3, 3.4, 180, 360, 1.8, "silver"), s.r(-5, -2.6, 10, 8, "gold", b=1.8, rad=1), s.d(-0.6, 0.6, "#3a2410", 2, 3)
    elif a == "up":
        for i, h in enumerate((4, 7, 11, 16)):
            s.r(-6.4 + i * 3.4, 9 - h, 2.6, h, "lime" if i == 3 else "green", b=0.8)
    else:
        _scena(s, a or "heart", -7, -11, 14, 14), s.d(-5, 6, "#ff5a7a", 2, 2), s.d(-1, 6, "#8a96b8", 6, 1), s.d(-5, 9, "#5a6688", 9, 1)


@o
def sill(s, a):
    """Un davanzale: la finestra, il cielo, i vasi. city: la strada sotto; full: fiorito; high: sopra le nuvole."""
    s.r(-14, -15, 28, 25, "white", b=1.6), s.r(-11.4, -12.4, 22.8, 20, "#7ccaf0", b=0)
    if a == "city":
        _scena(s, "city", -11.4, -12.4, 22.8, 20)
    elif a == "high":
        for x, y, r in ((-7, 6, 4), (-1, 4, 5), (6, 6, 4.4)):
            s.put(s.M_r(-11.4, -12.4, 22.8, 20) & s.M_e(x, y, r), "white", 2)
        s.e(6, -7, 3, 3, "#fff2b0", b=0, c=0)
    else:
        s.e(6, -7, 3, 3, "#fff2b0", b=0, c=0), s.put(s.M_r(-11.4, -12.4, 22.8, 20) & (s.M_e(-6, -6, 3, 2) | s.M_e(-3, -7, 3, 2.4)), "white", 1, c=0)
    s.r(-0.8, -12.4, 1.6, 20, "white", b=0.8, c=0), s.r(-16, 8, 32, 4.4, "wood", b=1.4), s.r(-16, 12, 32, 2.6, "dwood", b=1)
    vasi = ((-9, "red"), (0, "yellow"), (9, "magenta")) if a == "full" else ((-8, "red"), (6, "violet")) if a == "pots" else ((7, "red"),)
    for x, c in vasi:
        s.p([(x - 3.6, 2), (x + 3.6, 2), (x + 2.6, 8.4), (x - 2.6, 8.4)], "copper", b=1.6), s.l(x, 2, x, -3, 1.2, "dgreen"), s.l(x, 0, x - 3, -2, 1.4, "green"), s.l(x, 0.6, x + 3, -1.4, 1.4, "green")
        for i in range(5):
            s.e(x + 2.4 * cos(i * 2 * pi / 5 - pi / 2), -5 + 2.4 * sin(i * 2 * pi / 5 - pi / 2), 1.8, 1.8, c, b=1, c=0)
        s.d(x - 0.5, -5.6, "#fff0a0", 1, 1)
        if a == "full":
            s.e(x + 3.6, 3.4, 1.4, 1.4, "pink", b=1), s.e(x - 3.6, 4.4, 1.4, 1.4, "orange", b=1)


@o
def pegs(s, a):
    """Tre foto stese ad asciugare."""
    s.curve(lambda t: (t, -10 + 3 * (1 - (t / 17) ** 2)), -17, 17, 1, "sand")
    for x, y, c in ((-10.6, -8, "sun"), (0, -7, a or "face"), (10.6, -8, "tree")):
        q = Obj(s.ic, *(p - N / 2 for p in s.at(x, y + 8.6)), s.k * 0.5)
        O["polar"](q, c), q.done(), s.r(x - 0.9, y - 2, 1.8, 4, "wood", b=0.6)


@o
def tray(s, a):
    """La vaschetta dello sviluppo: la foto affiora nel bagno."""
    s.p([(-16, -6), (16, -6), (13, 12), (-13, 12)], "white", b=2), s.p([(-13, -4), (13, -4), (10.6, 9.4), (-10.6, 9.4)], "teal", b=0)
    s.p([(-7.6, -9), (7.4, -9), (7, 7), (-7, 7)], "white", b=1), _scena(s, a or "face", -5.4, -7, 11, 11.6), s.tint(s.M_p([(-13, -1), (13, -1), (10.6, 9.4), (-10.6, 9.4)]), "#2c9a9a", 0.36)
    s.l(-11, 1, -6, 1, 0.9, "#a0f0e8", c=0), s.l(5, 5, 9, 5, 0.9, "#a0f0e8", c=0), s.l(10, -14, 5, -6, 1.6, "silver"), s.l(13, -12, 6, -5, 1.6, "silver")


@o
def safel(s, a):
    """La lampada rossa della camera oscura."""
    x, y = s.at(0, 2)
    s.ic.under(x, y, 22 * s.k, "#ff3040", 0.95)
    s.r(-12, 11, 24, 3, "dwood", b=1.2), s.p([(-9, 11), (-7, 6), (9, 6), (7, 11)], "white", b=1), s.p([(-7, 10), (-5.6, 7), (6.6, 7), (5.4, 10)], "dred", b=0)
    s.l(0, -17, 0, -11, 1.6, "iron"), s.p([(-3, -12), (3, -12), (11, 0), (-11, 0)], "ink", b=3), s.e(0, 0.4, 7.4, 3.4, "#ff4a4a", b=0, flat=True), s.e(0, 0, 3.6, 1.6, "#ffd0b0", b=0, c=0)


@o
def sticky(s, a):
    """Un foglietto giallo appiccicato, con quello che non andava scritto."""
    s.p([(-12, -12), (12, -13), (12, 7), (6, 12), (-12, 12)], "yellow", b=1.4), s.p([(12, 7), (6, 12), (6, 7)], "gold", b=0.8), s.r(-12, -12, 24, 4, "#e0b020", b=0, c=0)
    if a:
        s.t(0, -1, a, "#4a3410", 2 if len(a) < 3 else 1)
    s.r(-8, 5, 11, 1.4, "#a88420", b=0, c=0)


@o
def pixface(s, a):
    """Un viso coperto a quadratini."""
    s.put(s.M_e(0, 17, 13, 11) & (s.V < 15), a or "blue", 4), s.e(0, -2, 9, 11, "skin", b=6), s.put(s.M_e(0, -8, 10, 7) & (s.V < -7), "brown", 3)
    t = ("#d49a74", "#a86c50", "#f0bc94", "#7c4c44", "#c08060")
    for i in range(5):
        for j in range(5):
            s.r(-10 + i * 4, -10 + j * 4, 4, 4, t[(i * 7 + j * 3 + i * j * 2) % 5], b=0, c=0)


@o
def tabby(s, a):
    """Un gatto seduto, tutto intero, con il collare."""
    m, _, c = (a or "orange").partition("/")
    ombra = {"orange": "#9a4a1c", "grey": "#4a5068", "white": "#b8bcd0", "ink": "#3a3858", "sand": "#8a6a44"}.get(m, "#4a3828")
    s.curve(lambda t: (7 + 6 * sin(t), 12 - 9 * t / 2), 0, 2.4, 3.4, m), s.p([(-5, -1), (5, -1), (9, 9), (8, 14), (-8, 14), (-8, 7)], m, b=4), s.r(-5.4, 6, 3.6, 8, m, b=1.6, rad=1), s.r(0.6, 6, 3.6, 8, m, b=1.6, rad=1)
    s.p([(-8, -6), (-8, -15), (-2.4, -11)], m, b=1.6), s.p([(8, -6), (8, -15), (2.4, -11)], m, b=1.6), s.e(0, -6, 8.4, 7, m, b=4, c=0)
    for x in (-2.4, 0, 2.4):
        s.l(x, -12, x * 0.8, -9.4, 1, ombra, c=0)
    s.l(6, 5, 8.4, 6, 1, ombra, c=0), s.l(6, 8, 8.8, 9, 1, ombra, c=0)
    s.r(-4.8, 0, 9.6, 2, c or "red", b=0.8), s.e(0, 3, 1.6, 1.6, "gold", b=1)
    s.d(-4.4, -7, "#b8ff5a", 3, 2), s.d(2, -7, "#b8ff5a", 3, 2), s.d(-3.4, -7, "ink", 1, 2), s.d(3, -7, "ink", 1, 2), s.d(-0.6, -4, "#e86a8a", 2, 1)


@o
def parrot(s, a):
    """Un pappagallo sul trespolo."""
    m = a or "green"
    s.r(-13, 6, 26, 2.4, "wood", b=1), s.p([(-2, 6), (4, 6), (3, 17), (-3, 17)], m, b=1.4, t=-0.8), s.put(s.M_e(0, -1, 6.6, 9), m, 4), s.p([(-6.6, -3), (-1, -3), (-2, 7), (-6, 5)], "blue" if m != "blue" else "yellow", b=2), s.e(1, -9, 6, 5.6, m if m != "blue" else "yellow", b=3), s.p([(5.6, -11), (10.6, -8), (7, -4.6), (5, -7)], "bone", b=1.4)
    s.e(3, -9.6, 1.8, 1.8, "white", b=0.6), s.d(3, -10, "ink", 1, 1), s.l(-1.6, 6, -1.6, 9, 1.4, "sand"), s.l(2, 6, 2, 9, 1.4, "sand"), s.p([(-3, -13), (0, -17), (2, -13)], "red", b=1)


@o
def fishb(s, a):
    """La boccia con il pesce."""
    s.e(0, 2, 14, 12.6, "ice", b=2), s.put(s.M_e(0, 2, 12, 10.6) & (s.V > -4), "blue", 0, c=0), s.put(s.M_e(0, 2, 12, 10.6) & (s.V > 9), "sand", 0, c=0), s.r(-8, -12, 16, 3, "ice", b=1, rad=1)
    s.p([(-4, 3), (-10, -1), (-10, 7)], "orange", b=1.2), s.e(1, 3, 6, 4, a or "orange", b=2.4), s.d(3.4, 1.4, "ink", 1, 2), s.r(-1, 0, 1.4, 6, "white", b=0, c=0), s.l(8, 9, 9, 1, 1.2, "green", c=0), s.l(6, 9, 5, 4, 1.2, "green", c=0)
    s.d(6, -2, "#e8f8ff", 1, 1), s.d(7.6, -4, "#e8f8ff", 1, 1), s.a(0, 2, 11, 195, 235, 1.4, "#ffffff", b=0, c=0)


@o
def hamster(s, a):
    """Un criceto con le guance piene."""
    m = a or "sand"
    s.e(-8, -7, 4, 4, m, b=2), s.e(8, -7, 4, 4, m, b=2), s.e(-8, -7, 2, 2, "pink", b=1, c=0), s.e(8, -7, 2, 2, "pink", b=1, c=0), s.e(0, 2, 13, 12, m, b=6), s.e(0, 8, 8.4, 6, "white", b=3, c=0), s.e(-7, 3, 4.6, 4, "white", b=2, c=0), s.e(7, 3, 4.6, 4, "white", b=2, c=0)
    s.d(-5, -2, "ink", 3, 3), s.d(3, -2, "ink", 3, 3), s.d(-4, -2, "#ffffff", 1, 1), s.d(4, -2, "#ffffff", 1, 1), s.d(-0.6, 2, "#e0708a", 2, 1), s.e(0, 9, 3, 2.4, "wood", b=1.4), s.e(-3.4, 9, 1.8, 1.6, "pink", b=1), s.e(3.4, 9, 1.8, 1.6, "pink", b=1)


@o
def turtle(s, a):
    """Una tartaruga."""
    for x in (-8, 7):
        s.r(x - 2, 5, 5, 6, "lime", b=1.6, rad=1)
    s.e(13, 0, 4.4, 4, "lime", b=2.4), s.d(14, -1.4, "ink", 1, 2), s.p([(-13, 5), (-15, 8), (-10, 7)], "lime", b=1), s.put(s.M_e(-1, 6, 12.6, 13) & (s.V < 6), a or "dgreen", 5), s.r(-14, 4.6, 26, 2.6, "olive", b=1, rad=1)
    for x, y in ((-1, -3), (-7, 1), (5, 1)):
        s.p([(x - 3, y), (x - 1.4, y - 2.6), (x + 1.4, y - 2.6), (x + 3, y), (x + 1.4, y + 2.4), (x - 1.4, y + 2.4)], "olive", b=1)


@o
def collar(s, a):
    """Un collare con la medaglietta."""
    s.e(0, -3, 14, 9, a or "red", b=2), s.cut(s.M_e(0, -4, 10.4, 6)), s.put(s.M_e(0, -4, 11, 6.6) & ~s.M_e(0, -3, 10.6, 6) & (s.V < -4), "dred", 1), s.r(-9, 1.6, 6, 6, "gold", b=1.2), s.r(-7.4, 3.2, 2.6, 2.8, "dred", b=0)
    for x in (3, 7):
        s.d(x, 4.4 - (x - 3) * 0.3, "gold", 1, 1)
    s.e(0, 11, 4.6, 4.6, "gold", b=2), s.d(-1, 10, "#8a5a10", 3, 2)


@o
def flyer(s, a):
    """Il volantino dell'animale smarrito, con le striscette da strappare."""
    s.r(-12, -15, 24, 24, "paper", b=1.2), s.t(0, -11.4, a or "?", "#b01c34", 1), _scena(s, "cat", -8, -8, 16, 12.6)
    for i in range(6):
        if i != 2:
            s.r(-12 + i * 4, 9, 3.4, 6, "paper", b=0.8)
    s.d(-8, 6.6, "#6a6050", 12, 1), s.d(-0.6, -16, "#e83a4a", 2, 2)


@o
def lineup(s, a):
    """Cinque persone in fila al buio; una sola in luce."""
    for i, x in enumerate((-13, -6.6, 6.6, 13)):
        s.put(s.M_e(x, 14, 5, 8) & (s.V < 13), "dark", 2), s.e(x, 2.6, 3, 3.6, "dark", b=2)
    s.p([(-4, -16), (4, -16), (8, 14), (-8, 14)], "#ffe9a0", b=0, flat=True), s.put(s.M_e(0, 14, 6.6, 9) & (s.V < 13), a or "red", 3), s.e(0, 0.6, 3.8, 4.6, "skin", b=2.6), s.put(s.M_e(0, -1.6, 4.6, 3.6) & (s.V < -0.4), "dwood", 1.6), s.d(-2, 0.4, "ink", 1, 2), s.d(1.2, 0.4, "ink", 1, 2)


@o
def iris(s, a):
    """Il diaframma: sei lame attorno alla luce."""
    s.e(0, 0, 15, 15, "ink", b=2)
    for i in range(6):
        t = i * pi / 3
        s.p([(13.4 * cos(t), 13.4 * sin(t)), (13.4 * cos(t + 0.55), 13.4 * sin(t + 0.55)), (13.4 * cos(t + 1.05), 13.4 * sin(t + 1.05)), (5 * cos(t + 1.5), 5 * sin(t + 1.5)), (5 * cos(t + 0.45), 5 * sin(t + 0.45))], ("steel", "iron")[i % 2], b=1.2)
    s.p([(5 * cos(i * pi / 3 + 0.45), 5 * sin(i * pi / 3 + 0.45)) for i in range(6)], a or "#fff4b8", b=0, flat=True)


@o
def vf(s, a):
    """Il mirino: quattro angoli, i terzi, e chi c'è dentro."""
    _scena(s, a or "city", -14, -10, 28, 20)
    for x in (-5, 4.4):
        s.tint(s.M_r(x, -10, 1, 20), "#ffffff", 0.45)
    for y in (-3.6, 3.2):
        s.tint(s.M_r(-14, y, 28, 1), "#ffffff", 0.45)
    for f in (-1, 1):
        for g in (-1, 1):
            s.l(16 * f, 12 * g, 9 * f, 12 * g, 2, "white"), s.l(16 * f, 12 * g, 16 * f, 6 * g, 2, "white")


@o
def contact(s, a):
    """Il foglio dei provini: dodici fotogrammi, uno cerchiato in rosso."""
    s.r(-14, -15, 28, 30, "ink", b=1.4, rad=1)
    c = ("#7ac8e8", "#e8a050", "#5a6ab0", "#d86a7a", "#8ac070", "#e8d080", "#4a5a8a", "#c08ad0", "#70b8a8", "#f0b0a0", "#6a86c8", "#d0a860")
    for i in range(12):
        x, y = -12.4 + (i % 3) * 8.6, -13 + (i // 3) * 7.2
        s.r(x, y, 7.4, 5, c[i], b=0, c=0), s.r(x + 1 + i % 4, y + 2.4, 3, 2.6, "#2a3050", b=0, c=0), s.d(x + 5, y + 1, "#fff8d0", 1, 1)
    s.a(-0.2, 3.8, 6, 0, 360, 1.8, "red")


@o
def album(s, a):
    """L'album aperto, con gli angolini."""
    s.p([(0, -9), (-16, -12), (-16, 10), (0, 13)], "paper", b=1.4), s.p([(0, -9), (16, -12), (16, 10), (0, 13)], "paper", b=1.4), s.l(0, -9, 0, 13, 1.4, "#8a7a5a", c=0)
    for x, y, c in ((-8, -5, a or "cat"), (8, -5, "dog"), (-8, 5.6, "tree"), (8, 5.6, "sun")):
        q = Obj(s.ic, *(p - N / 2 for p in s.at(x, y)), s.k * 0.4)
        s_ = (x, y, c, q)
        ALB.append(s_)
    s.done()
    for x, y, c, q in ALB:
        O["polar"](q, c), q.done(shadow=False)
    ALB.clear()
    s.m[:] = False


ALB = []


@o
def faces9(s, a):
    """Nove facce note, una per casella."""
    pelle, capelli, fondo = ("skin", "skin2", "#f0c8a0"), ("brown", "ink", "orange", "sand", "red", "silver"), ("#5aa0c8", "#c87a5a", "#6aa870", "#a878b8", "#d0b050")
    for i in range(9):
        x, y = -15 + (i % 3) * 10.2, -15 + (i // 3) * 10.2
        s.r(x, y, 9.4, 9.4, fondo[(i * 3 + 1) % 5], b=0), s.put(s.M_r(x, y, 9.4, 9.4) & s.M_e(x + 4.7, y + 10.4, 4.4, 3.4), ("red", "blue", "green", "violet")[i % 4], 1, c=0), s.e(x + 4.7, y + 4.8, 2.6, 3, pelle[i % 3], b=1.6), s.put(s.M_e(x + 4.7, y + 3, 3.2, 2.2), capelli[(i * 5) % 6], 1, c=0), s.d(x + 3.2, y + 4.6, "ink", 1, 1), s.d(x + 5.4, y + 4.6, "ink", 1, 1)


@o
def loveb(s, a):
    """La notifica: un cuore, e quanti."""
    s.put(s.M_r(-15, -12, 30, 18, 5) | s.M_p([(-4, 4), (4, 4), (0, 12)]), "red", 2.4), s.put(s.M_e(-9.4, -4.6, 2.8) | s.M_e(-5, -4.6, 2.8) | s.M_p([(-12, -3.4), (-2.4, -3.4), (-7.2, 2.4)]), "white", 1.4), s.t(6, -3, a or "1", "#ffffff", 2)


@o
def eyechart(s, a):
    """Il tabellone dell'oculista."""
    s.r(-12, -16, 24, 32, "white", b=1.4, rad=1), s.t(0, -10, "E", "#201828", 2), s.t(0, -1.4, "F P", "#201828"), s.t(0, 5, "T O Z", "#3a3658"), s.d(-7, 10.6, "#6a6688", 2, 1), s.d(-3, 10.6, "#6a6688", 2, 1), s.d(1, 10.6, "#6a6688", 2, 1), s.d(5, 10.6, "#6a6688", 2, 1), s.r(-9, 12.6, 18, 1.4, "green", b=0, c=0)


@o
def tapem(s, a):
    """Un metro a nastro."""
    s.r(4, 5, 14, 5, "yellow", b=1)
    for i in range(4):
        s.d(6 + i * 3, 5, "#4a3410", 1, 3 if i % 2 else 2)
    s.r(-13, -10, 20, 20, a or "orange", b=2.6, rad=4), s.e(-3, 0, 6.4, 6.4, "silver", b=1.6), s.e(-3, 0, 2, 2, "iron", b=1), s.r(-10, -8, 8, 1.4, "#ffd8a0", b=0, c=0), s.r(16.4, 3.6, 2, 8, "steel", b=0.8)


@o
def skateb(s, a):
    """Uno skateboard che prende il volo."""
    s.p([(-16, -5), (-11, -1.4), (11, -1.4), (16, -5), (16, -1.6), (11, 2.4), (-11, 2.4), (-16, -1.6)], a or "magenta", b=1.6), s.l(-9, 0, 9, 0, 1, "cyan", c=0)
    for x in (-8, 8):
        s.r(x - 2, 2, 4, 2.4, "steel", b=0.8), s.e(x - 2.6, 6, 2.8, 2.8, "bone", b=1.4), s.e(x + 2.6, 6, 2.8, 2.8, "bone", b=1.4), s.d(x - 3, 5.6, "ink", 1, 1), s.d(x + 2.2, 5.6, "ink", 1, 1)


@o
def guitar(s, a):
    """La chitarra di chi suona per strada."""
    s.r(-1.6, -17, 3.4, 16, "dwood", b=1.2), s.r(-2.8, -18, 5.8, 5, "wood", b=1.2, rad=1), s.put(s.M_e(0, 0, 6.4, 5.4) | s.M_e(0, 8, 9, 7.4), a or "orange", 4), s.e(0, 3, 3, 3, "ink", b=1), s.r(-4, 9.6, 8, 1.8, "dwood", b=0.8)
    for x in (-0.9, 0.6):
        s.r(x, -15, 0.5, 25, "#f4e8c8", b=0, c=0)


@o
def pigeon(s, a):
    """Un piccione."""
    s.p([(-7, 2), (-16, 0), (-14, 6)], "slate", b=1.2), s.e(-1, 3, 9, 7, "grey", b=4), s.p([(-6, 0), (3, 0), (-2, 7), (-9, 6)], "steel", b=2), s.l(-7, 5, 0, 5, 1.2, "#2a3050", c=0), s.e(6, -3, 3.8, 5, "teal", b=2), s.e(8, -8, 4, 3.8, "grey", b=2.4), s.p([(11, -9), (15, -7), (11, -6.4)], "gold", b=0.8), s.d(8.6, -9, "#ff7a2a", 2, 2), s.d(9, -8.6, "ink", 1, 1), s.l(-1, 9, -1, 13, 1.4, "orange"), s.l(3, 9, 3, 13, 1.4, "orange"), s.d(3, 13, "orange", 2, 1), s.d(-1, 13, "orange", 2, 1)


@o
def icecart(s, a):
    """Il carretto, con la tenda a strisce."""
    for i in range(6):
        x = -15 + i * 5
        s.p([(x + 2.4, -15), (x + 6 if i == 5 else x + 5.4, -15), (x + 5, -8), (x, -8)] if i else [(-12, -15), (-10, -15), (-10, -8), (-15, -8)], ("red", "white")[i % 2], b=0.8, c=0), s.e(x + 2.5, -8, 2.5, 2, ("red", "white")[i % 2], b=0.8, c=0)
    s.r(-12.4, -8, 1.8, 10, "steel", b=0.8), s.r(10.6, -8, 1.8, 10, "steel", b=0.8), s.r(-14, 1, 28, 9, a or "yellow", b=2, rad=1), s.r(-14, 0, 28, 2, "wood", b=0.8), s.e(-8, 11, 4.4, 4.4, "ink", b=1.6), s.e(-8, 11, 2, 2, "silver", b=1), s.e(8, 11, 4.4, 4.4, "ink", b=1.6), s.e(8, 11, 2, 2, "silver", b=1)
    for x, c in ((-6, "pink"), (0, "ice"), (6, "lime")):
        s.p([(x - 2, -3), (x + 2, -3), (x, 1.4)], "wood", b=1), s.e(x, -4, 2.4, 2.4, c, b=1.4)


@o
def trainw(s, a):
    """Il finestrino del treno: fuori scorre il mondo. fast: tutto strisce."""
    s.r(-16, -13, 32, 27, "dred", b=1.6, rad=2), s.r(-13, -10, 26, 18, "silver", b=1.4, rad=2), s.r(-11.4, -8.4, 22.8, 14.8, "#8ad0f0", b=0)
    q = s.M_r(-11.4, -8.4, 22.8, 14.8)
    if a == "fast":
        for i, (y, c) in enumerate(((-6, "#c8ecff"), (-2, "#7ab870"), (0, "#4a9058"), (2.4, "#8ac86a"), (4.4, "#3a7a50"))):
            s.put(q & s.M_r(-11.4, y, 22.8, 2), c, 0, c=0), s.put(q & s.M_r(-8 + (i * 7) % 12, y + 0.6, 9, 0.9), "#ffffff", 0, c=0)
    else:
        s.put(q & s.M_p([(-14, 4), (-6, -5), (2, 4)]), "slate", 1), s.put(q & s.M_p([(-3, 4), (5, -7), (14, 4)]), "slate", 1), s.put(q & s.M_p([(3, -4.4), (5, -7), (7, -4.4)]), "white", 0, c=0), s.put(q & (s.V > 2), "green", 0, c=0), s.put(q & s.M_e(-7, -6, 2), "#fff2b0", 0, c=0), s.l(-9, 5, 11, 3, 0.9, "#e8f0c0", c=0)
    s.r(-13, 9.4, 26, 2, "gold", b=0.6), s.l(-9, -7, -11, -3, 1, "#ffffff", c=0)


@o
def streetl(s, a):
    """Il lampione acceso, con il suo alone."""
    x, y = s.at(0, -7)
    s.ic.under(x, y, 21 * s.k, "#ffd878", 0.85), s.ic.under(x, y + 20 * s.k, 15 * s.k, "#ffd878", 0.7, 5 * s.k)
    s.r(-1.4, -1, 3, 15, "iron", b=1.2), s.r(-5, 12, 10, 3.4, "iron", b=1.2, rad=1), s.r(-2.6, 3, 5.4, 2, "iron", b=1), s.p([(-6.4, -13), (6.4, -13), (4, 0), (-4, 0)], "#fff0b0", b=0, flat=True), s.e(0, -6, 2.6, 4, "#ffffff", b=0, c=0)
    s.l(-6.4, -13, -4, 0, 1.4, "iron"), s.l(6.4, -13, 4, 0, 1.4, "iron"), s.r(-7.6, -15, 15.2, 2.8, "iron", b=1.2), s.p([(-4.6, -15), (4.6, -15), (0, -19)], "iron", b=1.4), s.r(-5, -0.8, 10, 2.4, "iron", b=1)
