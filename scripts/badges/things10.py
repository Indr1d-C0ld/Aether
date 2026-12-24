"""Gli oggetti delle icone, decima parte: la giornata. Il diario, la lista dei propositi, la stanza vista da dentro, la riga delle ore."""
from math import cos, pi, sin

from engine import N, Obj  # noqa: F401
from things9 import SILENT, O, o  # noqa: F401


@o
def diaryb(s, a):
    """Il diario con il segnalibro; open: aperto a metà, con le righe e un disegnino."""
    if a == "open":
        s.p([(-17, -7), (-1, -10), (-1, 11), (-17, 13)], "white", b=1.6), s.p([(17, -7), (1, -10), (1, 11), (17, 13)], "white", b=1.6), s.r(-1.4, -10, 2.8, 22, "dwood", b=1)
        for i in range(5):
            s.l(-14, -3 + i * 3, -4, -5 + i * 3, 0.9, "#7a86b0", b=0, c=0), s.l(4, 2 + i * 2.6, 14, 4 + i * 2.6, 0.9, "#7a86b0", b=0, c=0)
        s.p([(4, -5), (13, -3.4), (13, 1), (4, -0.6)], "#5ab0e0", b=0, c=0), s.e(10, -2, 1.5, 1.5, "yellow", b=0.8), s.p([(-12, 9.6), (-9, 9.2), (-9, 17), (-10.5, 15), (-12, 17)], "red", b=0.8)
        return
    m = a or "dred"
    s.r(-11, -14, 23, 29, m, b=2, rad=1.6), s.r(-11, -14, 5, 29, "dwood", b=1.6), s.r(-4, -9, 13, 8, "paper", b=1, c=0), s.r(-2, -6.6, 9, 1, "#5a5468", b=0, c=0), s.r(-2, -4, 6, 1, "#8a8698", b=0, c=0)
    s.p([(5, 13), (8.4, 13), (8.4, 20), (6.7, 17.6), (5, 20)], "gold", b=0.8), s.r(10, -2, 4, 5, "gold", b=1.2, rad=1)


@o
def checkl(s, a):
    """La lista della giornata: tre righe, e quante sono spuntate."""
    n = int(a or 3)
    s.r(-12, -15, 24, 31, "paper", b=1.6, rad=1), s.r(-5, -18, 10, 5, "silver", b=1.4, rad=1), s.e(0, -16, 1.4, 1.4, "#4a5468", b=0, c=0)
    for i in range(3):
        y = -8.4 + i * 8
        s.r(-9, y, 6, 6, "white", b=0.8), s.r(0, y + 1.4, 9, 1.4, "#6a6478", b=0, c=0), s.r(0, y + 4, 5.4, 1.2, "#a49cb0", b=0, c=0)
        if i < n:
            s.path([(-9, y + 2), (-6.4, y + 5), (-1.6, y - 3)], 2.4, ("green", "orange", "cyan")[i], b=1)


@o
def roomw(s, a):
    """La finestra di casa con le tende: fuori la città; night: di notte."""
    k = a == "night"
    s.r(-16, -14, 32, 28, "dwood", b=1.8), s.r(-13, -11, 26, 21, "#1c2258" if k else "#6ac0f0", b=0, c=0), s.r(-13, 0, 26, 10, "#3a2a68" if k else "#ffb88a", b=0, c=0)
    for i, (x, h) in enumerate([(-13, 7), (-8, 12), (-3, 9), (3, 15), (8, 8)]):
        s.r(x, 10 - h, 5, h, "#141838" if k else "#4a5a88", b=0, c=0)
        for q in range(int(h // 3)):
            s.d(x + 1.4 + (i + q) % 2 * 2, 11.6 - h + q * 3, "#ffe08a" if k or q % 2 else "#a8c0e0", 1, 1)
    s.e(7, -6, 3, 3, "white" if k else "yellow", b=1.4), s.r(-1.2, -11, 2.4, 21, "dwood", b=0.8), s.r(-13, -2, 26, 2, "dwood", b=0.8), s.r(-18, 12, 36, 4, "wood", b=1.4)
    for d in (-1, 1):
        s.p([(d * 17, -15), (d * 6, -15), (d * 9, -2), (d * 13, 8), (d * 17, 12)], "red", b=2.4), s.r(min(d * 17, d * 11), 3, 6, 2, "gold", b=0.8)


@o
def deskb(s, a):
    """Di spalle, davanti allo schermo."""
    s.r(-15, -14, 24, 18, "slate", b=1.8, rad=1), s.r(-12.6, -11.6, 19, 13, "#06281c", b=0, c=0)
    for i in range(5):
        s.r(-11, -10 + i * 2.4, 4 + (i * 7) % 12, 1.2, "#4affa0", b=0, c=0)
    s.r(-18, 5, 36, 4, "wood", b=1.4), s.e(6, 14, 12, 10, a or "violet", b=5), s.e(6, 7, 7, 4, a or "violet", b=3, t=0.2), s.e(6, 0, 7.4, 8.4, "brown", b=4), s.e(-1, 1, 1.8, 2.6, "skin", b=1.4), s.e(13, 1, 1.8, 2.6, "skin", b=1.4)


@o
def pinm(s, a):
    """La spilla gialla che sta sopra le cose che chiamano."""
    s.p([(-5, 7), (5, 7), (0, 17)], a or "yellow", b=1.6), s.e(0, -2, 12, 12, a or "yellow", b=4), s.r(-1.8, -9, 3.6, 9, "#5a3808", b=0, c=0), s.r(-1.8, 2, 3.6, 3.4, "#5a3808", b=0, c=0)


@o
def dayrow(s, a):
    """La riga delle ore, dalla notte alla notte, con gli appuntamenti."""
    for i, c in enumerate(["#141a40", "#5a3a6a", "#e08a5a", "#5aa0d0", "#78c0e8", "#5aa0d0", "#e0804a", "#6a3468", "#141a40"]):
        s.r(-18 + i * 4, -9, 4.2, 18, c, b=0, c=0)
    s.r(-19, -10.4, 38, 2.4, "silver", b=0.8), s.r(-19, 8.4, 38, 2.4, "silver", b=0.8)
    for x, w, y, c in ((-12, 7, -5, "cyan"), (-2, 10, -1, "green"), (6, 5, 3.4, "red")):
        s.r(x, y, w, 3, c, b=0.8)
    s.r(1.4, -14, 2.2, 28, "white", b=0.8), s.p([(-1, -16), (6, -16), (2.5, -11.6)], "white", b=0.8)


@o
def wheel16(s, a):
    """La ruota delle attività: sedici spicchi, e quelli provati sono accesi."""
    n = int(a or 16)
    C = ["#4affa0", "#5ac8ff", "#ffb070", "#e0b850", "#ff7ab0", "#8ac0ff", "#7ae0e0", "#ff6a5a", "#ff8aa0", "#ff9a3a", "#ff4a5a", "#6ae08a", "#b88aff", "#c8c0a8", "#5a9aff", "#ffd23d"]
    s.e(0, 0, 17, 17, "slate", b=2)
    for i in range(16):
        q0, q1 = (i / 16) * 2 * pi - pi / 2, ((i + 0.86) / 16) * 2 * pi - pi / 2
        r0, r1 = 6, 15
        s.p([(cos(q0) * r0, sin(q0) * r0), (cos(q0) * r1, sin(q0) * r1), (cos(q1) * r1, sin(q1) * r1), (cos(q1) * r0, sin(q1) * r0)], C[i] if i < n else "#3a4258", b=0.8, c=0)
    s.e(0, 0, 5, 5, "gold", b=2)


@o
def dshelf(s, a):
    """Una mensola di diari, uno per ogni anno."""
    s.r(-18, 12, 36, 4, "wood", b=1.4)
    for i, (m, h) in enumerate([("dred", 22), ("navy", 24), ("green", 20), ("violet", 23), ("orange", 21), ("dred", 24)]):
        x = -16 + i * 5.2
        s.r(x, 12 - h, 5, h, m, b=1.2), s.r(x + 1, 15 - h, 3, 3, "paper", b=0.4, c=0), s.r(x, 8, 5, 1, "gold", b=0, c=0)
    s.p([(15, 12), (18, 12), (17, -4), (15, -4)], "paper", b=0.8)


@o
def hats3(s, a):
    """Tre cappelli uno sull'altro: tre mestieri in un giorno."""
    for y, m in ((9, "brown"), (0, "blue"), (-9, "yellow")):
        s.e(0, y + 3, 14 - abs(y) * 0.2, 3, m, b=1.6), s.e(0, y, 8.4, 6, m, b=3), s.r(-8, y + 0.8, 16, 2, "dred" if m == "yellow" else "gold", b=0.6)
