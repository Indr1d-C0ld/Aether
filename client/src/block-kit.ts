// I mobili del palazzo. Ogni appartamento si disegna partendo dal muro esterno: `i` è la distanza da quel muro, `j` l'altezza da
// terra. A destra delle scale tutto si specchia da sé, e chi scrive un mobile non ci deve pensare.
import { cat, dog, stamp } from "./folk-art.ts";
import { Pix, grain, mix, tone, type C } from "./pix.ts";

export type Live = (t: number) => void;
export type Room = { x0: number; x1: number; y0: number; y1: number; mir: boolean; lit: boolean; act: string; seed: number; wood: C; cloth: C; live: Live[]; over: Live[] };
export const LINE = new Set(["irc", "bbs", "scarica", "codice", "ansi", "scacchi", "colpo"]);
const SPINES = ["#8c2f3a", "#2f4a7c", "#2f6a50", "#b07a34", "#5a4a80", "#8a6a4a", "#a8a090", "#a04a2c"];

export function kitOf(s: Pix, r: Room) {
  const X = (i: number, w: number) => (r.mir ? r.x1 - i - w : r.x0 + i);
  /** Un rettangolo alto h, con la base a j da terra. */
  const q = (i: number, j: number, w: number, h: number, c: C) => s.p(X(i, w), r.y1 - j - h, w, h, c);
  const qg = (i: number, j: number, w: number, h: number, c: C, k = 255) => s.g(X(i, w), r.y1 - j - h, w, h, c, k);
  const veil = (i: number, j: number, w: number, h: number, c: C, k: number) => s.veil(X(i, w), r.y1 - j - h, w, h, c, k);
  /** Una scatola con la luce in alto e l'ombra dal lato delle scale. */
  const box = (i: number, j: number, w: number, h: number, c: C, d = 0.24) => (q(i, j, w, h, c), q(i, j + h - 1, w, 1, tone(c, d)), q(i, j, w, 1, tone(c, -d)), q(i + w - 1, j, 1, h, tone(c, -d * 0.8)));
  const lamp = (i: number, j: number, rad: number, c: C, k: number, sq = 1) => s.lamp(X(i, 1), r.y1 - j, rad, c, k, sq);
  const foot = (i: number, w: number) => s.shade(X(i, w) - 1, r.y1 - 2, w + 2, 2, 0.66);
  const wd = r.wood;

  // ---------------------------------------------------------------- letti
  const sheet = (i: number, y: number, w: number, c: C, head: { skin: C; hair: C } | null) => {
    q(i + 2, y, w - 3, 3, "#e8e4dc"), q(i + 2, y + 2, w - 3, 1, "#ffffff");
    q(i + 2, y + 3, 6, 2, "#f4f0e8"), q(i + 2, y + 3, 6, 1, "#c8c4d0");
    q(i + 8, y - 1, w - 9, 5, c), q(i + 8, y + 3, w - 9, 1, tone(c, 0.28)), q(i + 8, y - 1, w - 9, 1, tone(c, -0.35)), q(i + 8, y - 1, 1, 5, tone(c, 0.12));
    for (let k = 3; k < w - 10; k += 4) q(i + 8 + k, y, 1, 3, tone(c, -0.14));
    if (!head) return;
    q(i + 9, y + 4, w - 12, 2, c), q(i + 10, y + 6, w - 16, 1, tone(c, 0.24)), q(i + 9, y + 5, 1, 1, tone(c, 0.2));
    // la testa sul cuscino: gli occhi chiusi sono una riga, il naso all'insù
    const sk = tone(head.skin, -0.12);
    q(i + 2, y + 4, 7, 6, "#3a3040"), q(i + 3, y + 5, 5, 4, sk), q(i + 3, y + 5, 5, 1, tone(sk, -0.25)), q(i + 2, y + 5, 2, 5, head.hair), q(i + 3, y + 9, 5, 1, head.hair), q(i + 4, y + 10, 3, 1, tone(head.hair, 0.12));
    q(i + 5, y + 7, 2, 1, tone(sk, -0.55)), q(i + 8, y + 7, 1, 1, tone(sk, 0.08)), q(i + 7, y + 5, 1, 1, "#b05a58");
    r.over.push((t) => {
      for (let k = 0; k < 2; k += 1) {
        const z = (t / 95 + k * 14 + r.seed) % 28;
        const a = i + 8 + Math.round(z / 5 + Math.sin(z / 4));
        const b = y + 10 + Math.round(z / 2.4);
        const x = X(a, 4);
        const Y = r.y1 - b - 3;
        if (z < 25) s.self = 255, s.p(x, Y, 4, 1, "#a8b8f0"), s.p(x + 2, Y + 1, 1, 1, "#a8b8f0"), s.p(x + 1, Y + 2, 1, 1, "#a8b8f0"), s.p(x, Y + 3, 4, 1, "#a8b8f0"), s.self = 0;
      }
    });
  };
  const bed = (i: number, kind: string, c: C, head: { skin: C; hair: C } | null) => {
    if (kind === "materasso") return foot(i, 22), q(i, 0, 22, 3, "#b8b0a0"), q(i, 2, 22, 1, "#d8d0c0"), [4, 10, 16].forEach((k) => q(i + k, 0, 1, 2, "#9a9284")), sheet(i, 2, 22, c, head);
    if (kind === "ottone") {
      const b = "#d8a848";
      foot(i, 23), q(i, 0, 1, 17, b), q(i, 16, 1, 2, "#fff0b0"), q(i + 1, 14, 1, 1, b), [6, 9, 12].forEach((k) => q(i, k, 2, 1, tone(b, -0.25)));
      q(i + 22, 0, 1, 11, b), q(i + 22, 11, 1, 1, "#fff0b0"), q(i + 1, 4, 21, 1, tone(b, -0.3)), q(i + 1, 1, 21, 3, tone(c, -0.45));
      return sheet(i, 5, 23, c, head);
    }
    if (kind === "capsula") {
      foot(i, 23), box(i, 0, 23, 19, "#c8d0dc"), q(i + 1, 19, 21, 1, "#e8eef6"), q(i + 2, 3, 19, 14, "#1c2438"), q(i + 2, 3, 19, 1, "#5a6880");
      s.self = 255, q(i + 3, 16, 17, 1, "#7af0ff"), s.self = 0, lamp(i + 11, 13, 13, "#7af0ff", 0.8);
      sheet(i, 4, 21, c, head);
      return q(i + 17, 4, 4, 12, tone("#ff5aa8", -0.2)), q(i + 18, 4, 1, 12, "#ff8ac4"), q(i + 20, 4, 1, 12, "#8c2c5c");
    }
    foot(i, 22), q(i + 1, 0, 1, 3, tone(wd, -0.3)), q(i + 20, 0, 1, 3, tone(wd, -0.3)), box(i, 2, 22, 3, wd), box(i, 2, 2, 11, tone(wd, -0.06)), q(i, 13, 2, 1, tone(wd, 0.35));
    sheet(i, 5, 22, c, head);
  };
  const nightstand = (i: number) => (box(i, 0, 6, 7, tone(wd, -0.1)), q(i + 2, 3, 2, 1, "#e0c070"), q(i + 2, 7, 1, 3, "#c0a060"), q(i + 1, 10, 3, 2, r.lit ? "#ffdca0" : "#8a7a68"));

  // ---------------------------------------------------------------- cucina
  const kitchen = (i: number, rich: boolean) => {
    const c = [0x4a7a78, 0x8a5a44, 0xb8b0a0, 0x5a6a94, 0x7a8a4a][r.seed % 5]!;
    foot(i, 21);
    s.tiles(X(i, 21), r.y1 - 22, 21, 10, "#c8ccc8", { s: 3, gap: "#9aa0a4", seed: r.seed });
    box(i, 0, 14, 11, c), q(i, 11, 14, 1, "#e0dcd0"), q(i, 10, 14, 1, tone(c, -0.4)), q(i + 7, 1, 1, 8, tone(c, -0.35)), q(i + 5, 7, 1, 1, "#f0e0a0"), q(i + 9, 7, 1, 1, "#f0e0a0");
    q(i + 8, 12, 5, 1, "#2a2c38"), q(i + 9, 13, 4, 3, "#b8bcc8"), q(i + 9, 15, 4, 1, "#e8ecf4"), q(i + 13, 14, 1, 1, "#3a3c48");
    q(i + 2, 12, 3, 1, "#8a90a0"), q(i + 3, 13, 1, 3, "#c8ccd8"), q(i + 3, 15, 2, 1, "#c8ccd8");
    const fr = ["#e8ecf0", "#c84838", "#8ac0b0", "#e8d8a8"][(r.seed >> 3) % 4]!;
    box(i + 15, 0, 7, 21, fr, 0.2), q(i + 15, 13, 7, 1, tone(fr, -0.4)), q(i + 16, 9, 1, 3, "#5a6078"), q(i + 16, 15, 1, 3, "#5a6078"), q(i + 18, 17, 2, 2, SPINES[r.seed % 8]!);
    box(i, 23, 13, 1, tone(wd, 0.05));
    for (let k = 0; k < 6; k += 1) q(i + 1 + k * 2, 24, 1 + (k % 2), 2 + (Math.floor(grain(k, r.seed) * 3) % 3), ["#c84838", "#e0b048", "#5a9a6a", "#d8d0c0", "#7a5ab0", "#e08a4a"][(k + r.seed) % 6]!);
    if (rich) for (let k = 0; k < 4; k += 1) q(i + 1 + k * 3, 19, 1, 3, "#3a3c48"), q(i + k * 3, 17, 3, 2, ["#b87a44", "#4a4e5c", "#b87a44", "#8a90a0"][k]!);
    if (r.act === "cucina") {
      r.live.push((t) => { for (let k = 0; k < 4; k += 1) { const z = (t / 90 + k * 5) % 20; veil(i + 10 + Math.round(Math.sin(z / 3 + k)), 16 + z, 2, 1, "#e8f0ff", 0.42 * (1 - z / 20)); } });
      s.self = 255, q(i + 9, 12, 4, 1, "#5ab0ff"), s.self = 0, lamp(i + 11, 14, 10, "#ff9a4a", 0.5);
    }
  };

  // ---------------------------------------------------------------- tavoli e macchine
  const chair = (i: number, c: C = "#3a4460") => (q(i - 3, 0, 1, 5, tone(c, -0.4)), q(i + 3, 0, 1, 5, tone(c, -0.4)), q(i - 3, 5, 7, 2, c), q(i - 3, 6, 7, 1, tone(c, 0.3)), q(i + 4, 5, 1, 9, tone(c, -0.1)), q(i + 4, 13, 1, 1, tone(c, 0.35)));
  /** Lo schermo: righe che scorrono, del colore di quello che ci si fa. */
  const screen = (i: number, j: number, w: number, h: number, c: C, on: boolean, kind = r.act) => {
    qg(i, j, w, h, on ? tone(c, -0.72) : "#1a2030", on ? 255 : 60);
    if (!on) return q(i, j + h - 1, 2, 1, "#3a4460");
    lamp(i + (w >> 1), j + 2, 17, c, 0.55);
    r.live.push((t) => {
      s.self = 255;
      const n = Math.floor(t / 240);
      if (kind === "scacchi") for (let a = 0; a < w; a += 1) for (let b = 0; b < h; b += 1) q(i + a, j + b, 1, 1, (a + b) % 2 ? tone(c, -0.6) : tone(c, 0.05));
      else if (kind === "scarica") q(i + 1, j + 1, w - 2, 1, tone(c, -0.5)), q(i + 1, j + 1, 1 + Math.floor((t / 700) % (w - 2)), 1, tone(c, 0.3)), q(i + 1, j + h - 2, w - 3, 1, c);
      else if (kind === "ansi") for (let a = 0; a < w; a += 1) for (let b = 0; b < h; b += 1) grain(a, b, n >> 3) < 0.55 && q(i + a, j + b, 1, 1, ["#ff2bd6", "#2ef2ff", "#ffb000", "#39ff88"][Math.floor(grain(b, a, 3) * 4)]!);
      else for (let b = 0; b < h; b += 1) { const l = 1 + Math.floor(grain(b + n, 5, r.seed) * (w - 1)); q(i, j + h - 1 - b, l, 1, b === (h - 1) ? tone(c, 0.35) : tone(c, -0.15)); }
      s.self = 0;
    });
  };
  const INK: Record<string, C> = { irc: "#39ff88", bbs: "#ffb000", scarica: "#2ef2ff", codice: "#9ad8ff", ansi: "#ff2bd6", scacchi: "#ffe0a0", colpo: "#ff4a62" };
  const desk = (i: number, w: number, c: C = wd, h = 10) => (foot(i, w), q(i + 1, 0, 1, h, tone(c, -0.35)), q(i + w - 2, 0, 1, h, tone(c, -0.35)), box(i + w - 6, 3, 4, h - 3, tone(c, -0.12)), q(i + w - 5, h - 3, 2, 1, "#e0c070"), q(i, h, w, 2, c), q(i, h + 1, w, 1, tone(c, 0.3)), q(i, h - 1, w, 1, tone(c, -0.45)));
  const crt = (i: number, j: number, on: boolean, c: C, body: C = "#cfc8b4") => (box(i, j, 10, 8, body, 0.22), q(i + 9, j + 1, 2, 5, tone(body, -0.28)), q(i + 2, j - 1, 6, 1, tone(body, -0.4)), screen(i + 1, j + 2, 7, 5, c, on), q(i + 1, j + 1, 2, 1, on ? "#39ff88" : "#6a6458"));
  /** Scrivania e computer: chi ci lavora sta a i+18, voltato verso il muro esterno. */
  const comp = (i: number, on: boolean) => {
    desk(i, 14), crt(i + 1, 13, on, INK[r.act] ?? "#39ff88"), q(i + 10, 12, 4, 1, "#e8e4d8"), q(i + 11, 13, 2, 1, "#a8a498");
    q(i + 2, 0, 5, 8, "#b8b2a0"), q(i + 2, 7, 5, 1, "#e0dccc"), q(i + 3, 4, 3, 1, "#3a3c48"), q(i + 3, 2, 1, 1, on ? "#39ff88" : "#5a5648");
    chair(i + 18);
  };
  const bench = (i: number, on: boolean) => {
    desk(i, 15, "#8a7a5a"), q(i, 12, 15, 1, "#3a7a5a"), box(i + 1, 13, 6, 5, "#3a4a5c"), q(i + 2, 15, 3, 2, on ? "#39ff88" : "#1a3028"), q(i + 8, 13, 4, 1, "#2f8a4a"), q(i + 9, 14, 1, 1, "#e0c070"), q(i + 13, 13, 1, 4, "#8a90a0");
    box(i, 22, 14, 1, "#6a5a44");
    for (let k = 0; k < 4; k += 1) box(i + 1 + k * 3, 23, 2, 3, ["#c84838", "#e0b048", "#4a7ab0", "#5a9a6a"][(k + r.seed) % 4]!);
    chair(i + 19, "#6a5040");
    if (on) r.live.push((t) => { if (Math.floor(t / 130) % 7 < 3) { s.self = 255, q(i + 10, 14, 1, 1, "#ffffff"), s.self = 0; for (let k = 0; k < 7; k += 1) s.beam(X(i + 8 + k, 1), r.y1 - 15 - (k % 3), "#ffb060", 0.5); } veil(i + 10, 16 + ((t / 100) % 8), 1, 1, "#d0d8e8", 0.4); });
  };
  const synth = (i: number, on: boolean) => {
    foot(i, 16), q(i + 2, 0, 1, 9, "#3a3c48"), q(i + 13, 0, 1, 9, "#3a3c48"), q(i + 3, 4, 10, 1, "#3a3c48"), box(i, 9, 16, 4, "#2a2c3c"), q(i + 1, 9, 14, 2, "#f0ece0");
    for (let k = 0; k < 7; k += 1) q(i + 2 + k * 2, 10, 1, 1, "#15121c");
    q(i + 1, 12, 3, 1, "#ff2bd6"), q(i + 5, 12, 1, 1, "#39ff88"), box(i + 1, 15, 13, 3, "#3a3444"), q(i + 2, 14, 1, 1, "#3a3c48"), q(i + 12, 14, 1, 1, "#3a3c48"), [0, 1, 2, 3].forEach((k) => q(i + 3 + k * 3, 16, 1, 1, "#ffb000"));
    box(i + 16, 0, 5, 14, "#2c2634"), s.disc(X(i + 18, 1), r.y1 - 4, 1.6, 1.6, "#15121c"), s.disc(X(i + 18, 1), r.y1 - 9, 1.6, 1.6, "#5a5468");
    if (on) r.live.push((t) => { s.self = 255; for (let k = 0; k < 5; k += 1) q(i + 7 + k, 12, 1, 1, Math.sin(t / 130 + k * 1.7) > 0 ? "#39ff88" : "#1a4a30"); s.self = 0; });
  };
  const radio = (i: number, on: boolean) => {
    desk(i, 13), box(i + 1, 12, 11, 7, "#7a4a2c"), q(i + 2, 14, 5, 4, "#c89a58"), [0, 1].forEach((k) => q(i + 2, 15 + k * 2, 5, 1, "#8a6030")), s.disc(X(i + 10, 1), r.y1 - 16, 1.6, 1.6, "#f0d890"), q(i + 3, 19, 1, 9, "#8a90a0"), q(i + 4, 27, 1, 3, "#8a90a0");
    chair(i + 17, "#7a4a30");
    if (on) qg(i + 9, 17, 3, 1, "#ffd880"), lamp(i + 9, 17, 14, "#ffb060", 0.6), r.live.push((t) => { for (let k = 0; k < 3; k += 1) { const z = (t / 160 + k * 4) % 12; veil(i + 2 - z / 3, 20 + z, 1, 1, "#ffe0a0", 0.5 * (1 - z / 12)); } });
  };
  /** Televisione e poltrona: chi guarda sta a i+17. */
  const tv = (i: number, on: boolean, seat: C = r.cloth) => {
    foot(i, 9), box(i, 0, 9, 7, tone(wd, -0.15)), q(i + 1, 2, 3, 3, "#1a1620"), box(i, 7, 9, 8, "#5a3a28"), q(i + 3, 15, 1, 4, "#a8b0c0"), q(i + 5, 15, 1, 3, "#a8b0c0"), qg(i + 1, 8, 6, 6, on ? "#8ab8e8" : "#1c2434", on ? 255 : 60);
    if (on) lamp(i + 8, 11, 34, "#8ac0ff", 0.7), r.live.push((t) => { s.self = 255; const n = Math.floor(t / 900); q(i + 1, 8, 6, 6, ["#7ab0e8", "#e8b070", "#5a8a5a", "#c86a8a"][Math.floor(grain(n, 2, r.seed) * 4)]!), q(i + 2, 9, 2 + (n % 3), 3, "#20283c"), q(i + 1, 12, 6, 1, "#e0f0ff"); s.self = 0; });
    foot(i + 11, 12), box(i + 11, 0, 12, 6, tone(seat, -0.12)), box(i + 20, 0, 4, 14, seat), q(i + 11, 6, 10, 1, tone(seat, 0.25)), box(i + 11, 4, 2, 5, tone(seat, 0.06));
  };
  const sofa = (i: number, c: C) => (foot(i, 21), box(i, 6, 21, 8, tone(c, -0.08)), q(i + 10, 7, 1, 6, tone(c, -0.35)), box(i + 1, 1, 19, 6, c), q(i + 10, 2, 1, 4, tone(c, -0.35)), box(i - 1, 1, 3, 9, tone(c, 0.08)), box(i + 19, 1, 3, 9, tone(c, 0.08)), q(i + 3, 7, 4, 4, "#ffb000"), q(i + 3, 10, 4, 1, "#ffe080"));

  // ---------------------------------------------------------------- le passioni
  const books = (i: number) => {
    foot(i, 13), box(i, 0, 13, 27, tone(wd, -0.2));
    for (let k = 0; k < 4; k += 1) { q(i + 1, 1 + k * 6 + (k ? 1 : 0), 11, 5, "#1e1620"); let a = 0; while (a < 10) { const w = 1 + Math.floor(grain(a, k, r.seed) * 1.6); const h = 3 + Math.floor(grain(a, k + 9, r.seed) * 2.4); q(i + 1 + a, 1 + k * 6 + (k ? 1 : 0), Math.min(w, 11 - a), h, SPINES[Math.floor(grain(a, k + 3, r.seed) * 8)]!); a += w; } }
  };
  const plants = (i: number) => {
    foot(i, 14);
    box(i, 8, 14, 1, tone(wd, 0.1)), q(i + 1, 0, 1, 8, tone(wd, -0.3)), q(i + 12, 0, 1, 8, tone(wd, -0.3)), box(i, 0, 14, 1, tone(wd, -0.1));
    const pot = (a: number, b: number, h: number, c: C) => { box(i + a, b, 4, 3, "#b8603c"), Array.from({ length: h }, (_, k) => q(i + a + 1 + (k % 2 ? 1 : 0) - (k % 3 === 2 ? 1 : 0), b + 3 + k, 2 + (k % 2), 1, tone(c, k / h * 0.4 - 0.15))); };
    pot(0, 9, 7, "#3f8f4c"), pot(5, 9, 11, "#2f7a5a"), pot(10, 9, 5, "#6aa040"), pot(2, 1, 4, "#4a9a5a"), pot(8, 1, 4, "#8ab04a"), q(i + 6, 20, 2, 1, "#ff7a9a"), q(i + 1, 16, 1, 1, "#ffd23d");
  };
  const catTree = (i: number, live = true) => {
    const c: C = ["#e09a4a", "#5a5a6a", "#e8e0d4", "#3a3440"][r.seed % 4]!;
    foot(i, 10), box(i, 0, 10, 2, "#a89070"), q(i + 4, 2, 2, 12, "#d8c49a"), [4, 7, 10].forEach((k) => q(i + 4, k, 2, 1, "#b8a078")), box(i, 14, 10, 2, "#a89070");
    if (live) r.live.push((t) => cat(s, X(i + 1, 9), r.y1 - 16, c, !["gatto", "cena"].includes(r.act), Math.sin(t / 900 + r.seed) > 0.5 ? 1 : 0));
  };
  const dogBed = (i: number, there: boolean) => {
    foot(i, 13), box(i, 0, 13, 3, "#8c4a5c"), q(i + 1, 2, 11, 1, "#d8a0a8");
    if (there) r.live.push((t) => stamp(s, `dg${r.seed % 3}${Math.floor(t / 400) % 2}`, X(i + 6, 1), r.y1 - 2, r.mir, (p, x, y) => dog(p, x - 6, y, Math.floor(t / 400) % 2, 1, ["#b07a48", "#4a4450", "#d8c8a8"][r.seed % 3]!)));
  };
  const weights = (i: number) => (foot(i, 17), q(i, 9, 17, 1, "#c8ccd8"), [0, 2, 13, 15].forEach((k) => box(i + k, k % 13 ? 7 : 6, 2, k % 13 ? 5 : 7, "#2a2c38")), q(i + 4, 0, 1, 9, "#5a6078"), q(i + 12, 0, 1, 9, "#5a6078"), box(i + 3, 0, 11, 2, "#a83040"));
  const wheels = (i: number, c: C) => {
    const w = (a: number) => s.ring(X(i + a, 1), r.y1 - 5, 4.4, 4.4, "#22202c");
    w(4), w(15), s.line(X(i + 4, 1), r.y1 - 5, X(i + 8, 1), r.y1 - 11, c), s.line(X(i + 8, 1), r.y1 - 11, X(i + 14, 1), r.y1 - 11, c), s.line(X(i + 9, 1), r.y1 - 5, X(i + 14, 1), r.y1 - 11, c), s.line(X(i + 15, 1), r.y1 - 5, X(i + 14, 1), r.y1 - 13, c), q(i + 7, 12, 4, 1, "#2a2030"), q(i + 13, 14, 4, 1, "#c8ccd8");
  };
  const guitar = (i: number) => (foot(i, 13), box(i + 5, 0, 8, 10, "#2a2632"), q(i + 6, 1, 6, 6, "#4a4458"), q(i + 6, 8, 1, 1, "#ff3355"), q(i + 9, 8, 2, 1, "#c8ccd8"), box(i, 1, 5, 7, "#c0502c"), q(i + 1, 4, 3, 2, "#1a1218"), q(i + 2, 8, 1, 12, "#6a4430"), q(i + 1, 19, 3, 2, "#2a1c18"));
  const mic = (i: number) => (foot(i, 9), q(i + 4, 0, 1, 18, "#8a90a0"), q(i + 2, 0, 5, 1, "#5a6078"), q(i + 3, 18, 3, 3, "#3a3c48"), q(i + 3, 20, 2, 1, "#c8ccd8"));
  const cards = (i: number, chess: boolean) => (foot(i, 13), q(i + 6, 0, 2, 8, tone(wd, -0.3)), q(i + 3, 0, 8, 1, tone(wd, -0.2)), box(i, 8, 13, 2, chess ? wd : "#2f7a4c"), chess ? Array.from({ length: 5 }, (_, k) => q(i + 1 + k * 2 + (k > 2 ? 2 : 0), 10, 1, 2 + (k % 2), k < 3 ? "#f0e8d8" : "#2a2030")) : [2, 5, 9].forEach((k) => q(i + k, 10, 2, 1, "#f4f0e8")));
  const cabMini = (i: number, on: boolean) => {
    foot(i, 11), box(i, 0, 11, 24, "#5a2c8c"), q(i, 21, 11, 3, "#ff2bd6"), q(i + 1, 22, 9, 1, "#ffd0f4"), q(i, 9, 11, 2, "#2a1c48"), q(i + 2, 11, 1, 1, "#ff3355"), q(i + 7, 11, 1, 1, "#ffb000"), qg(i + 2, 13, 7, 6, "#101a38");
    lamp(i + 5, 16, 15, "#c07aff", 0.5), r.live.push((t) => { s.self = 255; for (let k = 0; k < 3; k += 1) q(i + 3 + ((Math.floor(t / 300) + k * 2) % 5), 17 - (k % 2), 1, 1, "#ff5a8a"); q(i + 3 + Math.floor(2 + 2 * Math.sin(t / 500)), 13, 2, 1, on ? "#ffffff" : "#5ae0ff"); s.self = 0; });
  };
  const tripod = (i: number) => (q(i + 4, 9, 1, 9, "#3a3c48"), s.line(X(i + 4, 1), r.y1 - 9, X(i + 1, 1), r.y1 - 1, "#3a3c48"), s.line(X(i + 4, 1), r.y1 - 9, X(i + 8, 1), r.y1 - 1, "#3a3c48"), box(i + 1, 18, 7, 5, "#22202c"), q(i, 19, 1, 3, "#8ab0d0"), q(i + 5, 23, 2, 1, "#5a5c6c"));
  const cart = (i: number) => (foot(i, 11), q(i, 0, 1, 12, "#d8a848"), q(i + 10, 0, 1, 12, "#d8a848"), q(i, 4, 11, 1, "#e8c880"), q(i, 10, 11, 1, "#e8c880"), [1, 3, 6, 8].forEach((k, n) => q(i + k, 11, 2, 4 + (n % 2), ["#2f7a4c", "#b8703c", "#8c2f3a", "#d8e0e8"][n]!)), [2, 5, 8].forEach((k) => q(i + k, 5, 2, 2, "#c8dce8")));

  // ---------------------------------------------------------------- alle pareti
  const poster = (i: number, j: number, w: number, h: number, k: number) => {
    const c = ["#c8443c", "#2c5a8c", "#e0a030", "#3a7a5a", "#7a3c8c", "#1c2440"][k % 6]!;
    q(i, j, w, h, c), q(i, j + h - 1, w, 1, tone(c, 0.3)), q(i, j, w, 1, tone(c, -0.35));
    if (k % 3 === 0) s.disc(X(i + (w >> 1), 1), r.y1 - j - h * 0.55, w * 0.26, w * 0.26, "#ffe0a0"), q(i + 1, j + 1, w - 2, 1, "#f4e8d0");
    else if (k % 3 === 1) q(i + 2, j + 2, w - 5, h - 5, tone(c, 0.35)), q(i + 3, j + 3, 2, h - 7, "#15121c"), q(i + 1, j + 1, w - 3, 1, "#ffffff");
    else [0, 1, 2].forEach((n) => q(i + 1 + n, j + 2 + n * 2, w - 3 - n, 1, "#fff0c8"));
  };
  const frames = (i: number, n: number) => { for (let k = 0; k < n; k += 1) { const h = 4 + (k % 2); q(i + k * 6, 23 + (k % 2), 5, h, "#c0a060"), q(i + 1 + k * 6, 24 + (k % 2), 3, h - 2, ["#6a94b8", "#8a6a4a", "#5a8a5a", "#b88a94"][(k + r.seed) % 4]!); } };
  const photos = (i: number, w: number) => { for (let a = 0; a < w; a += 1) q(i + a, 28 - Math.round(Math.sin((a / w) * Math.PI) * 2), 1, 1, "#d8d0c0"); for (let a = 2; a < w - 3; a += 5) q(i + a, 23 - Math.round(Math.sin((a / w) * Math.PI) * 2), 3, 4, "#f0ece0"), q(i + a, 24 - Math.round(Math.sin((a / w) * Math.PI) * 2), 3, 2, ["#5a7a9c", "#c87a5a", "#4a4458"][(a + r.seed) % 3]!); };
  const map = (i: number) => { box(i, 20, 18, 11, "#2c5a78", 0.3); for (let a = 1; a < 17; a += 1) for (let b = 1; b < 10; b += 1) grain(a >> 1, b >> 1, 77) > 0.56 && q(i + a, 20 + b, 1, 1, "#8ab86a"); [[4, 6], [9, 4], [13, 7]].forEach(([a, b]) => q(i + a!, 20 + b!, 1, 1, "#ff3355")); };
  const vinyl = (i: number) => { box(i, 20, 16, 1, wd); for (let k = 0; k < 8; k += 1) q(i + 1 + k * 2, 21, 2, 6, SPINES[(k * 3 + r.seed) % 8]!), q(i + 1 + k * 2, 26, 1, 1, "#f0e8d8"); box(i, 28, 16, 1, wd); s.disc(X(i + 4, 1), r.y1 - 31, 2.4, 2.4, "#1a1620"), q(i + 4, 30, 1, 1, "#ff5a3a"); };
  const neonSign = (i: number) => {
    lamp(i + 8, 26, 26, "#ff2bd6", 0.75), s.self = 255;
    // un fulmine e un arco: niente parole
    [[2, 30, 2], [3, 29, 2], [4, 28, 4], [6, 27, 2], [5, 26, 2], [4, 25, 2]].forEach(([a, b, w]) => q(i + a!, b!, w!, 1, "#ff7ae4")), [[10, 24, 5], [9, 25, 1], [15, 25, 1], [8, 26, 1], [16, 26, 1], [8, 27, 1], [16, 27, 1], [9, 28, 1], [15, 28, 1], [10, 29, 5]].forEach(([a, b, w]) => q(i + a!, b!, w!, 1, "#5af4ff"));
    s.self = 0;
  };
  const clock = (i: number, j: number) => (s.disc(X(i, 1), r.y1 - j, 2.6, 2.6, "#5a4030"), s.disc(X(i, 1), r.y1 - j, 1.8, 1.8, "#f0ece0"), q(i, j, 1, 2, "#2a2030"));

  // ---------------------------------------------------------------- cose che si comprano
  const armchair = (i: number, c: C) => (foot(i, 14), box(i + 1, 0, 12, 6, tone(c, -0.1)), box(i + 9, 0, 5, 15, c), q(i + 10, 14, 3, 1, tone(c, 0.4)), box(i, 4, 3, 6, tone(c, 0.1)), q(i + 1, 6, 9, 1, tone(c, 0.3)));
  const hammock = (i: number) => { q(i, 0, 1, 20, tone(wd, -0.2)), q(i + 20, 0, 1, 20, tone(wd, -0.2)); for (let a = 1; a < 20; a += 1) { const y = Math.round(17 - Math.sin((a / 20) * Math.PI) * 10); q(i + a, y, 1, 3, a % 4 < 2 ? "#e8b04a" : "#c8503c"), q(i + a, y + 2, 1, 1, "#ffe0a0"); } };
  const boxes = (i: number) => (foot(i, 18), box(i, 0, 10, 8, "#b8894e"), q(i + 4, 0, 2, 8, "#d8b880"), box(i + 11, 0, 8, 6, "#a87a44"), q(i + 14, 0, 2, 6, "#d8b880"), box(i + 2, 8, 8, 6, "#c09858"), q(i + 5, 8, 2, 6, "#e0c890"), q(i + 13, 6, 5, 1, "#d8b880"));
  const ficus = (i: number) => { foot(i, 8), box(i + 2, 0, 5, 5, "#b8603c"), q(i + 4, 5, 1, 9, "#6a4430"); [[1, 11, 7, 4], [0, 14, 8, 4], [2, 18, 6, 3], [3, 21, 3, 1]].forEach(([a, b, w, h], k) => (q(i + a!, b!, w!, h!, ["#2f7a48", "#3f9a58", "#58b468", "#7ad080"][k]!), q(i + a! + 1, b! + h! - 1, 2, 1, "#8ae08a"))); };
  const lava = (i: number) => { foot(i, 8), box(i + 1, 0, 7, 7, wd), q(i + 3, 7, 3, 2, "#c0a060"), qg(i + 3, 9, 3, 8, "#5a1c6a"), q(i + 3, 17, 3, 1, "#c0a060"), lamp(i + 4, 13, 20, "#ff5aa0", 0.7), r.live.push((t) => { s.self = 255; for (let k = 0; k < 3; k += 1) { const z = (Math.sin(t / 1500 + k * 2.1) + 1) * 3; q(i + 3 + (k % 2), 9 + Math.round(z), 2, 2, k ? "#ff7a4a" : "#ff4a9a"); } s.self = 0; }); };
  const tank = (i: number) => {
    foot(i, 13), box(i, 0, 13, 7, tone(wd, -0.2)), qg(i, 7, 13, 10, "#1c5a88", 220), q(i, 17, 13, 1, "#3a3c48"), q(i, 7, 13, 1, "#c8b080"), q(i + 2, 8, 1, 4, "#3fae6a"), q(i + 3, 8, 1, 6, "#2f8a58"), q(i + 10, 8, 1, 3, "#3fae6a"), lamp(i + 6, 12, 20, "#4ab8ff", 0.65);
    r.live.push((t) => { s.self = 255; for (let k = 0; k < 3; k += 1) { const z = Math.sin(t / (1300 + k * 400) + k * 2); q(i + 6 + Math.round(z * 4), 9 + k * 2, 2, 1, ["#ffb02a", "#ff5a8a", "#e8f0ff"][k]!); } q(i + 11, 9 + (Math.floor(t / 200) % 7), 1, 1, "#c8f0ff"); s.self = 0; });
  };
  const vending = (i: number) => { foot(i, 11), box(i, 0, 11, 26, "#c02c3c"), qg(i + 1, 8, 7, 15, "#e8f4ff", 230), lamp(i + 4, 15, 22, "#d8ecff", 0.6); for (let a = 0; a < 3; a += 1) for (let b = 0; b < 4; b += 1) q(i + 1 + a * 2 + (a ? 1 : 0), 9 + b * 3 + (b ? 1 : 0), 1, 2, ["#ff5a3a", "#3a8aff", "#3fae6a", "#ffb000"][(a + b) % 4]!); q(i + 9, 14, 1, 4, "#1a1620"), q(i + 2, 2, 6, 3, "#1a1620"); };
  const threeScreens = (i: number) => { desk(i, 17, "#3a4258"); for (const [a, b, c] of [[0, 13, "#2ef2ff"], [6, 13, "#39ff88"], [3, 20, "#ff2bd6"]] as const) box(i + a, b, 6, 6, "#22242e"), screen(i + a + 1, b + 1, 4, 4, c, true, a === 6 ? "irc" : a ? "codice" : "scarica"); q(i + 12, 12, 5, 1, "#c8ccd8"), box(i + 13, 0, 3, 8, "#1a1c26"), chair(i + 21, "#8c2c5c"); };
  const camping = (i: number) => (foot(i, 13), s.line(X(i + 2, 1), r.y1 - 1, X(i + 10, 1), r.y1 - 9, "#8a90a0"), s.line(X(i + 10, 1), r.y1 - 1, X(i + 2, 1), r.y1 - 9, "#8a90a0"), box(i, 9, 13, 2, "#4a8a7a"), box(i + 2, 11, 7, 4, "#c8c0ac"), screen(i + 3, 12, 5, 2, "#39ff88", true, "irc"), chair(i + 17, "#4a8a7a"));
  const canary = (i: number) => { q(i + 3, 22, 1, 10, "#8a90a0"), q(i, 14, 7, 1, "#d8a848"), q(i, 21, 7, 1, "#d8a848"), [0, 2, 4, 6].forEach((k) => q(i + k, 15, 1, 6, "#d8a848")); r.live.push((t) => q(i + 2 + (Math.floor(t / 1700) % 2), 16, 2, 2, "#ffe23d")); };
  const bot = (from: number, to: number) => r.live.push((t) => { const n = to - from; const z = (t / 90) % (2 * n); const a = from + (z < n ? z : 2 * n - z); stamp(s, "aspira", X(Math.round(a), 1), r.y1, false, (p, x, y) => (p.p(x - 5, y - 3, 10, 3, "#3a4050"), p.p(x - 4, y - 4, 8, 1, "#6a7288"), p.p(x - 1, y - 4, 2, 1, "#39ff88"))); });
  const petCat = (i: number) => r.live.push((t) => cat(s, X(i, 9), r.y1, "#5a5a6a", Math.floor(t / 9000) % 3 > 0, Math.sin(t / 700) > 0.4 ? 1 : 0));

  return { X, q, qg, veil, box, lamp, bed, nightstand, kitchen, chair, comp, bench, synth, radio, tv, sofa, books, plants, catTree, dogBed, weights, wheels, guitar, mic, cards, cabMini, tripod, cart, poster, frames, photos, map, vinyl, neonSign, clock, armchair, hammock, boxes, ficus, lava, tank, vending, threeScreens, crt, camping, canary, bot, petCat, screen, mixC: mix };
}
export type FlatKit = ReturnType<typeof kitOf>;
