#!/usr/bin/env python3
"""Dalle scene ai fogli di icone: medaglione, cornice del grado, sfondo della categoria, tavolozza da 256 colori.

  python3 scripts/badges/build.py            scrive client/public/art/ach/*.png e client/src/ach-data.ts
  python3 scripts/badges/build.py --poster F una tavola con tutte le icone, per il README

Richiede numpy, scipy e Pillow. Le scene sono in plan.py, gli oggetti in things1..14.py, il banco da disegno in engine.py."""
import json
import math
import os
import re
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image
from scipy import ndimage as nd

import plan
from engine import DITH, MAT, N, XX, YY, Icon, Obj, mix, ramp, rgb
from things16 import SILENT, O

QUI = os.path.dirname(os.path.abspath(__file__))
RADICE = os.path.dirname(os.path.dirname(QUI))

# ------------------------------------------------------------------ lettura delle scene


def leggi(t):
    d = {}
    for riga in t.strip().splitlines():
        riga = riga.strip()
        if riga and not riga.startswith("#"):
            k, v = riga.split(" = ", 1)
            d[k] = [c.strip() for c in v.split(" | ")]
    return d


def scena(ic, testo):
    for ob in testo.split(";"):
        p = ob.strip().split()
        nome, _, arg = p[0].partition(":")
        xy, k, rot, flip = [], 1.0, 0.0, False
        for q in p[1:]:
            if q[0] == "*":
                k = float(q[1:])
            elif q[0] == "@":
                rot = float(q[1:])
            elif q == "~":
                flip = True
            else:
                xy.append(float(q))
        x, y = xy if xy else (0, 0)
        s = Obj(ic, x, y, k, rot, flip)
        O[nome](s, None if arg in ("", "x") else arg)
        if nome not in SILENT:
            s.done()


# ------------------------------------------------------------------ il medaglione
C = N / 2
DX, DY = XX - C, YY - C


def poligono(pts):
    m = np.ones((N, N), bool)
    for i, (x0, y0) in enumerate(pts):
        x1, y1 = pts[(i + 1) % len(pts)]
        m &= (x1 - x0) * (DY - y0) - (y1 - y0) * (DX - x0) >= 0
    return m


def regolare(n, r, rot=0.0):
    return poligono([(r * math.cos(rot + i * 2 * math.pi / n), r * math.sin(rot + i * 2 * math.pi / n)) for i in range(n)])


def quadro(h, taglio, tondo=False):
    ax, ay = np.abs(DX), np.abs(DY)
    m = (ax <= h) & (ay <= h)
    if tondo:
        e = h - taglio
        return m & ~((ax > e) & (ay > e) & (np.hypot(ax - e, ay - e) > taglio))
    return m & (ax + ay <= 2 * h - taglio)


def smerlato(r, n, a):
    return np.hypot(DX, DY) <= r + a * np.abs(np.cos(np.arctan2(DY, DX) * n / 2))


SCUDO = poligono([(-21, -20), (21, -20), (21.5, 3), (15, 14.5), (0, 23), (-15, 14.5), (-21.5, 3)])
FUMETTO = quadro(21, 9, True)
FORMA = {
    "intrusione": regolare(8, 23.4, math.pi / 8), "dati": quadro(21, 7), "denaro": smerlato(20.6, 16, 1.8), "contratti": quadro(21, 4, True),
    "esplorazione": np.hypot(DX, DY) <= 22.2, "sistemi": regolare(6, 23, math.pi / 6) | (np.hypot(DX, DY) <= 20.2), "giustizia": regolare(12, 22.4, math.pi / 12), "difesa": SCUDO,
    "mercato": quadro(20.6, 12), "sociale": FUMETTO, "carriera": smerlato(21, 12, 1.4), "imprese": np.hypot(DX, DY) <= 22.2,
}
# due colori di fondo per categoria (al centro, al bordo) e il disegno che ci corre sotto
FONDO = {
    "intrusione": ("#8c2470", "#2a0c34", "griglia"), "dati": ("#1c7c94", "#0a2440", "righe"), "denaro": ("#22804c", "#0a2c28", "rombi"), "contratti": ("#a8641c", "#3a1c18", "diagonali"),
    "esplorazione": ("#2860b8", "#0c1a48", "globo"), "sistemi": ("#a84418", "#34101c", "piste"), "giustizia": ("#983040", "#240c30", "raggi"), "difesa": ("#2c50a0", "#0c1840", "maglie"),
    "mercato": ("#6c38a8", "#20103c", "punti"), "sociale": ("#b8407c", "#38143c", "onde"), "carriera": ("#a8801c", "#38200c", "raggi"), "imprese": ("#4c3c9c", "#120c34", "stelle"),
}


def disegno(tipo):
    r, a = np.hypot(DX, DY), np.arctan2(DY, DX)
    x, y = XX.astype(int), YY.astype(int)
    if tipo == "griglia":
        return (x % 6 == 0) | (y % 6 == 0)
    if tipo == "righe":
        return (y % 4 == 0) & ((x * 7 + (y // 4) * 13) % 17 < 11)
    if tipo == "rombi":
        return ((x + y) % 8 == 0) | ((x - y) % 8 == 0)
    if tipo == "diagonali":
        return (x + y) % 8 < 3
    if tipo == "globo":
        q = np.zeros((N, N), bool)
        for w in (0.01, 9, 17):
            q |= np.abs(np.abs(DX) - w * np.sqrt(np.clip(1 - (DY / 21) ** 2, 0, 1))) < 0.6
        return q | (y % 8 == 0)
    if tipo == "piste":
        q = ((x % 8 == 2) & (y % 16 < 9)) | ((y % 8 == 4) & ((x + 6) % 16 < 9))
        return q | ((x % 8 <= 3) & (x % 8 >= 1) & (y % 16 >= 8) & (y % 16 <= 10))
    if tipo == "raggi":
        return np.floor((a + math.pi) / (2 * math.pi) * 24).astype(int) % 2 == 0
    if tipo == "maglie":
        return ((x + (y // 5) % 2 * 4) % 8 == 0) | (y % 5 == 0)
    if tipo == "punti":
        return (x % 5 < 2) & (y % 5 < 2) & ((x // 5 + y // 5) % 2 == 0)
    if tipo == "onde":
        return np.floor(r / 3.0).astype(int) % 2 == 0
    return ((x * 31 + y * 57) % 47 == 0) | ((x * 13 + y * 29) % 83 == 0)


METALLO = [ramp("#b86c3c", 1.1), ramp("#a8b6d2", 1.15), ramp("#eea624", 1.2), ramp("#7cd8f2", 1.15)]
SMALTO = ["#5c2c20", "#3c4668", "#8c2c1c", "#6438c8"]


def cornice(cat, g):
    """La cornice: più il grado sale, più è larga e lavorata."""
    S = FORMA[cat]
    d = nd.distance_transform_edt(np.pad(S, 1))[1:-1, 1:-1]
    larga = (3.2, 3.8, 4.4, 4.4)[g]
    A = S & (d <= larga)
    lis = nd.gaussian_filter(nd.distance_transform_edt(np.pad(S, 4))[4:-4, 4:-4], 1.0)
    gy, gx = np.gradient(lis)
    nn = np.hypot(gx, gy) + 1e-6
    luce = (gx * 0.55 + gy * 0.83) / nn  # il bordo che guarda in alto a sinistra è in luce
    luce = np.where(S, luce, 0)
    v = 3 + luce * 2.1
    v = np.where(d <= 1.05, v + 0.8, v)
    v = np.where(d > larga - 1.0, 3 - luce * 2.4, v)  # il gradino interno guarda dall'altra parte
    m = METALLO[g]
    px = m[np.clip(np.round(v), 0, 6).astype(int)]
    if g >= 1:  # il solco
        sol = (d > 1.9) & (d <= 2.75) & A
        px[sol] = m[np.clip(np.round(v[sol] - 1.7), 0, 6).astype(int)]
    if g >= 2:  # lo smalto nel solco
        sol = (d > 1.9) & (d <= 2.9) & A
        px[sol] = rgb(SMALTO[g]) * (0.8 + 0.5 * np.clip(luce[sol], -0.4, 1))[:, None]
    return S, A, px, d


def borchia(ic, x, y, r, mat, gemma=None):
    s = Obj(ic, x, y, 1)
    s.e(0, 0, r, r, mat, b=2)
    if gemma:
        s.e(0, 0, r - 1.1, r - 1.1, gemma, b=1.4), s.d(-1, -1, "#ffffff")
    s.done(shadow=False)


MET = ["copper", "silver", "gold", "plat"]
GEMME = {"intrusione": "magenta", "dati": "cyan", "denaro": "green", "contratti": "orange", "esplorazione": "blue", "sistemi": "red", "giustizia": "red", "difesa": "blue", "mercato": "violet", "sociale": "pink", "carriera": "yellow", "imprese": "violet"}


def bordo(cat, ang):
    """Il punto della cornice in una certa direzione."""
    S = FORMA[cat]
    for r in np.arange(30, 4, -0.25):
        x, y = C + r * math.cos(ang), C + r * math.sin(ang)
        if 0 <= x < N and 0 <= y < N and S[int(y), int(x)]:
            return (r - 2.0) * math.cos(ang), (r - 2.0) * math.sin(ang)
    return 0, 0


def medaglione(cat, g, seme=0):
    ic = Icon()
    S, A, px, d = cornice(cat, g)
    if cat == "sociale":  # la codina del fumetto
        coda = (DX > -13) & (DX < -4) & (DY > 20) & (DY - 20 < (DX + 13) * 0.95) & (DY < 24)
        ic.px[coda], ic.a[coda] = METALLO[g][2], True
    c0, c1, tipo = FONDO[cat]
    # il fondo: luce dietro l'oggetto, a gradini, che si spegne verso il bordo
    k = np.clip(np.hypot(DX + 2, DY + 4) / 24, 0, 1)
    k = np.clip(np.floor(k * 7 + DITH * 0.95) / 7, 0, 1)[..., None]
    forza = (0.80, 0.95, 1.08, 1.22)[g]
    f = np.clip(rgb(c0) * (1 - k) + rgb(c1) * k, 0, 255) * forza
    p = disegno(tipo)
    f[p] = np.clip(f[p] * 1.16 + np.array([7, 7, 11]), 0, 255)
    if g >= 2:  # oro e platino: i raggi dietro la scena
        a = np.arctan2(DY + 1, DX)
        n = 12 if g == 2 else 16
        rag = np.floor((a + math.pi + 0.13) / (2 * math.pi) * n * 2).astype(int) % 2 == 0
        q = np.clip(1 - np.hypot(DX, DY) / 22, 0, 1) * (0.42 if g == 2 else 0.5)
        q = np.floor(q * 6 + DITH * 0.9) / 6
        q = np.where(rag, q, 0)[..., None]
        f = f * (1 - q) + rgb("#ffd66a" if g == 2 else "#a8f4ff") * q
    ic.px[S], ic.a = f[S], ic.a | S
    dentro = S & ~A
    # l'ombra che la cornice butta dentro, in alto a sinistra
    om = nd.binary_dilation(A, nd.generate_binary_structure(2, 1), 1) & dentro
    ic.px[om] *= 0.55
    om2 = np.zeros((N, N), bool)
    om2[2:, 2:] = A[:-2, :-2]
    ic.px[om2 & dentro & ~om] *= 0.74
    ic.px[A] = px[A]
    # le borchie del grado
    if g == 1:
        for q in (-90, 0, 90, 180) if cat not in ("difesa",) else (-90, 0, 180, 90):
            x, y = bordo(cat, math.radians(q))
            borchia(ic, x, y, 1.9, "silver")
    if g == 2:
        for q in (0, 90, 180):
            x, y = bordo(cat, math.radians(q))
            borchia(ic, x, y, 2.3, "gold", GEMME[cat])
    if g == 3:
        for q in (-45, 45, 135, 225, 0, 90, 180):
            x, y = bordo(cat, math.radians(q))
            borchia(ic, x, y, 2.5 if q % 90 == 0 else 1.9, "plat", GEMME[cat] if q % 90 == 0 else None)
    # il contorno esterno
    m = ic.a.copy()
    est = nd.binary_dilation(m, nd.generate_binary_structure(2, 1)) & ~m
    ic.px[est], ic.a[est] = np.array([10, 7, 20]), True
    return ic


def cresta(ic, cat, g):
    """In cima alla cornice, sopra la scena: una punta d'oro, o la corona di platino con la gemma."""
    if g < 2:
        return
    x, y = bordo(cat, -math.pi / 2)
    s = Obj(ic, 0, y, 1)
    if g == 2:
        s.p([(-5, 2), (-3.4, -1.6), (0, -3), (3.4, -1.6), (5, 2)], "gold", b=1.6), s.e(0, 0, 1.7, 1.7, GEMME[cat], b=1.4)
    else:
        s.p([(-7, 2.4), (-6.4, -2), (-3, -0.4), (0, -3.6), (3, -0.4), (6.4, -2), (7, 2.4)], "plat", b=1.6), s.e(0, 0.4, 2, 2, GEMME[cat], b=1.6), s.d(-1, -0.6, "#ffffff")
    s.done(shadow=False)


def luccichio(ic, g):
    """Il riflesso che scivola sulla cornice d'oro e di platino."""
    if g < 2:
        return
    for x, y, r in (((7, 9, 1), (40, 38, 1)) if g == 2 else ((6, 8, 2), (41, 12, 1), (39, 39, 2), (9, 40, 1))):
        for i in range(-r, r + 1):
            for u, v in ((x + i, y), (x, y + i)):
                k = 1 - abs(i) / (r + 0.8)
                ic.px[v, u] = ic.px[v, u] * (1 - k) + 255 * k


def icona(cat, g, testo):
    ic = medaglione(cat, g)
    if testo.startswith("^"):
        prima, S, d = ic.px.copy(), FORMA[cat], cornice(cat, g)[3]
        scena(ic, testo[1:])
        fuori = ~(S & (d > (3.2, 3.8, 4.4, 4.4)[g]))
        ic.px[fuori], ic.a[fuori] = prima[fuori], (S | (prima.sum(2) > 0))[fuori]
    else:
        scena(ic, testo)
    cresta(ic, cat, g)
    luccichio(ic, g)
    a = np.where(ic.a, 255, 0).astype("uint8")
    return Image.fromarray(np.dstack([np.clip(ic.px, 0, 255).astype("uint8"), a]), "RGBA")


# ------------------------------------------------------------------ fogli
def serie():
    """Chiave, categoria e nomi, presi dal gioco."""
    js = 'import { TRACKS } from "./shared/achievements.ts"; import { FEATS } from "./shared/depth.ts"; console.log(JSON.stringify({ t: TRACKS.map((t) => [t.key, t.cat, t.names]), f: FEATS.map((f) => [f.id, f.name]) }))'
    q = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True, cwd=RADICE, check=True)
    return json.loads(q.stdout.strip().splitlines()[-1])


def tavolozza(im):
    """255 colori più il trasparente, senza retino."""
    a = np.array(im.getchannel("A")) > 0
    q = im.convert("RGB").quantize(255, Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE)
    ix = np.array(q) + 1
    ix[~a] = 0
    out = Image.fromarray(ix.astype("uint8"), "P")
    pal = [0, 0, 0] + list(q.getpalette()[:255 * 3])
    out.putpalette(pal + [0] * (768 - len(pal)))
    return out


def tutto():
    P, F, S = leggi(plan.PLAN), leggi(plan.FEATS), serie()
    fare = [(cat, g, P[k][g]) for k, cat, _ in S["t"] for g in range(4)] + [("imprese", 2, F[k][0]) for k, _ in S["f"]]
    with ProcessPoolExecutor(max(1, min(6, (os.cpu_count() or 2) - 1))) as ex:
        fatte = list(ex.map(icona, *zip(*fare), chunksize=20))
    per = {}
    for i, (k, cat, nomi) in enumerate(S["t"]):
        per.setdefault(cat, []).append((k, fatte[i * 4:i * 4 + 4], nomi))
    n = len(S["t"]) * 4
    return per, [(k, [fatte[n + i]], [nome]) for i, (k, nome) in enumerate(S["f"])]


def main():
    per, imp = tutto()
    dove = os.path.join(RADICE, "client/public/art/ach")
    os.makedirs(dove, exist_ok=True)
    righe = []
    visti = {}
    for cat, xs in per.items():
        im = Image.new("RGBA", (N * 4, N * len(xs)))
        for j, (k, q, _) in enumerate(xs):
            for g in range(4):
                im.paste(q[g], (g * N, j * N))
                h = q[g].tobytes()
                assert h not in visti, (k, g, visti.get(h))
                visti[h] = (k, g)
            righe.append(f'  "{k}": ["{cat}", {j}],')
        tavolozza(im).save(os.path.join(dove, cat + ".png"), optimize=True, transparency=0)
    im = Image.new("RGBA", (N * 4, N * -(-len(imp) // 4)))
    fe = []
    for i, (k, q, _) in enumerate(imp):
        im.paste(q[0], (i % 4 * N, i // 4 * N))
        fe.append(f"  {k}: {i},")
    tavolozza(im).save(os.path.join(dove, "imprese.png"), optimize=True, transparency=0)
    alte = ", ".join(f"{c}: {len(x)}" for c, x in per.items())
    with open(os.path.join(RADICE, "client/src/ach-data.ts"), "w") as f:
        f.write("// Generato da scripts/badges/build.py: non modificare a mano.\n// Dove sta l'icona di ogni traguardo: foglio e riga (una colonna per grado); per le imprese, la casella.\n")
        f.write(f"export const ACH_ROWS: Record<string, number> = {{ {alte}, imprese: {-(-len(imp) // 4)} }};\n")
        f.write("export const ACH_AT: Record<string, [string, number]> = {\n" + "\n".join(righe) + "\n};\n")
        f.write("export const FEAT_AT: Record<string, number> = {\n" + "\n".join(fe) + "\n};\n")
    print(len(visti), "icone di traguardi,", len(imp), "imprese")


def poster(fuori, col=44):
    per, imp = tutto()
    ims = [i for xs in per.values() for _, q, _ in xs for i in q] + [q[0] for _, q, _ in imp]
    P = 50
    im = Image.new("RGB", (col * P + 6, -(-len(ims) // col) * P + 6), (14, 12, 26))
    for i, q in enumerate(ims):
        im.paste(q, (i % col * P + 4, i // col * P + 4), q)
    im.save(fuori)


if __name__ == "__main__":
    if "--poster" in sys.argv:
        poster(sys.argv[sys.argv.index("--poster") + 1])
    else:
        main()
