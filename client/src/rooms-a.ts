// Le prime quindici stanze dei mestieri. Ogni funzione monta la sua scena: luce, pareti, pavimento, mobili, quello che si
// muove e i posti dove sta la gente. Il centro della stanza sta in 180 pixel, il resto si ripete ai lati finché c'è parete.
import { F, LEDS, PLACE_H, blink, type RoomKit } from "./room-kit.ts";
import { grain, mix, smooth, tone, type C } from "./pix.ts";
import { KNOWN_TOWNS } from "./towns-art.ts";

const H = PLACE_H;
export type Room = (k: RoomKit) => void;

export const casino: Room = (k) => {
  const { m, p, g, at, sides, text, disc, box, line, ball, lit, live } = k;
  k.amb("#ffc08c", 0.4, "#ff9a88", 0.38), k.paper("#581630", "#7c2444"), k.wains("#5e2c1e", 28), k.cornice("#9a7030");
  k.floor("carpet", "#7a1c34", "#481026", "#d8a040");
  for (const x of [m - 47, m + 47]) k.sconce(x, 44, "#ffc070", 0.9);
  // l'insegna, con i semi delle carte
  box(m - 34, 14, 68, 21, "#1c0a18", 0.3), k.neon(m - 23, 20, "CASINO", "#ff3d8a", 2);
  const suit = (x: number, y: number, r: string[], c: C) => k.s.art(x, y, r, { "#": c });
  suit(m - 32, 21, ["..#..", ".###.", "#####", "#####", "..#..", ".###."], "#d8dce8"), suit(m + 27, 21, [".#.#.", "#####", "#####", ".###.", "..#.."], "#ff3d5a");
  // le macchinette
  sides(56, 24, (x, i) => {
    at(F + 5, () => {
      const c = ["#6a2a8a", "#a82840", "#1f5a8a", "#a8661c"][i % 4]!;
      k.shadow(x, F + 5, 20), box(x, F - 38, 20, 43, c, 0.28), p(x + 1, F - 45, 18, 8, tone(c, -0.3)), g(x + 2, F - 44, 16, 6, lit ? tone(c, 0.55) : tone(c, -0.5), lit ? 255 : 0), lit && ((k.s.self = 255), text(x + 6, F - 43, ["777", "BAR", "WIN"][i % 3]!, "#5a1020"), (k.s.self = 0));
      p(x + 2, F - 33, 16, 12, "#c0a050"), p(x + 3, F - 32, 14, 10, "#0c0a14"), box(x + 1, F - 18, 18, 5, tone(c, 0.12), 0.3), [0, 1, 2].forEach((q) => g(x + 3 + q * 5, F - 17, 3, 2, ["#ffd23d", "#ff5a6a", "#4ad890"][q]!, lit ? 220 : 0)), p(x + 4, F - 5, 12, 4, "#15101c"), p(x + 4, F - 1, 12, 2, "#c0a050"), p(x + 20, F - 28, 2, 10, "#c8ccd8"), k.ball(x + 21, F - 30, 2, "#e8384a");
    });
    if (!lit) return;
    k.s.lamp(x + 10, F - 28, 24, ["#c070ff", "#ff6a7a", "#60b8ff", "#ffb050"][i % 4]!, 0.55);
    live.push((t) => {
      for (let q = 0; q < 3; q += 1) { const spin = (Math.floor(t / 900) + i * 3) % 7 < 3 && (t / 900) % 1 < 0.4 + q * 0.2; g(x + 4 + q * 4 + (q ? 1 : 0), F - 31, 4, 8, "#f0ece0"); const o = spin ? Math.floor(t / 50 + q * 2) % 8 : 3; g(x + 5 + q * 4 + (q ? 1 : 0), F - 31 + o, 2, Math.min(3, 8 - o), ["#d8283c", "#1f8a52", "#e0a020", "#5a3aa0"][(q + i + (spin ? Math.floor(t / 90) : Math.floor(t / 6300) * (q + 1))) % 4]!); }
      for (let q = 0; q < 6; q += 1) g(x + 1 + q * 3.4, F - 46, 2, 1, (q + Math.floor(t / 160)) % 3 ? "#8a5a20" : "#fff0b0");
    });
    i % 3 !== 2 && k.stool(x + 10, F + 17, "#b02c4c", 11), i % 3 !== 2 && k.spot(x + 10, F + 17, "chair", x > m ? 1 : -1, {}, 5);
  });
  // il tavolo della roulette
  const y = F + 15;
  at(F + 34, () => {
    k.s.drop(m, F + 33, 56, 7, 0.4);
    for (const x of [m - 36, m + 30]) box(x, y + 6, 7, 13, "#4a2418", 0.3), p(x - 2, y + 17, 11, 2, "#33180f");
    disc(m, y + 4, 57, 8, "#3a1a10"), disc(m, y + 1, 57, 8, "#7a4226"), disc(m, y, 57, 8, "#a8663a"), disc(m, y, 53, 6, "#0f5a38"), disc(m, y, 52, 5, "#178a54");
    for (let r = 0; r < 3; r += 1) for (let i = 0; i < 9; i += 1) p(m - 2 + i * 5 + r, y - 4 + r * 3, 4, 2, (i + r) % 2 ? "#c82c3c" : "#1a1420");
    for (let i = 0; i < 4; i += 1) p(m - 3 + i, y - 5 + i * 3, 46, 1, "#8ad8b0");
    disc(m - 29, y + 1, 17, 6, "#4a2414"), disc(m - 29, y - 1, 16, 5, "#8a4e2a"), disc(m - 29, y - 1, 12, 4, "#22141a");
    for (const [x, n, c] of [[m + 10, 5, "#e0a020"], [m + 24, 3, "#d8304a"], [m + 29, 6, "#3a7ad8"], [m + 40, 4, "#f0ece0"], [m + 3, 3, "#8a4ad0"]] as const) for (let i = 0; i < n; i += 1) p(x, y + 1 - i, 4, 1, i % 2 ? c : tone(c, -0.35)), i === n - 1 && p(x, y - i, 4, 1, tone(c, 0.4));
  });
  live.push((t) => {
    for (let i = 0; i < 22; i += 1) { const a = t / 620 + (i / 22) * 6.283; p(m - 29 + Math.round(Math.cos(a) * 11), y - 1 + Math.round(Math.sin(a) * 3), 2, 1, i === 0 ? "#2ab070" : i % 2 ? "#d8303c" : "#3a3444"); }
    p(m - 30, y - 2, 3, 2, "#e0b850"), p(m - 29, y - 5, 1, 3, "#fff0b0");
    lit && g(m - 29 + Math.round(Math.cos(-t / 240) * 13), y - 1 + Math.round(Math.sin(-t / 240) * 4), 1, 1, "#ffffff");
  });
  k.hang(m - 24, 52, "cup", "#ffe0a0", 0.9, "#1f7a4a"), k.hang(m + 24, 52, "cup", "#ffe0a0", 0.9, "#1f7a4a");
  k.cctv(m + 40, 9), k.smoke(m + 44, F + 8, "#c8b8c8", 36, 0.24, true), k.smoke(m - 60, F + 6, "#c8b8c8", 32, 0.2, true);
  line(m - 57, y + 2, m - 57, y + 2, "#7a4226"), ball(m + 55, y - 1, 1, "#f0c060");
  k.spot(m + 6, F + 13, "talk", -1, { coat: "giacca" }), k.spot(m - 66, F + 30, "cup", 1), k.spot(m + 66, F + 31, "stand", -1), k.spot(m + 34, F + 12, "stand", -1), k.spot(m - 8, F + 12, "phone", 1);
};

export const hotel: Room = (k) => {
  const { m, p, g, at, sides, box, lit, live, text } = k;
  k.amb("#ffd8a8", 0.52, "#ffc090", 0.46), k.paper("#2c4a50", "#3c6066"), k.wains("#6e3e26", 32), k.cornice("#b08a48");
  k.floor("marble", "#d8c8a8", "#5a4038", "#f0e4cc", 0.34), k.rug(m, F + 20, H - 1, 150, "#8a2434", "#d8a850");
  // il casellario delle chiavi
  p(m - 42, 27, 84, 38, "#2c160e"), box(m - 44, 25, 88, 3, "#a8703c", 0.3), box(m - 44, 25, 3, 40, "#8a5630", 0.3), box(m + 41, 25, 3, 40, "#8a5630", 0.3);
  for (let y = 0; y < 4; y += 1) for (let x = 0; x < 9; x += 1) {
    const X = m - 40 + x * 9;
    const Y = 29 + y * 9;
    const z = grain(x, y, 12);
    p(X, Y, 8, 8, "#4a2a1a"), p(X, Y, 8, 2, "#1c0e0a"), p(X, Y, 1, 8, "#2c160e"), p(X, Y + 7, 8, 1, "#8a5630"), p(X + 3, Y + 7, 2, 1, "#e0b850");
    if (z < 0.55) p(X + 4, Y + 2, 1, 1, "#f0d070"), p(X + 4, Y + 3, 1, 3, "#c0983c"), p(X + 3, Y + 5, 1, 1, "#c0983c"); else if (z < 0.8) p(X + 1, Y + 4, 6, 3, "#f0e8d4"), p(X + 1, Y + 4, 6, 1, "#fff8e8"), p(X + 5, Y + 5, 1, 1, "#c83a4a");
  }
  for (const [i, off] of [[-26, -6], [0, 0], [26, 8]] as const) k.clock(m + i, 15, off, "#d8b050", 6);
  k.counter(m - 50, F + 16, 100, { c: "#7a4226", top: "#e8dcc4", h: 19 });
  at(F + 16, () => {
    const T = F - 3;
    p(m - 34, T - 1, 9, 1, "#8a6a2c"), k.ball(m - 30, T - 4, 3, "#f0c860"), p(m - 30, T - 8, 1, 1, "#fff0c0"), p(m - 34, T - 1, 9, 1, "#5a4218");
    p(m - 18, T - 2, 22, 2, "#6a2030"), p(m - 17, T - 3, 20, 1, "#fff8e8"), p(m - 7, T - 3, 1, 1, "#a89878"), k.line(m + 1, T - 4, m + 5, T - 9, "#2a5ab0"), k.bankers(m + 38, T), p(m - 46, T - 8, 7, 8, "#f0ece0"), p(m - 45, T - 7, 5, 3, "#c0506a");
    k.crt(m + 12, T, "#ffb84a", { kind: "table", seed: 4 });
  });
  k.hang(m - 48, 8, "globe", "#ffe0b0", 0.6), k.hang(m + 48, 8, "globe", "#ffe0b0", 0.6);
  sides(56, 60, (x, i) => {
    if (i % 4 < 2) k.door(x + 12, F + 2, "#7a4428", { num: String(101 + i), h: 44 }), k.sconce(x + 45, 44, "#ffcf90");
    else k.win(x + 8, 18, 34, 42, { c: "#8a5a34", curtain: "#8a2c40", seed: i }), k.lampFloor(x + 51, F + 12);
    if (i % 4 === 0) { k.sofa(x + 6, F + 26, 40, "#2c6a5c"), k.spot(x + 26, F + 25, "read", -1, {}, 3); }
    else if (i % 4 === 1) at(F + 24, () => { // il carrello dei bagagli
      const X = x + 10;
      k.s.drop(X + 16, F + 24, 20, 4, 0.5), k.ring(X + 16, F - 3, 15, 11, "#e0b850"), p(X + 1, F - 3, 1, 23, "#e0b850"), p(X + 31, F - 3, 1, 23, "#c09038"), box(X - 1, F + 19, 35, 3, "#c09038", 0.4), k.disc(X + 4, F + 23, 1, 1, "#22202c"), k.disc(X + 28, F + 23, 1, 1, "#22202c");
      for (const [a, b, w, h, c] of [[3, 7, 16, 12, "#8a4a2c"], [19, 9, 11, 10, "#2f4a7c"], [6, -1, 14, 8, "#3a6a50"]] as const) box(X + a, F + b, w, h, c, 0.25), p(X + a + (w >> 1) - 2, F + b - 1, 4, 1, "#d8c090"), p(X + a + 3, F + b, 1, h, tone(c, -0.4)), p(X + a + w - 4, F + b, 1, h, tone(c, -0.4));
    });
    else k.plant(x + 20, F + 26, 1, 1.05);
  });
  lit && live.push((t) => blink(t, 2, 900) && g(m + 7, F - 6, 2, 1, "#ff4a5a"));
  k.spot(m - 12, F + 6, "stand", 1, { coat: "giacca" }), k.spot(m - 58, F + 28, "talk", 1, { bag: "#8a4a2c" }), k.spot(m + 26, F + 5, "phone", -1, { coat: "giacca" }), k.spot(m + 56, F + 30, "carry", -1, { coat: "divisa", hat: "guard" });
  void text;
};

export const bancone: Room = (k) => {
  const { m, p, g, at, sides, lit, live, s, text } = k;
  k.amb("#ffb8a0", 0.42, "#e0a0b0", 0.4), k.bricks("#8a463c"), k.cornice("#3a2420", 4), k.skirt("#3a2018", 6);
  k.floor("wood", "#6a4028", "#4a2a1e", "#8a5a38", 0.26);
  // gli scaffali retroilluminati
  p(m - 66, 18, 132, 46, "#1c0e14");
  k.box(m - 68, 16, 136, 3, "#8a5230", 0.35), k.box(m - 68, 18, 3, 48, "#6a3a22", 0.35), k.box(m + 65, 18, 3, 48, "#6a3a22", 0.35), k.box(m - 1, 18, 3, 48, "#6a3a22", 0.35);
  for (const [i, y] of [[0, 32], [1, 47], [2, 62]] as const) {
    const c = ["#ff5ab0", "#ffb84a", "#4ad8e8"][i]!;
    s.self = lit ? 170 : 0;
    s.fade(m - 65, y - 12, 64, 12, tone(c, -0.8), tone(c, -0.3), 5), s.fade(m + 2, y - 12, 63, 12, tone(c, -0.8), tone(c, -0.3), 5);
    s.self = 0;
    lit && (s.lamp(m - 33, y - 3, 44, c, 0.42, 0.45), s.lamp(m + 33, y - 3, 44, c, 0.42, 0.45));
    for (let q = 0; q < 30; q += 1) {
      const X = m - 63 + q * 4 + (q > 14 ? 5 : 0);
      if (X > m + 61 || (X > m - 5 && X < m + 3)) continue;
      const z = grain(q, i, 21);
      const b = ["#3f9a58", "#c88434", "#7a2a6a", "#3a72c0", "#b84a30", "#d0dcec", "#d8b030"][Math.floor(z * 7)]!;
      const h = 6 + Math.floor(grain(q, i, 4) * 4);
      s.self = lit ? 70 : 0;
      p(X, y - h, 3, h, b), p(X, y - h, 1, h, tone(b, 0.5)), p(X + 2, y - h, 1, h, tone(b, -0.4)), p(X + 1, y - h - 2, 1, 2, tone(b, 0.15)), p(X, y - 4, 3, 2, "#efe6cc");
      s.self = 0;
    }
    k.box(m - 65, y, 130, 2, "#8a5230", 0.4);
  }
  k.neon(m - 12, 4, "BAR 77", "#ff4ab8", 1);
  k.counter(m - 80, F + 20, 160, { c: "#7a3e26", top: "#b8743e", h: 20 });
  const T = F;
  at(F + 20, () => {
    // spine, bicchieri, macchina del caffè
    p(m - 34, T - 14, 3, 14, "#d8b050"), p(m - 40, T - 16, 26, 4, "#e8c468"), p(m - 40, T - 16, 26, 1, "#fff0b8"), p(m - 40, T - 13, 26, 1, "#8a6428"), p(m - 22, T - 14, 3, 14, "#b08838");
    [["#c83a3a", -39], ["#2f7a4a", -31], ["#2f5a9a", -23]].forEach(([c, x]) => (p(m + Number(x), T - 23, 3, 7, c!), p(m + Number(x), T - 23, 1, 7, tone(c!, 0.4)), p(m + Number(x) + 1, T - 12, 1, 3, "#c8ccd8")));
    k.box(m + 22, T - 17, 27, 17, "#b8bcc8", 0.35), k.box(m + 24, T - 21, 23, 4, "#a83038", 0.3), p(m + 25, T - 14, 21, 4, "#2a2c38"), [27, 33, 39].forEach((x) => (g(m + x, T - 13, 2, 2, "#ffb84a", lit ? 255 : 0), p(m + x, T - 9, 4, 2, "#5a5e6c"), p(m + x + 1, T - 7, 2, 1, "#5a5e6c"))), p(m + 25, T - 2, 21, 2, "#6a7080");
    k.mug(m + 28, T - 1), k.mug(m + 52, T, "#d8e4f0"), k.mug(m + 57, T, "#f0ece0", true);
    for (const [x, c] of [[-66, "#e0a030"], [-58, "#e0a030"], [2, "#d84a6a"], [8, "#5ad0b0"]] as const) g(m + x, T - 6, 4, 6, c, lit ? 110 : 0), p(m + x, T - 7, 4, 2, "#fff4e0"), p(m + x, T - 5, 1, 5, tone(c, 0.5)), p(m + x + 4, T - 5, 1, 3, "#c8d4e4");
    p(m + 66, T - 9, 7, 9, "#c8dce8"), p(m + 66, T - 9, 7, 1, "#f0f8ff"), [0, 1, 2].forEach((i) => p(m + 67 + (i % 2) * 2, T - 3 - i * 2, 3, 2, "#c8883c"));
  });
  k.smoke(m + 46, T - 18, "#d8dcec", 22, 0.34);
  for (const x of [-64, -38, 12, 38, 64]) k.stool(m + x, F + 33, "#b8303c", 14);
  for (const x of [-52, -12, 28, 62]) k.hang(m + x, 58 + (Math.abs(x) % 5), "cup", "#ffc070", 0.62, "#a83a30");
  sides(88, 56, (x, i) => {
    if (i % 4 === 0) { // il juke-box
      at(F + 8, () => { const X = x + 10; k.shadow(X, F + 8, 28), k.disc(X + 14, F - 30, 14, 13, "#8a3a20"), p(X, F - 30, 29, 38, "#8a3a20"), k.disc(X + 14, F - 30, 11, 10, "#1c0e1c"), p(X + 3, F - 30, 23, 12, "#1c0e1c"), p(X + 3, F - 15, 23, 2, "#e8c468"), p(X + 4, F - 10, 21, 14, "#3a1820"), [0, 1, 2, 3].forEach((q) => p(X + 5 + q * 5, F - 9, 3, 12, "#c89040")), p(X, F + 5, 29, 3, "#4a1c10"); });
      lit && s.lamp(x + 24, F - 22, 36, "#ff70c0", 0.7), lit && live.push((t) => { for (let a = 0; a < 26; a += 1) { const q = Math.PI + (a / 25) * Math.PI; g(x + 24 + Math.round(Math.cos(q) * 12), F - 30 + Math.round(Math.sin(q) * 11), 2, 1, LEDS[(Math.floor(a / 3) + Math.floor(t / 260)) % 5]!); } k.disc(x + 24, F - 25, 6, 3, "#15121c"), p(x + 24 + Math.round(Math.cos(t / 200) * 4), F - 25 + Math.round(Math.sin(t / 200) * 2), 1, 1, "#8a8ea8"); });
    } else if (i % 4 === 1) k.win(x + 10, 20, 34, 34, { c: "#5a3020", seed: i + 3 }), k.table(x + 14, F + 26, 26, "#8a5230"), at(F + 26, () => { g(x + 25, F + 10, 3, 4, "#ffd890", lit ? 255 : 0), k.lamp(x + 26, F + 11, 24, "#ffb060", 0.7); }), k.chair(x + 8, F + 28, 1, "#6a3a22"), k.chair(x + 46, F + 28, -1, "#6a3a22"), k.spot(x + 8, F + 28, "cup", 1, {}, 0), k.spot(x + 46, F + 28, "chair", -1);
    else k.poster(x + 8, 20, 18, 26, "#c8a050", i), k.frame(x + 32, 24, 18, 14, i, "#6a4a30"), k.table(x + 14, F + 24, 26, "#8a5230");
  });
  k.poster(m - 86, 34, 14, 20, "#b84a3a", 1), k.poster(m + 73, 30, 14, 20, "#3a6a8a", 2);
  k.spot(m - 12, F + 8, "talk", 1, { coat: "grembiule" }), k.spot(m - 64, F + 33, "cup", 1, {}, 8), k.spot(m + 12, F + 33, "chair", 1, {}, 8), k.spot(m + 38, F + 33, "cup", -1, {}, 8), k.spot(m + 46, F + 7, "stand", -1, { coat: "grembiule" });
  void text;
};

export const pegni: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, line, s } = k;
  k.amb("#f0dcb0", 0.48, "#dcc09c", 0.46), k.plaster("#8a7f62", F, 0.06), k.cornice("#4a3a28"), k.skirt("#4a3424", 6), k.floor("wood", "#6a4a30", "#4a3222");
  // le tre palle d'oro, da sempre l'insegna di chi presta su pegno
  line(m, 3, m, 9, "#c09038"), p(m - 9, 9, 19, 1, "#e0b850"), p(m - 9, 9, 1, 3, "#e0b850"), p(m + 9, 9, 1, 3, "#e0b850"), k.ball(m - 9, 15, 4, "#e8b838"), k.ball(m + 9, 15, 4, "#e8b838"), k.ball(m, 20, 4, "#f0c448");
  // appesi: chitarre, un violino, orologi tutti in disaccordo, una bicicletta
  const guitar = (x: number, y: number, c: C) => { p(x + 4, y, 3, 4, "#2a1a14"), p(x + 5, y + 4, 1, 14, "#8a6a4a"), p(x + 6, y + 4, 1, 14, "#4a3424"), k.disc(x + 5, y + 20, 5, 4, tone(c, -0.35)), k.disc(x + 5, y + 27, 7, 6, tone(c, -0.35)), k.disc(x + 5, y + 20, 4, 3, c), k.disc(x + 5, y + 27, 6, 5, c), k.disc(x + 5, y + 23, 2, 2, "#1c1014"), p(x + 5, y + 6, 1, 23, "#e8e4d8"), p(x + 3, y + 29, 5, 1, "#2a1a14"), p(x + 2, y + 18, 1, 3, tone(c, 0.35)); };
  guitar(m - 74, 14, "#c8702c"), guitar(m - 56, 18, "#a82c34"), guitar(m + 48, 15, "#2f5a8a"), guitar(m + 66, 19, "#c89a48");
  k.clock(m - 32, 18, 3, "#c09038", 6), k.clock(m - 34, 36, -2, "#7a4a30", 7), k.clock(m + 30, 20, 5, "#8a90a0", 5), k.clock(m + 34, 38, 1, "#a83a3a", 6), k.frame(m - 21, 28, 18, 22, 2), k.frame(m + 4, 30, 20, 15, 1), k.frame(m + 8, 47, 14, 11, 3);
  // il banco di vetro
  k.counter(m - 58, F + 18, 116, { c: "#6a4428", top: "#a8744a", h: 21, kind: "glass" });
  at(F + 18, () => {
    for (let i = 0; i < 24; i += 1) { const x = m - 54 + i * 4.7; const c = ["#f0c848", "#e8ecf4", "#e84a6a", "#4ad0b0", "#6a9af0"][i % 5]!; const y = F + 11; if (i % 3 === 0) k.disc(x + 1, y - 1, 1, 1, c); else if (i % 3 === 1) p(x, y - 2, 3, 1, "#f0c848"), p(x, y - 1, 1, 1, "#f0c848"), p(x + 2, y - 1, 1, 1, "#f0c848"), p(x + 1, y - 3, 1, 1, c); else p(x, y - 3, 2, 4, "#c8ccd8"), p(x, y - 2, 2, 2, "#f4f4ee"); }
    lit && s.lamp(m, F + 5, 60, "#e8f0ff", 0.55, 0.16);
    const T = F - 3;
    // registratore di cassa, bilancina, macchina da scrivere
    box(m - 50, T - 12, 20, 12, "#8a6a3a", 0.3), box(m - 48, T - 18, 16, 6, "#a88448", 0.3), p(m - 46, T - 16, 12, 3, "#15181c"), g(m - 44, T - 16, 7, 2, "#7ae0a0", lit ? 255 : 0), [0, 1, 2].forEach((r) => [0, 1, 2, 3].forEach((q) => p(m - 47 + q * 4, T - 10 + r * 3, 2, 2, "#f0ece0"))), p(m - 31, T - 9, 3, 1, "#c8ccd8");
    p(m + 2, T - 14, 1, 14, "#e0b850"), p(m - 1, T - 1, 7, 1, "#c09038"), line(m - 7, T - 11, m + 11, T - 13, "#e0b850"), line(m - 7, T - 11, m - 9, T - 6, "#a88448"), line(m - 7, T - 11, m - 5, T - 6, "#a88448"), p(m - 10, T - 6, 7, 1, "#e0b850"), line(m + 11, T - 13, m + 9, T - 8, "#a88448"), line(m + 11, T - 13, m + 13, T - 8, "#a88448"), p(m + 8, T - 8, 7, 1, "#e0b850"), k.ball(m - 7, T - 8, 1, "#e8384a");
    box(m + 24, T - 8, 20, 8, "#2c4a54", 0.3), p(m + 26, T - 13, 16, 6, "#f0ece0"), p(m + 24, T - 9, 20, 2, "#15181c"), [0, 1].forEach((r) => p(m + 26, T - 5 + r * 2, 16, 1, "#c8ccd8"));
  });
  live.push((t) => { const i = Math.floor(t / 420) % 9; const x = m - 52 + ((i * 37) % 104); lit && (g(x, F + 9, 1, 1, "#ffffff"), t % 420 < 200 && (g(x - 1, F + 9, 3, 1, "#e8f4ff"), g(x, F + 8, 1, 3, "#ffffff"))); });
  k.hang(m - 30, 50, "cup", "#ffd890", 0.8, "#4a5a3a"), k.hang(m + 36, 54, "cup", "#ffd890", 0.7, "#4a5a3a");
  sides(66, 44, (x, i) => {
    if (i < 2) { // televisori impilati, un orologio a pendolo
      if (i === 0) at(F + 6, () => { k.shadow(x + 18, F + 6, 20), box(x + 18, F - 48, 18, 54, "#5e3420", 0.3), p(x + 16, F - 51, 22, 4, "#7a4a2c"), k.disc(x + 26, F - 38, 6, 6, "#e0b850"), k.disc(x + 26, F - 38, 5, 5, "#f4ecd8"), line(x + 26, F - 38, x + 28, F - 41, "#15121c"), line(x + 26, F - 38, x + 23, F - 37, "#15121c"), p(x + 21, F - 28, 12, 24, "#1c100c"), p(x + 21, F - 28, 1, 24, "#8a5a38"); }), live.push((t) => { const a = Math.sin(t / 500) * 3; line(x + 26, F - 27, Math.round(x + 26 + a), F - 12, "#c09038"), p(Math.round(x + 25 + a), F - 13, 3, 3, "#f0c848"); });
      else at(F + 8, () => { k.shadow(x + 10, F + 8, 24), k.crt(x + 9, F + 8, "#8ab8ff", { w: 26, h: 18, kind: "noise", body: "#6a4a30", seed: 4 }), k.crt(x + 12, F - 12, "#ffb84a", { w: 20, h: 14, kind: "face", body: "#8a8478", seed: 8 }), k.crt(x + 13, F - 28, "#6af0a0", { w: 16, h: 12, kind: "wave", body: "#3a3c48", seed: 5 }); });
    } else k.bookcase(x + 2, F + 3, 40, 62, { kind: i % 3 ? "goods" : "boxes", c: "#6a4a2c", colors: ["#8a90a0", "#a87838", "#3a5a80", "#7a2c3a", "#4a4c58", "#c8b48a"] });
  });
  k.crate(m - 84, F + 30, 18, 13), k.crate(m - 80, F + 17, 13, 10, "#a87c44"), k.crate(m + 66, F + 28, 20, 14, "#c09858", 1), k.dust(m - 60, 40, 120, 60);
  k.spot(m + 14, F + 6, "read", -1), k.spot(m - 22, F + 31, "stand", 1), k.spot(m + 46, F + 32, "phone", -1), k.spot(m - 38, F + 7, "stand", 1);
};

export const viaggi: Room = (k) => {
  const { m, p, g, at, sides, lit, live, over, box, s, text, sky, night } = k;
  k.amb("#dce8ff", 0.62, "#c8d8f4", 0.56), k.plaster("#8a9cb4", F, 0.03), k.floor("marble", "#b8c4d4", "#8496b0", "#dce8f4", 0.44);
  // la vetrata sulla pista
  const Y0 = 12;
  const Y1 = 70;
  p(0, Y0 - 3, k.W, Y1 - Y0 + 6, "#3a4862"), k.outside(0, Y0, k.W, Y1 - Y0, 5, false);
  s.self = 255;
  const ap = mix(sky.near, "#6a7484", night ? 0.25 : 0.6);
  p(0, Y1 - 13, k.W, 13, ap), p(0, Y1 - 13, k.W, 1, tone(ap, 0.2)), Array.from({ length: Math.ceil(k.W / 18) }, (_, i) => p(i * 18 + 3, Y1 - 5, 9, 1, tone(ap, 0.4)));
  for (let x = 0; x < k.W; x += 1) { const h = Math.round(3 + smooth(x, 3, 22, 4) * 9); p(x, Y1 - 13 - h, 1, h, sky.far); }
  // l'aereo al gate
  const plane = (x: number, y: number, c: C) => { const w = night ? "#8a98c0" : "#f0f4fa"; s.tube(x + 6, y, 62, 11, w, 0.3), p(x + 2, y + 2, 5, 7, tone(w, -0.12)), p(x, y + 4, 3, 4, tone(w, -0.2)), k.line(x + 62, y, x + 74, y - 15, c, 6), p(x + 70, y - 15, 8, 2, tone(c, 0.2)), p(x + 66, y + 1, 12, 3, tone(w, -0.15)), p(x + 6, y + 6, 58, 1, c), p(x + 8, y + 2, 4, 2, "#22304a"); for (let i = 0; i < 13; i += 1) p(x + 16 + i * 4, y + 3, 2, 2, night ? "#ffe0a0" : "#3a5070"); s.art(x + 26, y + 8, ["##########....", ".############.", "...###########", "......########"], { "#": tone(w, -0.3) }), s.tube(x + 28, y + 11, 11, 4, "#8a90a4"), p(x + 13, y + 11, 1, 4, "#5a6078"), p(x + 12, y + 14, 3, 2, "#15121c"), p(x + 44, y + 14, 5, 2, "#15121c"); };
  plane(m - 110, Y1 - 24, "#c83a4a"), plane(m + 40, Y1 - 24, "#2f6ab8");
  s.self = 0;
  for (let x = (m % 38) - 38 + 19; x < k.W; x += 38) p(x, Y0 - 2, 2, Y1 - Y0 + 4, "#5a6a88"), p(x, Y0 - 2, 1, Y1 - Y0 + 4, "#a8b8d0");
  p(0, Y1, k.W, 3, "#a8b8d0"), p(0, Y1 + 2, k.W, 1, "#4a5874"), p(0, 0, k.W, 9, "#4a5874"), p(0, 9, k.W, 1, "#a8b8d0"), k.skirt("#5a6a88", 5);
  s.lamp(m, 44, k.W * 0.6, sky.light, night ? 0.06 : 0.3, 0.5);
  for (let x = (m % 38) - 38; x < k.W; x += 38) k.sunOn(x + 20, 34, 0.8);
  live.push((t) => { // uno che decolla
    const z = ((t / 26) % (k.W * 1.8 + 200)) - 60;
    if (z > k.W + 30) return;
    const y = 50 - Math.max(0, z - 20) * 0.13;
    if (y < Y0 + 2) return;
    for (const [a, b, w, h] of [[0, 0, 13, 2], [-2, -3, 2, 4], [4, 1, 5, 2]] as const) for (let i = 0; i < w; i += 1) { const X = Math.round(z + a + i); (X + 19 - (m % 38)) % 38 > 1 && !(X > m - 62 && X < m + 61 && y + b < 61) && g(X, y + b - i * 0.13, 1, h, night ? "#c8d4f0" : "#ffffff"); }
    blink(t, 1, 160) && g(z + 6, y + 2, 1, 1, "#ff3355");
  });
  // il tabellone a palette
  p(m - 30, 4, 2, 6, "#22283a"), p(m + 28, 4, 2, 6, "#22283a"), box(m - 60, 9, 120, 50, "#1c2234", 0.35), p(m - 58, 11, 116, 46, "#0c0f18");
  for (let r = 0; r < 5; r += 1) p(m - 57, 19 + r * 7.6, 114, 1, "#22283a");
  s.self = 255, text(m - 38, 12, "GATE", "#8a98c0"), text(m + 14, 12, "TIME", "#8a98c0"), s.self = 0, s.art(m - 55, 12, ["....#..", "#...##.", "#######", "#...##.", "....#.."], { "#": "#ffd050" });
  const D = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  live.push((t) => {
    s.self = lit || !night ? 255 : 90;
    for (let r = 0; r < 5; r += 1) {
      const turn = Math.floor(t / 9000 + r * 0.21);
      const at0 = (t / 9000 + r * 0.21) % 1;
      const city = KNOWN_TOWNS[(turn * 7 + r * 13) % KNOWN_TOWNS.length]!.normalize("NFD").replace(/[^A-Za-z ]/g, "").toUpperCase().slice(0, 11);
      const y = 21 + r * 7.6;
      const flip = (i: number) => at0 < 0.02 + i * 0.006;
      [...city].forEach((c, i) => text(m - 56 + i * 4 + 0, y, flip(i) ? D[Math.floor(t / 60 + i * 5) % 26]! : c, flip(i) ? "#8a7440" : "#ffd860"));
      const min = Math.floor(k.hour * 60) + 12 + r * 17 + (turn % 5) * 3;
      text(m + 14, y, `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`, "#f0f4ff"), text(m - 8, y, `${"ABC"[(turn + r) % 3]}${1 + ((turn * 5 + r * 3) % 9)}`, "#7ce4ff");
      const st = (turn + r) % 4;
      g(m + 39, y, 17, 5, st === 0 ? (blink(t, r, 260) ? "#39d880" : "#0f4a2c") : st === 1 ? "#c83a4a" : "#22304e"), st > 1 && g(m + 41, y + 2, 11, 1, "#8aa0d0");
    }
    s.self = 0;
  });
  lit && s.lamp(m, 34, 78, "#ffd890", 0.25, 0.6);
  // i banchi
  for (const x of [m - 48, m + 8]) k.counter(x, F + 13, 40, { c: "#2f5a92", top: "#dce8f4", h: 18, kind: "steel" }), at(F + 13, () => (k.crt(x + 4, F - 5, "#7ce4ff", { kind: "table", body: "#d0d4dc" }), k.keys(x + 22, F - 5), p(x + 14, F + 1, 12, 6, "#e8f0fa"), s.art(x + 16, F + 2, ["....#..", "#######", "....#.."], { "#": "#2f5a92" })));
  at(F + 16, () => { k.shadow(m - 7, F + 16, 14), box(m - 8, F + 10, 16, 6, "#4a5268", 0.3), p(m - 7, F + 9, 14, 2, "#15181f"); });
  live.push((t) => { const z = Math.floor(t / 260) % 34; const c = ["#a84a2c", "#3a8a5a", "#e0a030", "#5a3a8a"][Math.floor(t / 8840) % 4]!; if (z < 14) p(m - 6 + z * 0.5, F + 2, 9, 7, c), p(m - 6 + z * 0.5, F + 2, 9, 1, tone(c, 0.3)), p(m - 3 + z * 0.5, F + 1, 3, 1, "#22202c"); });
  sides(60, 62, (x, i) => {
    k.seats(x + 6, F + 30, 4, i % 2 ? "#c84a3a" : "#2f6ab8"), k.spot(x + 12, F + 30, i % 2 ? "read" : "chair", 1, {}, 1), k.spot(x + 36, F + 30, "phone", -1, {}, 0);
    i % 3 === 0 ? k.plant(x + 58, F + 14, 1, 1.05) : at(F + 12, () => { const c = ["#c8582c", "#2f8a6a"][i % 2]!; box(x + 50, F - 1, 10, 13, c, 0.3), p(x + 53, F - 6, 4, 5, "#8a90a0"), p(x + 54, F - 5, 2, 4, "#22202c"), p(x + 52, F + 2, 6, 1, tone(c, -0.4)); });
  });
  for (const q of [m - 56, m + 52]) at(F + 26, () => (k.s.drop(q, F + 26, 5, 2, 0.6), p(q, F + 10, 2, 15, "#d8b050"), p(q - 2, F + 25, 6, 1, "#a07828"), p(q - 1, F + 9, 4, 2, "#f0d070")));
  k.spot(m - 26, F + 6, "talk", -1, { coat: "divisa" }), k.spot(m + 34, F + 5, "stand", -1, { coat: "divisa" }), k.spot(m - 42, F + 31, "stand", 1, { bag: "#a84a2c" }), k.spot(m + 24, F + 33, "phone", 1, { bag: "#3a5a80" }), k.spot(m - 2, F + 30, "carry", 1);
  void over;
};

export const porto: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, W, sky, night, line } = k;
  lit ? k.amb(sky.light, night ? 0.62 : 0.98, sky.light, night ? 0.54 : 0.92) : k.amb("#8090c0", 0.4);
  k.outside(0, 0, W, 64, 9, false);
  s.self = 255;
  for (let x = 0; x < W; x += 1) { const h = Math.round(2 + smooth(x, 9, 34, 7) * 13); p(x, 58 - h, 1, h, sky.far); }
  const sea = mix(night ? "#0c1838" : "#2c5a88", sky.low, 0.22);
  s.fade(0, 58, W, 20, tone(sea, 0.16), tone(sea, -0.2), 5);
  // gru lontane sul profilo
  for (let x = 14; x < W; x += 68) p(x, 34, 2, 24, sky.near), p(x + 9, 34, 2, 24, sky.near), p(x - 12, 33, 36, 2, sky.near), line(x + 5, 26, x - 10, 33, sky.near), line(x + 5, 26, x + 22, 33, sky.near), p(x + 4, 25, 2, 9, sky.near);
  s.self = 0;
  live.push((t) => {
    for (let i = 0; i < W / 4; i += 1) { const x = (i * 29 + Math.floor(t / 240) * (1 + (i % 2))) % W; g(x, 60 + ((i * 7) % 17), 3 + (i % 4), 1, tone(sea, i % 3 ? 0.3 : 0.5)); }
    // la nave portacontainer passa al largo, piano
    const z = Math.round(((t / 210) % (W + 200)) - 110);
    const hull = night ? "#3a2030" : "#8a3038";
    g(z, 55, 92, 7, hull), g(z + 2, 62, 87, 2, tone(hull, -0.4)), g(z, 55, 92, 1, tone(hull, 0.3)), g(z - 3, 53, 4, 4, hull);
    for (let i = 0; i < 11; i += 1) for (let j = 0; j < 2 + (i % 3 ? 1 : 0); j += 1) { const c = tone(["#c86a2c", "#2f6a9a", "#3a8a5a", "#c8a030", "#8a3a4a"][(i * 3 + j * 2) % 5]!, night ? -0.5 : -0.05); g(z + 4 + i * 6, 51 - j * 4, 6, 4, c), g(z + 4 + i * 6, 51 - j * 4, 1, 4, tone(c, -0.3)); }
    g(z + 74, 38, 11, 17, night ? "#6a7498" : "#e8ecf4"), g(z + 74, 41, 11, 2, night ? "#ffd890" : "#2c4060"), g(z + 78, 33, 4, 5, "#c83a3a"), blink(t, 1, 500) && g(z + 79, 31, 1, 1, "#ff5a5a");
  });
  k.floor("concrete", "#8a8e98", "#6a6e7a");
  at(0, () => { p(0, F - 11, W, 11, "#5a5e6c"), p(0, F - 11, W, 2, "#9a9eac"), p(0, F, W, 3, "#e0a820"); for (let x = (m % 12) - 12; x < W; x += 12) for (let j = 0; j < 3; j += 1) p(x + j, F + j, 6, 1, "#22242e"); for (let x = (m % 40) - 40; x < W; x += 40) p(x + 8, F - 11, 7, 11, "#22242e"), p(x + 9, F - 10, 5, 3, "#4a4e5c"); });
  // la gru a cavalletto
  const c = "#d8602c";
  at(F + 2, () => {
    for (const x of [m - 82, m + 72]) box(x, 14, 8, F - 12, c, 0.3), Array.from({ length: 6 }, (_, i) => line(x + 1, 22 + i * 11, x + 6, 30 + i * 11, tone(c, -0.42))), box(x - 4, F - 4, 16, 6, "#3a3e4c", 0.3), p(x - 2, F + 1, 4, 2, "#15121c"), p(x + 6, F + 1, 4, 2, "#15121c");
    box(m - 100, 8, 200, 7, c, 0.35);
    for (let x = m - 98; x < m + 98; x += 8) line(x, 14, x + 4, 9, tone(c, -0.4)), line(x + 4, 9, x + 8, 14, tone(c, -0.4));
    p(m - 100, 6, 200, 1, tone(c, 0.25)), p(m - 100, 3, 1, 4, c), p(m - 50, 3, 1, 4, c), p(m, 3, 1, 4, c), p(m + 50, 3, 1, 4, c), p(m + 99, 3, 1, 4, c), p(m - 100, 3, 200, 1, tone(c, -0.1));
  });
  const box0 = (x: number, y: number, w: number, h: number, q: C, n: string, emit = false) => { const P = emit ? p : p; P(x, y, w, h, q), P(x, y, w, 1, tone(q, 0.35)), P(x, y + h - 1, w, 1, tone(q, -0.45)); for (let i = 2; i < w - 2; i += 3) P(x + i, y + 2, 1, h - 4, tone(q, -0.28)), P(x + i + 1, y + 2, 1, h - 4, tone(q, 0.1)); P(x, y, 2, h, tone(q, -0.12)), P(x + w - 2, y, 2, h, tone(q, -0.3)), n && (P(x + 5, y + 4, n.length * 4 + 1, 7, tone(q, -0.1)), k.text(x + 6, y + 5, n, "#f0ece0")); };
  live.push((t) => { // il carrello, i cavi, il container che sale e scende
    const x = m + Math.round(Math.sin(t / 5200) * 44);
    const y = 34 + Math.round(Math.sin(t / 3100) * 9);
    p(x - 9, 14, 18, 7, "#e8c040"), p(x - 9, 14, 18, 1, "#fff0b0"), p(x - 6, 16, 6, 4, night ? "#ffe0a0" : "#6a9ac0"), p(x - 12, 13, 24, 2, "#3a3e4c");
    for (const q of [-7, 7]) p(x + q, 21, 1, y - 21, "#22242e");
    p(x - 15, y - 3, 30, 3, "#e8c040"), box0(x - 17, y, 34, 14, ["#2f7a9a", "#a83a3a", "#3a8a5a"][Math.floor(t / 32600) % 3]!, "AE 07");
    blink(t, 3, 300) && g(x + 11, 12, 2, 2, "#ff9a30");
  });
  const CC = ["#a83a34", "#2f5f8f", "#c88a30", "#3a7a56", "#6a4a80", "#8a8e98"];
  sides(26, 46, (x, i) => { const n = 1 + (i > 1 ? 1 : 0) + (i % 3 === 2 ? 1 : 0); const y = F + 25; at(y, () => { k.shadow(x, y, 44, 0.45); for (let q = 0; q < n; q += 1) box0(x + (q % 2), y - 17 - q * 17, 44, 17, CC[(i * 2 + q * 3) % 6]!, ["MSC", "TOKYO", "ROMA", "LX 42", "MAX"][(i + q) % 5]!); }); });
  at(F + 34, () => { for (const x of [m - 18, m + 10]) k.s.drop(x + 4, F + 34, 9, 3, 0.5), box(x, F + 24, 9, 10, "#3a3e4c", 0.3), p(x - 2, F + 22, 13, 3, "#5a5e6c"), p(x - 2, F + 22, 13, 1, "#9a9eac"); });
  k.s.sag(m - 9, F + 26, m + 10, F + 26, 4, "#c8a868");
  for (const x of [m - 110, m + 108]) at(F + 4, () => { box(x, 20, 3, F - 16, "#5a5e6c", 0.3), box(x - 6, 16, 15, 5, "#3a3e4c", 0.3), g(x - 5, 20, 13, 2, lit && night ? "#fff8e0" : "#8a90a4", lit && night ? 255 : 0); });
  if (lit && night) for (const x of [m - 108, m + 110, m]) s.lamp(x, 26, 70, "#fff0c8", 0.6, 1.2), s.cone(x, 24, H, 10, 62, "#fff0c8", 0.34);
  live.push((t) => { if (!night) for (let i = 0; i < 3; i += 1) { const x = ((t / (60 + i * 13) + i * 170) % (W + 40)) - 20; const y = 24 + i * 6 + Math.sin(t / 700 + i) * 4; const f = Math.floor(t / 160 + i) % 2; g(x, y, 2, 1, "#ffffff"), g(x - 2, y - (f ? 1 : 0), 2, 1, "#e0e8f4"), g(x + 2, y - (f ? 1 : 0), 2, 1, "#e0e8f4"); } });
  k.spot(m - 34, F + 14, "talk", 1, { coat: "gilet", hat: "helmet" }), k.spot(m + 2, F + 18, "read", -1, { coat: "gilet", hat: "helmet" }), k.spot(m + 20, F + 13, "carry", -1, { coat: "tuta", hat: "helmet" }), k.spot(m - 4, F + 40, "phone", 1, { hat: "wool" });
};

export const negozio: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, line, text } = k;
  k.amb("#e4ecff", 0.5, "#d0d8f0", 0.46), k.concrete("#7c8290"), k.floor("concrete", "#8a8c94", "#6c6e7a"), k.pipe(8, 5, "#a8acb8"), k.skirt("#4a4e5c", 4);
  // la porta a strisce verso il negozio, con la luce che filtra
  at(F + 1, () => {
    box(m - 25, 26, 50, F - 25, "#4a4e5c", 0.3), k.s.self = lit ? 235 : 30, k.s.fade(m - 22, 30, 44, F - 29, "#ffe8c8", "#ffc890", 4), k.s.self = 0;
    for (let i = 0; i < 9; i += 1) k.s.veil(m - 22 + i * 5, 30, 4, F - 29, i % 2 ? "#8ac8d8" : "#c0e4ec", 0.42), p(m - 22 + i * 5, 30, 1, F - 29, "#e4f4f8");
    p(m - 22, 29, 44, 2, "#22242e"), p(m - 18, 19, 36, 7, "#22242e"), g(m - 17, 20, 34, 5, lit ? "#2f8ad8" : "#2a3a50", lit ? 255 : 0), k.s.self = lit ? 255 : 0, text(m - 7, 20, "SHOP", "#ffffff"), k.s.self = 0;
  });
  lit && k.s.lamp(m, F - 10, 50, "#ffd0a0", 0.55);
  sides(30, 58, (x, i) => {
    k.bookcase(x, F + 4, 54, 70, { kind: i % 3 === 1 ? "boxes" : "goods", c: "#c86a2c", metal: true, row: i % 3 === 1 ? 17 : 14, colors: ["#d83a8a", "#2ab0c8", "#e8a830", "#3aa85a", "#3a6ad0", "#c8502c", "#d8dce8", "#6a4ab0"] });
    if (i % 3 === 0) at(F + 14, () => { const X = x + 34; line(X, F + 13, X + 8, F - 46, "#c8ccd8", 2), line(X + 13, F + 13, X + 20, F - 46, "#9a9eac", 2); for (let j = 0; j < 8; j += 1) p(X + 1 + j, F + 6 - j * 7, 13, 2, j % 2 ? "#b0b4c0" : "#d8dce4"); });
    if (i % 3 === 1) k.crate(x + 8, F + 24, 22, 15), k.crate(x + 11, F + 9, 16, 11, "#a87c44", 1), k.crate(x + 31, F + 26, 15, 12, "#c89858");
    if (i % 3 === 2) at(F + 26, () => { line(x + 10, F - 6, x + 14, F + 22, "#d83a3a", 2), p(x + 8, F - 7, 6, 2, "#22242e"), p(x + 14, F + 22, 14, 2, "#c8ccd8"), k.disc(x + 13, F + 24, 2, 2, "#22242e"); }), k.crate(x + 15, F + 22, 14, 11), k.crate(x + 16, F + 11, 12, 9, "#c89858");
  });
  // il cassetto che non si apre davanti ai clienti
  k.desk(m - 34, F + 32, 68, { c: "#7a8294", kind: "steel", h: 15 });
  at(F + 32, () => {
    const T = F + 17;
    k.crt(m - 28, T, "#6af0a0", { kind: "table", seed: 3 }), k.keys(m - 10, T, 14), box(m + 8, T - 11, 20, 11, "#c8ccd4", 0.25), box(m + 10, T - 17, 13, 6, "#9aa0b0", 0.25), g(m + 12, T - 15, 9, 3, lit ? "#4af090" : "#1a3a2c", lit ? 255 : 0), [0, 1].forEach((r) => [0, 1, 2, 3].forEach((q) => p(m + 10 + q * 4, T - 9 + r * 3, 3, 2, q === 3 ? "#e8a030" : "#f0f0ea"))), box(m + 5, T - 2, 26, 4, "#5a6078", 0.35), p(m + 17, T - 1, 3, 1, "#ffd050"), k.mug(m - 33, T, "#e8a030");
    p(m - 10, T + 5, 14, 8, "#3a3e4c"), p(m - 6, T + 7, 6, 4, "#e8c040"), p(m - 4, T + 8, 2, 2, "#22242e");
  });
  k.hang(m - 52, 18, "tube", "#eef4ff", 0.95), k.hang(m + 52, 18, "tube", "#eef4ff", 0.95), k.cctv(m + 31, 23);
  lit && live.push((t) => (t % 7300 < 260 && blink(t, 1, 24) ? k.veil(m + 20, 16, 70, 80, "#1a2034", 0.3) : undefined));
  at(F + 20, () => { const x = m - 62; k.shadow(x, F + 20, 22), box(x, F + 6, 22, 14, "#3a6ad0", 0.3); for (let i = 0; i < 6; i += 1) p(x + 2 + i * 3, F + 2 - (i % 3), 4, 6, ["#d8dce8", "#c83a4a", "#e8c040", "#3a8a5a"][i % 4]!); k.s.art(x + 7, F + 10, ["..#....", ".######", "..#...#", "......#", "...###."], { "#": "#ffffff" }); });
  k.spot(m - 2, F + 22, "type", 1, { coat: "gilet" }), k.spot(m + 42, F + 18, "carry", -1, { coat: "gilet" }), k.spot(m - 46, F + 14, "read", -1), k.spot(m + 62, F + 30, "carry", 1);
  void g;
};

export const linea: Room = (k) => {
  const { m, p, g, at, sides, lit, live, over, box, s, W, line } = k;
  k.amb("#e0e4f0", 0.44, "#c8ccd8", 0.42), k.plates("#5a6a7a", 44, 30), k.floor("steel", "#6a7080", "#4a5060"), k.skirt("#3a4250", 4);
  // lucernari e travi
  for (let x = (m % 60) - 60; x < W; x += 60) k.win(x + 8, 10, 44, 13, { c: "#3a4250", cols: 4, rows: 1, sill: false, city: false, seed: x + 90, sun: 0.7 });
  p(0, 25, W, 4, "#c8922c"), p(0, 25, W, 1, "#f0c868"), p(0, 28, W, 1, "#6a4a18"); for (let x = m % 14; x < W; x += 14) p(x, 26, 2, 2, "#6a4a18");
  // il nastro
  const B = F + 2;
  at(F + 14, () => {
    k.shadow(0, F + 14, W, 0.5), p(0, B, W, 7, "#22242e"), p(0, B, W, 1, "#8a90a0"), p(0, B + 6, W, 3, "#8a6a1c"), p(0, B + 6, W, 1, "#e8c040"); for (let x = m % 10; x < W; x += 10) p(x, B + 6, 5, 3, "#22242e");
    for (let x = (m % 48) - 48; x < W; x += 48) box(x + 6, B + 9, 6, 7, "#4a5264", 0.3), p(x + 3, F + 13, 12, 1, "#22242e");
  });
  const vx = 1 / 42;
  live.push((t) => {
    for (let x = -((-t * vx) % 6) - 6; x < W; x += 6) p(x, B + 2, 3, 3, "#3a3e4c");
    for (let i = -1; i < W / 40 + 1; i += 1) { // i pezzi: un guscio, poi le schede, poi il coperchio
      const n = i * 40 + ((t * vx) % 40);
      const st = n < m - 40 ? 0 : n < m + 40 ? 1 : 2;
      p(n, B - 10, 20, 10, st === 2 ? "#d8dce8" : "#6a7288"), p(n, B - 10, 20, 1, st === 2 ? "#ffffff" : "#a8b0c4"), p(n + 19, B - 10, 1, 10, "#4a5264"), p(n, B - 1, 20, 1, "#3a4050");
      if (st === 0) p(n + 2, B - 8, 16, 6, "#2a3040");
      else if (st === 1) p(n + 2, B - 8, 16, 6, "#1a6a44"), p(n + 4, B - 7, 4, 3, "#15121c"), p(n + 10, B - 6, 6, 1, "#e0c050"), p(n + 11, B - 4, 3, 1, "#e0c050");
      else p(n + 3, B - 8, 9, 6, "#15202c"), g(n + 4, B - 7, 5, 1, "#4af090"), g(n + 15, B - 4, 2, 2, blink(t, i, 300) ? "#4af090" : "#1a5a38");
    }
  });
  // i bracci
  const arm = (x: number, i: number) => {
    at(F - 2, () => { box(x - 8, 29, 17, 5, "#4a5264", 0.3), box(x - 6, 33, 13, 6, "#d8642c", 0.35); });
    live.push((t) => {
      const w = lit ? 1 : 0;
      const a = Math.sin(t / 620 + i * 1.7) * w;
      const ex = x + Math.round(a * 11);
      const ey = 57 + Math.round(Math.abs(a) * 6);
      const hx = x + Math.round(a * 14) + (i % 2 ? 5 : -5);
      const hy = B - 13 - Math.round((1 - Math.abs(a)) * 6);
      const seg = (x0: number, y0: number, x1: number, y1: number, q: number, c: C) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let z = 0; z <= n; z += 1) { const X = Math.round(x0 + ((x1 - x0) * z) / n - q / 2); const Y = Math.round(y0 + ((y1 - y0) * z) / n - q / 2); p(X, Y, q, q, c); } for (let z = 0; z <= n; z += 1) p(Math.round(x0 + ((x1 - x0) * z) / n - q / 2), Math.round(y0 + ((y1 - y0) * z) / n - q / 2), 2, 2, tone(c, 0.25)); };
      seg(x, 38, ex, ey, 7, "#d8642c"), seg(ex, ey, hx, hy, 5, "#e8843c");
      for (const [X, Y, r] of [[x, 39, 4], [ex, ey, 4]] as const) k.disc(X, Y, r, r, "#3a4050"), k.disc(X, Y, r - 2, r - 2, "#8a92a4");
      p(hx - 4, hy, 9, 3, "#3a4050"), p(hx - 4, hy + 3, 2, 6, "#a8b0c0"), p(hx + 3, hy + 3, 2, 6, "#a8b0c0"), g(hx, hy + 1, 1, 1, "#4af090");
      if (i % 2 === 0 && Math.abs(a) > 0.86) { for (let z = 0; z < 9; z += 1) { const q = (t / 30 + z * 7) % 12; g(hx + Math.round(Math.cos(z * 1.9) * q), hy + 9 + Math.round(Math.sin(z * 1.3) * q * 0.4 + q * 0.4), 1, 1, z % 3 ? "#ffd070" : "#ffffff"); } for (let z = -14; z <= 14; z += 1) for (let j = -8; j <= 8; j += 1) z * z + j * j * 2 < 190 && s.beam(hx + z, hy + 8 + j, "#ffc870", 0.32 * (1 - (z * z + j * j * 2) / 190)); }
    });
  };
  sides(0, 60, (x, i, r) => arm(x + 30, i + (r ? 0 : 1)));
  // contapezzi e quadro comandi
  box(m - 24, 4, 48, 15, "#15181f", 0.35), lit && s.lamp(m, 14, 34, "#ff5a4a", 0.3), k.digits(m - 19, 7, (t) => String(30000 + (Math.floor(t / 1680) % 60000)), "#ff4a4a", 2);
  sides(74, 80, (x, i) => {
    at(F + 34, () => { k.shadow(x, F + 34, 24), box(x, F + 14, 24, 20, "#7a8294", 0.3), p(x - 1, F + 11, 26, 5, "#a8b0c0"), p(x - 1, F + 11, 26, 1, "#e0e4ec"), [0, 1, 2].forEach((q) => g(x + 3 + q * 7, F + 12, 4, 2, ["#ff4a4a", "#ffc040", "#4af090"][q]!, lit ? 230 : 40)), p(x + 4, F + 19, 16, 9, "#3a4050"), p(x + 6, F + 21, 12, 1, "#8a92a4"), p(x + 6, F + 24, 8, 1, "#8a92a4"); });
    k.crate(x + 32, F + 36, 18, 14, "#8a90a0"), i % 2 && k.crate(x + 34, F + 22, 14, 9, "#c89858");
  });
  over.push((t) => blink(t, 1, 420) && g(m + 27, 8, 3, 4, "#ffb030"));
  k.hang(m - 40, 30, "cage", "#fff0d0", 0.6), k.hang(m + 40, 30, "cage", "#fff0d0", 0.6);
  k.spot(m - 32, F + 28, "read", 1, { coat: "tuta", hat: "helmet" }), k.spot(m + 26, F + 30, "talk", -1, { coat: "camice", hat: "helmet" }), k.spot(m - 6, F + 26, "stand", 1, { coat: "tuta" }), k.spot(m + 66, F + 28, "stand", 1, { coat: "tuta", hat: "helmet" });
  void line;
};

export const codice: Room = (k) => {
  const { m, p, g, at, sides, lit, box, s, live, night } = k;
  k.amb("#ccd4ff", 0.52, "#bcc4f0", 0.48), k.plaster("#42507a", F, 0.035), k.floor("carpet", "#3a4460", "#2c3450", "#5a6a94"), k.cornice("#1c2438", 4), k.skirt("#1c2438", 4);
  // lo schermo grande: la fila di chi aspetta la revisione
  k.panel(m - 46, 12, 92, 44, "code", "#6af0a0", { seed: 4, glow: 0.7 }), k.neon(m - 46, 5, "MAIN", "#4ad8e8");
  live.push((t) => { if (!lit) return; for (let i = 0; i < 5; i += 1) { const y = 16 + i * 8; g(m + 12, y, 32, 6, "#101c2c"), g(m + 13, y + 1, 3, 3, i === Math.floor(t / 3000) % 5 ? (blink(t, 0, 300) ? "#ffc040" : "#6a4a1a") : i % 4 === 2 ? "#ff4a5a" : "#4af090"), g(m + 18, y + 1, 10 + ((i * 7) % 14), 1, "#a8c0e8"), g(m + 18, y + 3, 6 + ((i * 11) % 12), 1, "#4a6090"); } });
  sides(52, 58, (x, i) => {
    if (i % 4 === 0) { // la lavagna dello schema
      k.board(x + 3, 14, 42, 32), k.box(x + 7, 18, 10, 6, "#dce8f8", 0.1), k.box(x + 29, 18, 10, 6, "#f8e0dc", 0.1), k.box(x + 18, 34, 12, 7, "#e0f4e0", 0.1), k.line(x + 17, 21, x + 28, 21, "#2f5ab0"), k.line(x + 12, 24, x + 22, 33, "#2f5ab0"), k.line(x + 34, 24, x + 27, 33, "#c83a4a"), p(x + 26, 20, 2, 3, "#2f5ab0"), k.text(x + 8, 40, "V2", "#c83a4a");
    } else if (i % 4 === 1) { for (let r = 0; r < 4; r += 1) for (let q = 0; q < 5; q += 1) { const z = grain(q, r, 5); if (z < 0.2) continue; const c = ["#f4e070", "#f0a0c0", "#90dce8", "#a8e890"][Math.floor(z * 16) % 4]!; const X = x + 4 + q * 9 + (z * 3 | 0); const Y = 13 + r * 10 + ((z * 40 | 0) % 3); p(X + 1, Y + 1, 7, 7, "#1c2438"), p(X, Y, 7, 7, c), p(X + 1, Y + 2, 5, 1, tone(c, -0.5)), p(X + 1, Y + 4, 3, 1, tone(c, -0.5)); } }
    else if (i % 4 === 2) k.win(x + 6, 14, 40, 40, { c: "#4a5474", seed: i, blinds: !night });
    else k.poster(x + 4, 14, 18, 26, "#d8506a", 1), k.poster(x + 28, 18, 18, 24, "#3aa0b8", 2);
    const y = F + 14;
    k.desk(x, y, 50, { c: "#c8a474", kind: "legs", h: 14 });
    at(y, () => { k.crt(x + 3, y - 14, ["#6af0a0", "#7ce4ff", "#ffb84a"][i % 3]!, { w: 18, h: 14, kind: "code", body: "#3a4058" }), k.crt(x + 22, y - 14, ["#7ce4ff", "#ff8ad0", "#6af0a0"][i % 3]!, { w: 18, h: 14, kind: i % 2 ? "graph" : "text", body: "#3a4058", seed: i + 4 }), k.keys(x + 14, y - 13), g(x + 43, y - 19, 3, 5, i % 2 ? "#e84a6a" : "#4ad890", 0), p(x + 43, y - 19, 3, 1, "#e0e4ec"); });
    k.swivel(x + 26, y + 8, i % 2 ? -1 : 1, "#2c3448"), k.spot(x + 26, y + 8, "type", i % 2 ? -1 : 1, i % 3 === 0 ? { phones: true } : {});
  });
  // il tavolo in mezzo: la papera a cui si spiega l'errore, e il cartello
  k.desk(m - 38, F + 34, 76, { c: "#d8b484", kind: "legs", h: 14 });
  at(F + 34, () => {
    const T = F + 20;
    k.crt(m - 32, T, "#ffb84a", { w: 20, h: 15, kind: "code", body: "#3a4058", seed: 8 }), k.crt(m - 11, T, "#6af0a0", { w: 20, h: 15, kind: "code", body: "#3a4058", seed: 12 }), k.keys(m - 16, T + 1, 16);
    k.ball(m + 16, T - 3, 3, "#ffd030"), p(m + 17, T - 9, 4, 4, "#ffd030"), p(m + 21, T - 7, 2, 1, "#f08020"), p(m + 19, T - 8, 1, 1, "#15121c"), k.mug(m + 26, T, "#f0ece0", true), k.papers(m + 5, T, 3, 8);
    for (const [q, c] of [[31, "#4ad890"], [34, "#e84a6a"]] as const) p(m + q, T - 6, 3, 6, c), p(m + q, T - 6, 3, 1, "#e0e4ec"), p(m + q, T - 5, 1, 5, tone(c, 0.4));
  });
  k.hang(m - 62, 8, "tube", "#c8d4ff", 0.6), k.hang(m + 62, 8, "tube", "#c8d4ff", 0.6), k.plant(m - 52, F + 34, 0, 1.1), k.plant(m + 52, F + 34, 1, 0.8);
  lit && s.lamp(m, F - 2, 90, "#7a5aff", 0.2, 0.3);
  k.spot(m - 4, F + 22, "type", 1, { phones: true }), k.spot(m + 22, F + 24, "talk", -1), k.spot(m - 26, F + 20, "cup", 1);
  void box;
};

export const pratiche: Room = (k) => {
  const { m, p, at, sides, lit, over, s, line } = k;
  k.amb("#f0d8a0", 0.36, "#d8b888", 0.34), k.plaster("#8a7a5c", F, 0.07), k.cornice("#5a4228"), k.skirt("#5a4228", 6), k.floor("wood", "#7a5434", "#583c26");
  // la finestra stretta fra gli scaffali: la luce entra di taglio
  k.win(m - 15, 12, 30, 40, { c: "#6a4a30", rows: 3, sun: 1.2 });
  sides(22, 40, (x, i) => {
    if (i % 3 === 2) { for (let j = 0; j < 2; j += 1) k.cabinet(x + 1 + j * 18, F + 4, { w: 17, h: 52, c: j ? "#6e7a68" : "#7e8a74", rows: 5, open: j === 0 ? 2 : -1 }), at(F + 4, () => k.folders(x + 2 + j * 18, F - 48, 8 + ((i + j) % 4), i + j)); }
    else k.bookcase(x, F + 3, 38, 80, { kind: i % 2 ? "papers" : "binders", c: "#7a5432", row: i % 2 ? 13 : 13, colors: ["#8a3a34", "#3a5a7a", "#c8a468", "#5a6a4a", "#a88448", "#4a4458"] });
  });
  // la scala che scorre
  at(F + 12, () => { const x = m + 44; line(x, F + 11, x + 9, 9, "#c89058", 2), line(x + 14, F + 11, x + 21, 9, "#9a6a3c", 2); for (let j = 0; j < 12; j += 1) p(x + 1 + j * 0.7, F + 4 - j * 7, 14, 2, j % 2 ? "#b07c48" : "#d8a468"); });
  p(0, 8, k.W, 1, "#c0a060");
  k.desk(m - 44, F + 28, 88, { c: "#8a5630", h: 15 });
  at(F + 28, () => {
    const T = F + 13;
    k.folders(m - 42, T, 11, 2), k.folders(m - 27, T, 6, 5), k.folders(m + 28, T, 15, 8), k.bankers(m + 14, T), k.papers(m - 8, T, 2, 14), line(m + 4, T - 2, m + 8, T - 6, "#2f5ab0"), p(m - 12, T - 5, 3, 5, "#22242e"), line(m - 11, T - 6, m - 9, T - 11, "#c83a3a"), line(m - 11, T - 6, m - 12, T - 10, "#e0c050"), k.phone(m - 24, T - 12, "#2a2c38");
    p(m + 20, T - 3, 5, 3, "#5a3a28"), p(m + 22, T - 6, 2, 3, "#8a5a3a"); // il timbro
  });
  for (const [x, n, y] of [[m - 66, 13, F + 26], [m - 52, 7, F + 35], [m + 56, 10, F + 34], [m + 72, 15, F + 24]] as const) at(y, () => (k.shadow(x, y, 13), k.folders(x, y, n, x)));
  sides(100, 50, (x, i) => at(F + 28 + (i % 3) * 3, () => k.folders(x + 12, F + 28 + (i % 3) * 3, 6 + (i % 4) * 3, i)));
  k.hang(m - 40, 26, "cup", "#ffd890", 0.7, "#3a5a48"), k.hang(m + 46, 26, "cup", "#ffd890", 0.7, "#3a5a48");
  lit && over.push((t) => { const z = (t % 11000) / 2600; if (z < 1) p(m + 33 + Math.sin(z * 9) * 5, F - 18 + z * 44, 7, 1 + (Math.floor(z * 10) % 2), "#f0ece0"); });
  k.dust(m - 40, 24, 80, 80, 18), s.shade(0, 0, k.W, 20, 0.86, 12);
  k.spot(m, F + 17, "read", 1), k.spot(m + 52, F + 6, "stand", -1, {}, 16), k.spot(m - 58, F + 14, "carry", 1), k.spot(m + 40, F + 38, "read", -1);
};

export const torre: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, night, line } = k;
  k.amb("#ffe8d0", 0.56, "#ffe0c4", 0.5), k.tiles("#8a8494", 0, F, 30), k.floor("marble", "#d8d4d8", "#3a3a4c", "#ffffff", 0.52), k.skirt("#2c2c3a", 4);
  p(0, 0, k.W, 6, "#2c2c3a"), g(0, 6, k.W, 1, lit ? "#ffe8c0" : "#3a3a4c", lit ? 255 : 0), lit && s.lamp(m, 4, k.W * 0.7, "#ffe0b0", 0.35, 0.16);
  // due ascensori, che vanno e vengono
  const lift = (x: number, i: number) => {
    at(F + 1, () => { box(x - 4, 24, 40, F - 23, "#c0964c", 0.35), p(x, 28, 32, F - 27, "#1c1a24"), s.self = lit ? 220 : 40, s.fade(x + 1, 29, 30, F - 29, "#ffe8c0", "#c89858", 4), s.self = 0, p(x + 3, 60, 26, 1, "#8a6434"), p(x + 15, 32, 1, 26, "#d8b478"); });
    box(x + 5, 13, 22, 9, "#15141c", 0.3);
    s.art(x + 34, 52, ["..#..", ".###.", "#####"], { "#": lit ? "#ffd070" : "#6a5a3a" }), s.art(x + 34, 57, ["#####", ".###.", "..#.."], { "#": "#6a5a3a" });
    live.push((t) => {
      const c = ((t + i * 7300) % 15000) / 1000; // cinque secondi aperto, il resto in viaggio
      const o = Math.round(14 * Math.max(0, Math.min(1, c < 1 ? c : c < 4 ? 1 : 5 - c)));
      for (const [a, d] of [[x + 1, -1], [x + 16, 1]] as const) { const X = d < 0 ? a : a + o; const w = 15 - o; if (w < 1) continue; p(X, 29, w, F - 28, "#b8b8c4"), p(X, 29, 1, F - 28, "#e8e8f0"), p(X + w - 1, 29, 1, F - 28, "#6a6a7a"), w > 6 && (p(X + 3, 32, w - 6, 24, "#a4a4b2"), p(X + 3, 62, w - 6, 20, "#a4a4b2")); }
      s.self = 255, k.text(x + 8, 15, c < 5 ? "00" : String(Math.max(1, Math.round(Math.abs(Math.sin((c - 5) * 0.31 + i)) * 80))).padStart(2, "0"), "#ff5040"), blink(t, i, 260) && c >= 5 && k.text(x + 19, 15, "^", "#ff5040"), s.self = 0;
    });
  };
  lift(m - 46, 0), lift(m + 14, 1);
  p(m - 8, 26, 16, 26, "#2c2c3a"), box(m - 7, 27, 14, 24, "#3a3a4c", 0.3); for (let i = 0; i < 10; i += 1) p(m - 5, 29 + i * 2, 4 + (i % 3) * 3, 1, i % 4 ? "#8a8aa0" : "#ffd070");
  sides(56, 62, (x, i) => { if (i % 4 < 2) k.win(x + 6, 12, 50, 62, { c: "#4a4a5c", cols: 3, rows: 3, sill: false, seed: i + 5 }); else k.frame(x + 14, 20, 34, 26, 3, "#2c2c3a"), k.sconce(x + 6, 44), k.sofa(x + 8, F + 14, 46, "#3a4a6a"), k.spot(x + 30, F + 13, "phone", 1, {}, 3); });
  // la reception, e i tornelli
  k.counter(m - 40, F + 26, 80, { c: "#33313f", top: "#e8d8b8", h: 19, kind: "steel" });
  at(F + 26, () => { const T = F + 7; k.crt(m - 32, T, "#7ce4ff", { body: "#e0e0e8", kind: "table" }), k.crt(m + 14, T, "#7ce4ff", { body: "#e0e0e8", kind: "map", seed: 5 }), p(m - 8, T - 9, 1, 9, "#6a8a5a"), k.ball(m - 9, T - 11, 2, "#f0b8c8"), k.ball(m - 5, T - 9, 2, "#f0ece0"), p(m - 10, T - 3, 7, 3, "#c8ccd8"), s.self = lit ? 255 : 0, s.art(m - 6, F + 14, ["......#......", ".....###.....", "....#.#.#....", "...#..#..#...", "..###.#.###..", ".#..#.#.#..#.", "#############"], { "#": lit ? "#ffd890" : "#8a7448" }), s.self = 0; });
  lit && s.lamp(m, F + 16, 26, "#ffd890", 0.35);
  for (const x of [m - 84, m - 62, m + 52, m + 74]) at(F + 32, () => { k.shadow(x, F + 32, 10), box(x, F + 14, 9, 18, "#b8b8c4", 0.3), g(x + 2, F + 16, 5, 2, x === m - 62 ? "#4af090" : "#ff5050", lit ? 255 : 120), line(x + (x < m ? 9 : -1), F + 20, x + (x < m ? 17 : -9), F + 23, "#d8d8e4", 2); });
  k.plant(m - 52, F + 14, 2, 1.1), k.plant(m + 53, F + 14, 2, 1.1), k.cctv(m + 6, 21);
  k.spot(m - 6, F + 16, "talk", 1, { coat: "giacca" }), k.spot(m + 40, F + 18, "stand", -1, { coat: "divisa", hat: "guard" }), k.spot(m - 50, F + 34, "phone", 1, { bag: "#5a3a28" }), k.spot(m - 28, F + 8, "stand", -1), k.spot(m + 30, F + 7, "read", -1);
  void night;
};

export const celle: Room = (k) => {
  const { m, p, g, at, sides, lit, live, over, box, s, W } = k;
  k.amb("#c8d4e0", 0.38, "#b0bcd0", 0.34), k.concrete("#7c8488", 60), k.floor("concrete", "#7a8084", "#60666c");
  // il ballatoio del secondo piano
  p(0, 0, W, 16, "#3a4248"); for (let x = (m % 30) - 30; x < W; x += 30) { p(x + 4, 0, 22, 13, "#15181f"); for (let i = 0; i < 6; i += 1) p(x + 5 + i * 4, 0, 1, 13, "#6a747c"); }
  p(0, 13, W, 4, "#8a7a3a"), p(0, 13, W, 1, "#e0c860"), p(0, 16, W, 1, "#3a3418"); for (let x = m % 9; x < W; x += 9) p(x, 6, 1, 7, "#a8b0b8"); p(0, 6, W, 1, "#d0d8e0"), p(0, 9, W, 1, "#8a949c");
  let n = 0;
  const cell = (x: number, i: number) => {
    const y0 = 28;
    const w = 46;
    p(x - 2, y0 - 2, w + 4, F - y0 + 2, "#4a5258"), p(x, y0, w, F - y0, "#2a3038"), s.plaster(x + 1, y0 + 1, w - 2, F - y0 - 8, "#4a5660", 0.08, i), p(x, F - 7, w, 7, "#343c44"), p(x, F - 8, w, 1, "#5a666e");
    // la finestrina alta, la branda, il lavandino, i giorni segnati sul muro
    k.outside(x + 30, y0 + 5, 9, 7, i, false), [31, 34, 37].forEach((q) => p(x + q, y0 + 5, 1, 7, "#15181f")), s.lamp(x + 34, y0 + 10, 20, k.night ? "#90a8f0" : "#fff0d0", 0.4);
    box(x + 2, F - 14, 26, 3, "#8a949c", 0.3), p(x + 3, F - 17, 24, 3, "#b8b09a"), p(x + 3, F - 17, 24, 1, "#d8d0b8"), p(x + 3, F - 19, 7, 3, "#e8e4d8"), p(x + 3, F - 11, 1, 10, "#6a747c"), p(x + 26, F - 11, 1, 10, "#6a747c"), i % 2 && p(x + 2, F - 34, 26, 2, "#8a949c"), i % 2 && p(x + 3, F - 36, 24, 2, "#b8b09a");
    box(x + 35, F - 18, 8, 4, "#d8dce0", 0.3), p(x + 38, F - 14, 2, 5, "#a8b0b8"), p(x + 38, F - 21, 1, 3, "#8a949c");
    for (let q = 0; q < 7 + (i % 5); q += 1) p(x + 12 + q * 2 - Math.floor(q / 5), y0 + 12, 1, 4, "#8a98a0"), q % 5 === 4 && s.line(x + 4 + q * 2 - Math.floor(q / 5), y0 + 14, x + 12 + q * 2 - Math.floor(q / 5), y0 + 13, "#8a98a0");
    i % 3 === 0 && k.poster(x + 14, y0 + 19, 8, 11, "#c87a5a", 1);
    // chi è dentro
    if (i % 3 !== 1) k.spot(x + (i % 2 ? 18 : 16), F - 2, i % 2 ? "chair" : "sit", i % 2 ? -1 : 1, { coat: "tuta" }, i % 2 ? 8 : 8);
    at(F, () => { for (let q = 0; q < w; q += 5) p(x + q, y0, 2, F - y0, "#8a969e"), p(x + q, y0, 1, F - y0, "#c8d4dc"); for (const y of [y0, 54, F - 3]) p(x, y, w, 2, "#6a767e"), p(x, y, w, 1, "#b0bcc4"); box(x + 23, 50, 7, 9, "#5a646c", 0.35), p(x + 26, 53, 1, 3, "#15181f"); });
    box(x + 15, 19, 15, 8, "#e0c040", 0.25), k.text(x + 19, 21, String(11 + n), "#22242e"), (n += 1);
  };
  sides(3, 56, (x, i) => cell(x + 2, i));
  at(F + 2, () => { box(m - 5, 26, 10, F - 24, "#5a646c", 0.25); g(m - 2, 32, 4, 4, lit ? "#ff4040" : "#5a2020", lit ? 255 : 120), k.vent(m - 4, 42, 8, 8, "#7a868e"); });
  s.lamp(m, 34, 22, "#ff5040", 0.35);
  live.push((t) => { if (blink(t, 1, 900)) g(m - 1, 33, 2, 2, "#ffb0a0"); });
  k.desk(m - 27, F + 32, 54, { c: "#7a868e", kind: "steel", h: 14 });
  at(F + 32, () => { const T = F + 18; k.crt(m - 22, T, "#6af0a0", { kind: "noise", seed: 4 }), k.crt(m - 4, T, "#8ab8ff", { kind: "map", seed: 8 }), k.mug(m + 14, T, "#3a6ad0", true), k.papers(m + 19, T, 2, 7); p(m + 13, T + 5, 1, 1, "#ffd050"), k.ring(m + 21, T + 6, 2, 2, "#e0c040"), p(m + 21, T + 9, 1, 4, "#e0c040"), p(m + 19, T + 8, 1, 3, "#c8ccd8"); });
  for (let i = 1; i * 56 < m + 20; i += 1) for (const d of [-1, 1]) k.hang(m + d * i * 56, 19, "cage", "#f0f4ff", 0.7);
  lit && over.push((t) => { const x = m + Math.sin(t / 2600) * W * 0.42; for (let j = -10; j <= 10; j += 1) for (let i = -22; i <= 22; i += 1) { const d = (i / 22) ** 2 + (j / 10) ** 2; d < 1 && s.beam(x + i, F + 12 + j, "#ffe8b0", 0.2 * (1 - d) * (1 - d) + 0.05 * (1 - d)); } });
  k.spot(m + 4, F + 20, "type", -1, { coat: "divisa" }), k.spot(m - 46, F + 18, "stand", 1, { coat: "divisa", hat: "guard" }), k.spot(m + 48, F + 26, "phone", -1, { coat: "divisa", hat: "guard" });
};

export const udienze: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, line } = k;
  k.amb("#ffe0b0", 0.46, "#ffd0a0", 0.42), k.plaster("#c8b48c", F, 0.03), k.wains("#6e3a22", 50, 26), k.cornice("#e8d8b0", 6), k.floor("carpet", "#7a2430", "#581820", "#c89040");
  const col = (x: number) => { s.cyl(x, 12, 11, F - 18, "#e8dcc0", 0.3); for (const i of [3, 6]) p(x + i, 14, 1, F - 22, "#a89c80"); box(x - 3, 6, 17, 6, "#f0e4c8", 0.3), p(x - 2, 11, 15, 2, "#b8ac8c"), box(x - 3, F - 7, 17, 7, "#e8dcc0", 0.3); };
  // l'emblema con la bilancia
  s.disc(m, 24, 17, 15, "#4a2416"), s.disc(m, 23, 16, 14, "#8a5a2c"), s.disc(m, 23, 14, 12, "#2c1a2c");
  live.push((t) => { const a = Math.round(Math.sin(t / 1500) * 2); const c = "#f0c860"; p(m, 14, 1, 17, c), p(m - 4, 31, 9, 1, c), p(m - 2, 30, 5, 1, c), p(m - 1, 12, 3, 2, c), line(m - 9, 17 + a, m + 9, 17 - a, c); for (const [d, q] of [[-9, a], [9, -a]] as const) line(m + d, 17 + q, m + d - 3, 24 + q, "#a88438"), line(m + d, 17 + q, m + d + 3, 24 + q, "#a88438"), p(m + d - 4, 24 + q, 9, 1, c), p(m + d - 3, 25 + q, 7, 1, "#a88438"); });
  lit && s.lamp(m, 24, 34, "#ffe0a0", 0.4);
  col(m - 62), col(m + 51);
  // il banco dei giudici, rialzato
  at(F + 14, () => { box(m - 52, F + 2, 104, 12, "#5a2c1a", 0.2), k.shadow(m - 52, F + 14, 104); });
  k.counter(m - 46, F + 12, 92, { c: "#7a4022", top: "#a8683a", h: 25 }), k.counter(m - 16, F + 12, 32, { c: "#8a4a28", top: "#c08048", h: 30 });
  at(F + 12, () => { const T = F - 18; p(m + 4, T - 2, 7, 2, "#5a2c1a"), k.papers(m - 12, T, 3, 10), k.bankers(m - 38, F - 13), k.papers(m + 24, F - 13, 5, 9), p(m + 38, F - 16, 2, 3, "#c8dce8"); s.art(m - 7, F - 8, ["....#....", "..#####..", ".#..#..#.", "###.#.###", ".#..#..#.", "....#....", "..#####.."], { "#": "#e8c060" }); });
  live.push((t) => { const h = t % 9000 < 700 && Math.floor(t / 110) % 3 === 0; p(m + 6, F - 23 - (h ? 0 : 3), 6, 3, "#c8864c"), p(m + 6, F - 23 - (h ? 0 : 3), 6, 1, "#e8b078"), line(m + 12, F - 22 - (h ? 0 : 2), m + 16, F - 21, "#8a5630"); });
  const flag = (x: number, a: C, b: C, c: C) => at(F + 6, () => { p(x, 26, 1, F - 20, "#d8b050"), s.ball(x, 25, 1, "#ffe090"); for (let j = 0; j < 30; j += 1) { const w = 5 + Math.round(j * 0.16); [a, b, c].forEach((q, i) => p(x + 1 + i * (w / 3), 28 + j, Math.ceil(w / 3), 1, tone(q, (j + i) % 5 === 0 ? -0.2 : 0))); } });
  flag(m - 45, "#2f8a4a", "#f0ece0", "#c8303c"), flag(m + 40, "#2f4a9a", "#e8c040", "#2f4a9a");
  // i due tavoli delle parti, e il pubblico
  for (const [x, i] of [[m - 78, 0], [m + 38, 1]] as const) k.desk(x, F + 31, 40, { c: "#8a5230", h: 14 }), at(F + 31, () => { k.folders(x + 4, F + 17, 4 + i * 3, i + 2), k.papers(x + 21, F + 17, 2, 11); });
  sides(66, 56, (x, i) => {
    if (i % 4 < 2) k.win(x + 12, 14, 26, 42, { c: "#8a5a34", arch: true, rows: 3, seed: i });
    else box(x + 6, 16, 40, 30, "#22202c", 0.3), k.panel(x + 8, 18, 36, 26, "table", "#ffc860", { seed: i });
    i > 1 && k.bookcase(x + 6, F + 2, 40, 34, { colors: ["#8a2c34", "#2c4a3a", "#8a6a34", "#2f3f6a"], c: "#6a3a22" });
    i > 1 && at(F + 32, () => { k.shadow(x, F + 32, 50), box(x, F + 13, 50, 7, "#8a5230", 0.3), box(x, F + 22, 50, 4, "#a8683a", 0.3), box(x, F + 14, 3, 18, "#7a4426", 0.3), box(x + 47, F + 14, 3, 18, "#7a4426", 0.3); });
    i > 1 && k.spot(x + 16, F + 32, "sit", i % 2 ? 1 : -1, {}, 6), i > 1 && k.spot(x + 34, F + 32, "read", i % 2 ? 1 : -1);
  });
  k.clock(m, 6 + 38, 0, "#c09038", 5), k.hang(m - 34, 8, "globe", "#ffe8c0", 0.6), k.hang(m + 34, 8, "globe", "#ffe8c0", 0.6);
  k.spot(m, F + 1, "stand", 1, { coat: "toga" }), k.spot(m + 30, F + 28, "talk", -1, { coat: "toga" }), k.spot(m - 34, F + 32, "read", 1, { coat: "giacca" }), k.spot(m - 30, F + 3, "stand", 1, { coat: "toga" }), k.spot(m + 30, F + 3, "read", -1, { coat: "toga" }), k.spot(m - 60, F + 20, "stand", 1), k.spot(m + 56, F + 20, "phone", -1);
  void g;
};

export const centrale: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, line } = k;
  k.amb("#c0d0fa", 0.48, "#a8bcf0", 0.44), k.plaster("#3e5480", F, 0.035), k.cornice("#1a2640", 4), k.skirt("#1a2640", 4), k.floor("lino", "#4a5670", "#3a4460", "#6a7898");
  // la mappa della città, con le pattuglie che girano per le strade
  const X = m - 64;
  const Y = 12;
  const w = 128;
  const h = 50;
  box(X - 3, Y - 3, w + 6, h + 6, "#22304c", 0.35);
  s.self = lit ? 255 : 130, p(X, Y, w, h, "#0a1630");
  const roads: [number, number, number, number][] = [];
  for (let i = 0; i < 9; i += 1) { const x = X + 7 + i * 14 + ((i * 5) % 6); roads.push([x, Y, x + ((i * 7) % 11) - 5, Y + h - 1]); }
  for (let i = 0; i < 5; i += 1) { const y = Y + 6 + i * 9 + (i % 2) * 2; roads.push([X, y, X + w - 1, y + ((i * 5) % 9) - 4]); }
  for (let y = 0; y < h; y += 5) for (let x = 0; x < w; x += 6) grain(x, y, 9) > 0.3 && p(X + x + 1, Y + y + 1, 4, 3, grain(x, y, 2) > 0.85 ? "#1c4a3a" : "#142a50");
  roads.forEach(([a, b, c, d], i) => line(a, b, c, d, i % 3 ? "#2c5a9a" : "#4a86d8"));
  for (let x = 0; x < w; x += 1) p(X + x, Y + 33 + Math.round(Math.sin(x / 17) * 5), 1, 4, "#1c5a8a");
  s.self = 0, s.lamp(m, Y + 26, 96, "#5a90ff", lit ? 0.6 : 0.4, 0.62);
  live.push((t) => {
    for (let i = 0; i < 9; i += 1) { const r = roads[(i * 5) % roads.length]!; const z = Math.abs((((t / (15000 + i * 2100) + i * 0.37) % 1) * 2) - 1); const x = Math.round(r[0] + (r[2] - r[0]) * z); const y = Math.max(Y, Math.min(Y + h - 2, Math.round(r[1] + (r[3] - r[1]) * z))); const c = blink(t, i, 170) ? "#ff4a5a" : "#6ab0ff"; g(x, y, 2, 2, c); }
    const i = Math.floor(t / 6000) % 7; const a = X + 14 + ((i * 43) % (w - 28)); const b = Y + 9 + ((i * 17) % (h - 18)); const q = (t % 1200) / 150; s.self = 255, s.ring(a, b, q, q, q < 5 ? "#ffd050" : "#8a6a28"), s.self = 0, g(a, b, 1, 1, "#ffffff");
  });
  sides(4, 46, (x, i) => {
    const y = F + 15;
    k.desk(x, y, 42, { c: "#5a6a8a", kind: "steel", h: 14 });
    at(y, () => { k.crt(x + 3, y - 14, "#6ab0ff", { kind: i % 2 ? "map" : "table", body: "#3a4866" }), k.crt(x + 20, y - 14, "#6af0a0", { kind: "wave", body: "#3a4866", seed: i + 3 }), k.phone(x + 33, y - 14, i % 3 ? "#e8e4d8" : "#d83a3a"), k.keys(x + 8, y - 13); });
    k.swivel(x + 22, y + 7, i % 2 ? -1 : 1), k.spot(x + 22, y + 7, "type", i % 2 ? -1 : 1, { coat: "divisa", phones: true });
  });
  sides(72, 40, (x, i) => { if (i % 3 === 0) k.cork(x + 2, 14, 34, 34, i + 2); else if (i % 3 === 1) { k.board(x + 2, 14, 34, 32); for (let q = 0; q < 4; q += 1) p(x + 5 + (q % 2) * 16, 17 + (q >> 1) * 14, 11, 11, "#c8d0dc"), s.disc(x + 10 + (q % 2) * 16, 21 + (q >> 1) * 14, 2, 2, "#8a6a5a"), p(x + 8 + (q % 2) * 16, 24 + (q >> 1) * 14, 6, 3, "#4a5a78"); line(x + 10, 22, x + 27, 36, "#d83a3a"), line(x + 27, 21, x + 12, 36, "#d83a3a"); } else k.locker(x + 2, F + 2, 3, "#4a6488", 50); });
  k.neon(m - 3, 66, "112", "#ff4a5a"), k.plant(m - 96, F + 32, 0);
  // la radio che non tace
  at(F + 34, () => { k.shadow(m - 14, F + 34, 28), box(m - 14, F + 20, 28, 14, "#3a4866", 0.3), p(m - 12, F + 22, 11, 9, "#1a2640"); for (let j = 0; j < 4; j += 1) p(m - 11, F + 23 + j * 2, 9, 1, "#5a6a8a"); g(m + 2, F + 23, 9, 3, lit ? "#ffb84a" : "#4a3a1a", 200), s.ball(m + 4, F + 30, 1, "#c8d0dc"), s.ball(m + 9, F + 30, 1, "#c8d0dc"), line(m + 11, F + 20, m + 15, F + 6, "#a8b4c8"); });
  lit && live.push((t) => { if (Math.sin(t / 500) + Math.sin(t / 137) > 0.4) for (let q = 0; q < 3; q += 1) s.self = 255, p(m + 17 + q * 3, F + 22 - q, 1, 3 + q * 2, ["#ffd890", "#c8a060", "#8a7048"][q]!), s.self = 0; });
  k.spot(m - 30, F + 33, "talk", 1, { coat: "divisa" }), k.spot(m + 36, F + 34, "cup", -1, { coat: "divisa" });
};

export const sportello: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, text } = k;
  k.amb("#e8ecd8", 0.52, "#dce0cc", 0.48), k.plaster("#a8b09a", F, 0.05), k.wains("#7a7a5a", 26, 30), k.cornice("#6a6a50", 4), k.floor("check", "#b8b49a", "#7a8068", "#d8d4bc", 0.16);
  // il numero, che è sempre quello di un altro
  box(m - 24, 4, 48, 15, "#22242a", 0.35), p(m - 22, 6, 44, 11, "#0c0d12"), lit && s.lamp(m, 14, 40, "#ff5040", 0.35), k.digits(m - 15, 7, (t) => `${String.fromCharCode(65 + (Math.floor(t / 90000) % 4))}${String(100 + (Math.floor(t / 9000) % 400))}`, "#ff4a3a", 2);
  let n = 1;
  const booth = (x: number, i: number) => {
    const w = 46;
    p(x, 28, w, F - 26, "#5a5a44"), box(x, 26, w, 4, "#8a8664", 0.3), p(x + 3, 31, w - 6, 27, "#1c2420"), s.self = lit ? 90 : 0, s.fade(x + 3, 31, w - 6, 27, "#5a6a5c", "#3a4a40", 3), s.self = 0;
    box(x + 6, 33, 12, 16, "#6e7a68", 0.2), k.poster(x + 30, 33, 9, 11, "#d8d0a8", i);
    box(x + 16, 20, 14, 7, "#2f5a7a", 0.3), text(x + 21, 21, String(n), "#ffffff"), (n += 1);
    const shut = i % 3 === 2;
    at(F + 5, () => {
      if (shut) for (let j = 0; j < 27; j += 3) p(x + 3, 31 + j, w - 6, 2, "#b8b49a"), p(x + 3, 33 + j, w - 6, 1, "#6a6a54");
      box(x - 1, F - 30, w + 2, 4, "#c8b484", 0.35), k.box(x + 1, F - 26, w - 2, 31, "#6a6848", 0.25), p(x + 5, F - 21, w - 10, 20, "#5a5a3c"), p(x + 5, F - 21, w - 10, 1, "#3a3a28"), p(x + 5, F - 1, w - 10, 1, "#8a8864");
      if (!shut) k.papers(x + 9, F - 30, 3, 9), p(x + 28, F - 34, 4, 4, "#5a3a28"), p(x + 29, F - 37, 2, 3, "#8a5a3a");
    });
    // il vetro con il buco per parlare
    if (!shut) { s.veil(x + 3, 31, w - 6, 27, "#a8d0d0", 0.1); for (let j = 0; j < 14; j += 1) s.veil(x + 8 + j, 45 - j, 3, 1, "#ffffff", 0.3); s.ring(x + 23, 51, 3, 3, "#c8dcd8"), [0, 1, 2].forEach((q) => p(x + 22 + q, 51, 1, 1, "#22302c")); k.spot(x + 23, F + 2, i % 2 ? "stand" : "talk", 1, { coat: i % 2 ? "gilet" : "giacca" }, 21); }
    else p(x + 13, 40, 20, 9, "#d83a3a"), text(x + 15, 42, "STOP", "#ffffff");
  };
  booth(m - 23, 0), sides(28, 50, (x, i) => booth(x + 2, i + 1));
  // la fila, le corde, la macchinetta dei numeri
  for (const x of [m - 58, m - 20, m + 18, m + 56]) at(F + 25, () => (s.drop(x + 1, F + 25, 5, 2, 0.6), p(x, F + 9, 2, 16, "#d8b050"), p(x, F + 9, 1, 16, "#f0d890"), p(x - 2, F + 24, 6, 1, "#a07828"), s.ball(x + 1, F + 8, 1, "#ffe8a0")));
  at(F + 24, () => { for (const x of [m - 57, m - 19, m + 19]) for (const d of [0, 1]) s.sag(x, F + 11 + d, x + 38, F + 11 + d, 5, d ? "#7a1c34" : "#b83050"); });
  at(F + 36, () => { const x = m - 78; k.shadow(x, F + 36, 12), box(x + 3, F + 20, 5, 16, "#8a8c90", 0.3), box(x, F + 8, 12, 14, "#d83a3a", 0.35), p(x + 2, F + 11, 8, 4, "#ffffff"), p(x + 4, F + 15, 4, 5, "#f4f0e0"); });
  sides(76, 54, (x, i) => { k.seats(x, F + 40, 4, "#4a7a8a"), k.spot(x + 5, F + 40, i % 2 ? "read" : "chair", 1), k.spot(x + 30, F + 40, "phone", -1, {}, 0); });
  k.clock(m - 34, 16, 0, "#8a8c90", 6), k.plant(m + 72, F + 14, 0, 0.7), k.hang(m - 66, 8, "tube", "#f0f8e8", 0.8), k.hang(m + 66, 8, "tube", "#f0f8e8", 0.8);
  lit && live.push((t) => (t % 6100 < 300 && blink(t, 2, 21) ? s.veil(m + 40, 6, 56, 70, "#22261c", 0.26) : undefined));
  k.spot(m - 8, F + 22, "stand", -1), k.spot(m + 8, F + 23, "read", -1), k.spot(m + 30, F + 22, "phone", -1), k.spot(m - 40, F + 23, "stand", 1, { bag: "#7a4a30" });
  void g;
};
