// Una sede vista dall'alto, di notte o di giorno: 480 per 270 punti, 256 colori. I muri a sud sono tagliati bassi, così si
// vede sempre chi c'è dentro. La parte ferma si dipinge quando cambia qualcosa; coni, torce, persone e rumori a ogni immagine.
import type { DeptId } from "../../shared/places.ts";
import { GH, GW, OBJ, at, xOf, yOf, type Level, type ObjKind } from "../../shared/site-plan.ts";
import { CAM_R, CAM_W, type Mark, type RunView, type SeenFoe } from "../../shared/site.ts";
import { hound, mini, seedOf, type MiniPose, type Uniform } from "./site-figure.ts";
import { GLOW, LIVE, PROPS } from "./site-props.ts";
import { Pix, bayer, grain, hash, hex, mix, smooth, snap, tone, type C } from "./pix.ts";

export const SITE_W = 480;
export const SITE_H = 270;
export const OY = 30;
const TW = 20;
const TH = 16;
const FACE = 20;
const CAP = "#2c3246";
const CAP_HI = "#58628a";
const zOf = (y: number) => Math.max(0, Math.min(255, Math.round(y) - 14));
export const footX = (x: number) => x * TW + TW / 2;
export const footY = (y: number) => OY + y * TH + 12;
/** Dal punto dello schermo al quadretto. */
export const cellAt = (px: number, py: number) => { const x = Math.floor(px / TW); const y = Math.floor((py - OY) / TH); return x < 0 || y < 0 || x >= GW || y >= GH ? null : at(x, y); };

type RoomV = RunView["rooms"][number];
const wallish = (ch: string | undefined) => ch === "#" || ch === "+" || ch === "," || ch === "E" || ch === "S";
const roomy = (ch: string | undefined) => ch !== undefined && ch >= "a" && ch <= "z";

// ------------------------------------------------------------------ i pavimenti
function floor(s: Pix, X: number, Y: number, w: number, h: number, kind: string, tint: string) {
  for (let y = Y; y < Y + h; y += 1)
    for (let x = X; x < X + w; x += 1) {
      const z = grain(x, y, 1);
      let c: C = tint;
      if (kind === "moquette") {
        const u = ((x >> 1) + (y >> 1)) % 6 === 0 && ((x >> 1) - (y >> 1) + 60) % 6 === 0;
        c = tone(tint, (z - 0.5) * 0.12 + (u ? 0.18 : 0) - (smooth(x, y, 26, 4) > 0.66 ? 0.06 : 0));
      } else if (kind === "piastrelle") {
        const u = x % 10;
        const v = y % 8;
        const k = (Math.floor(x / 10) + Math.floor(y / 8)) % 2;
        c = u === 0 || v === 0 ? tone(tint, -0.24) : tone(tint, (k ? 0.12 : -0.04) + (u === 1 || v === 1 ? 0.12 : 0) + (grain(Math.floor(x / 10), Math.floor(y / 8), 7) > 0.93 ? -0.12 : 0));
      } else if (kind === "parquet") {
        const r = Math.floor(y / 4);
        const off = (r * 13) % 24;
        const p = Math.floor((x + off) / 24);
        const seam = (x + off) % 24 === 0 || y % 4 === 0;
        c = tone(tint, seam ? -0.3 : (grain(p, r, 3) - 0.5) * 0.28 + (smooth(x, y * 6, 10, r) > 0.66 ? -0.08 : 0.04));
      } else if (kind === "cemento") {
        const n = smooth(x, y, 18, 2) * 0.6 + smooth(x, y, 6, 5) * 0.4;
        c = tone(tint, (n - 0.5) * 0.36 + (z > 0.97 ? -0.14 : 0));
        if ((x % 60 === 0 || y % 48 === 0) && z > 0.12) c = tone(tint, -0.28);
      } else if (kind === "linoleum") {
        const k = (Math.floor(x / 20) + Math.floor(y / 16)) % 2;
        c = tone(tint, (k ? 0.07 : -0.05) + (z > 0.9 ? 0.07 : z < 0.08 ? -0.07 : 0) + (x % 20 === 0 || y % 16 === 0 ? -0.1 : 0));
      } else if (kind === "griglia") {
        const u = x % 10;
        const v = y % 8;
        c = u === 0 || v === 0 ? tone(tint, -0.36) : u === 1 || v === 1 ? tone(tint, 0.2) : (u + v) % 3 === 0 && u > 2 && u < 9 && v > 2 && v < 7 ? tone(tint, -0.2) : tone(tint, 0.04);
      } else if (kind === "marmo") {
        const u = (x + y * 1.25) % 20;
        const v = (x - y * 1.25 + 800) % 20;
        const k = (Math.floor((x + y * 1.25) / 20) + Math.floor((x - y * 1.25 + 800) / 20)) % 2;
        const vein = Math.abs(smooth(x, y, 14, 8) - 0.5) < 0.022;
        c = tone(tint, (u < 1 || v < 1 ? -0.14 : k ? 0.16 : -0.02) + (vein ? 0.16 : 0));
      } else if (kind === "erba") {
        const n = smooth(x, y, 9, 6);
        c = tone(tint, (n - 0.5) * 0.44 + (z > 0.86 ? 0.16 : z < 0.12 ? -0.16 : 0));
        if (grain(x >> 1, y >> 1, 12) > 0.985) c = pickFlower(x);
      }
      s.dot(x, y, c);
    }
}
const pickFlower = (x: number) => ["#e8e0f0", "#f0c850", "#d880b0"][(x >> 1) % 3]!;

// ------------------------------------------------------------------ la parte ferma
type Still = { s: Pix; key: string; block: Uint8Array; own: Int8Array };
let still: Still | null = null;
const keyOf = (v: RunView) => `${v.org}|${v.map}|${v.rooms.map((r) => r.id + (r.lit ? 1 : 0)).join("")}|${v.objs.map((o) => `${o.i}${o.used ? "x" : ""}`).join()}|${v.day}|${v.doors.map((d) => (d.free ? 1 : 0)).join("")}|${v.outs.length}`;
const seedO = (v: { dept: string }, o: { i: number; k: string }) => hash(`${v.dept}${o.k}${o.i}`);

function paint(v: RunView): Still {
  const s = still?.s ?? new Pix(SITE_W, SITE_H);
  s.live = false;
  s.self = 0;
  s.depth = 0;
  const m = v.map;
  const rooms = new Map(v.rooms.map((r, i) => [r.id, { ...r, i }]));
  const own = new Int8Array(SITE_W * SITE_H).fill(-2); // di chi è ogni punto: −2 ignoto o taglio dei muri, −1 fuori
  const region = (x: number, y: number, w: number, h: number, i: number) => { for (let j = Math.max(0, y); j < Math.min(SITE_H, y + h); j += 1) own.fill(i, j * SITE_W + Math.max(0, x), j * SITE_W + Math.min(SITE_W, x + w)); };
  // la carta da progetto, dove non si sa che cosa c'è
  for (let y = 0; y < SITE_H; y += 1) for (let x = 0; x < SITE_W; x += 1) s.dot(x, y, (x % 20 === 0 && (y - OY + 160) % 4 < 2) || ((y - OY + 160) % 16 === 0 && x % 4 < 2) ? "#1c2a48" : (x + y) % 9 === 0 ? "#121a2e" : "#0d1322");
  // fuori: il vialetto e la siepe
  const under = v.dept === "macchine"; // le sale calcolo stanno sotto terra: niente siepe, niente finestre
  const outC = under ? "#3a3036" : v.day ? "#5a6a58" : "#28324a";
  const outside = (x: number, y: number, w: number, h: number) => { for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) s.dot(i, j, tone(outC, (smooth(i, j, 9, 3) - 0.5) * 0.4 + (grain(i, j, 2) > 0.9 ? 0.12 : 0))); region(x, y, w, h, -1); };
  outside(0, 0, SITE_W, OY - 2), outside(0, 0, 7, SITE_H), outside(SITE_W - 7, 0, 7, SITE_H);
  if (under) {
    // terra e sassi, e i tubi che portano giù aria e corrente
    for (let i = 0; i < 90; i += 1) { const x = Math.floor(grain(i, 1, 5) * SITE_W); const y = 1 + Math.floor(grain(i, 2, 5) * 22); const w = 3 + Math.floor(grain(i, 3, 5) * 6); const g = tone("#5a4c50", (grain(i, 4, 5) - 0.5) * 0.5); s.p(x, y, w, 3, g), s.p(x + 1, y - 1, w - 2, 1, tone(g, 0.22)), s.p(x + 1, y + 3, w - 2, 1, tone(g, -0.35)); }
    for (const [y, c] of [[8, "#6a7484"], [13, "#8a5a34"]] as const) { s.p(0, y, SITE_W, 3, c), s.p(0, y, SITE_W, 1, tone(c, 0.3)), s.p(0, y + 2, SITE_W, 1, tone(c, -0.35)); for (let x = 24 + y * 5; x < SITE_W; x += 96) s.p(x, y - 1, 4, 5, tone(c, 0.12)), s.p(x + 3, y - 1, 1, 5, tone(c, -0.3)); }
    for (const x of [130, 370]) s.p(x, 0, 6, 26, "#6a7484"), s.p(x, 0, 1, 26, "#98a4b4"), s.p(x + 5, 0, 1, 26, "#3c4454"), s.p(x - 1, 18, 8, 3, "#7a8494"), s.g(x + 2, 5, 2, 2, "#ff5a4a", 220);
  } else {
    for (let i = 0; i < 260; i += 1) { const x = grain(i, 1, 5) * SITE_W; const y = 3 + grain(i, 2, 5) * 11; const g = tone(v.day ? "#3c7a4a" : "#1c3c40", (grain(i, 3, 5) - 0.45) * 0.6); s.p(x, y, 4, 3, g), s.p(x + 1, y - 1, 2, 1, tone(g, 0.2)); }
    s.p(0, 17, SITE_W, 1, tone(outC, -0.4));
    for (let x = 30; x < SITE_W; x += 110) s.p(x, 4, 2, 15, "#4a5064"), s.p(x - 3, 3, 8, 2, "#6a7288"), s.g(x - 2, 5, 6, 1, v.day ? "#c8ccd8" : "#ffe8a8", 255);
  }

  const R = (ch: string | undefined): (RoomV & { i: number }) | null => (ch && roomy(ch) ? rooms.get(ch) ?? null : null);
  const ch = (x: number, y: number) => (x < 0 || y < 0 || x >= GW || y >= GH ? "~" : m[at(x, y)]!);
  const lay = (X: number, Y: number, w: number, h: number, r: (RoomV & { i: number }) | null) => { if (r) floor(s, X, Y, w, h, r.floor, r.tint), region(X, Y, w, h, r.i); };
  // --- i pavimenti, che sotto i muri sottili continuano
  for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) {
    const X = x * TW;
    const Y = OY + y * TH;
    const c = ch(x, y);
    if (roomy(c)) { lay(X, Y, TW, TH, R(c)); continue; }
    if (!wallish(c)) continue;
    const w = R(ch(x - 1, y));
    const e = R(ch(x + 1, y));
    const n = R(ch(x, y - 1));
    const z = R(ch(x, y + 1));
    if (n) lay(X, Y, TW, TH, n);
    if (z && c === "+") lay(X, Y + 8, TW, TH - 8, z);
    if (w) lay(X, Y, c === "+" || c === "," ? 10 : 6, TH, w);
    if (e) lay(X + (c === "+" || c === "," ? 10 : 14), Y, c === "+" || c === "," ? 10 : 6, TH, e);
  }
  // --- le ombre ai piedi dei muri
  for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) {
    if (!roomy(ch(x, y))) continue;
    const X = x * TW;
    const Y = OY + y * TH;
    if (wallish(ch(x, y - 1))) for (let j = 0; j < 6; j += 1) s.veil(X, Y + j, TW, 1, "#0a0a16", 0.42 - j * 0.07);
    if (wallish(ch(x - 1, y))) for (let i = 0; i < 5; i += 1) s.veil(X - 6 + i, Y, 1, TH, "#0a0a16", 0.34 - i * 0.06);
  }
  // --- riga per riga: muri, porte, arredi
  const objs = [...v.objs].sort((p, q) => p.y - q.y || (OBJ[p.k].f?.includes("F") ? -1 : 1) - (OBJ[q.k].f?.includes("F") ? -1 : 1));
  const face = (X: number, w: number, Y: number, r: (RoomV & { i: number }) | null, seed: number, out: boolean) => {
    if (!r && !out) { s.p(X, Y - 4, w, FACE, "#1c2132"), region(X, Y - 4, w, FACE, -2); return; }
    if (out) { s.bricks(X, Y - 4, w, FACE, v.day ? "#8a6a5c" : "#6a5660", { bw: 7, bh: 3, seed: 4 }), region(X, Y - 4, w, FACE, -1); return; }
    const base = r!.floor === "erba" ? "#8a7a6c" : mix(r!.tint, "#cfc8b8", 0.62);
    if (r!.floor === "erba") s.bricks(X, Y - 4, w, FACE, base, { bw: 7, bh: 3, seed: 2 });
    else if (r!.floor === "parquet") { s.plaster(X, Y - 4, w, 10, base, 0.05, seed), s.p(X, Y + 5, w, 1, tone(r!.tint, 0.3)), s.wood(X, Y + 6, w, 10, tone(r!.tint, 0.08), { step: 5, vert: true, seed: 3 }); }
    else if (r!.floor === "piastrelle") s.tiles(X, Y - 4, w, FACE, tone(base, 0.1), { s: 4, t: 4, gap: tone(base, -0.18), seed: 3 }), s.p(X, Y + 4, w, 1, r!.tint);
    else if (r!.floor === "griglia" || r!.floor === "cemento") { s.p(X, Y - 4, w, FACE, base); for (let i = 0; i < w; i += 1) if ((X + i) % 20 === 0) s.p(X + i, Y - 4, 1, FACE, tone(base, -0.2)); s.p(X, Y + 7, w, 2, r!.floor === "griglia" ? "#c8a040" : tone(r!.tint, 0.1)); }
    else s.plaster(X, Y - 4, w, FACE, base, 0.05, seed), s.p(X, Y + 8, w, 1, tone(base, -0.12));
    s.p(X, Y + 13, w, 3, tone(r!.tint, -0.34)), s.p(X, Y + 13, w, 1, tone(r!.tint, -0.1));
    for (let j = 0; j < 4; j += 1) s.veil(X, Y - 4 + j, w, 1, "#0c0c18", 0.3 - j * 0.07);
    region(X, Y - 4, w, FACE, r!.i);
  };
  // le finestre del muro in fondo: dove sotto c'è una stanza e niente appoggiato
  const pane = (x: number) => !under && x % 3 !== 0 && ch(x, 0) === "#" && Boolean(R(ch(x, 1))) && !["caveau", "rete", "cortile"].includes(R(ch(x, 1))!.type) && !objs.some((o) => o.y <= 1 && x >= o.x && x < o.x + o.w && ((OBJ[o.k].f ?? "").includes("W") || !(OBJ[o.k].f ?? "").includes("F")));
  const cap = (X: number, Y: number, w: number, h: number) => { s.p(X, Y, w, h, CAP), region(X, Y, w, h, -2); };
  for (let y = 0; y < GH; y += 1) {
    const Y = OY + y * TH;
    for (let x = 0; x < GW; x += 1) {
      const c = ch(x, y);
      if (!wallish(c)) continue;
      const X = x * TW;
      const N = wallish(ch(x, y - 1));
      const S = wallish(ch(x, y + 1));
      const W = wallish(ch(x - 1, y));
      const E = wallish(ch(x + 1, y));
      const flat = W || E; // fa parte di un muro orizzontale
      const seed = hash(`${x},${y}`) % 97;
      const zb = zOf(Y + TH);
      s.depth = zb;
      const below = (dx: number) => R(ch(x + dx, y + 1));
      const outS = y === GH - 1;
      if ((c === "+" || c === "S" || c === "E") && !N && !S && flat) {
        // una porta di fronte
        face(X, TW, Y, below(0), seed, outS), cap(X, Y - 8, TW, 4), s.p(X, Y - 8, TW, 1, CAP_HI);
        s.depth = zOf(Y + 3);
        const d = v.doors.find((q) => q.c === at(x, y));
        const col = c === "E" ? "#3c6a7c" : c === "S" ? "#8a4438" : d?.lock === "codice" ? "#7a8494" : d?.lock === "badge" ? "#5a7490" : "#9a6a3c";
        s.p(X + 2, Y - 2, 16, 18, tone(col, -0.5)), s.p(X + 3, Y - 1, 14, 17, col), s.p(X + 3, Y - 1, 14, 1, tone(col, 0.25)), s.p(X + 3, Y, 1, 16, tone(col, 0.12)), s.p(X + 16, Y, 1, 16, tone(col, -0.25));
        if (c === "E") s.g(X + 5, Y + 1, 10, 9, v.day ? "#bfe0f0" : "#2a4c6c", 160), s.g(X + 6, Y + 2, 2, 5, "#e8f8ff", 160), s.p(X + 5, Y + 12, 10, 1, "#d8c080");
        else s.p(X + 5, Y + 1, 10, 5, tone(col, -0.12)), s.p(X + 5, Y + 8, 10, 6, tone(col, -0.12)), s.p(X + 5, Y + 1, 10, 1, tone(col, -0.3)), s.p(X + 5, Y + 8, 10, 1, tone(col, -0.3)), s.p(X + 14, Y + 6, 2, 2, "#f0d070");
        if (c === "S") s.g(X + 5, Y - 3, 10, 2, "#58e08a", 200);
        continue;
      }
      if ((c === "+" || c === "S" || c === "E") && (N || S)) {
        // una porta vista di taglio: la soglia, lo stipite e l'anta dentro lo spessore del muro
        const d = v.doors.find((q) => q.c === at(x, y));
        const col = c === "S" ? "#a85040" : c === "E" ? "#4c8a9c" : d?.lock === "codice" ? "#8a94a4" : d?.lock === "badge" ? "#6a8aa8" : "#b07c48";
        const rr = (R(ch(x - 1, y)) ?? R(ch(x + 1, y)))?.i ?? -1;
        cap(X + 6, Y - 20, 8, 14), s.p(X + 6, Y - 20, 1, 14, CAP_HI), s.p(X + 13, Y - 20, 1, 14, "#1a1e2e");
        s.p(X + 5, Y - 6, 10, TH + 4, tone(col, -0.55)), s.p(X + 6, Y - 5, 8, TH + 2, col), s.p(X + 6, Y - 5, 8, 1, tone(col, 0.35)), s.p(X + 6, Y - 5, 1, TH + 2, tone(col, 0.22)), s.p(X + 13, Y - 5, 1, TH + 2, tone(col, -0.3));
        s.p(X + 8, Y - 3, 4, 6, tone(col, -0.16)), s.p(X + 8, Y + 5, 4, 6, tone(col, -0.16)), s.p(X + 8, Y - 3, 4, 1, tone(col, -0.34)), s.p(X + 8, Y + 5, 4, 1, tone(col, -0.34)), s.p(X + 11, Y + 3, 2, 2, "#f0d070");
        region(X + 5, Y - 6, 10, TH + 4, rr);
        continue;
      }
      if (c === ",") {
        const col = "#7a9ab0";
        if (flat) {
          // vetro: zoccolo basso, e sopra si vede attraverso
          const r = below(0);
          s.p(X, Y + 9, TW, 7, r ? mix(r.tint, "#8a94a4", 0.5) : "#3a4256"), s.p(X, Y + 9, TW, 1, "#a8b8c8"), region(X, Y + 9, TW, 7, r?.i ?? -2);
          s.depth = 0;
          s.veil(X, Y - 6, TW, 15, "#a8d8f0", 0.2);
          for (let i = 0; i < 9; i += 1) s.veil(X + 4 + i, Y + 6 - i, 2, 1, "#ffffff", 0.3), s.veil(X + 9 + i, Y + 7 - i, 1, 1, "#ffffff", 0.22);
          s.depth = zb;
          s.p(X, Y - 7, TW, 2, "#8ca4b8"), s.p(X, Y - 7, TW, 1, "#d0e4f0"), s.p(X + (x % 2 ? 0 : 19), Y - 6, 1, 15, "#6a8298");
        } else s.p(X + 8, Y - 14, 4, TH, col), s.p(X + 8, Y - 14, 1, TH, "#e0f0fa"), s.p(X + 11, Y - 14, 1, TH, "#4a6478"), s.p(X + 9, Y - 14, 2, TH, "#a8d0e4");
        continue;
      }
      // il muro: tre colonne, a sinistra, in mezzo, a destra
      if (W) S && wallish(ch(x - 1, y + 1)) ? cap(X, Y - 20, 6, 20) : (face(X, 6, Y, S ? below(-1) : below(0), seed, outS), cap(X, Y - 8, 6, 4), s.p(X, Y - 8, 6, 1, CAP_HI));
      if (E) S && wallish(ch(x + 1, y + 1)) ? cap(X + 14, Y - 20, 6, 20) : (face(X + 14, 6, Y, S ? below(1) : below(0), seed, outS), cap(X + 14, Y - 8, 6, 4), s.p(X + 14, Y - 8, 6, 1, CAP_HI));
      const over = ch(x, y - 1);
      const top = over === "+" || over === "E" || over === "S" ? Y - 2 : N ? Y - 20 : Y - 8;
      if (!S) face(X + 6, 8, Y, below(0) ?? below(-1) ?? below(1), seed, outS);
      cap(X + 6, top, 8, (S ? Y + 12 : Y - 4) - top);
      if (!W) s.p(X + 6, top, 1, (S ? Y + 12 : Y - 4) - top, CAP_HI);
      if (!E) s.p(X + 13, top, 1, (S ? Y + 12 : Y - 4) - top, "#1a1e2e");
      if (!N || top === Y - 2) s.p(X + 6, top, 8, 1, CAP_HI);
      if (outS && !under && W && E && x > 1 && x < GW - 2 && x % 3 === 1) s.p(X + 3, Y + 1, 14, 9, "#141826"), s.g(X + 4, Y + 2, 12, 7, v.day ? "#a8d0e4" : x % 2 ? "#ffd890" : "#1c2a44", v.day || x % 2 ? 200 : 120), s.p(X + 9, Y + 2, 1, 7, "#141826"), s.p(X + 2, Y + 10, 16, 1, "#a89888");
    }
    if (y === 0) for (let x = 2; x < GW - 2; x += 1) if (pane(x)) {
      const X = x * TW;
      s.depth = zOf(Y + TH);
      s.p(X + 2, Y - 3, 16, 13, "#e0d8c4"), s.p(X + 3, Y - 2, 14, 11, "#3a4054"), s.p(X + 2, Y + 10, 16, 1, "#8a8478");
      for (let j = 0; j < 10; j += 1) s.g(X + 4, Y - 2 + j, 12, 1, v.day ? mix("#8ac4f0", "#e0f0fa", j / 10) : mix("#141c44", "#3a4a8c", j / 10), v.day ? 230 : 190);
      if (!v.day) s.g(X + 6 + (x * 5) % 7, Y - 1 + (x % 3), 1, 1, "#ffffff"), s.g(X + 5 + (x * 3) % 9, Y + 3, 1, 1, "#a8b8f0");
      s.p(X + 9, Y - 2, 2, 11, "#e0d8c4"), s.p(X + 4, Y + 3, 12, 1, "#c8c0ac");
    }
    for (const o of objs.filter((q) => q.y === y)) {
      const f = OBJ[o.k].f ?? "";
      const wall = f.includes("W");
      const b = wall ? Y + 9 : Y + TH - 1;
      s.depth = f.includes("F") ? 0 : zOf(b);
      const r = R(ch(o.x, o.y));
      if (!f.includes("F")) for (let i = 0; i < o.w * TW - 2; i += 1) s.veil(o.x * TW + 1 + i, b - 1, 1, 3, "#08080f", 0.34);
      PROPS[o.k](s, o.x * TW, f === "WF" ? Y : b, o.w * TW, { seed: seedO(v, o), used: o.used, tint: r?.tint ?? "#666666" });
    }
  }
  s.depth = 0;
  // --- la luce, stanza per stanza: non passa dai muri
  const lamps = v.rooms.map((r) => {
    const cs = [...m].map((q, c) => (q === r.id ? c : -1)).filter((c) => c >= 0);
    const x0 = Math.min(...cs.map(xOf));
    const x1 = Math.max(...cs.map(xOf));
    const y0 = Math.min(...cs.map(yOf));
    const y1 = Math.max(...cs.map(yOf));
    const nx = Math.max(1, Math.round((x1 - x0 + 1) / 5));
    const ny = Math.max(1, Math.round((y1 - y0 + 1) / 4));
    const out: [number, number][] = [];
    for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) { const lx = x0 + ((i + 0.5) * (x1 - x0 + 1)) / nx; const ly = y0 + ((j + 0.5) * (y1 - y0 + 1)) / ny; if (m[at(Math.floor(lx), Math.floor(ly))] === r.id) out.push([lx * TW, OY + ly * TH]); }
    return out;
  });
  const warm = v.rooms.map((r) => { const n = hex(["direzione", "atrio", "sala", "cucinino"].includes(r.type) ? "#ffe2b4" : ["rete", "caveau", "bagni", "spogliatoio"].includes(r.type) ? "#d4ecff" : "#fff4e0"); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] as const; });
  for (let i = 0; i < own.length; i += 1) {
    const k = own[i]!;
    const x = i % SITE_W;
    const y = (i / SITE_W) | 0;
    let r = 0.62;
    let g = 0.66;
    let b = 0.82;
    if (k === -1) { if (v.day) r = g = b = 0.95; else { const d = Math.min(...[30, 140, 250, 360, 470].map((q) => Math.hypot(x - q, (y - 8) * 1.4))); const f = Math.max(0, 1 - d / 46); r = 0.34 + f * 0.7, g = 0.4 + f * 0.6, b = 0.62 + f * 0.3; } }
    else if (k >= 0) {
      const q = v.rooms[k]!;
      if (q.type === "cortile") v.day ? (r = g = b = 1) : (r = 0.4, g = 0.5, b = 0.78);
      else if (q.lit) {
        let l = v.day ? 0.78 : 0.56;
        for (const [lx, ly] of lamps[k]!) { const d = Math.hypot(x - lx, (y - ly) * 1.2) / 92; if (d < 1) l += (1 - d) * (1 - d) * 0.62; }
        const w = warm[k]!;
        r = l * w[0], g = l * w[1], b = l * w[2];
      } else r = 0.29, g = 0.35, b = 0.58;
    }
    s.lr[i] = r, s.lg[i] = g, s.lb[i] = b;
  }
  // la luna, o il sole, a terra sotto le finestre
  for (let x = 2; x < GW - 2; x += 1) if (pane(x)) for (let j = 0; j < 40; j += 1) for (let i = 0; i < 15; i += 1) {
    const q = (OY + TH + j) * SITE_W + x * TW + 3 + i + Math.round(j * 0.45);
    if (own[q] !== own[(OY + TH + 2) * SITE_W + x * TW + 10] || i === 7 || j === 19) continue;
    const k = 1 - j / 44;
    v.day ? (s.lr[q]! += 0.3 * k, s.lg[q]! += 0.26 * k, s.lb[q]! += 0.12 * k) : (s.lr[q]! += 0.14 * k, s.lg[q]! += 0.22 * k, s.lb[q]! += 0.38 * k);
  }
  for (const o of v.objs) {
    const g = GLOW[o.k];
    const r = R(m[at(o.x, o.y)]);
    if (g && r && !(o.used && o.k === "teca")) s.lamp((o.x + o.w / 2) * TW, OY + o.y * TH + 2, g[1], g[0], g[2] * (r.lit ? 0.3 : 1), 0.8);
  }
  s.develop(7);
  const block = new Uint8Array(GW * GH);
  for (let c = 0; c < block.length; c += 1) block[c] = roomy(m[c]) || m[c] === "," ? 0 : 1;
  for (const o of v.objs) if (OBJ[o.k].f?.includes("T")) for (let i = 0; i < o.w; i += 1) block[at(o.x + i, o.y)] = 1;
  return { s, key: keyOf(v), block, own };
}

// ------------------------------------------------------------------ coni e torce
const RAYS = 56;
function rays(block: Uint8Array, open: Set<number>, x: number, y: number, a: number, half: number, R: number): Float32Array {
  const out = new Float32Array(RAYS);
  const from = at(Math.round(x), Math.round(y));
  for (let i = 0; i < RAYS; i += 1) {
    const q = a - half + (i / (RAYS - 1)) * half * 2;
    const cx = Math.cos(q) * 0.14;
    const cy = Math.sin(q) * 0.14;
    let d = 0;
    let px = x;
    let py = y;
    let gy = Math.round(y);
    while (d < R) {
      px += cx, py += cy, d += 0.14;
      const gx = Math.round(px);
      const was = gy;
      gy = Math.round(py);
      if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) break;
      const c = gy * GW + gx;
      // contro un muro a nord la luce sale su tutta la faccia; verso sud si ferma prima, dove il muro la copre
      if (block[c] && c !== from && !open.has(c)) { d += gy < was ? Math.min(2.4, 1.2 / Math.max(0.2, -Math.sin(q))) : gy > was ? -0.45 : 0.3; break; }
    }
    out[i] = d;
  }
  return out;
}
/** La forma di un cono: quali pixel tocca, quanto mostra (sh) e quanto tinge (ti). Chi sta fermo non la fa rifare a ogni fotogramma. */
type Shape = { at: Int32Array; sh: Float32Array; ti: Float32Array; n: number; used: number };
let shapes = new Map<string, Shape>();
let shapesOf: Still | null = null;
let beat = 0;
const tmpAt = new Int32Array(SITE_W * SITE_H);
const tmpSh = new Float32Array(SITE_W * SITE_H);
const tmpTi = new Float32Array(SITE_W * SITE_H);
function shapeOf(st: Still, open: Set<number>, x: number, y: number, a: number, half: number, R: number, show: number, tint: number, edge: number): Shape {
  if (shapesOf !== st) (shapes = new Map()), (shapesOf = st);
  // contano solo le porte tenute aperte da chi ci sta passando
  let doors = "";
  for (const c of open) if (st.block[c]) doors += `${c},`;
  const key = `${x.toFixed(2)} ${y.toFixed(2)} ${a.toFixed(2)} ${half} ${R} ${show} ${tint} ${edge} ${doors}`;
  const old = shapes.get(key);
  if (old) return (old.used = beat), old;
  const { block, own } = st;
  const ray = rays(block, open, x, y, a, half, R);
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const ch = half >= Math.PI - 0.01 ? -2 : Math.cos(half);
  const ox = footX(x);
  const oy = OY + y * TH + 9;
  const X0 = Math.max(0, Math.floor(ox - R * TW));
  const X1 = Math.min(SITE_W - 1, Math.ceil(ox + R * TW));
  const Y0 = Math.max(0, Math.floor(oy - R * TH));
  const Y1 = Math.min(SITE_H - 1, Math.ceil(oy + R * TH));
  const per = (RAYS - 1) / (half * 2);
  let n = 0;
  for (let py = Y0; py <= Y1; py += 1) {
    const dy = (py - oy) / TH;
    const row = py * SITE_W;
    for (let px = X0; px <= X1; px += 1) {
      if (own[row + px]! < 0) continue;
      const dx = (px - ox) / TW;
      const d2 = dx * dx + dy * dy;
      if (d2 > R * R) continue;
      const d = Math.sqrt(d2);
      if (d >= 0.05 && dx * ca + dy * sa < ch * d) continue;
      let q = Math.atan2(dy, dx) - a;
      if (q > Math.PI) q -= 6.28318;
      else if (q < -Math.PI) q += 6.28318;
      if (d > ray[Math.max(0, Math.min(RAYS - 1, Math.round((q + half) * per)))]!) continue;
      const f = 1 - d / R;
      const z = bayer(px, py);
      tmpAt[n] = row + px;
      tmpSh[n] = show * Math.min(1, f * 1.7) * (1 + z * 0.3);
      tmpTi[n] = tint * (0.45 + f * 0.75) * (1 + z * 0.7) + (edge && (half - Math.abs(q)) * d < 0.09 ? edge : 0);
      n += 1;
    }
  }
  const made: Shape = { at: tmpAt.slice(0, n), sh: tmpSh.slice(0, n), ti: tmpTi.slice(0, n), n, used: beat };
  if (shapes.size > 40) for (const [k, v] of shapes) if (v.used < beat - 1) shapes.delete(k);
  shapes.set(key, made);
  return made;
}
/** Riempie un cono: mostra la materia dove è buio (show) e la tinge (tint). */
function cone(s: Pix, st: Still, open: Set<number>, x: number, y: number, a: number, half: number, R: number, c: C, show: number, tint: number, edge = 0) {
  const g = shapeOf(st, open, x, y, a, half, R, show, tint, edge);
  const n = typeof c === "number" ? c : hex(c);
  const w = mix(n, "#fff4e4", half > 3 ? 0 : 0.6); // quello che illumina è quasi bianco: il colore dice soltanto l'umore
  const n1 = n >> 16;
  const n2 = (n >> 8) & 255;
  const n3 = n & 255;
  const w1 = (w >> 16) / 255;
  const w2 = ((w >> 8) & 255) / 255;
  const w3 = (w & 255) / 255;
  const { out } = s;
  for (let k = 0; k < g.n; k += 1) {
    const i = g.at[k]!;
    const o = out[i]!;
    const m = s.a[i]!;
    const sh = g.sh[k]!;
    const ti = g.ti[k]!;
    // due luci sullo stesso punto non si sommano: al massimo si vede la materia com'è
    const o1 = o >> 16;
    const o2 = (o >> 8) & 255;
    const o3 = o & 255;
    const m1 = (m >> 16) * w1;
    const m2 = ((m >> 8) & 255) * w2;
    const m3 = (m & 255) * w3;
    const r = Math.max(o1, Math.min(o1 + m1 * sh, m1 * 1.08)) + n1 * ti;
    const v = Math.max(o2, Math.min(o2 + m2 * sh, m2 * 1.08)) + n2 * ti;
    const b = Math.max(o3, Math.min(o3 + m3 * sh, m3 * 1.08)) + n3 * ti;
    out[i] = snap(r > 255 ? 255 : r, v > 255 ? 255 : v, b > 255 ? 255 : b);
  }
}

// ------------------------------------------------------------------ segni e fumetti
const GLYPH: Record<string, string[]> = {
  "?": ["#######", "#..o..#", "#.o.o.#", "#...o.#", "#..o..#", "#.....#", "#..o..#", "#######"],
  "!": ["#######", "#..o..#", "#..o..#", "#..o..#", "#..o..#", "#.....#", "#..o..#", "#######"],
  tel: ["#######", "#.ooo.#", "#o.o.o#", "#..o..#", "#.ooo.#", "#.ooo.#", "#.....#", "#######"],
  zz: [".......", "ooo....", "..o.oo.", ".o...o.", "ooo.oo.", ".......", ".......", "......."],
};
function bubble(s: Pix, x: number, y: number, g: string, c: C, bg: C) {
  const o = s.self;
  s.self = 255;
  s.art(Math.round(x) - 3, Math.round(y) - 8, GLYPH[g]!, { "#": c, o: c, ".": g === "zz" ? (undefined as unknown as C) : bg });
  if (g !== "zz") s.dot(x, y, c);
  s.self = o;
}
const LOCK: Record<string, [rows: string[], key: Record<string, C>]> = {
  chiave: [[".aaa.", "a...a", "bbbbb", "bbcbb", "bbbbb"], { a: "#d8dce8", b: "#e0b040", c: "#3a2c10" }],
  badge: [["aaaaa", "abbba", "acccc", "abbda", "aaaaa"], { a: "#e8ecf4", b: "#8a98b0", c: "#3c6ab8", d: "#ff5a4a" }],
  codice: [["aaaaa", "abcba", "acbca", "abcba", "aaaaa"], { a: "#3a4256", b: "#8af0b0", c: "#5ac080" }],
};
function ring(s: Pix, x: number, y: number, r: number, c: C, k: number) {
  const n = Math.ceil(r * 7);
  for (let i = 0; i < n; i += 1) { const a = (i / n) * 6.2832; const X = Math.round(x + Math.cos(a) * r); const Y = Math.round(y + Math.sin(a) * r * 0.78); if (bayer(X, Y) + 0.5 < k * 1.1) s.beam(X, Y, c, 0.8 * k); }
}
const MARK: Record<Mark["k"], string> = { passi: "#c8d4ff", porta: "#ffd070", visto: "#ff5a4a", rumore: "#ffd070", telecamera: "#58c8ff", chiamata: "#ff8a5a" };

// ------------------------------------------------------------------ una scena
export type Pos = { x: number; y: number; a: number; step: number }; // step: −1 fermo, altrimenti il passo del cammino
export type SceneIn = { t: number; me: Pos; foes: Map<number, Pos>; sel: number | null; aim: boolean; look: number; route: number[]; hush?: boolean };
type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
const COATS: Partial<Record<DeptId, Uniform>> = { corsia: "camice", ricette: "camice", esperimenti: "camice", linea: "tecnico", porto: "tecnico", quadro: "tecnico", pompe: "tecnico", tabulati: "tecnico" };
export const suitOf = (v: { dept: DeptId }, k: SeenFoe["k"], i: number): Uniform => (k === "guardia" || k === "collega" ? "guardia" : k === "agente" ? "agente" : k === "ladro" ? "ombra" : i % 3 ? COATS[v.dept] ?? null : null);
const CONE: Record<string, string> = { giro: "#ffe9a8", sosta: "#ffe9a8", cerca: "#ff9a3c", insegue: "#ff4a3a", lavora: "#a8e8c0", telefona: "#ff8a5a" };

export function drawSite(g: G, v: RunView, q: SceneIn) {
  if (!still || still.key !== keyOf(v)) still = paint(v);
  const { s } = still;
  const { t, me } = q;
  s.begin();
  beat += 1;
  // gli arredi vivi
  for (const o of v.objs) {
    const l = LIVE[o.k];
    if (!l) continue;
    const f = OBJ[o.k].f ?? "";
    const b = f.includes("W") ? OY + o.y * TH + 9 : OY + o.y * TH + TH - 1;
    s.near = f.includes("F") ? 255 : zOf(b);
    l(s, o.x * TW, f === "WF" ? OY + o.y * TH : b, o.w * TW, t, { seed: seedO(v, o), used: o.used, tint: "#000" });
  }
  s.near = 255;
  const open = new Set<number>([at(Math.round(me.x), Math.round(me.y)), ...[...q.foes.values()].map((f) => at(Math.round(f.x), Math.round(f.y)))]);
  // la pioggia, dove si vede il cielo
  if (v.wet) for (let i = 0; i < 70; i += 1) { const x = Math.floor(grain(i, 1, 21) * SITE_W); const y = Math.floor((grain(i, 2, 21) * SITE_H + t / 5) % SITE_H); const c = cellAt(x, y); if (y < OY - 6 || x < 6 || x > SITE_W - 7 || (c !== null && v.map[c] === "o")) for (let k = 0; k < 4; k += 1) s.beam(x, y + k, "#a8c8f0", 0.3); }
  // --- la luce di chi gioca: quella che basta per non inciampare
  const day = v.rooms.find((r) => r.id === v.map[at(Math.round(me.x), Math.round(me.y))])?.lit;
  if (v.mode === "ronda") cone(s, still, open, me.x, me.y, me.a, 0.7, 6, "#fff0c8", day ? 0.12 : 1.05, day ? 0 : 0.05, 0), day || cone(s, still, open, me.x, me.y, 0, Math.PI, 1.8, "#c8d4ff", 0.35, 0);
  else if (!day && !v.hide && !v.end) cone(s, still, open, me.x, me.y, 0, Math.PI, v.tools.torcia ? 3.6 : 2.5, v.tools.torcia ? "#ffb0a0" : "#c4d4ff", 0.62, 0);
  // --- chi guarda
  const foes = v.foes.map((f) => ({ f, p: q.foes.get(f.i) ?? { x: f.x, y: f.y, a: f.a, step: -1 } }));
  if (!v.end) {
    for (const [i, k] of v.cams.entries()) if (!k.off) cone(s, still, open, k.x, k.y - 0.2, k.a, CAM_W, CAM_R, v.marks.some((m) => m.k === "telecamera" && v.t - m.t < 2) ? "#ff5a4a" : "#58b8ff", 0.1, 0.1, 0.16), void i;
    if (v.mode !== "ronda") for (const { f, p } of foes) {
      if (f.vague || f.k === "cane" || !CONE[f.st]) continue;
      const lit = v.rooms.find((r) => r.id === v.map[at(Math.round(p.x), Math.round(p.y))])?.lit;
      if (f.k === "gente") cone(s, still, open, p.x, p.y, p.a, 0.75, lit ? 5 : 2.5, CONE[f.st]!, 0, 0.1, 0.16);
      else cone(s, still, open, p.x, p.y, p.a, 0.9, lit ? 7.5 : 4.8, CONE[f.st]!, lit ? 0.05 : 0.85, lit ? 0.17 : 0.08, lit ? 0.3 : 0.16);
    } else for (const { f, p } of foes) if (f.k === "collega") cone(s, still, open, p.x, p.y, p.a, 0.6, 4.6, "#ffe9a8", 0.8, 0.03);
  }
  // --- i raggi
  for (const b of v.beams) {
    const y = OY + b.y * TH + 8;
    for (const x of [b.x0 * TW - 5, (b.x1 + 1) * TW + 2]) s.p(x, y - 3, 3, 5, "#3a4050"), s.g(x + 1, y - 1, 1, 1, b.on ? "#ff6a5a" : "#5a2a2c");
    if (b.on) for (let x = b.x0 * TW - 2; x < (b.x1 + 1) * TW + 2; x += 1) s.beam(x, y, "#ff3a3a", 0.85), (x + Math.floor(t / 60)) % 3 === 0 && (s.beam(x, y - 1, "#ff3a3a", 0.3), s.beam(x, y + 1, "#ff3a3a", 0.3));
  }
  // --- il percorso e la meta
  if (q.route.length) q.route.forEach((c, i) => { if (i % 1 === 0) s.g(footX(xOf(c)) - 1, OY + yOf(c) * TH + 9, 2, 1, "#ffe08a", 255); });
  if (q.sel !== null) {
    const X = xOf(q.sel) * TW;
    const Y = OY + yOf(q.sel) * TH;
    const o = 1 + (Math.floor(t / 260) % 2);
    const c = q.aim ? "#ff9a5a" : "#ffe08a";
    for (const [i, j, dx, dy] of [[0, 0, 1, 1], [TW - 1, 0, -1, 1], [0, TH - 1, 1, -1], [TW - 1, TH - 1, -1, -1]] as const) { const x = X + i + dx * o; const y = Y + j + dy * o; s.g(dx > 0 ? x : x - 3, y, 4, 1, c), s.g(x, dy > 0 ? y : y - 3, 1, 4, c); }
  }
  // --- uscite e serrature
  if (!v.end && v.mode !== "ronda") for (const o of v.outs) {
    const X = footX(xOf(o.c));
    const Y = OY + yOf(o.c) * TH + 4 + Math.round(Math.sin(t / 380) * 1.4);
    if (o.k === "roof") { s.p(X - 5, OY + yOf(o.c) * TH + 3, 11, 9, "#10141f"), s.g(X - 4, OY + yOf(o.c) * TH + 4, 9, 7, v.day ? "#8ac0e8" : "#28386c", 230), s.g(X - 2, OY + yOf(o.c) * TH + 6, 1, 1, "#ffffff"), s.g(X + 2, OY + yOf(o.c) * TH + 8, 1, 1, "#c8d8ff"), s.line(X, OY + yOf(o.c) * TH - 10, X, OY + yOf(o.c) * TH + 8, "#c8a870"); }
    s.g(X - 2, Y - 8, 5, 1, "#58f08a"), s.g(X - 1, Y - 7, 3, 1, "#58f08a"), s.g(X, Y - 6, 1, 1, "#58f08a");
  }
  for (const d of v.doors) if (d.k === "porta" && d.lock && !d.free && !v.end) {
    const [rows, key] = LOCK[d.lock]!;
    const o = s.self;
    s.self = 255;
    s.art(xOf(d.c) * TW + 7, OY + yOf(d.c) * TH - 14, rows, key);
    s.self = o;
  }
  // --- quello che si è sentito
  for (const m of v.marks) {
    const age = v.t - m.t + ((t % 1400) / 1400) * 0.9;
    if (age > 8) continue;
    const x = footX(xOf(m.c));
    const y = OY + yOf(m.c) * TH + 8;
    const k = Math.max(0.15, 1 - age / 7);
    for (let i = 0; i < (m.k === "passi" ? 1 : 2); i += 1) ring(s, x, y, 4 + ((t / 46 + i * 9) % 18), MARK[m.k], k);
    if (m.k === "telecamera" && v.mode === "ronda") s.g(x - 2, y - 1, 5, 3, "#58c8ff"), s.g(x - 1, y, 3, 1, "#0a1a28");
  }
  // --- le persone, da dietro in avanti
  type Ent = { y: number; d: () => void };
  const list: Ent[] = [];
  const shadow = (x: number, y: number) => { for (let j = -2; j <= 2; j += 1) for (let i = -6; i <= 6; i += 1) if ((i * i) / 38 + (j * j) / 5 < 1) { const X = Math.round(x) + i; const Y = Math.round(y) + j; const k = Y * SITE_W + X; if (X >= 0 && X < SITE_W && Y < SITE_H && s.z[k]! <= zOf(y)) { const o = s.out[k]!; if (bayer(X, Y) < 0.28) s.out[k] = snap((o >> 16) * 0.55, ((o >> 8) & 255) * 0.55, (o & 255) * 0.62); } } };
  const poseOf = (p: Pos, base: MiniPose, fast: boolean): [MiniPose, number] => (p.step >= 0 ? [fast ? "run" : "walk", Math.floor(p.step * 4) & 3] : [base, Math.floor(t / 700) & 1]);
  for (const { f, p } of foes) {
    const x = footX(p.x);
    const y = footY(p.y);
    if (f.vague) {
      list.push({ y, d: () => { for (let i = 0; i < 2; i += 1) ring(s, x, y - 3, 3 + ((t / 60 + i * 6) % 12), "#d8dcf0", 0.75); s.g(x - 3, y - 5, 2, 3, "#c8d0ec", 220), s.g(x + 1, y - 2, 2, 3, "#c8d0ec", 220); } });
      continue;
    }
    list.push({ y, d: () => {
      shadow(x, y);
      const z = zOf(y + 3);
      if (f.k === "cane") hound(s, x, y, z, p.a, p.step >= 0 ? Math.floor(p.step * 4) : 0, f.st === "dorme");
      else {
        const [pose, fr] = f.st === "dorme" ? (["sleep", 0] as const) : f.st === "telefona" && p.step < 0 ? (["phone", 0] as const) : f.st === "preso" ? (["hands", 0] as const) : f.st === "lavora" && p.step < 0 ? (["work", Math.floor(t / 300) & 1] as const) : poseOf(p, "stand", f.st === "insegue" || f.st === "scappa");
        mini(s, x, y, z, { who: f.who, seed: 40 + f.i * 3, a: p.a, pose, frame: fr, suit: suitOf(v, f.k, f.i) });
        if ((f.k === "guardia" || f.k === "agente" || f.k === "collega") && f.st !== "dorme") { const X = x + Math.cos(p.a) * 6; const Y = y - 7 + Math.sin(p.a) * 3; s.g(X - 1, Y - 1, 2, 2, "#fff8d8"), s.beam(X + 1, Y, "#fff0b0", 0.8), s.beam(X - 2, Y, "#fff0b0", 0.8); }
      }
      const top = y - (f.k === "cane" ? 20 : 25);
      if (f.st === "insegue") bubble(s, x, top, "!", "#fff4e0", "#d82c2c");
      else if (f.st === "telefona") bubble(s, x, top, "tel", "#3a1c10", "#ffb84a");
      else if (f.st === "cerca") bubble(s, x, top, "?", "#3a2408", "#ffc84a");
      else if (f.st === "dorme" && f.k !== "cane") bubble(s, x + 7, top + 4 - (Math.floor(t / 500) % 3), "zz", "#c8d8ff", "#000");
      if (f.sus > 5 && f.st !== "insegue" && f.k !== "cane") { const w = Math.round((Math.min(100, f.sus) / 100) * 13); s.g(x - 7, top + 2, 15, 3, "#14121c"), s.g(x - 6, top + 3, w, 1, f.sus > 60 ? "#ff6a4a" : "#ffd04a"); }
    } });
  }
  const mx = footX(me.x);
  const my = footY(me.y);
  if (!v.hide) list.push({ y: my + 0.1, d: () => {
    shadow(mx, my);
    const suit: Uniform = v.mode === "ronda" ? "guardia" : v.dress ?? (v.day ? null : "ombra");
    const [pose, fr] = v.caught ? (["hands", 0] as const) : poseOf(me, "stand", Boolean(q.hush === false));
    mini(s, mx, my, zOf(my + 3), { seed: seedOf(q.look), a: me.a, pose: pose === "walk" && !v.day && v.mode !== "ronda" && !v.dress ? "sneak" : pose, frame: fr, suit });
  } });
  list.sort((p, r) => p.y - r.y).forEach((e) => e.d());
  if (v.hide) { const b = Math.floor(t / 2600) % 9 === 0 ? 0 : 1; if (b) s.g(mx - 3, my - 11, 2, 2, "#ffffff"), s.g(mx + 2, my - 11, 2, 2, "#ffffff"), s.g(mx - 2 + Math.round(Math.sin(t / 900)), my - 11, 1, 2, "#1a1420"), s.g(mx + 3 + Math.round(Math.sin(t / 900)), my - 11, 1, 2, "#1a1420"); }
  else if (!v.end) { const y = my - 28 + Math.round(Math.sin(t / 240)); s.g(mx - 2, y - 2, 5, 1, "#7ae8ff"), s.g(mx - 1, y - 1, 3, 1, "#7ae8ff"), s.g(mx, y, 1, 1, "#7ae8ff"); }
  // --- le telecamere, in alto sui muri
  for (const k of v.cams) {
    const x = footX(k.x);
    const y = OY + k.y * TH - 9;
    const lx = x + Math.round(Math.cos(k.a) * 4);
    s.g(x - 1, y - 4, 3, 4, "#5a6274", 150), s.g(x - 5, y - 1, 11, 7, "#141826", 200), s.g(x - 4, y, 9, 5, "#d8dce4", 170), s.g(x - 4, y + 4, 9, 1, "#8a92a4", 170), s.g(lx - 2, y + 1, 4, 4, "#141826", 200), s.g(lx - 1, y + 2, 2, 2, k.off ? "#3a4256" : "#58b8ff", 255);
    s.g(x + 3, y + 1, 1, 1, k.off ? "#5a5e6c" : Math.floor(t / 500) % 2 ? "#ff4a3a" : "#7a1c1c");
  }
  // --- cose da notare: difetti, commissione
  for (const o of v.objs) if (o.flaw || o.i === v.questAt) {
    const x = (o.x + o.w / 2) * TW;
    const y = OY + o.y * TH - 18 + Math.round(Math.sin(t / 300 + o.i) * 1.5);
    const c = o.flaw ? "#ff9ad0" : "#ffe08a";
    s.g(x - 1, y - 3, 2, 7, c), s.g(x - 3, y - 1, 6, 2, c), s.g(x - 1, y - 1, 2, 2, "#ffffff");
  }
  // --- alla fine: tutta la strada fatta
  if (v.end) trail(s, v.path, v.spots, t);
  if (v.alarm !== null && !v.end) { const k = 0.14 + 0.14 * Math.sin(t / 170); for (let y = 0; y < SITE_H; y += 1) for (let x = 0; x < SITE_W; x += 1) { const d = Math.min(x, SITE_W - 1 - x, y, SITE_H - 1 - y); if (d < 22) s.beam(x, y, "#ff2a2a", k * (1 - d / 22) * 2); } }
  s.flush(g);
}
const HX = (c: number, sx: number, ox: number) => xOf(c) * sx + ox;
function trail(s: Pix, path: number[], spots: number[], t: number) {
  let n = 0;
  for (let i = 1; i < path.length; i += 1) {
    const x0 = footX(xOf(path[i - 1]!));
    const y0 = OY + yOf(path[i - 1]!) * TH + 9;
    const x1 = footX(xOf(path[i]!));
    const y1 = OY + yOf(path[i]!) * TH + 9;
    const m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    if (m > TW * 2) continue; // un tratto nei condotti
    for (let k = 0; k < m; k += 1) { n += 1; const on = (n - Math.floor(t / 60)) % 8 < 5; s.g(x0 + ((x1 - x0) * k) / m, y0 + ((y1 - y0) * k) / m, 1, 1, on ? "#ffe08a" : "#a8702c"); }
  }
  for (const c of spots) { const x = footX(xOf(c)); const y = OY + yOf(c) * TH + 9; for (let k = -3; k <= 3; k += 1) s.g(x + k, y + k, 1, 1, "#ff4a4a"), s.g(x + k, y - k, 1, 1, "#ff4a4a"); }
  if (path.length) { const x = footX(xOf(path[0]!)); const y = OY + yOf(path[0]!) * TH + 9; s.g(x - 2, y - 2, 5, 5, "#0c1018"), s.g(x - 1, y - 1, 3, 3, "#58f08a"); }
}

// ------------------------------------------------------------------ la pianta su carta blu, per lo schedario e i registri
export const BLUE_W = 240;
export const BLUE_H = 132;
const plans = new WeakMap<Level, Pix>();
function blueprint(l: Level, cams: boolean): Pix {
  const s = new Pix(BLUE_W, BLUE_H);
  s.ambient("#ffffff");
  for (let y = 0; y < BLUE_H; y += 1) for (let x = 0; x < BLUE_W; x += 1) s.dot(x, y, tone("#1c4a8c", (smooth(x, y, 30, 2) - 0.5) * 0.24 + (x % 10 === 0 || (y - 6) % 8 === 0 ? 0.09 : 0) + (grain(x, y, 3) > 0.95 ? 0.06 : 0)));
  const X = (x: number) => x * 10;
  const Y = (y: number) => 6 + y * 8;
  const INKB = "#dcecff";
  const w = (x: number, y: number) => x >= 0 && y >= 0 && x < GW && y < GH && l.cells[at(x, y)] === "#";
  l.cells.forEach((c, i) => {
    const x = xOf(i);
    const y = yOf(i);
    if (c === "#") { s.p(X(x) + 4, Y(y) + 3, 2, 2, INKB); if (w(x + 1, y)) s.p(X(x) + 5, Y(y) + 3, 10, 2, INKB); if (w(x, y + 1)) s.p(X(x) + 4, Y(y) + 4, 2, 8, INKB); }
    else if (c === ",") s.p(X(x), Y(y) + 3, 10, 1, "#7ac8f0"), s.p(X(x), Y(y) + 5, 10, 1, "#7ac8f0");
    else if (c === "+" || c === "E" || c === "S") { const flat = w(x - 1, y) || w(x + 1, y) || l.cells[i - 1] === "E" || l.cells[i + 1] === "E"; const k = c === "+" ? "#ffd070" : "#58f0a0"; flat ? s.p(X(x) + 1, Y(y) + 3, 8, 2, k) : s.p(X(x) + 4, Y(y), 2, 8, k); }
  });
  for (const o of l.objs) { const f = OBJ[o.k].f ?? ""; if (f.includes("F")) continue; const hot = ["teca", "cassaforte", "rack", "schedario", "monitor"].includes(o.k); s.p(X(o.x) + 1, Y(o.y) + 1, o.w * 10 - 2, 6, hot ? "#e8b04c" : "#5c8cc4"), s.p(X(o.x) + 2, Y(o.y) + 2, o.w * 10 - 4, 4, hot ? "#8a5c2c" : "#2c5c9c"); }
  if (cams) for (const k of l.cams) s.p(X(k.x) + 3, Y(k.y) + 2, 4, 3, "#ff7a6a"), s.dot(X(k.x) + 5, Y(k.y) + 5, "#ffd0c8");
  s.develop(4);
  return s;
}
/** Bianco su blu, come i progetti di una volta: muri, porte, arredi, e la strada che hai fatto. */
export function drawBlue(g: G, l: Level, path: number[], spots: number[], t: number, note: { cams: boolean; stars: number }) {
  let s = plans.get(l);
  if (!s) plans.set(l, (s = blueprint(l, note.cams)));
  s.begin();
  let n = 0;
  for (let i = 1; i < path.length; i += 1) {
    const [a, b] = [path[i - 1]!, path[i]!];
    const [x0, y0, x1, y1] = [HX(a, 10, 5), yOf(a) * 8 + 10, HX(b, 10, 5), yOf(b) * 8 + 10];
    const m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    if (x0 !== x1 && y0 !== y1) { for (let k = 0; k < m; k += 3) s.g(x0 + ((x1 - x0) * k) / m, y0 + ((y1 - y0) * k) / m, 1, 1, "#ff9a5a"); continue; }
    for (let k = 0; k < m; k += 1) { n += 1; s.g(x0 + ((x1 - x0) * k) / m, y0 + ((y1 - y0) * k) / m, 1, 1, (n - Math.floor(t / 70)) % 7 < 4 ? "#ffe890" : "#c88a3c"); }
  }
  for (const c of spots) for (let k = -2; k <= 2; k += 1) s.g(HX(c, 10, 5) + k, yOf(c) * 8 + 10 + k, 1, 1, "#ff5a4a"), s.g(HX(c, 10, 5) + k, yOf(c) * 8 + 10 - k, 1, 1, "#ff5a4a");
  if (path.length) s.g(HX(path[0]!, 10, 4), yOf(path[0]!) * 8 + 9, 3, 3, "#58f0a0"), s.g(HX(path.at(-1)!, 10, 4), yOf(path.at(-1)!) * 8 + 9, 3, 3, "#ffffff");
  for (let i = 0; i < 3; i += 1) if (note.stars > i) s.g(BLUE_W - 34 + i * 10, 1, 5, 4, "#ffd45a"), s.g(BLUE_W - 32 + i * 10, 0, 1, 6, "#ffd45a");
  s.flush(g);
}
/** La carta quando non se ne sa niente: solo il contorno, e molti punti di domanda. */
export function drawBlank(g: G) {
  const s = new Pix(BLUE_W, BLUE_H);
  s.ambient("#ffffff");
  for (let y = 0; y < BLUE_H; y += 1) for (let x = 0; x < BLUE_W; x += 1) s.dot(x, y, tone("#173a6c", (smooth(x, y, 30, 2) - 0.5) * 0.24 + (x % 10 === 0 || (y - 6) % 8 === 0 ? 0.08 : 0)));
  for (let i = 0; i < 230; i += 6) s.p(5 + i, 9, 3, 1, "#7a9ccc"), s.p(5 + i, 121, 3, 1, "#7a9ccc");
  for (let i = 0; i < 112; i += 6) s.p(5, 9 + i, 1, 3, "#7a9ccc"), s.p(234, 9 + i, 1, 3, "#7a9ccc");
  for (let i = 0; i < 9; i += 1) { const x = 24 + (i % 5) * 44 + (i > 4 ? 22 : 0); const y = i > 4 ? 78 : 34; s.art(x, y, [".ooo.", "o...o", "....o", "..oo.", "..o..", ".....", "..o.."], { o: i % 3 ? "#4a74b0" : "#9ac0ec" }); }
  s.develop(4), s.begin(), s.flush(g);
}
/** Un arredo solo, per i cartelli e la bacheca. */
export function drawProp(g: G, k: ObjKind, w: number, h: number, t: number, seed = 3) {
  const s = new Pix(w, h);
  s.p(0, 0, w, h, "#1c2234"), s.p(0, h - 5, w, 5, "#2c3450"), s.p(0, h - 5, w, 1, "#46507a");
  const ow = OBJ[k].w * TW;
  s.ambient("#ffffff", 0.86), s.lamp(w / 2, h / 2, w * 0.7, "#ffe8c0", 0.4);
  PROPS[k](s, Math.round((w - ow) / 2), h - 4, ow, { seed, used: false, tint: "#446" });
  s.develop(5), s.begin();
  LIVE[k]?.(s, Math.round((w - ow) / 2), h - 4, ow, t, { seed, used: false, tint: "#446" });
  s.flush(g);
}
