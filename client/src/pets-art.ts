// Gli animali di casa, in posa (o quasi). Il corpo si modella a palline, il manto si dipinge sopra, il muso si fa a mano.
// Quattro pose per specie; il collare si vede sempre, perché certe volte è l'unica cosa che distingue due gatti.
import { sculpt, type Blob, type Skin } from "./blob.ts";
import { grain, mix, rnd, smooth, tone, type C, type Pix } from "./pix.ts";
import { oval } from "./still-things.ts";
import type { Pet } from "../../shared/photo.ts";

export const COLLAR_C = ["#d8303a", "#2f6ad8", "#f0c030", "#2fa858", "#8a4ac8"];
type Part = "corpo" | "testa" | "zampa" | "coda" | "orecchio" | "muso" | "petto";
type Coat = (p: Part) => Skin;
const tri = (s: Pix, a: [number, number], b: [number, number], c: [number, number], q: (u: number, v: number) => C) => {
  const ar = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  for (let y = Math.floor(Math.min(a[1], b[1], c[1])); y <= Math.max(a[1], b[1], c[1]); y += 1)
    for (let x = Math.floor(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x += 1) {
      const u = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / ar;
      const v = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / ar;
      if (u >= -0.01 && v >= -0.01 && u + v <= 1.01) s.dot(x, y, q(u, v));
    }
};
/** Il collare: una fascia curva con il campanello. */
const collar = (s: Pix, x: number, y: number, w: number, d: number, i: number) => {
  const c = COLLAR_C[i]!;
  for (let k = -w; k <= w; k += 1) { const u = k / w; const Y = y + Math.round(Math.sqrt(1 - u * u) * d); s.p(x + k, Y, 1, 4, tone(c, 0.1 - (u + 0.3) * 0.25)), s.p(x + k, Y, 1, 1, tone(c, 0.42)), s.p(x + k, Y + 4, 1, 1, tone(c, -0.6)); }
  s.ball(x, y + d + 7, 3, "#f0c84c"), s.p(x - 1, y + d + 8, 3, 1, "#7a5a18"), s.dot(x, y + d + 9, "#7a5a18");
};

/** Per chi dorme con la testa bassa: il collare si vede di lato, dietro l'orecchio. */
const nape = (s: Pix, x: number, y: number, i: number) => {
  const c = COLLAR_C[i]!;
  for (let j = -13; j < 9; j += 1) { const X = x - Math.round((j * j) / 34); s.p(X, y + j, 5, 1, tone(c, 0.1 - j * 0.02)), s.p(X, y + j, 1, 1, tone(c, 0.42)), s.p(X + 5, y + j, 1, 1, tone(c, -0.6)); }
  s.ball(x + 3, y + 11, 3, "#f0c84c"), s.dot(x + 3, y + 13, "#7a5a18");
};

// ------------------------------------------------------------------ gatti
const CAT: { base: string; eye: string; nose: string; paint?: (p: Part, x: number, y: number) => C | null }[] = [
  { base: "#b48a58", eye: "#a8c84a", nose: "#c87a6a", paint: (p, x, y) => (p === "muso" || p === "petto" ? "#ecd8b8" : p === "testa" ? null : (p === "coda" || p === "zampa" ? (y + x) % 9 < 3 : Math.sin(x * 0.52 + smooth(x, y, 9, 2) * 5) > 0.45) ? "#5a3c24" : null) },
  { base: "#2c2c38", eye: "#f0c040", nose: "#3a3440" },
  { base: "#de8438", eye: "#c8a83c", nose: "#e88a78", paint: (p, x, y) => (p === "muso" || p === "petto" ? "#fbe8cc" : p === "testa" ? null : (p === "coda" || p === "zampa" ? (y + x) % 9 < 3 : Math.sin(x * 0.5 + smooth(x, y, 9, 5) * 5) > 0.5) ? "#a8501c" : null) },
  { base: "#f0eee6", eye: "#5aa8e0", nose: "#f0a0a0" },
  { base: "#f2ede2", eye: "#b8b04a", nose: "#e89a90", paint: (p, x, y) => { if (p === "petto" || p === "muso" || p === "zampa") return null; if (p === "coda") return "#30303c"; const n = smooth(x, y, 13, 8); return n > 0.6 ? "#30303c" : n < 0.38 ? "#dc8038" : null; } },
  { base: "#8c95a4", eye: "#e8b030", nose: "#6a6f80", paint: (p) => (p === "muso" ? "#a8b0bc" : null) },
  { base: "#ead9bc", eye: "#58b0f0", nose: "#5a4038", paint: (p, _x, y) => (p === "orecchio" || p === "coda" || p === "muso" ? "#5a4038" : p === "zampa" ? (y % 1 === 0 ? "#6a4c40" : null) : null) },
];
const catCoat = (n: number): Coat => { const k = CAT[n]!; return (p) => (x, y) => k.paint?.(p, Math.round(x), Math.round(y)) ?? k.base; };
function catHead(s: Pix, x: number, y: number, n: number, mood: "sveglio" | "dorme" | "guarda", dx = 0) {
  const k = CAT[n]!;
  const c = catCoat(n);
  const siam = n === 6;
  const dark = tone(k.base, n === 1 ? -0.1 : -0.28);
  const earC = siam ? "#5a4038" : n === 4 ? "#dc8038" : k.base;
  for (const d of [-1, 1]) {
    const e = n === 4 && d > 0 ? "#30303c" : earC;
    tri(s, [x + d * 18, y - 5], [x + d * 5, y - 14], [x + d * 17, y - 27], (u, v) => (u < 0.05 || v < 0.05 || u + v > 0.96 ? tone(e, -0.5) : tone(e, d < 0 ? 0.08 : -0.1)));
    tri(s, [x + d * 16, y - 9], [x + d * 8, y - 14], [x + d * 16, y - 23], () => (n === 1 ? "#4a3a48" : siam ? "#7a5a50" : "#e8a498"));
    for (let i = 0; i < 4; i += 1) s.line(x + d * (8 + i), y - 13, x + d * (13 + i * 0.6), y - 18 - (i % 2), tone(k.base, 0.3));
  }
  sculpt(s, [{ x, y: y - 2, rx: 21, ry: 16.5, d: 18, c: c("testa") }, { x: x - 11, y: y + 4, rx: 10.5, ry: 9.5, d: 12, c: c("testa") }, { x: x + 11, y: y + 4, rx: 10.5, ry: 9.5, d: 12, c: c("testa") }], { fur: 0.16, soft: 4 });
  // le righe della fronte e delle guance
  if (n === 0 || n === 2) { const m = n ? "#a8501c" : "#5a3c24"; for (const d of [-7, -2, 3]) s.p(x + d + 1, y - 17, 2, 8 - Math.abs(d + 2) * 0.5, m); for (const d of [-1, 1]) for (const j of [0, 4]) s.line(x + d * 20, y - 1 + j, x + d * 14, y + 1 + j, m, 1); s.p(x - 7, y - 10, 15, 1, m); }
  if (n === 4) { for (let j = -17; j < 2; j += 1) for (let i = 2; i < 21; i += 1) if ((i / 21) ** 2 + ((j + 2) / 16.5) ** 2 < 0.93 && smooth(x + i, y + j, 5, 2) + i * 0.02 > 0.45) s.veil(x + i, y + j, 1, 1, "#30303c", 0.92); for (let j = -17; j < -1; j += 1) for (let i = -20; i < -3; i += 1) if ((i / 21) ** 2 + ((j + 2) / 16.5) ** 2 < 0.93 && smooth(x + i, y + j, 5, 7) > 0.4) s.veil(x + i, y + j, 1, 1, "#dc8038", 0.92); }
  if (siam) for (let j = -9; j < 13; j += 1) for (let i = -13; i < 14; i += 1) { const d = Math.hypot(i / 13, (j - 2) / 11); if (d < 1 && d + (grain(x + i, y + j, 2) - 0.5) * 0.4 < 0.85) s.veil(x + i, y + j, 1, 1, "#5a4038", 0.9); }
  sculpt(s, [{ x: x - 4, y: y + 7, rx: 5.6, ry: 4.6, c: c("muso") }, { x: x + 4, y: y + 7, rx: 5.6, ry: 4.6, c: c("muso") }, { x, y: y + 11, rx: 4, ry: 3, z: -1, c: c("muso") }], { line: 0.12, soft: 1.5 });
  const ink = n === 1 ? "#0c0c12" : "#1c1418";
  for (const d of [-1, 1]) {
    const ex = x + d * 9.5;
    if (mood === "dorme") { for (let i = -4; i <= 4; i += 1) s.p(ex + i, y + Math.round(1 + Math.sqrt(1 - (i / 4.6) ** 2) * 2), 1, 2, n === 1 ? "#6a6a80" : ink); continue; }
    oval(s, ex, y - 1, 6, 5.4, () => ink), oval(s, ex, y - 1, 5, 4.4, (_u, v) => (v < -0.35 ? tone(k.eye, -0.3) : v > 0.4 ? tone(k.eye, 0.3) : k.eye));
    const w = mood === "guarda" ? 2 : 1; s.p(ex - 1 + dx, y - 5, w + 1, 8, "#0a0a10"), s.p(ex - 3 + dx, y - 4, 2, 2, "#ffffff"), s.dot(ex + 2 + dx, y + 1, "#f4f8ff"), s.p(ex - 5, y - 6, 10, 1, tone(ink, 0));
  }
  s.p(x - 3, y + 3, 7, 2, k.nose), s.p(x - 2, y + 5, 5, 1, tone(k.nose, -0.2)), s.p(x, y + 6, 1, 3, dark), s.p(x - 3, y + 3, 3, 1, tone(k.nose, 0.35)); for (const d of [-1, 1]) { s.p(x + d * 2 - (d < 0 ? 1 : 0), y + 9, 2, 1, dark), s.p(x + d * 4 - (d < 0 ? 1 : 0), y + 8, 2, 1, dark); for (let j = 0; j < 3; j += 1) s.line(x + d * 9, y + 6 + j * 2, x + d * 28, y + 2 + j * 5, n === 3 || n === 4 ? "#c0bab0" : "#f0ece4", 1); }
}
const tail = (pts: [number, number][], r: number, c: Skin): Blob[] => pts.flatMap(([x, y], i) => { const n = pts[i + 1]; return n ? Array.from({ length: 5 }, (_, k): Blob => ({ x: x + ((n[0] - x) * k) / 5, y: y + ((n[1] - y) * k) / 5, rx: r, ry: r, z: 3, c })) : [{ x, y, rx: r, ry: r, z: 3, c }]; });
function cat(s: Pix, x: number, y: number, p: Pet, pose: number, seed: number) {
  const n = p.coat % CAT.length;
  const c = catCoat(n);
  const body = c("corpo");
  const paw = n === 0 || n === 2 ? "#f4e4cc" : n === 6 ? "#5a4038" : c("zampa");
  s.drop(x + 5, y - 3, 50, 13, 0.4);
  if (pose === 0) {
    sculpt(s, tail([[x + 20, y - 8], [x + 36, y - 9], [x + 42, y - 18], [x + 38, y - 30], [x + 44, y - 40]], 5.5, c("coda")), { fur: 0.18 });
    sculpt(s, [{ x, y: y - 30, rx: 22, ry: 30, d: 22, c: body }, { x: x - 18, y: y - 13, rx: 14, ry: 14, z: 4, c: body }, { x: x + 18, y: y - 13, rx: 14, ry: 14, z: 4, c: body }, { x, y: y - 34, rx: 13, ry: 19, z: 11, d: 14, c: c("petto") }, { x: x - 8, y: y - 13, rx: 6.5, ry: 17, z: 13, c: c("zampa") }, { x: x + 8, y: y - 13, rx: 6.5, ry: 17, z: 13, c: c("zampa") }], { fur: 0.18, soft: 3.4 });
    sculpt(s, [{ x: x - 9, y: y - 1, rx: 8.5, ry: 4.8, z: 20, c: paw }, { x: x + 9, y: y - 1, rx: 8.5, ry: 4.8, z: 20, c: paw }, { x: x - 24, y: y - 2, rx: 9, ry: 4.4, z: 8, c: paw }, { x: x + 24, y: y - 2, rx: 9, ry: 4.4, z: 8, c: paw }], { fur: 0.1 });
    for (const d of [-9, 9]) for (const t of [-3, 2]) s.p(x + d + t, y - 1, 1, 4, tone(n === 0 || n === 2 ? "#f4e4cc" : n === 6 ? "#5a4038" : CAT[n]!.base, -0.4));
    collar(s, x, y - 55, 16, 6, p.collar), catHead(s, x, y - 72, n, "sveglio", (seed % 3) - 1);
  } else if (pose === 1) {
    sculpt(s, tail([[x + 36, y - 8], [x + 44, y - 3], [x + 26, y + 1], [x + 8, y + 2]], 5.4, c("coda")), { fur: 0.18 });
    sculpt(s, [{ x: x + 4, y: y - 19, rx: 40, ry: 22, d: 26, c: body }, { x: x + 28, y: y - 14, rx: 17, ry: 15, z: 8, c: body }, { x: x - 12, y: y - 21, rx: 19, ry: 17, z: 11, c: c("petto") }], { fur: 0.18, soft: 4 });
    sculpt(s, [{ x: x - 24, y: y - 3, rx: 11, ry: 5.4, z: 20, c: paw }, { x: x - 2, y: y - 3, rx: 11, ry: 5.4, z: 20, c: paw }], { fur: 0.1 }); collar(s, x - 12, y - 30, 17, 7, p.collar), catHead(s, x - 12, y - 45, n, "guarda", (seed % 3) - 1);
  } else if (pose === 2) {
    sculpt(s, [{ x: x + 2, y: y - 21, rx: 44, ry: 23, d: 26, c: body }, { x: x + 25, y: y - 17, rx: 21, ry: 18, z: 7, c: body }, { x: x + 10, y: y - 25, rx: 25, ry: 15, z: 11, c: body }], { fur: 0.2, soft: 4 });
    catHead(s, x - 20, y - 22, n, "dorme"), nape(s, x + 2, y - 24, p.collar); sculpt(s, tail([[x + 44, y - 13], [x + 36, y - 3], [x + 14, y + 1], [x - 10, y + 1], [x - 26, y - 1]], 6.4, c("coda")), { fur: 0.2 }); sculpt(s, [{ x: x + 3, y: y - 8, rx: 10, ry: 5, c: paw }], { fur: 0.1 });
  } else {
    sculpt(s, tail([[x + 42, y - 12], [x + 56, y - 6], [x + 62, y - 16], [x + 58, y - 28]], 5.2, c("coda")), { fur: 0.18 });
    sculpt(s, [{ x: x + 12, y: y - 18, rx: 37, ry: 16, d: 18, a: 0.06, c: body }, { x: x + 34, y: y - 14, rx: 16, ry: 14, z: 5, c: body }, { x: x - 12, y: y - 24, rx: 17, ry: 17, z: 5, c: c("petto") }], { fur: 0.18, soft: 4 });
    sculpt(s, [{ x: x - 28, y: y - 5, rx: 19, ry: 5.6, a: -0.06, z: 14, c: c("zampa") }, { x: x - 14, y: y - 1, rx: 20, ry: 5.4, a: 0.05, z: 18, c: c("zampa") }, { x: x + 24, y: y - 2, rx: 19, ry: 5.4, z: 14, c: c("zampa") }, { x: x - 43, y: y - 5, rx: 7, ry: 5.6, z: 17, c: paw }, { x: x - 31, y: y, rx: 7, ry: 5.4, z: 21, c: paw }, { x: x + 9, y: y - 1, rx: 7, ry: 5.4, z: 17, c: paw }], { fur: 0.12 });
    collar(s, x - 15, y - 37, 16, 6, p.collar), catHead(s, x - 17, y - 53, n, "guarda", 1);
  }
}

// ------------------------------------------------------------------ cani
type Dog = { base: string; mask: string; ear: "giù" | "su" | "riccio"; long: number; low: number; curl?: boolean; spot?: (p: Part, x: number, y: number) => C | null };
const DOGS: Dog[] = [
  { base: "#a8622c", mask: "#c88a4c", ear: "giù", long: 1.35, low: 0.72, spot: (p) => (p === "petto" ? "#c88a4c" : null) },
  { base: "#f0e8d8", mask: "#f8f4ea", ear: "giù", long: 1, low: 1, spot: (p, x, y) => (p === "muso" || p === "zampa" ? null : p === "orecchio" ? "#5a3a24" : smooth(x, y, 15, 4) > 0.58 ? "#7a4a2c" : null) },
  { base: "#d88c40", mask: "#fbf4e6", ear: "su", long: 1.12, low: 0.78, spot: (p) => (p === "petto" || p === "zampa" ? "#fbf4e6" : null) },
  { base: "#2a2a34", mask: "#3a3a46", ear: "giù", long: 1, low: 1, spot: (p) => (p === "petto" ? "#f0eee8" : null) },
  { base: "#e6d6bc", mask: "#f0e4d0", ear: "riccio", long: 0.95, low: 1, curl: true },
];
function dogHead(s: Pix, x: number, y: number, n: number, mood: "sveglio" | "dorme" | "piega", tongue: boolean) {
  const k = DOGS[n]!;
  const c = (p: Part): Skin => (px, py) => { const q = k.spot?.(p, Math.round(px), Math.round(py)) ?? (p === "muso" ? k.mask : k.base); return k.curl && Math.hypot((px % 6) - 3, (py % 6) - 3) < 1.7 ? tone(q, 0.16) : q; };
  const ear = k.ear === "giù" && n === 1 ? "#5a3a24" : tone(k.base, -0.24);
  const f = k.curl ? 0.34 : 0.14;
  if (k.ear === "su") for (const d of [-1, 1]) tri(s, [x + d * 19, y - 4], [x + d * 5, y - 14], [x + d * 18, y - 33], (u, v) => (u < 0.06 || v < 0.06 || u + v > 0.95 ? tone(k.base, -0.5) : u > 0.18 && v > 0.16 && u + v < 0.84 ? "#e8b098" : k.base));
  sculpt(s, [{ x, y: y - 3, rx: 18, ry: 16.5, d: 17, c: c("testa") }, { x: x - 9, y: y + 5, rx: 11, ry: 9.5, d: 11, c: c("testa") }, { x: x + 9, y: y + 5, rx: 11, ry: 9.5, d: 11, c: c("testa") }, ...(k.ear === "riccio" ? [{ x, y: y - 17, rx: 14, ry: 10, z: 4, c: c("testa") }] : [])], { fur: f, soft: 4 });
  if (n === 2) for (let j = -16; j < 6; j += 1) s.p(x - 2 - (j > -4 ? (j + 4) * 0.4 : 0), y + j, 5 + (j > -4 ? (j + 4) * 0.8 : 0), 1, tone("#fbf4e6", -0.04));
  if (tongue) sculpt(s, [{ x: x + 2, y: y + 21, rx: 4.4, ry: 7.5, c: "#f07a8a" }]), s.p(x + 2, y + 16, 1, 9, "#c84a60");
  sculpt(s, [{ x, y: y + 9, rx: 11.5, ry: 8.5, d: 13, c: c("muso") }, { x: x - 5, y: y + 12, rx: 6.5, ry: 5.5, z: 6, c: c("muso") }, { x: x + 5, y: y + 12, rx: 6.5, ry: 5.5, z: 6, c: c("muso") }], { line: 0.26, fur: f * 0.6 });
  if (k.ear !== "su") sculpt(s, [-1, 1].flatMap((d): Blob[] => (k.ear === "riccio" ? [{ x: x + d * 20, y: y + 1, rx: 8.5, ry: 13, z: 9, c: c("orecchio") }, { x: x + d * 20, y: y + 9, rx: 9.5, ry: 9, z: 10, c: c("orecchio") }] : [{ x: x + d * 19, y: y + 3, rx: 7.5, ry: 15, a: d * -0.22, z: 9, c: ear }, { x: x + d * 15, y: y - 9, rx: 8, ry: 6.5, z: 7, c: ear }])), { fur: f, soft: 2.6 });
  for (const d of [-1, 1]) { const ex = x + d * 8; if (mood === "dorme") { for (let i = -3; i <= 3; i += 1) s.p(ex + i, y - 1 + Math.round(Math.sqrt(1 - (i / 3.6) ** 2) * 2), 1, 1, n === 3 ? "#7a7a8a" : "#1a1010"); continue; } oval(s, ex, y - 3, 4.4, 4.6, () => "#120c0c"), oval(s, ex, y - 3, 3.4, 3.6, (_u, v) => (v > 0.2 ? "#6a4020" : "#2a1810")), s.p(ex - 2, y - 6, 2, 2, "#ffffff"), s.dot(ex + 2, y - 1, "#e8d8c8"), s.p(ex - 4, y - 10 + (mood === "piega" && d > 0 ? -2 : 0), 7, 2, tone(k.base, n === 3 ? 0.3 : -0.32)); }
  oval(s, x, y + 6, 5.6, 4, (u, v) => (u + v < -0.6 ? "#8a8a98" : "#15121a")), s.p(x, y + 10, 1, 5, tone(k.mask, -0.62)); for (const d of [-1, 1]) s.p(x + (d < 0 ? -5 : 1), y + 15, 5, 1, tone(k.mask, -0.62)), s.p(x + d * 7 - 1, y + 14, 2, 1, tone(k.mask, -0.62)); for (const [dx, dy] of [[-8, 10], [-6, 12], [8, 10], [6, 12]] as const) s.dot(x + dx, y + dy, tone(k.mask, -0.45));
}
function dog(s: Pix, x: number, y: number, p: Pet, pose: number, seed: number) {
  const n = p.coat % DOGS.length;
  const k = DOGS[n]!;
  const c = (q: Part): Skin => (px, py) => { const v = k.spot?.(q, Math.round(px), Math.round(py)) ?? k.base; return k.curl && Math.hypot((px % 6) - 3, (py % 6) - 3) < 1.7 ? tone(v, 0.16) : v; };
  const f = k.curl ? 0.34 : 0.14;
  const paw = n === 2 || n === 1 ? "#fbf4e6" : n === 3 ? "#3a3a46" : k.mask;
  s.drop(x + 5, y - 3, 50 * k.long, 13, 0.4);
  if (pose === 0 || pose === 3) {
    const h = 34 * (k.low < 1 ? 0.86 : 1);
    sculpt(s, tail([[x + 20, y - 8], [x + 34, y - 14], [x + 40, y - 28 - (seed % 5)]], k.curl ? 6.5 : 4.6, c("coda")), { fur: f });
    sculpt(s, [{ x, y: y - h + 4, rx: 23, ry: h - 2, d: 22, c: c("corpo") }, { x: x - 20, y: y - 13, rx: 15, ry: 14, z: 3, c: c("corpo") }, { x: x + 20, y: y - 13, rx: 15, ry: 14, z: 3, c: c("corpo") }, { x, y: y - h - 1, rx: 15, ry: 17, z: 11, c: c("petto") }, { x: x - 10, y: y - 14, rx: 7.5, ry: 18, z: 12, c: c("zampa") }, { x: x + 10, y: y - 14, rx: 7.5, ry: 18, z: 12, c: c("zampa") }], { fur: f, soft: 3.4 });
    sculpt(s, [-27, -11, 11, 27].map((d): Blob => ({ x: x + d, y: y - 1, rx: 9.5, ry: 5.2, z: Math.abs(d) < 20 ? 22 : 8, c: paw })), { fur: 0.08 }); for (const d of [-11, 11]) for (const t of [-3, 2]) s.p(x + d + t, y - 1, 1, 4, tone(paw, -0.42));
    const hx = pose === 3 ? x + 4 : x; collar(s, x, y - h - 21, 18, 7, p.collar), dogHead(s, hx, y - h - 37, n, pose === 3 ? "piega" : "sveglio", pose === 0);
  } else {
    const L = 34 * k.long;
    sculpt(s, tail([[x + L, y - 13], [x + L + 14, y - 16], [x + L + 21, y - (pose === 1 ? 30 : 10)]], k.curl ? 6 : 4.4, c("coda")), { fur: f });
    sculpt(s, [{ x: x + 6, y: y - 18, rx: L, ry: 18, d: 20, c: c("corpo") }, { x: x + L * 0.72, y: y - 15, rx: 18, ry: 16, z: 4, c: c("corpo") }, { x: x - L * 0.5, y: y - 21, rx: 19, ry: 18, z: 6, c: c("petto") }], { fur: f, soft: 4 });
    sculpt(s, [{ x: x - L * 0.72, y: y - 4, rx: 19, ry: 6, z: 16, c: c("zampa") }, { x: x - L * 0.3, y: y - 1, rx: 19, ry: 6, z: 20, c: c("zampa") }, { x: x + L * 0.7, y: y - 2, rx: 17, ry: 5.6, z: 14, c: c("zampa") }, { x: x - L * 0.72 - 16, y: y - 4, rx: 7.5, ry: 5.8, z: 20, c: paw }, { x: x - L * 0.3 - 16, y: y - 1, rx: 7.5, ry: 5.8, z: 24, c: paw }], { fur: 0.1 });
    if (pose === 1) collar(s, x - L * 0.5, y - 33, 18, 7, p.collar), dogHead(s, x - L * 0.5 - 1, y - 50, n, "sveglio", seed % 2 === 0); else dogHead(s, x - L * 0.62, y - 24, n, "dorme", false), nape(s, Math.round(x - L * 0.62) + 27, y - 24, p.collar);
  }
}

// ------------------------------------------------------------------ gli altri
function parrot(s: Pix, x: number, y: number, coat: number, pose: number) {
  const [a, b, w, cap] = ([["#3faa3c", "#f0d03c", "#2f7ad0", "#f0d03c"], ["#8f98a6", "#c4ccd6", "#6a7382", "#a8b0bc"], ["#2f7ed0", "#f4b82c", "#1f58b0", "#3fa85a"]] as const)[coat % 3]!;
  const f = pose % 2 ? -1 : 1;
  s.drop(x + 4, y, 34, 8, 0.45), s.box(x - 26, y - 5, 52, 6, "#8a5a34", 0.3), s.cyl(x - 3, y - 40, 7, 36, "#a87848"), s.tube(x - 40, y - 45, 80, 7, "#b8844c"); for (const d of [-40, 38]) s.disc(x + d, y - 42, 2, 4, "#e8b878");
  // la coda scende dietro il trespolo
  for (let i = 0; i < 5; i += 1) sculpt(s, [{ x: x - f * (13 + i * 3), y: y - 30 + i * 2, rx: 4, ry: 24 - i * 2, a: f * 0.32, c: i % 2 ? (coat === 1 ? "#d8303a" : w) : tone(coat === 1 ? "#b82430" : a, -0.1) }], { line: 0.4 });
  sculpt(s, [{ x, y: y - 66, rx: 19, ry: 26, a: f * 0.2, d: 20, c: (px, py) => (((px + (py % 6 < 3 ? 0 : 3)) % 6 < 1 || py % 3 === 0) ? tone(b, -0.16) : b) }, { x: x + f * 8, y: y - 92, rx: 16, ry: 15.5, z: 6, c: (_px, py) => (py < y - 97 ? cap : a) }], { fur: 0.12, soft: 3 });
  sculpt(s, [{ x: x - f * 9, y: y - 65, rx: 12, ry: 25, a: f * 0.3, z: 10, c: (_px, py) => { const k = (py - y + 90) / 50; const e = Math.floor(py / 4) % 2; return tone(k < 0.4 ? a : k < 0.62 ? mix(a, w, 0.6) : w, e ? 0.1 : -0.12); } }], { line: 0.45 });
  const h = x + f * 8; oval(s, h + f * 6, y - 94, 7.5, 7, (u, v) => ((Math.round(v * 7) % 3 === 0 && Math.abs(u) < 0.8 ? "#d8d0c4" : "#f8f4ec"))); oval(s, h + f * 5, y - 96, 3.4, 3.4, (u, v) => (Math.hypot(u, v) > 0.62 ? "#f0c030" : "#0c0c10")), s.dot(h + f * 4, y - 97, "#ffffff");
  for (let j = 0; j < 17; j += 1) { const w2 = j < 11 ? 9 - j * 0.55 : 3 - (j - 11) * 0.4; const o = Math.sin((j / 17) * 1.7) * 7; for (let i = 0; i < w2; i += 1) s.dot(h + f * (9 + o - j * 0.1 + i - (j > 10 ? 1 : 0)), y - 99 + j, tone(coat === 2 ? "#24242e" : coat ? "#30303a" : "#e8d8b8", j < 3 ? 0.35 : i > w2 - 2 ? -0.35 : 0)); }
  for (const d of [-7, 6]) for (let t = 0; t < 3; t += 1) s.p(x + d + t * 3 - 3, y - 47, 2, 7, tone("#7a7a84", t % 2 ? 0.2 : 0));
}
function turtle(s: Pix, x: number, y: number, coat: number, pose: number) {
  const [sh, sk] = coat % 2 ? ["#4a7a4c", "#7ab05a"] : ["#9a6a30", "#b8a860"]; const f = pose % 2 ? -1 : 1; const out = pose < 3 ? 12 : 4;
  s.drop(x + 4, y, 56, 11, 0.42); sculpt(s, [{ x: x + f * (40 + out), y: y - 22 - out * 0.5, rx: 13, ry: 11, c: sk! }, { x: x + f * (32 + out * 0.4), y: y - 17, rx: 14, ry: 8.5, c: sk! }, ...[-30, -14, 16, 31].map((d, i): Blob => ({ x: x + d, y: y - 6, rx: 10, ry: 8.5, z: i % 2 ? 4 : 0, c: (px, py) => (grain(px >> 1, py >> 1, 4) > 0.6 ? tone(sk!, -0.2) : sk!) })), { x: x - f * 46, y: y - 10, rx: 7, ry: 3.6, c: sk! }], { soft: 3 });
  sculpt(s, [{ x, y: y - 24, rx: 43, ry: 29, d: 32, cut: (_px, py) => py > y - 10, c: (px, py) => { const u = (px - x) / 43; const row = Math.floor((py - y + 54) / 15); const o = Math.abs((((px - x) / (1 - Math.abs(u) * 0.24) + (row % 2) * 10 + 200) % 20) - 10); const v = Math.abs(((py - y + 54) % 15) - 7.5); return o > 8.4 || v > 6.3 ? tone(sh!, -0.5) : o < 3.4 && v < 2.6 ? tone(sh!, 0.4) : sh!; } }], { line: 0.55 }); s.p(x - 43, y - 13, 87, 5, tone(sh!, 0.3)), s.p(x - 43, y - 9, 87, 2, tone(sh!, -0.45)); for (let i = -42; i < 43; i += 9) s.p(x + i, y - 13, 1, 5, tone(sh!, -0.2));
  const hx = x + f * (44 + out); s.disc(hx, y - 26 - out * 0.5, 2, 2, "#101014"), s.dot(hx - 1, y - 27 - out * 0.5, "#ffffff"), s.line(hx + f * 2, y - 18 - out * 0.5, hx + f * 8, y - 20 - out * 0.5, tone(sk!, -0.6)); if (pose === 0) for (let i = 0; i < 3; i += 1) sculpt(s, [{ x: hx + f * (12 + i * 4), y: y - 8 - i * 4, rx: 8, ry: 5, a: i, c: "#7acc4c" }]);
}
function fish(s: Pix, x: number, y: number, coat: number, pose: number) {
  const c = (["#f0702c", "#f8f0e8", "#2c2c3a"] as const)[coat % 3]!; const f = pose % 2 ? -1 : 1; const [fx, fy] = [x + [-6, 8, 2, -10][pose]!, y - [46, 40, 54, 36][pose]!];
  s.drop(x + 5, y, 48, 11, 0.42); for (let j = -50; j < 44; j += 1) { const w = Math.sqrt(Math.max(0, 1 - (j / 50) ** 2)) * 52; for (let i = -Math.round(w); i <= w; i += 1) { const [px, py] = [x + i, y - 46 + j]; const u = i / 52; const v = j / 50; const rim = u * u + v * v; if (j < -40) continue; const water = j > -26; s.dot(px, py, water ? (j === -26 || j === -25 ? "#e8f8ff" : j > 30 + smooth(px, 1, 5, 3) * 4 ? (grain(px >> 1, py >> 1, 5) > 0.5 ? "#e8b87a" : grain(px >> 1, py >> 1, 6) > 0.5 ? "#c88a5a" : "#d8d8d0") : tone(mix("#7ac8dc", "#3a8ab0", (j + 26) / 60), rim > 0.86 ? -0.22 : (smooth(px, py * 2, 12, pose) - 0.5) * 0.16)) : tone("#b8d0d8", rim > 0.84 ? 0.2 : -0.08)); } }
  for (const [dx, hh] of [[-26, 44], [-19, 32], [27, 38], [21, 24]] as const) for (let j = 0; j < hh; j += 1) { const o = Math.sin(j * 0.22 + dx) * 3; s.p(x + dx + o, y - 12 - j, 3 - (j > hh - 8 ? 1 : 0), 1, tone("#3a9a4c", j % 5 < 2 ? 0.16 : -0.08)), j % 6 === 0 && s.p(x + dx + o + (j % 12 ? 3 : -4), y - 13 - j, 4, 2, "#5ab85a"); }
  const spot = (px: number, py: number): C => (coat % 3 === 1 ? (smooth(px, py, 7, 3) > 0.54 ? "#e8502c" : c) : (px + py * 2) % 6 < 1 ? tone(c, 0.22) : c);
  sculpt(s, [{ x: fx - f * 25, y: fy - 7, rx: 13, ry: 7, a: f * 0.6, z: -4, c: tone(c, 0.15) }, { x: fx - f * 25, y: fy + 7, rx: 13, ry: 7, a: f * -0.6, z: -4, c: tone(c, 0.05) }, { x: fx - f * 2, y: fy - 12, rx: 12, ry: 7, z: -3, c: tone(c, 0.15) }, { x: fx - f * 3, y: fy, rx: 19, ry: 12.5, d: 13, c: spot }, { x: fx + f * 9, y: fy, rx: 11, ry: 10.5, z: 2, c: spot }], { line: 0.4 }); sculpt(s, [{ x: fx, y: fy + 5, rx: 8, ry: 4, a: f * 0.7, z: 14, c: tone(c, 0.25) }]); s.disc(fx + f * 13, fy - 3, 3, 3, "#f4f4f8"), s.disc(fx + f * 14, fy - 3, 1, 1, "#0c0c12"), s.p(fx + f * 19, fy + 3, 2, 1, tone(c, -0.6)); for (let i = 0; i < 4; i += 1) s.ring(fx + f * (25 + i * 2), fy - 9 - i * 8, 1 + (i % 2), 1 + (i % 2), "#e8f8ff");
  s.ring(x, y - 87, 31, 5, "#f4fcff"), s.ring(x, y - 86, 31, 5, "#a8c4d0"); for (let k = 0; k < 30; k += 1) s.veil(x - 41 + Math.sin(k / 12) * -3 + (k > 14 ? (k - 14) * 0.3 : 0), y - 64 + k, 4, 1, "#ffffff", 0.7); s.veil(x - 31, y - 73, 9, 4, "#ffffff", 0.75), s.veil(x + 34, y - 28, 3, 13, "#ffffff", 0.45);
}
function hamster(s: Pix, x: number, y: number, coat: number, pose: number) {
  const c = coat % 2 ? "#a0a6b2" : "#e0a050"; const l = "#fbf2e2"; const hx = x + [0, -3, 4, 0][pose]!; s.drop(x + 4, y, 36, 9, 0.42);
  sculpt(s, [{ x: hx - 17, y: y - 60, rx: 8, ry: 8, c }, { x: hx + 17, y: y - 60, rx: 8, ry: 8, c }, { x, y: y - 24, rx: 30, ry: 25, d: 26, c }, { x: hx, y: y - 45, rx: 26, ry: 20, z: 6, d: 22, c }, { x, y: y - 19, rx: 19, ry: 17, z: 13, c: l }, { x: hx - 13, y: y - 36, rx: 12, ry: 10, z: 13, c: l }, { x: hx + 13, y: y - 36, rx: 12, ry: 10, z: 13, c: l }], { fur: 0.22, soft: 4 }); for (const d of [-17, 17]) s.disc(hx + d, y - 60, 4, 4, "#f0b0a4");
  for (const d of [-11, 11]) s.disc(hx + d, y - 48, 3, 4, "#0e0c10"), s.p(hx + d - 2, y - 51, 2, 2, "#ffffff"), s.dot(hx + d + 1, y - 46, "#a0a0b0"); s.p(hx - 2, y - 42, 5, 3, "#f08a90"), s.p(hx, y - 39, 1, 3, "#8a5a50"), s.p(hx - 3, y - 36, 3, 1, "#8a5a50"), s.p(hx + 1, y - 36, 3, 1, "#8a5a50"); for (const d of [-1, 1]) for (let j = 0; j < 3; j += 1) s.line(hx + d * 10, y - 40 + j * 2, hx + d * 31, y - 44 + j * 5, "#ffffff"); sculpt(s, [{ x: x - 10, y: y - 23, rx: 6, ry: 5, c: "#f4b8a8" }, { x: x + 10, y: y - 23, rx: 6, ry: 5, c: "#f4b8a8" }, { x: x - 15, y: y - 1, rx: 10, ry: 4, c: "#f4b8a8" }, { x: x + 15, y: y - 1, rx: 10, ry: 4, c: "#f4b8a8" }]);
  // il seme di girasole
  sculpt(s, [{ x, y: y - 25, rx: 5, ry: 9, z: 9, c: (px) => (Math.abs(px - x) % 3 === 1 ? "#f0ece0" : "#30303a") }]); for (let i = 0; i < 9; i += 1) sculpt(s, [{ x: x - 48 + i * 12, y: y + 4 - ((i * 7) % 5), rx: 2.4, ry: 4, a: i, c: i % 2 ? "#30303a" : "#d8b070" }]);
}
function rabbit(s: Pix, x: number, y: number, coat: number, pose: number) {
  const c = (["#f4f0ea", "#9a6a44", "#30303c"] as const)[coat % 3]!; const inn = coat % 3 === 2 ? "#5a4450" : "#f0b4ac"; const eye = coat % 3 ? "#1a1014" : "#c03848"; const hy = y - 55; s.drop(x + 4, y, 40, 10, 0.42);
  [[-9, pose === 1 ? 0.1 : -0.12], [9, pose === 2 ? 1.25 : pose === 3 ? 0.5 : 0.12]].forEach(([d, a]) => { const [ex, ey] = [x + d! + Math.sin(a!) * 21, hy - 15 - Math.cos(a!) * 21]; sculpt(s, [{ x: ex, y: ey, rx: 7.5, ry: 24, a: a!, c }], { fur: 0.16 }), sculpt(s, [{ x: ex, y: ey + 1, rx: 4, ry: 18, a: a!, d: 2, c: inn }], { line: 0.1 }); });
  sculpt(s, [{ x: x + 30, y: y - 13, rx: 9, ry: 9, c: "#ffffff" }, { x, y: y - 23, rx: 31, ry: 25, d: 26, c }, { x: x - 20, y: y - 11, rx: 14, ry: 12, z: 5, c }, { x: x + 20, y: y - 11, rx: 14, ry: 12, z: 5, c }, { x, y: y - 28, rx: 16, ry: 15, z: 12, c: tone(c, 0.2) }], { fur: 0.2, soft: 4 }); sculpt(s, [{ x, y: hy, rx: 20, ry: 18, d: 18, c }, { x: x - 8, y: hy + 9, rx: 9, ry: 8, z: 8, c: tone(c, 0.16) }, { x: x + 8, y: hy + 9, rx: 9, ry: 8, z: 8, c: tone(c, 0.16) }], { fur: 0.18, soft: 4 });
  for (const d of [-1, 1]) oval(s, x + d * 12, hy - 2, 4, 5, () => eye), s.p(x + d * 12 - 2, hy - 5, 2, 2, "#ffffff"); s.p(x - 3, hy + 5, 7, 3, "#f08a96"), s.p(x, hy + 8, 1, 4, tone(c, -0.5)), s.p(x - 4, hy + 12, 9, 1, tone(c, -0.5)), s.p(x - 2, hy + 13, 5, 3, "#fffef8"), s.p(x, hy + 13, 1, 3, "#c0b8b0"); for (const d of [-1, 1]) for (let j = 0; j < 3; j += 1) s.line(x + d * 9, hy + 7 + j * 2, x + d * 29, hy + 4 + j * 5, coat % 3 ? "#e8e4dc" : "#b8b0a8"); sculpt(s, [{ x: x - 9, y: y - 2, rx: 9, ry: 5, c: tone(c, 0.14) }, { x: x + 9, y: y - 2, rx: 9, ry: 5, c: tone(c, 0.14) }], { fur: 0.1 }); sculpt(s, [{ x: x - 42, y: y + 1, rx: 17, ry: 5, a: -0.12, c: (px) => (px % 6 === 0 ? "#c8581c" : "#f08030") }]); for (let i = 0; i < 5; i += 1) s.line(x - 58, y + 2, x - 70, y - 6 + i * 4, "#5aa83c", 2);
}
function iguana(s: Pix, x: number, y: number, coat: number, pose: number) {
  const c = coat % 2 ? "#3a94a8" : "#6aa83a"; const f = pose % 2 ? -1 : 1; const b = tone(c, 0.3); s.drop(x + 3, y, 62, 9, 0.45); s.tube(x - 72, y - 17, 144, 16, "#8a5c38", 0.4); for (let i = 0; i < 26; i += 1) s.p(x - 70 + grain(i, 1, 4) * 138, y - 16 + grain(i, 2, 4) * 13, 5 + (i % 6), 1, "#5a3820"); s.line(x + f * 50, y - 14, x + f * 72, y - 40, "#8a5c38", 5); for (const [dx, dy] of [[70, -40], [64, -34], [74, -32]] as const) sculpt(s, [{ x: x + f * dx, y: y + dy, rx: 8, ry: 4, a: f * -0.6, c: "#5aa83c" }]);
  const sc = (px: number, py: number): C => { const k = (px * 0.8 + py * 0.2 + 300) % 24; const e = (px + (py >> 1 << 1)) % 3 === 0 && py % 2 === 0; return tone(k < 5 ? tone(c, -0.38) : c, e ? 0.18 : 0); };
  sculpt(s, [...Array.from({ length: 22 }, (_, i): Blob => { const k = i / 22; return { x: x - f * (24 + k * 52), y: y - 21 + Math.sin(k * 2.6) * 12, rx: 8.5 * (1 - k * 0.8), ry: 8.5 * (1 - k * 0.8), c: sc }; }), { x: x - f * 4, y: y - 26, rx: 31, ry: 14, d: 15, c: sc }, { x: x + f * 22, y: y - 32, rx: 13, ry: 12, c: sc }, { x: x + f * 36, y: y - 40, rx: 15, ry: 11, z: 3, c: sc }, { x: x + f * 47, y: y - 37, rx: 10, ry: 7.5, z: 2, c: sc }, { x: x + f * 32, y: y - 25, rx: 7, ry: 10, z: 1, c: b }], { soft: 3, line: 0.5 });
  for (let i = 0; i < 17; i += 1) { const k = i / 16; const px = x + f * (38 - k * 66); const py = y - 51 + Math.sin(k * 1.9) * 10 + k * 6; for (let j = 0; j < 8 - Math.abs(i - 6) * 0.45; j += 1) s.p(px - f * j * 0.3, py - j, 2, 1, tone(coat % 2 ? "#a8e0e8" : "#c8d86a", -j * 0.03)); }
  for (const [dx, dy] of [[20, -20], [-20, -18]] as const) sculpt(s, [{ x: x + f * dx, y: y + dy, rx: 6, ry: 10, a: f * -0.4, z: 9, c: sc }, { x: x + f * (dx + 5), y: y - 13, rx: 8, ry: 3.6, z: 10, c: b }]); s.disc(x + f * 38, y - 43, 4, 4, tone(c, -0.4)), s.disc(x + f * 38, y - 43, 3, 3, "#f0a830"), s.p(x + f * 38, y - 45, 1, 5, "#0c0c10"), s.dot(x + f * 38 - 1, y - 45, "#ffffff"), s.line(x + f * 41, y - 33, x + f * 55, y - 36, tone(c, -0.62)), s.disc(x + f * 30, y - 37, 3, 3, b), s.dot(x + f * 55, y - 40, "#101014");
}

export function petOn(s: Pix, x: number, y: number, p: Pet, pose: number, seed: number) {
  const q = ((pose % 4) + 4) % 4;
  void rnd;
  if (p.sp === "gatto") cat(s, x, y, p, q, seed);
  else if (p.sp === "cane") dog(s, x, y, p, q, seed);
  else ({ pappagallo: parrot, tartaruga: turtle, pesce: fish, criceto: hamster, coniglio: rabbit, iguana })[p.sp](s, x, y, p.coat, q);
}
