// Le altre quindici stanze dei mestieri: dalla scuola alla sala macchine.
import { BOOKS, F, LEDS, PLACE_H, blink, type RoomKit } from "./room-kit.ts";
import { grain, hash, mix, rnd, smooth, tone, type C } from "./pix.ts";
import type { Room } from "./rooms-a.ts";

const H = PLACE_H;

export const aule: Room = (k) => {
  const { m, p, at, sides, lit, box, s, line, text } = k;
  k.amb("#fff0d0", 0.52, "#f0dcb8", 0.46), k.plaster("#c8c49c", F, 0.04), k.wains("#7a8a62", 24, 28), k.cornice("#8a8464", 4), k.floor("wood", "#b07c4a", "#8a5c36", "#c89058", 0.12);
  // la lavagna, con la lezione di oggi
  box(m - 58, 10, 116, 48, "#9a6434", 0.35), s.plaster(m - 55, 13, 110, 40, "#1f4a3a", 0.09, 6), p(m - 55, 53, 110, 3, "#b87c44"), p(m - 55, 53, 110, 1, "#dca468");
  const ch = "#dce8e0";
  text(m - 50, 17, "E", ch), p(m - 45, 18, 3, 1, ch), p(m - 45, 20, 3, 1, ch), text(m - 40, 17, "MC", ch), text(m - 32, 14, "2", ch), text(m - 50, 26, "24.7", "#f0e08a"), p(m - 50, 33, 22, 1, ch), text(m - 50, 36, "11.3", ch), p(m - 50, 44, 26, 1, "#f0a0a8");
  s.ring(m + 2, 30, 11, 11, ch), line(m + 2, 30, m + 12, 25, "#f0e08a"), line(m + 2, 30, m + 2, 19, ch), line(m + 2, 30, m + 13, 30, ch), text(m + 5, 34, "R", "#f0a0a8");
  line(m + 24, 46, m + 24, 18, ch), line(m + 22, 44, m + 51, 44, ch); for (let i = 0; i < 25; i += 1) p(m + 25 + i, 42 - Math.round((i * i) / 27), 1, 2, "#8ad0f0"); for (let i = 0; i < 24; i += 2) p(m + 26 + i, 34 - Math.round(Math.sin(i / 3.6) * 7), 1, 1, "#f0e08a");
  for (let i = 0; i < 26; i += 1) s.veil(m - 24 + (i % 13), 36 + (i % 7) * 2, 6, 1, ch, 0.12);
  p(m - 40, 52, 6, 1, "#ffffff"), p(m - 30, 52, 4, 1, "#f0a0a8"), box(m + 34, 50, 10, 3, "#4a5a8a", 0.3);
  k.clock(m, 5 + 0, 0, "#c8ccd8", 4);
  sides(64, 60, (x, i) => {
    if (i % 4 < 2) k.win(x + 8, 12, 40, 44, { c: "#e8e0c8", cols: 2, rows: 3, curtain: "#d8a848", seed: i });
    else { // la carta del mondo e gli armadietti
      box(x + 4, 12, 50, 30, "#8a6a44", 0.3), p(x + 6, 14, 46, 26, "#6aa8c8"); for (let j = 0; j < 26; j += 1) for (let q = 0; q < 46; q += 1) { const z = smooth(q, j * 1.2, 9, 6 + i); z > 0.56 && p(x + 6 + q, 14 + j, 1, 1, ["#7ab05a", "#d8b050", "#c8784a", "#b8a0c8"][Math.floor(smooth(q, j, 12, 9) * 5.9) % 4]!); }
      k.locker(x + 5, F + 2, 4, "#c87a4a", 38);
    }
  });
  // la cattedra: il registro, il mappamondo, la mela
  k.desk(m - 34, F + 12, 60, { c: "#a86a3a", h: 15 });
  at(F + 12, () => { const T = F - 3; p(m - 14, T - 2, 20, 2, "#a82c3c"), p(m - 13, T - 3, 18, 1, "#fff8e8"), p(m - 4, T - 3, 1, 1, "#a89878"), s.ball(m - 26, T - 8, 5, "#4a90c8"), p(m - 28, T - 10, 3, 3, "#6ab05a"), p(m - 25, T - 6, 3, 2, "#6ab05a"), s.ring(m - 26, T - 8, 6, 6, "#c09038"), p(m - 27, T - 2, 3, 2, "#c09038"), p(m - 29, T - 1, 7, 1, "#8a6428"), s.ball(m + 13, T - 3, 2, "#d8303c"), p(m + 13, T - 6, 1, 1, "#4a8a3a"), k.papers(m + 17, T, 5, 8); });
  // i banchi in prima fila
  for (const x of [m - 82, m - 42, m - 2, m + 38, m + 78, m - 122, m + 118, m - 162, m + 158, m - 202, m + 198]) {
    k.desk(x, F + 38, 28, { c: "#c89054", kind: "legs", h: 13 });
    at(F + 38, () => { const i = Math.abs(x) % 5; p(x + 4, F + 23, 9, 2, BOOKS[i]!), p(x + 4, F + 23, 9, 1, tone(BOOKS[i]!, 0.3)), k.papers(x + 15, F + 25, 1, 8), line(x + 17, F + 23, x + 21, F + 21, "#e0a030"); });
    k.spot(x + 11, F + 32, Math.abs(x) % 3 ? "read" : "type", x < m ? 1 : -1), k.chair(x + 10, F + 33, x < m ? 1 : -1, "#8a5630");
  }
  k.hang(m - 40, 7, "globe", "#fff0d0", 0.45), k.hang(m + 40, 7, "globe", "#fff0d0", 0.45), k.dust(m - 80, 30, 160, 70), k.plant(m + 58, F + 14, 0, 0.8), k.bin(m - 52, F + 12, "#5a7a8a");
  k.spots.unshift({ x: m + 32, y: F + 10, pose: "talk", dir: -1, kit: { coat: "giacca" } });
  void lit;
};

export const scaffali: Room = (k) => {
  const { m, p, at, sides, lit, live, box, s, line } = k;
  k.amb("#ffd8a0", 0.4, "#f0c090", 0.38), k.plaster("#7a5a3c", F, 0.04), k.cornice("#6e4020", 5), k.floor("wood", "#8a5430", "#643a22", "#a8683a", 0.2), k.rug(m, F + 14, H - 2, 170, "#6e2436", "#c89850");
  // il finestrone ad arco: la luce scende in diagonale
  k.win(m - 22, 9, 44, 54, { c: "#7a4826", arch: true, cols: 4, rows: 4, sun: 1.5 });
  sides(29, 46, (x, i) => k.bookcase(x, F + 3, 44, 80, { c: "#74421f", row: 13, colors: i % 2 ? BOOKS : ["#8c2f3a", "#6a3a24", "#a87434", "#2f5a4a", "#30405f", "#8a7a5a", "#5a3050"] }));
  // la passerella e la scala che scorre sull'ottone
  at(F + 4, () => { p(0, 44, m - 26, 3, "#5a3018"), p(m + 27, 44, k.W, 3, "#5a3018"), p(0, 44, m - 26, 1, "#a86a3a"), p(m + 27, 44, k.W, 1, "#a86a3a"), p(0, 34, m - 26, 1, "#d8b050"), p(m + 27, 34, k.W, 1, "#d8b050"); for (let x = m % 8; x < k.W; x += 8) (x < m - 27 || x > m + 27) && p(x, 35, 1, 9, "#a87c38"); });
  at(F + 12, () => { const x = m - 64; line(x, F + 11, x + 9, 46, "#c08048", 2), line(x + 14, F + 11, x + 22, 46, "#8a5630", 2); for (let j = 0; j < 7; j += 1) p(x + 1 + j * 1.2, F + 5 - j * 7, 15, 2, j % 2 ? "#a86c3c" : "#d09458"); });
  // lo schedario dei prestiti, i busti, il gatto della biblioteca
  at(F + 10, () => { const x = m + 34; k.shadow(x, F + 10, 34), box(x, F - 18, 34, 28, "#8a5028", 0.3); for (let r = 0; r < 4; r += 1) for (let q = 0; q < 4; q += 1) box(x + 2 + q * 8, F - 16 + r * 6, 7, 5, "#a8683a", 0.25), p(x + 4 + q * 8, F - 15 + r * 6, 3, 2, "#f0e8d0"), p(x + 5 + q * 8, F - 13 + r * 6, 1, 1, "#e8c060"); p(x + 5, F - 21, 9, 3, "#c8c0a8"), s.ball(x + 9, F - 28, 3, "#e0dac8"), p(x + 7, F - 25, 6, 4, "#d0c8b4"), p(x + 6, F - 31, 7, 2, "#b8b09c"), p(x + 6, F - 28, 1, 4, "#b8b09c"); });
  live.push((t) => { const x = m + 53; const y = F - 18; const c = "#d88a3a"; const b = Math.sin(t / 900) > 0 ? 1 : 0; p(x, y - 4 - b, 10, 4 + b, c), p(x + 1, y - 5 - b, 7, 1, tone(c, 0.2)), p(x + 7, y - 6, 5, 4, c), p(x + 7, y - 7, 1, 1, c), p(x + 11, y - 7, 1, 1, c), p(x + 2, y - 3, 1, 2, tone(c, -0.3)), p(x + 5, y - 4, 1, 2, tone(c, -0.3)), p(x + 8, y - 4, 1, 1, "#22161a"), p(x + 10, y - 4, 1, 1, "#22161a"), p(x - 2 + (Math.sin(t / 1300) > 0.7 ? 1 : 0), y - 1, 4, 1, tone(c, -0.15)); });
  // i tavoli da lettura con le lampade verdi
  const read = (x: number, w: number, y: number, i: number) => {
    k.desk(x, y, w, { c: "#a0602c", kind: "legs", h: 13 });
    at(y, () => { for (let q = 14; q < w - 8; q += 32) k.bankers(x + q, y - 13); p(x + 22, y - 15, 10, 2, "#f4ecd4"), p(x + 27, y - 15, 1, 2, "#a89878"), p(x + 21, y - 13, 12, 1, BOOKS[i % 9]!), w > 50 && k.folders(x + w - 15, y - 13, 2, i), p(x + 4, y - 15, 7, 2, BOOKS[(i + 3) % 9]!), p(x + 5, y - 17, 6, 2, BOOKS[(i + 5) % 9]!); });
    k.chair(x + 6, y + 1, 1, "#7a4422", "#6e2a34"), k.chair(x + w - 6, y + 1, -1, "#7a4422", "#6e2a34"), k.spot(x + 6, y + 1, "type", 1), k.spot(x + w - 6, y + 1, "read", -1);
  };
  read(m - 48, 92, F + 32, 2), sides(74, 88, (x, i) => read(x + 4, 62, F + 30 + (i % 2) * 5, i));
  k.dust(m - 60, 14, 120, 100, 26);
  k.spot(m - 48, F + 9, "read", 1, {}, 14), k.spot(m + 24, F + 13, "stand", -1);
  void lit;
};

export const corsia: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, line } = k;
  k.amb("#f0f8fa", 0.5, "#e0ecf0", 0.44), k.plaster("#a4c6c8", F, 0.02), k.tiles("#d4e8e4", 58, F, 6), p(0, 56, k.W, 3, "#4aa8a0"), p(0, 56, k.W, 1, "#8ad8d0"), k.cornice("#7a9c9c", 4), k.skirt("#5a8a8a", 4), k.floor("check", "#c0d4d6", "#8fb0b6", "#ffffff", 0.24);
  // la croce e il banco delle consegne
  box(m - 11, 10, 22, 22, "#f0f8f8", 0.2), g(m - 3, 13, 6, 16, lit ? "#ff4a5a" : "#8a3440", lit ? 255 : 0), g(m - 8, 18, 16, 6, lit ? "#ff4a5a" : "#8a3440", lit ? 255 : 0), k.lamp(m, 21, 26, "#ff8a90", 0.3);
  k.clock(m - 24, 20), k.exit(m + 17, 14);
  k.counter(m - 32, F + 9, 64, { c: "#7ac0bc", top: "#f4faf8", h: 18, kind: "steel" });
  at(F + 9, () => { const T = F - 9; k.crt(m - 26, T, "#6af0d0", { kind: "table", body: "#e4e8e8" }), k.phone(m + 14, T, "#f0ece0"), k.folders(m - 6, T, 4, 3), p(m + 26, T - 6, 3, 6, "#8ac8e0"), s.ball(m + 26, T - 8, 2, "#f0a0b0"), s.ball(m + 29, T - 7, 1, "#f0e080"), line(m - 30, F - 1, m + 30, F - 1, "#4aa8a0"); });
  let n = 0;
  sides(38, 72, (x, i) => {
    const y = F + 20;
    const no = n++;
    // il binario e la tenda
    p(x - 2, 14, 72, 1, "#c8d4d8"); for (let q = 0; q < 13; q += 1) p(x + 58 + q, 15, 1, 66, tone("#6ab8c8", [0.2, 0.05, -0.18, -0.05][q % 4]!));
    k.win(x + 8, 20, 22, 26, { c: "#e8f0f0", blinds: i % 2 === 0, seed: i + 2 });
    // la presa dell'ossigeno, il monitor, la flebo
    box(x + 34, 48, 22, 6, "#e4ecec", 0.25), [36, 42, 48].forEach((q, j) => p(x + q, 50, 3, 2, ["#4ad890", "#f0c040", "#e8f0f0"][j]!));
    k.panel(x + 36, 24, 20, 14, "wave", ["#5af08a", "#5ad8f0", "#f0d050"][no % 3]!, { seed: i + 4, body: "#c8d4d8", glow: 0.35 }), p(x + 45, 40, 2, 8, "#8aa0a8");
    at(y - 2, () => { p(x + 3, 36, 1, y - 38, "#c8d4d8"), p(x, 36, 7, 1, "#c8d4d8"), p(x - 1, y - 3, 9, 1, "#8aa0a8"), g(x - 1, 38, 4, 7, "#d8f0ff", lit ? 60 : 0), p(x - 1, 42, 4, 3, i % 2 ? "#e86a7a" : "#8ad8f0"), p(x + 1, 45, 1, 10, "#e8f4f8"), line(x + 1, 55, x + 10, F + 1, "#e8f4f8"); });
    // il letto di fianco, con la testata a sinistra
    at(y, () => {
      k.shadow(x + 6, y, 50, 0.6), p(x + 6, y - 24, 3, 24, "#c8d4d8"), p(x + 6, y - 24, 1, 24, "#ffffff"), p(x + 54, y - 17, 3, 17, "#c8d4d8"), p(x + 6, y - 24, 3, 1, "#ffffff"), box(x + 8, y - 8, 47, 4, "#4a6a78", 0.3), p(x + 9, y - 4, 45, 1, "#22343e"), box(x + 8, y - 12, 47, 5, "#f4f8f8", 0.15), p(x + 8, y - 8, 47, 1, "#7a94a0"), s.disc(x + 11, y - 1, 1, 1, "#3a4a58"), s.disc(x + 52, y - 1, 1, 1, "#3a4a58"), box(x + 57, y - 14, 6, 8, "#f0ece0", 0.2), p(x + 58, y - 12, 4, 1, "#7a94a0"), p(x + 58, y - 10, 3, 1, "#d8404a");
      box(x + 9, y - 16, 13, 5, "#ffffff", 0.12);
      if (no % 4 !== 3) { // chi ci sta dentro
        const z = hash(`letto${no}`); const sk = ["#e8b898", "#b88060", "#7a4e36"][z % 3]!; const hr = ["#4a3428", "#8a8490", "#22181c", "#a86a34"][(z >>> 4) % 4]!;
        p(x + 12, y - 21, 7, 6, sk), p(x + 11, y - 22, 6, 3, hr), p(x + 11, y - 20, 2, 4, hr), p(x + 18, y - 18, 1, 1, tone(sk, -0.25)), p(x + 16, y - 19, 1, 1, "#22181c"), p(x + 19, y - 17, 35, 6, "#5ac0b4"), p(x + 19, y - 17, 35, 1, "#a8ece0"), p(x + 24, y - 18, 24, 1, "#7ad8cc"), p(x + 19, y - 17, 4, 6, "#f4f8f8"), p(x + 26, y - 14, 26, 1, tone("#5ac0b4", -0.2)), p(x + 27, y - 18, 3, 2, sk), p(x + 54, y - 17, 1, 9, tone("#5ac0b4", -0.3));
        for (let q = 0; q < 3; q += 1) p(x + 25 + q * 9, y - 9, 6, 1, "#4aa89c");
      } else p(x + 22, y - 14, 32, 3, "#c8dce0"), p(x + 40, y - 17, 13, 3, "#d8e8ec");
    });
  });
  at(F + 36, () => { const x = m - 14; k.shadow(x, F + 36, 24), box(x, F + 18, 24, 4, "#d84a54", 0.3), box(x + 1, F + 22, 22, 12, "#e8ecec", 0.2), [0, 1].forEach((r) => (p(x + 3, F + 24 + r * 5, 18, 3, "#b8c8cc"), p(x + 10, F + 25 + r * 5, 4, 1, "#5a6a78"))), p(x + 3, F + 14, 4, 4, "#8ad8f0"), p(x + 9, F + 15, 6, 3, "#f4f8f8"), p(x + 17, F + 13, 3, 5, "#f0a050"), s.disc(x + 3, F + 35, 1, 1, "#22304a"), s.disc(x + 20, F + 35, 1, 1, "#22304a"); });
  k.hang(m - 56, 6, "tube", "#f0ffff", 0.5), k.hang(m + 56, 6, "tube", "#f0ffff", 0.5);
  lit && live.push((t) => blink(t, 1, 380) && g(m + 21, F - 13, 2, 1, "#ff5a5a"));
  k.spot(m - 2, F + 2, "phone", 1, { coat: "camice" }), k.spot(m + 40, F + 30, "read", 1, { coat: "camice" }), k.spot(m - 42, F + 34, "talk", -1, { coat: "camice" }), k.spot(m + 22, F + 2, "stand", -1, { coat: "camice" });
};

export const ricette: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, line, text } = k;
  k.amb("#fff0c8", 0.46, "#f0dcb0", 0.42), k.plaster("#5e7a5c", F, 0.03), k.cornice("#6e4420", 5), k.floor("check", "#e0d8c0", "#4a6a5a", "#ffffff", 0.24);
  // cassetti fino al soffitto, ognuno con la sua etichetta
  s.wood(0, 34, k.W, F - 34, "#6e4020", { step: 5 });
  for (let r = 0; r < 6; r += 1) for (let x = (m % 12) - 12, i = 0; x < k.W; x += 12, i += 1) { const y = 36 + r * 8; const z = grain(i, r, 14); box(x + 1, y, 11, 7, tone("#a4683a", (z - 0.5) * 0.18), 0.28), p(x + 4, y + 1, 5, 2, "#f0e8cc"), p(x + 5, y + 2, 3, 1, "#8a7a5c"), p(x + 6, y + 4, 1, 1, "#ffe090"), p(x + 5, y + 5, 3, 1, "#8a6428"); }
  p(0, F - 3, k.W, 4, "#4a2812"), p(0, 32, k.W, 3, "#8a5630"), p(0, 32, k.W, 1, "#c8885a");
  // sopra, i vasi di porcellana e di vetro colorato
  sides(16, 11, (x, i) => { const z = grain(i, 3, 9); const X = x + 1; if (i % 3) box(X, 20, 8, 12, "#f0ece0", 0.12), p(X + 1, 18, 6, 2, "#e0d8c4"), p(X + 3, 16, 2, 2, "#c8a040"), p(X + 1, 24, 6, 4, ["#3a6a9a", "#a83a4a", "#3a7a54"][i % 3]!), p(X + 2, 25, 4, 1, "#f0e0a0"); else { const c = ["#3ad890", "#f08a3a", "#4a8af0", "#d85ac0"][Math.floor(z * 4)]!; s.self = lit ? 90 : 0, s.disc(X + 4, 26, 4, 5, c), p(X + 3, 18, 3, 4, tone(c, 0.2)), p(X + 1, 24, 1, 4, tone(c, 0.6)), s.self = 0, p(X + 2, 16, 5, 2, "#c8a040"); } });
  // la croce verde
  const cross = (on: boolean, q: number) => { const c = on ? ["#3af08a", "#2ac870", "#1a8a4c"][q]! : "#1a4a32"; const d = q * 2; s.self = on ? 255 : 0; p(m - 3 + 0, 8 + d, 7, 21 - d * 2, c), p(m - 10 + d, 15, 21 - d * 2, 7, c), s.self = 0; };
  p(m - 13, 4, 27, 28, "#22342c"), p(m - 13, 4, 27, 1, "#4a6a5a");
  lit && s.lamp(m, 18, 46, "#4af090", 0.6), live.push((t) => { const z = Math.floor(t / 420) % 4; for (let q = 0; q < 3; q += 1) cross(lit && z >= 2 - q ? true : lit && z === 3, q); });
  k.counter(m - 60, F + 18, 120, { c: "#7a4826", top: "#f0ece0", h: 20 });
  at(F + 18, () => {
    const T = F - 2;
    // la bilancia d'ottone, il mortaio, la cassa
    p(m - 44, T - 2, 15, 2, "#c09038"), p(m - 37, T - 17, 1, 15, "#f0c860"), p(m - 38, T - 18, 3, 1, "#ffe8a0"), line(m - 47, T - 14, m - 27, T - 16, "#e8c058"); for (const [a, b] of [[-47, -14], [-27, -16]] as const) line(m + a, T + b, m + a - 3, T + b + 7, "#a88438"), line(m + a, T + b, m + a + 3, T + b + 7, "#a88438"), p(m + a - 4, T + b + 7, 9, 1, "#f0c860"), p(m + a - 3, T + b + 8, 7, 1, "#c09038"); p(m - 49, T - 9, 3, 2, "#c8ccd8");
    p(m - 16, T - 7, 9, 6, "#e8e4d8"), p(m - 15, T - 1, 7, 1, "#c8c0ac"), p(m - 17, T - 8, 11, 1, "#ffffff"), line(m - 10, T - 9, m - 5, T - 16, "#d8d0bc", 2);
    k.crt(m + 32, T, "#5af0a0", { kind: "table", body: "#d8dcd4" }), box(m + 6, T - 9, 14, 9, "#f4f8f4", 0.15), p(m + 8, T - 7, 3, 5, "#3ab070"), p(m + 7, T - 5, 5, 1, "#3ab070"), p(m + 13, T - 6, 5, 1, "#8a9a90"), p(m + 13, T - 4, 4, 1, "#8a9a90"), [0, 1, 2].forEach((q) => (box(m + 22 + q * 3, T - 6 - q, 3, 6 + q, ["#e86a4a", "#4a90e0", "#e0b040"][q]!, 0.3)));
  });
  at(F + 9, () => { const x = m + 66; line(x, F + 8, x + 7, 36, "#c8885a", 2), line(x + 13, F + 8, x + 19, 36, "#9a6238", 2); for (let j = 0; j < 8; j += 1) p(x + 1 + j * 0.9, F + 2 - j * 7, 14, 2, j % 2 ? "#a86c3c" : "#d8a068"); });
  sides(84, 60, (x, i) => { if (i % 2) k.seats(x + 8, F + 34, 3, "#5a9a7a"), k.spot(x + 14, F + 34, "read", 1), k.spot(x + 36, F + 34, "chair", -1); else at(F + 30, () => { const X = x + 16; k.shadow(X, F + 30, 16), box(X, F + 24, 18, 6, "#5a6a68", 0.3), p(X + 7, F - 6, 4, 30, "#8a9a98"), box(X + 2, F - 14, 14, 10, "#e8ecec", 0.2), g(X + 4, F - 12, 10, 5, lit ? "#8af0b0" : "#2a4a3a", lit ? 255 : 0); }), k.plant(x + 46, F + 20, 1, 0.9); });
  k.hang(m - 40, 38, "cup", "#fff0c0", 0.7, "#2f6a4a"), k.hang(m + 40, 38, "cup", "#fff0c0", 0.7, "#2f6a4a");
  k.spot(m - 8, F + 6, "read", 1, { coat: "camice" }), k.spot(m - 20, F + 33, "stand", 1), k.spot(m + 24, F + 7, "stand", -1, { coat: "camice" }), k.spot(m + 74, F + 5, "stand", 1, { coat: "camice" }, 14), k.spot(m + 12, F + 35, "phone", -1);
  void text;
};

export const regia: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, W, text } = k;
  k.amb("#c8c0ff", 0.44, "#b8b0f8", 0.44), k.floor("carpet", "#3a3454", "#2c2844", "#5a5080"), p(0, 0, W, F, "#2c2844");
  // fonoassorbente a cunei
  for (let y = 0; y < F; y += 6) for (let x = (m % 6) - 6; x < W; x += 6) p(x, y, 6, 6, "#2e2a46"), p(x, y, 5, 1, "#46406a"), p(x, y, 1, 5, "#3c3660"), p(x + 5, y, 1, 6, "#1c1a2e"), p(x, y + 5, 6, 1, "#1c1a2e");
  // la parete degli schermi: al centro quello che va in onda
  p(0, 8, W, 58, "#15131f"), p(0, 8, W, 1, "#4a4468"), p(0, 65, W, 1, "#4a4468");
  const kinds = ["face", "bars", "noise", "map", "graph", "face", "wave", "net", "text"] as const;
  const cols = ["#8ab8ff", "#ff8ad0", "#d8e0f0", "#6af0a0", "#ffb84a", "#ffd890", "#5ad8f0", "#c08aff", "#8af0d0"];
  box(m - 34, 10, 68, 46, "#c83a4a", 0.35), p(m - 32, 12, 64, 42, "#0a0c14"), lit && s.lamp(m, 33, 66, "#8ab8ff", 0.8);
  if (lit) live.push((t) => { // il telegiornale: chi legge, il fondale, la striscia delle notizie
    s.self = 255;
    s.fade(m - 32, 12, 64, 34, "#1c3a78", "#3a78b8", 6);
    for (let i = 0; i < 7; i += 1) { const h = 6 + ((i * 7) % 13); p(m - 31 + i * 9, 46 - h, 7, h, "#16305f"); for (let j = 0; j < h - 2; j += 3) p(m - 29 + i * 9 + (j % 2) * 2, 47 - h + j, 1, 1, "#ffd890"); }
    const b = blink(t, 3, 900) ? 1 : 0;
    const X = m - 3;
    p(X - 10, 40, 21, 6, "#7a2438"), p(X - 9, 38, 19, 2, "#8a2c42"), p(X - 6, 37, 13, 1, "#9a3850"), p(X - 10, 40, 2, 6, "#54182a"), p(X - 2, 37, 5, 6, "#f0ece0"), p(X, 38, 1, 7, "#22304a");
    p(X - 2, 34 + b, 5, 4, "#b87c5c"), p(X - 5, 22 + b, 11, 11, "#e8b490"), p(X - 4, 33 + b, 9, 2, "#e0a882"), p(X - 3, 35 + b, 7, 1, "#c88c68"), p(X - 6, 26 + b, 1, 4, "#d09a78"), p(X + 6, 26 + b, 1, 4, "#c88c68"), p(X + 4, 24 + b, 2, 9, "#d09a78");
    p(X - 6, 19 + b, 13, 4, "#4a2c20"), p(X - 5, 17 + b, 11, 2, "#5e3a28"), p(X - 3, 17 + b, 5, 1, "#8a5a3c"), p(X - 6, 22 + b, 2, 5, "#4a2c20"), p(X + 5, 22 + b, 2, 5, "#3a2018");
    const shut = t % 3700 < 130; p(X - 3, 26 + b, 2, shut ? 1 : 2, shut ? "#b87c5c" : "#22181c"), p(X + 2, 26 + b, 2, shut ? 1 : 2, shut ? "#b87c5c" : "#22181c"), p(X - 3, 24 + b, 3, 1, "#4a2c20"), p(X + 2, 24 + b, 3, 1, "#4a2c20"), p(X, 27 + b, 1, 3, "#c88c68"), p(X - 1, 31 + b, 4, Math.floor(t / 130) % 3 ? 1 : 2, "#8a3038");
    s.fade(m + 12, 16, 17, 13, "#f0a050", "#c83a4a", 3), p(m + 11, 15, 19, 1, "#ffffff"), p(m + 11, 29, 19, 1, "#ffffff"), p(m + 15, 22, 11, 5, "#5a1c2c"), p(m + 19, 19, 3, 3, "#ffe8a0");
    p(m - 32, 46, 64, 1, "#ffffff"), p(m - 32, 47, 64, 7, "#c8283c"); const o = Math.floor(t / 60) % 74; for (let i = 0; i < 22; i += 1) { const x = m + 32 - o + i * 7; const w = 2 + ((i * 5) % 4); x > m - 32 && x + w < m + 32 && (p(x, 49, w, 1, "#ffffff"), p(x, 51, Math.max(1, w - 1), 1, "#ffd0d4")); }
    s.self = 0;
  });
  s.self = lit ? 255 : 0, text(m - 30, 58, "PGM", lit ? "#ff6a7a" : "#4a2434"), text(m + 14, 58, "LIVE", lit ? "#ff6a7a" : "#4a2434"), s.self = 0;
  sides(37, 29, (x, i) => { for (let r = 0; r < 3; r += 1) k.panel(x, 11 + r * 18, 25, 14, kinds[(i * 2 + r * 5) % 9]!, cols[(i + r * 4) % 9]!, { seed: i * 3 + r + 1, body: "#3a3658", glow: 0.28 }); });
  // la luce rossa: siamo in onda
  p(m - 24, F - 20, 48, 13, "#15131f"), live.push((t) => { const on = lit && (Math.sin(t / 700) > -0.6); g(m - 22, F - 18, 44, 9, on ? "#f0303c" : "#4a1a24"), s.self = 255, text(m - 11, F - 16, "ON AIR", on ? "#ffffff" : "#8a5a60"), s.self = 0; }), lit && s.lamp(m, F - 12, 56, "#ff3a4a", 0.55, 0.7);
  // il banco: cursori, tasti, livelli
  const y = F + 22;
  at(y, () => {
    k.shadow(0, y, W, 0.4), p(0, y - 5, W, 5, "#1c1a2a");
    for (let j = 0; j < 16; j += 1) p(0, y - 20 + j, W, 1, tone("#4a4668", 0.16 - j * 0.022));
    p(0, y - 21, W, 1, "#a8a4c8"), p(0, y - 5, W, 1, "#6a6690");
    for (let x = (m % 7) - 7, i = 0; x < W; x += 7, i += 1) p(x + 3, y - 14, 1, 8, "#15131f"), p(x, y - 20, 1, 15, i % 6 ? "#403c5c" : "#22202f"), p(x + 2, y - 19, 3, 2, ["#e85a6a", "#5ad8a0", "#6a9af0", "#f0c050"][(i >> 2) % 4]!);
  });
  live.push((t) => { for (let x = (m % 7) - 7, i = 0; x < W; x += 7, i += 1) { const v = Math.round(3 + 3 * Math.sin(t / 1900 + i * 1.7)); p(x + 2, y - 14 + v, 3, 2, "#e8e4f8"), p(x + 2, y - 13 + v, 3, 1, "#8a86a8"); lit && blink(t, i, 700) && g(x + 2, y - 16, 1, 1, LEDS[i % 5]!), lit && g(x + 4, y - 16, 1, 1, "#ffb000"); } });
  sides(30, 70, (x, i) => { // i livelli dell'audio
    at(y, () => { box(x + 6, y - 32, 32, 12, "#22202f", 0.35); }), lit && live.push((t) => { for (let q = 0; q < 2; q += 1) for (let z = 0; z < 14; z += 1) { const v = (0.5 + 0.5 * Math.sin(t / 170 + q + i * 3) * Math.sin(t / 61 + i)) * 14; g(x + 8 + z * 2, y - 29 + q * 4, 1, 3, z < v ? (z > 11 ? "#ff4a5a" : z > 8 ? "#ffd050" : "#4af090") : "#22342c"); } });
  });
  sides(4, 44, (x, i) => { k.swivel(x + 20, F + 34, i % 2 ? -1 : 1, "#5a3a7a"), k.spot(x + 20, F + 34, i % 3 ? "type" : "chair", i % 2 ? -1 : 1, { phones: true }); });
  k.spot(m, F + 38, "talk", 1, { phones: true }), k.spot(m - 34, F + 36, "phone", 1), k.spot(m + 34, F + 37, "read", -1, { phones: true });
};

export const bozze: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, W, line, text } = k;
  k.amb("#ffe8c8", 0.42, "#f0d4b0", 0.4), k.bricks("#8a5a48"), k.cornice("#3a3034", 4), k.floor("wood", "#7a5840", "#583e2e"), k.pipe(6, 4, "#7a8088"), k.skirt("#3a2c2a", 5);
  // la rotativa dietro il vetro della redazione
  const X0 = m - 92;
  const w = 184;
  box(X0 - 3, 17, w + 6, 54, "#3a3440", 0.35), s.self = lit ? 110 : 0, s.fade(X0, 20, w, 48, "#5a6470", "#3a4250", 4), s.self = 0;
  for (let i = 0; i < 4; i += 1) { const x = X0 + 5 + i * 46; box(x, 32, 36, 36, "#4a6a7c", 0.3), p(x + 2, 34, 32, 3, "#2c4454"), p(x + 3, 60, 30, 6, "#2c4454"), [0, 1, 2].forEach((q) => p(x + 5 + q * 10, 62, 6, 2, ["#e8c040", "#d84a54", "#e8ecf0"][q]!)); for (const [a, b, r] of [[10, 44, 7], [25, 44, 7], [18, 55, 5]] as const) s.disc(x + a, b, r, r, "#22343f"), s.disc(x + a, b, r - 1, r - 1, "#a8b4bc"), s.disc(x + a, b, 2, 2, "#4a5a64"); }
  live.push((t) => {
    const v = lit ? t : 0;
    for (let i = 0; i < 4; i += 1) for (const [a, b, r, d] of [[10, 44, 7, 1], [25, 44, 7, -1], [18, 55, 5, 1]] as const) { const x = X0 + 5 + i * 46 + a; const q = (v / 110) * d + i; line(x, b, Math.round(x + Math.cos(q) * (r - 2)), Math.round(b + Math.sin(q) * (r - 2)), "#5a6a74"), p(x - 1, b - 1, 2, 2, "#d8e0e4"); }
    // il nastro di carta, con le colonne già stampate
    const o = Math.floor(v / 22) % 24;
    p(X0, 25, w, 6, "#f4f0e4"), p(X0, 30, w, 1, "#b8b09c"); for (let x = X0 - o; x < X0 + w; x += 24) for (const [a, b, c, e] of [[2, 26, 9, "#22202c"], [2, 28, 5, "#8a8678"], [8, 28, 4, "#8a8678"], [14, 26, 6, "#7a94a8"], [14, 27, 6, "#5a7488"], [14, 28, 6, "#7a94a8"]] as const) { const l = Math.max(X0, x + a); const r = Math.min(X0 + w, x + a + c); r > l && p(l, b, r - l, 1, e); }
    for (let i = 0; i < 4; i += 1) p(X0 + 9 + i * 46, 31, 2, 8, "#e0dac8"), p(X0 + 36 + i * 46, 31, 2, 8, "#e0dac8");
    lit && blink(v, 1, 340) && g(X0 + w - 7, 22, 3, 2, "#ffb030");
  });
  for (let x = X0 + 45; x < X0 + w - 10; x += 46) p(x, 20, 2, 48, "#2c2834"), p(x, 20, 1, 48, "#6a6478");
  for (let j = 0; j < 30; j += 1) s.veil(X0 + 20 + j, 58 - j, 5, 1, "#ffffff", 0.1), s.veil(X0 + 116 + j, 58 - j, 5, 1, "#ffffff", 0.1);
  k.clock(m, 10, 0, "#c8ccd8", 6);
  // le prime pagine da scegliere, appese a un filo
  const page = (x: number, y: number, i: number) => { p(x + 1, y + 1, 15, 20, "#22181a"), p(x, y, 15, 20, "#f0ece0"), p(x + 2, y + 2, 11, 2, "#22202c"), p(x + 2, y + 5, 11, 1, i % 2 ? "#c83a4a" : "#6a6a7a"), p(x + 2, y + 7, 6, 5, ["#7a94a8", "#a88a6a", "#7aa88a"][i % 3]!), [7, 9, 11, 14, 16].forEach((q) => p(x + (q < 13 ? 9 : 2), y + q, q < 13 ? 4 : 11, 1, "#a8a498")), p(x + 6, y - 2, 2, 3, "#d8a050"); };
  sides(98, 58, (x, i) => { if (i % 2) { k.cork(x + 4, 16, 48, 38, i); } else { line(x, 20, x + 56, 20, "#c8b890"); for (let q = 0; q < 3; q += 1) page(x + 3 + q * 18, 21, q + i); } k.bookcase(x + 6, F + 2, 44, 26, { kind: "papers", c: "#6a4a34" }); });
  // le scrivanie della redazione
  const post = (x: number, y: number, i: number) => {
    k.desk(x, y, 46, { c: "#a07048", kind: i % 2 ? "wood" : "steel", h: 14 });
    at(y, () => {
      const T = y - 14;
      if (i % 2) box(x + 5, T - 8, 17, 8, ["#3a5a6a", "#7a3a3a"][(i >> 1) % 2]!, 0.35), p(x + 4, T - 9, 19, 2, "#22202c"), p(x + 7, T - 15, 13, 7, "#f4f0e4"), p(x + 9, T - 13, 8, 1, "#6a6a7a"), p(x + 9, T - 11, 6, 1, "#6a6a7a"), [0, 1].forEach((r) => p(x + 7, T - 5 + r * 2, 13, 1, "#d8dce0")), p(x + 23, T - 9, 2, 2, "#c8ccd8");
      else k.crt(x + 5, T, "#ffc870", { kind: "text", w: 18, h: 14, seed: i + 2 }), k.keys(x + 24, T, 10);
      k.mug(x + 28 + (i % 2) * 2, T, "#f0ece0", i % 3 === 0), k.papers(x + 34, T, 5 + (i % 3) * 2, 9), line(x + 41, T - 1, x + 41, T - 9, "#22202c"), line(x + 41, T - 9, x + 35, T - 13, "#22202c"), p(x + 32, T - 14, 6, 3, "#c83a3a"), g(x + 33, T - 11, 4, 1, lit ? "#fff4d0" : "#4a4650", lit ? 255 : 0), k.lamp(x + 34, T - 5, 20, "#ffe0a0", 0.7, 0.7);
    });
    k.swivel(x + 14, y + 7, 1, "#5a3a34"), k.spot(x + 14, y + 7, "type", 1);
  };
  post(m - 54, F + 24, 1), post(m + 10, F + 24, 2), sides(68, 58, (x, i) => post(x + 6, F + 22 + (i % 2) * 4, i + 3));
  // i pacchi appena legati
  for (const [x, y] of [[m - 80, F + 38], [m - 6, F + 14], [m + 64, F + 38]] as const) at(y, () => { k.shadow(x, y, 16); for (let i = 0; i < 6; i += 1) p(x + (i % 2), y - 2 - i * 2, 16, 2, i % 2 ? "#d8d0bc" : "#f0ece0"), p(x + 15 + (i % 2), y - 2 - i * 2, 1, 2, "#a8a08c"); p(x + 7, y - 13, 2, 13, "#a87c48"), p(x + 2, y - 13, 5, 1, "#22202c"); });
  k.hang(m - 36, 22, "cup", "#ffe0a8", 0.6, "#3a4a5a"), k.hang(m + 36, 22, "cup", "#ffe0a8", 0.6, "#3a4a5a");
  k.spots.unshift({ x: m - 2, y: F + 32, pose: "talk", dir: 1 }), k.spot(m + 58, F + 32, "phone", -1), k.spot(m - 60, F + 34, "read", 1);
  void text, void W;
};

export const quadro: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, line, W } = k;
  k.amb("#fff0d0", 0.48, "#f4e4c0", 0.46), k.plates("#6c7a74", 44, 29), k.floor("steel", "#7a7868", "#5a5a4c"), k.pipe(4, 5, "#c8a040", 52), k.skirt("#4a4a3c", 4);
  p(0, F, W, 3, "#e8b820"); for (let x = (m % 12) - 12; x < W; x += 12) for (let j = 0; j < 3; j += 1) p(x + j, F + j, 6, 1, "#22221c");
  // la città fatta di lampadine
  const X = m - 60;
  box(X - 4, 12, 128, 56, "#3a3c34", 0.4), p(X - 1, 15, 122, 50, "#14160f"), [[X - 2, 14], [X + 121, 14], [X - 2, 65], [X + 121, 65]].forEach(([a, b]) => s.ball(a!, b!, 1, "#a8a890"));
  const bulbs: [number, number, number][] = [];
  const river = (x: number) => 39 + Math.sin((x - X) / 21) * 9;
  for (let x = X; x < X + 120; x += 1) p(x, river(x), 1, 5, "#1c4a78"), p(x, river(x), 1, 1, "#2f6a9a");
  for (let y = 0; y < 9; y += 1) for (let x = 0; x < 24; x += 1) { const z = grain(x, y, 31); const riv = Math.abs(18 + y * 5 - river(X + 2 + x * 5) - 2) < 4.4; if (riv) continue; else if (z > 0.16) bulbs.push([X + 2 + x * 5, 18 + y * 5, z]), p(X + 1 + x * 5, 17 + y * 5, 3, 3, "#2a2c20"); }
  for (let i = 0; i < 6; i += 1) line(X + 4 + i * 22, 16, X + 14 + i * 20, 64, "#2c3a24");
  s.lamp(m, 40, 96, "#ffc050", lit ? 0.62 : 0.5, 0.6);
  live.push((t) => { const out = Math.floor(t / 7000) % 8; bulbs.forEach(([x, y, z]) => { const zone = Math.floor((x - X) / 16); const off = zone === out ? t % 7000 < 2600 : z > 0.93 && blink(t, x, 900); g(x, y, 1, 1, off ? "#4a3a1c" : z > 0.8 ? "#ffffff" : z > 0.5 ? "#ffd860" : "#ff9a40"); !off && z > 0.6 && (g(x + 1, y, 1, 1, "#a87828"), g(x - 1, y, 1, 1, "#a87828"), g(x, y + 1, 1, 1, "#a87828")); }); });
  // gli interruttori grandi come porte
  sides(68, 34, (x, i) => {
    at(F + 2, () => {
      box(x, 16, 30, F - 14, "#7fa09c", 0.3), p(x + 2, 18, 26, F - 19, "#688884"), s.disc(x + 9, 28, 7, 7, "#22241e"), s.disc(x + 9, 28, 6, 6, "#f4f0e0"), s.disc(x + 22, 27, 5, 5, "#22241e"), s.disc(x + 22, 27, 4, 4, "#f4f0e0");
      for (let a = 0; a < 7; a += 1) { const q = Math.PI * (1 + a / 6); p(x + 9 + Math.round(Math.cos(q) * 5), 29 + Math.round(Math.sin(q) * 5), 1, 1, a > 4 ? "#d83a3a" : "#22241e"); }
      const up = (i * 5) % 4 !== 1;
      p(x + 9, 40, 12, 32, "#22241e"), p(x + 9, 40, 1, 32, "#4a4c44"), p(x + 11, 42, 3, 5, "#c8783a"), p(x + 16, 42, 3, 5, "#c8783a"), p(x + 11, 64, 3, 5, "#c8783a"), p(x + 16, 64, 3, 5, "#c8783a"), p(x + 12, up ? 44 : 55, 1, 12, "#f0b070"), p(x + 17, up ? 44 : 55, 1, 12, "#f0b070"), box(x + 6, up ? 40 : 66, 18, 5, up ? "#d83a3a" : "#3a4a8a", 0.4), p(x + 3, 42, 3, 3, "#22241e"), g(x + 3, 42, 2, 2, up ? "#4af090" : "#ff4a4a", 220), p(x + 4, F - 9, 22, 7, "#e8c030"), s.art(x + 13, F - 9, ["..#", ".#.", "###", ".#.", "#.."], { "#": "#22221c" });
    });
    live.push((t) => { for (const [cx, cy, r, z] of [[x + 9, 29, 5, 0], [x + 22, 28, 3, 2]] as const) { const a = -Math.PI * 0.72 + Math.sin(t / 900 + i * 2 + z) * 0.5 + Math.sin(t / 130 + i) * 0.06; line(cx, cy, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), "#d83a3a"); } if ((t + i * 1700) % 6100 < 140) { let py = 48; for (let q = 0; q < 9; q += 1) { const nx = x + 13 + ((q * 5 + Math.floor(t / 40)) % 6); g(nx, py, 2, 2, "#e0f4ff"), (py += 2); } for (let a = -16; a < 16; a += 1) for (let b = -14; b < 14; b += 1) a * a + b * b < 220 && s.beam(x + 15 + a, 56 + b, "#a8d8ff", 0.4 * (1 - (a * a + b * b) / 220)); } });
  });
  // la consolle
  k.counter(m - 52, F + 24, 104, { c: "#5a6a5a", top: "#a8b0a0", h: 17, kind: "steel" });
  at(F + 24, () => { const T = F + 7; for (let i = 0; i < 6; i += 1) box(m - 46 + i * 9, T - 6, 7, 6, "#e8e4d0", 0.2), p(m - 44 + i * 9, T - 5, 1, 3, "#d83a3a"); k.phone(m + 40, T, "#d83a3a"), k.crt(m + 14, T, "#ffb84a", { kind: "graph", body: "#6a7468", w: 20 }), k.mug(m + 35, T, "#e8b820"); });
  live.push((t) => { for (let i = 0; i < 11; i += 1) g(m - 47 + i * 9, F + 14, 3, 2, blink(t, i, 420 + i * 60) ? ["#ff5a4a", "#ffc840", "#5af090"][i % 3]! : "#2c3228"); });
  k.spot(m - 20, F + 13, "read", 1, { coat: "tuta", hat: "helmet" }), k.spot(m + 58, F + 26, "stand", 1, { coat: "tuta", hat: "helmet" }), k.spot(m + 6, F + 12, "phone", -1, { coat: "tuta" }), k.spot(m - 66, F + 30, "talk", -1, { coat: "gilet", hat: "helmet" });
};

export const pompe: Room = (k) => {
  const { m, p, g, at, sides, lit, live, over, box, s, line, W } = k;
  k.amb("#c0f0ff", 0.42, "#a8e0f0", 0.4), k.tiles("#4a8a94", 0, F, 9), k.floor("steel", "#5a7c88", "#446470", "#7aa0ac", 0.4), k.skirt("#2c5a66", 4);
  for (let i = 0; i < W / 18; i += 1) { const x = (i * 37 + 9) % W; const h = 10 + ((i * 13) % 34); for (let j = 0; j < h; j += 1) s.veil(x, 24 + j, 1 + (j % 5 === 0 ? 1 : 0), 1, "#8a5a34", 0.34 * (1 - j / h)); }
  k.pipe(8, 9, "#c8783a", 56), k.pipe(20, 6, "#3a90a8", 48);
  // l'oblò sul cielo: da qualche anno si governa anche quello
  s.disc(m, 48, 29, 29, "#22404a"), s.disc(m, 48, 28, 28, "#8aa8b0"), s.disc(m, 48, 26, 26, "#5a7c88"), s.disc(m, 48, 24, 24, "#101c30"); for (let i = 0; i < 12; i += 1) s.ball(Math.round(m + Math.cos((i / 12) * 6.283) * 26), Math.round(48 + Math.sin((i / 12) * 6.283) * 26), 1, "#c8d8dc");
  s.lamp(m, 50, 62, "#7ab8ff", 0.5);
  live.push((t) => {
    const flash = t % 5300 < 110 || (t % 5300 > 190 && t % 5300 < 240);
    for (let y = -23; y <= 23; y += 1) { const w = Math.floor(Math.sqrt(23.4 * 23.4 - y * y)); for (let x = -w; x <= w; x += 1) { const n = smooth(x + t / 170 + 500, y * 1.9 + 60, 13, 5) * 0.6 + smooth(x + t / 90 + 500, y * 1.6 + 60, 5, 8) * 0.4; const c = mix(mix("#22345c", "#101a34", (y + 23) / 46), flash ? "#e8f0ff" : "#8a9cc0", Math.max(0, (n - 0.42) * 2.1) * (y < 8 ? 1 : 0.45)); g(m + x, 48 + y, 1, 1, c); } }
    for (let i = 0; i < 22; i += 1) { const y = ((i * 11 + t / 14) % 44) - 21; const x = ((i * 17) % 44) - 22 - y * 0.2; x * x + y * y < 480 && g(m + x, 48 + y, 1, 2, "#8ac8ff"); }
    if (flash) { let x = m - 3; for (let y = -19; y < 14; y += 3) { const n = x + (((y * 7) % 5) - 2); s.self = 255, line(x, 48 + y, n, 51 + y, "#ffffff"), s.self = 0, (x = n); } }
    for (let i = 0; i < 12; i += 1) g(m - 16 + i, 34 + 12 - i, 2, 1, "#4a6a94");
  });
  // pompe, volani, valvole, manometri
  sides(34, 62, (x, i) => {
    at(F + 14, () => {
      s.cyl(x + 6, 14, 11, F - 22, "#3a90a8", 0.4), box(x + 3, 30, 17, 5, "#2c6a7c", 0.35), box(x + 3, F - 26, 17, 5, "#2c6a7c", 0.35), k.shadow(x, F + 14, 54);
      s.tube(x + 2, F - 14, 40, 22, "#d8a030", 0.4), box(x + 38, F - 17, 9, 28, "#b87c1c", 0.35), box(x - 1, F - 11, 5, 17, "#b87c1c", 0.35), p(x + 6, F + 8, 8, 6, "#3a5a64"), p(x + 32, F + 8, 8, 6, "#3a5a64"), p(x + 1, F + 12, 46, 3, "#2c4a54"), [10, 16, 22, 28].forEach((q) => p(x + q, F - 11, 1, 16, "#a8741c"));
      box(x + 24, F - 24, 14, 10, "#c8d4d8", 0.3);
    });
    const wx = x + 11;
    const wy = 47;
    box(x + 26, 42, 20, 20, "#5a7c88", 0.3), s.disc(x + 36, 52, 8, 8, "#22343c"), s.disc(x + 36, 52, 7, 7, "#f4f4ea"); for (let a = 0; a < 9; a += 1) { const q = Math.PI * (0.8 + (a / 8) * 1.4); p(x + 36 + Math.round(Math.cos(q) * 5.6), 53 + Math.round(Math.sin(q) * 5.6), 1, 1, a > 6 ? "#e83a3a" : a > 4 ? "#e8a030" : "#22343c"); }
    live.push((t) => {
      const a = t / (lit ? 1900 : 9000) + i;
      s.ring(wx, wy, 9, 8, "#e83a44"), s.ring(wx, wy, 8, 7, "#a82430"); for (let q = 0; q < 3; q += 1) line(Math.round(wx + Math.cos(a + q * 1.047) * 8), Math.round(wy + Math.sin(a + q * 1.047) * 7), Math.round(wx - Math.cos(a + q * 1.047) * 8), Math.round(wy - Math.sin(a + q * 1.047) * 7), "#e83a44"); p(wx - 1, wy - 1, 3, 3, "#ffd050");
      const b = Math.PI * (1.4 + Math.sin(t / 1300 + i) * 0.35 + Math.sin(t / 90) * 0.02); line(x + 36, 53, Math.round(x + 36 + Math.cos(b) * 5), Math.round(53 + Math.sin(b) * 5), "#e83a3a");
      const r = lit ? t / 85 + i : 0; s.disc(x + 47, F - 3, 7, 11, "#3a5a64"), s.ring(x + 47, F - 3, 7, 11, "#8aa8b0"), line(Math.round(x + 47 - Math.cos(r) * 5), Math.round(F - 3 - Math.sin(r) * 9), Math.round(x + 47 + Math.cos(r) * 5), Math.round(F - 3 + Math.sin(r) * 9), "#a8c0c8"), p(x + 46, F - 4, 3, 3, "#ffd050");
      lit && g(x + 27, F - 21, 2, 2, blink(t, i, 500) ? "#5af090" : "#1a5a3a"), lit && g(x + 31, F - 21, 5, 1, "#5ad8f0");
    });
  });
  k.counter(m - 26, F + 14, 52, { c: "#3a7a8a", top: "#a8c8d0", h: 18, kind: "steel" });
  at(F + 14, () => { k.crt(m - 22, F - 4, "#5ad8f0", { kind: "wave", seed: 8 }), k.crt(m - 3, F - 4, "#ffd050", { kind: "map", seed: 4 }), p(m + 16, F - 14, 2, 10, "#c8d4d8"), s.ball(m + 17, F - 15, 2, "#e83a44"), p(m + 21, F - 11, 2, 7, "#c8d4d8"), s.ball(m + 22, F - 12, 2, "#5af090"); });
  // la goccia che nessuno ripara
  over.push((t) => { for (let i = 0; i < 3; i += 1) { const x = m - 74 + i * 72; const z = (t / 12 + i * 37) % 130; if (z < 78) g(x, 28 + z, 1, 2, "#a8e8ff"); else if (z < 104) { s.self = 160, s.ring(x, F + 20, (z - 78) / 3, (z - 78) / 9, "#a8e8ff"), s.self = 0; } } });
  k.hang(m - 62, 26, "cage", "#e8ffff", 0.6), k.hang(m + 62, 26, "cage", "#e8ffff", 0.6), k.smoke(m + 88, F - 18, "#e0f4f8", 40, 0.34, true);
  k.spot(m + 2, F + 3, "read", 1, { coat: "tuta" }), k.spot(m - 38, F + 28, "stand", 1, { coat: "tuta", hat: "helmet" }), k.spot(m + 38, F + 30, "talk", -1, { coat: "gilet", hat: "helmet" }), k.spot(m - 14, F + 2, "phone", 1);
};

export const semafori: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, line, W } = k;
  k.amb("#d0d8ff", 0.36, "#b8c0e8", 0.34), k.plaster("#4a5068", F, 0.04), k.cornice("#22263a", 4), k.skirt("#22263a", 4), k.floor("lino", "#5a5e74", "#484c60", "#7a7e94");
  // la parete degli incroci: strade vere, macchinine vere, semafori che comandano
  const ww = Math.min(W - 8, 236);
  const X = m - (ww >> 1);
  const Y = 10;
  const h = 60;
  box(X - 4, Y - 4, ww + 8, h + 8, "#2c3048", 0.4), s.self = lit ? 200 : 110, p(X, Y, ww, h, "#3a6a4a");
  for (let y = 0; y < h; y += 1) for (let x = 0; x < ww; x += 1) grain(x + X - m + 400, y, 5) < 0.12 && p(X + x, Y + y, 1, 1, "#4a7e58");
  const cx: number[] = [];
  for (let x = m - 102 + 0; x < X + ww; x += 34) x > X + 4 && x < X + ww - 8 && cx.push(x);
  const cy = [Y + 12, Y + 40];
  const q = rnd(12);
  for (let i = -1; i < cx.length; i += 1) for (const [a, b] of [[Y, Y + 8], [Y + 20, Y + 36], [Y + 48, Y + h]] as const) { const x0 = i < 0 ? X : cx[i]! + 9; const x1 = i + 1 < cx.length ? cx[i + 1]! - 1 : X + ww; for (let z = x0 + 1; z + 6 < x1; z += 9) { const c = ["#c8785a", "#d8c090", "#8a9ab8", "#b88a9a", "#a8b0a0"][Math.floor(q() * 5)]!; const bh = Math.min(b - a - 2, 5 + Math.floor(q() * 8)); p(z + 1, a + 2, 6, bh, tone(c, -0.5)), p(z, a + 1, 6, bh, c), p(z, a + 1, 6, 1, tone(c, 0.3)), p(z + 3, a + 1, 1, bh, tone(c, -0.2)), q() < 0.4 && p(z, Math.min(b - 3, a + bh + 2), 3, 2, "#2c8a4a"); } }
  cx.forEach((x) => (p(x, Y, 8, h, "#3a3c48"), p(x + 4, Y, 1, h, "#5a5c68")));
  cy.forEach((y) => { p(X, y, ww, 8, "#3a3c48"); for (let x = X; x < X + ww; x += 6) p(x, y + 4, 3, 1, "#d8c050"); });
  cx.forEach((x) => cy.forEach((y) => { p(x, y, 8, 8, "#44464f"); for (let i = 0; i < 8; i += 2) p(x + i, y - 2, 1, 2, "#e8e8f0"), p(x + i, y + 8, 1, 2, "#e8e8f0"), p(x - 2, y + i, 2, 1, "#e8e8f0"), p(x + 8, y + i, 2, 1, "#e8e8f0"); }));
  s.self = 0, s.lamp(m, 40, ww * 0.55, "#c8e0ff", lit ? 0.4 : 0.3, 0.6);
  const green = (t: number, i: number) => Math.floor(t / 3400 + i * 0.37) % 2 === 0; // vero = passa chi va in orizzontale
  live.push((t) => {
    // ognuno corre fino al rosso, poi aspetta: la posizione si ricava dal tempo, senza ricordare niente
    cy.forEach((y, r) => { for (let i = 0; i < ww / 26; i += 1) { const d = (r + i) % 2 ? 1 : -1; let x = X + ((((i * 26 + d * (t / 46)) % ww) + ww) % ww); cx.forEach((c, j) => { const stop = d > 0 ? c - 6 : c + 10; if (!green(t, j + r) && Math.abs(x - stop) < 6) x = stop; }); const col = ["#e84a4a", "#f0f0f4", "#4a8af0", "#f0c040", "#4ad0a0"][(i * 3 + r) % 5]!; const yy = y + (d > 0 ? 5 : 1); x > X + 1 && x < X + ww - 5 && (g(x, yy, 4, 2, col), g(x + (d > 0 ? 2 : 1), yy, 1, 2, "#22304a"), g(x + (d > 0 ? 4 : -1), yy, 1, 1, "#fff4c0")); } });
    cx.forEach((x, j) => { for (let i = 0; i < 2; i += 1) { const d = (j + i) % 2 ? 1 : -1; let y = Y + ((((i * 31 + j * 11 + d * (t / 58)) % h) + h) % h); cy.forEach((c, r) => { const stop = d > 0 ? c - 5 : c + 10; if (green(t, j + r) && Math.abs(y - stop) < 5) y = stop; }); y > Y + 1 && y < Y + h - 4 && g(x + (d > 0 ? 1 : 5), y, 2, 3, ["#f08a3a", "#c8d0e0", "#a86af0", "#5ad8f0"][(j + i) % 4]!); } });
    cx.forEach((x, j) => cy.forEach((y, r) => { const a = green(t, j + r); const y1 = (t / 3400 + (j + r) * 0.37) % 1 > 0.86; g(x - 3, y - 3, 2, 2, y1 ? "#ffc030" : a ? "#3af080" : "#ff3a3a"), g(x + 9, y + 9, 2, 2, y1 ? "#ffc030" : a ? "#3af080" : "#ff3a3a"); }));
  });
  // un semaforo vero, salvato dalla strada
  const lightpost = (x: number, i: number) => { at(F + 10, () => { k.s.drop(x + 5, F + 10, 9, 3, 0.55), p(x + 4, F - 24, 3, 33, "#5a5e70"), p(x + 4, F - 24, 1, 33, "#8a8ea4"), box(x - 1, F + 7, 13, 3, "#3a3e50", 0.3), box(x, F - 52, 11, 29, "#22242e", 0.4), [0, 1, 2].forEach((r) => (s.disc(x + 5, F - 47 + r * 9, 3, 3, "#0c0e14"), p(x + 1, F - 51 + r * 9, 9, 1, "#4a4e5c"))); }); s.lamp(x + 5, F - 38, 26, "#ffb060", 0.35), live.push((t) => { const z = (t + i * 2100) % 7000; const on = z < 3000 ? 2 : z < 3900 ? 1 : 0; [0, 1, 2].forEach((r) => { s.self = 255, s.disc(x + 5, F - 47 + r * 9, 3, 3, r === on ? ["#ff3a3a", "#ffc030", "#3af080"][r]! : ["#4a1418", "#4a3a14", "#144a2a"][r]!), r === on && p(x + 4, F - 49 + r * 9, 2, 1, "#ffffff"), (s.self = 0); }); }); };
  sides(0, 60, (x, i) => {
    const y = F + 18;
    k.desk(x + 4, y, 50, { c: "#7a86a8", kind: "steel", h: 14 });
    at(y, () => { const T = y - 14; k.crt(x + 8, T, ["#6af0a0", "#7ce4ff"][i % 2]!, { kind: i % 2 ? "net" : "table", body: "#5a6484" }), box(x + 27, T - 5, 24, 5, "#3a4260", 0.35), [0, 1, 2, 3].forEach((j) => (p(x + 29 + j * 6, T - 11, 1, 6, "#c8d0e0"), s.ball(x + 29 + j * 6, T - 12, 1, ["#ff4a4a", "#ffc030", "#3af080", "#6ab0ff"][j]!))); });
    k.swivel(x + 24, y + 8, i % 2 ? -1 : 1), k.spot(x + 24, y + 8, "type", i % 2 ? -1 : 1, { coat: "gilet" });
  });
  // i cartelli stradali in riga, come trofei
  const signs = (x: number) => {
    s.disc(x + 8, 24, 8, 8, "#22263a"), s.disc(x + 7, 23, 8, 8, "#e83a44"), s.disc(x + 7, 23, 6, 6, "#c82c38"), p(x + 2, 22, 11, 3, "#ffffff");
    for (let j = 0; j < 14; j += 1) p(x + 27 - (j >> 1), 16 + j, 1 + (j >> 1) * 2, 1, j > 11 || j < 3 ? "#e83a44" : "#f4f0e4"), j > 2 && j < 12 && (p(x + 27 - (j >> 1), 16 + j, 2, 1, "#e83a44"), p(x + 26 + (j >> 1), 16 + j, 2, 1, "#e83a44")); p(x + 27, 21, 1, 4, "#22242e"), p(x + 27, 26, 1, 1, "#22242e");
    box(x, 36, 15, 15, "#2f6ad0", 0.3), p(x + 7, 39, 2, 9, "#ffffff"), p(x + 5, 41, 6, 1, "#ffffff"), p(x + 6, 40, 4, 1, "#ffffff");
    s.disc(x + 28, 44, 8, 8, "#22263a"), s.disc(x + 27, 43, 8, 8, "#e83a44"), s.disc(x + 27, 43, 6, 6, "#f4f0e4"), k.text(x + 24, 41, "50", "#22242e");
  };
  if (W > 262) sides((ww >> 1) + 12, 60, (x, i) => (i % 2 ? signs(x + 6) : k.cork(x + 6, 18, 34, 30, i + 1), lightpost(x + 47, i)));
  else lightpost(Math.max(3, m - 86), 0);
  k.spot(m - 8, F + 34, "phone", 1, { coat: "gilet" }), k.spot(m + 30, F + 36, "talk", -1);
};

export const tabulati: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, line } = k;
  k.amb("#d8e4f0", 0.42, "#c0cce0", 0.4), k.plaster("#6a7484", F, 0.04), k.cornice("#3a4252", 4), k.skirt("#3a4252", 4), k.floor("lino", "#7a7c84", "#5e6068", "#9a9ca4", 0.12);
  // chi ha chiamato chi: una rete di nomi senza voci
  box(m - 42, 9, 84, 48, "#2c3448", 0.35), p(m - 39, 12, 78, 42, "#08121c"), s.lamp(m, 32, 66, "#4ad8f0", lit ? 0.5 : 0.4);
  const P = Array.from({ length: 13 }, (_, i) => [m - 33 + ((i * 29 + 7) % 67), 16 + ((i * 11 + 3) % 34)] as const);
  const L = P.flatMap((_, i) => [[i, (i * 5 + 3) % 13], ...(i % 2 ? [[i, (i + 4) % 13]] : [])]).filter(([a, b]) => a !== b);
  live.push((t) => {
    s.self = 255;
    L.forEach(([a, b]) => line(P[a!]![0], P[a!]![1], P[b!]![0], P[b!]![1], "#14405a"));
    for (let i = 0; i < 4; i += 1) { const [a, b] = L[(Math.floor(t / 2300 + i * 0.25) * 7 + i * 5) % L.length]!; const z = (t / 2300 + i * 0.25) % 1; line(P[a!]![0], P[a!]![1], P[b!]![0], P[b!]![1], ["#2a90b0", "#b06a2a", "#7a4ab0", "#2ab07a"][i]!), p(P[a!]![0] + (P[b!]![0] - P[a!]![0]) * z, P[a!]![1] + (P[b!]![1] - P[a!]![1]) * z, 2, 2, "#ffffff"); }
    P.forEach(([x, y], i) => { const c = i === Math.floor(t / 4600) % 13 ? "#ffd050" : i % 4 ? "#4ad8f0" : "#ff6a8a"; p(x - 1, y - 1, 3, 3, c), p(x, y, 1, 1, "#ffffff"); });
    s.self = 0;
  });
  // le bobine, che girano a scatti
  sides(46, 34, (x, i) => {
    if (i % 3 === 2) return void k.rack(x + 4, F + 3, 74, { w: 26, seed: i * 7 });
    at(F + 3, () => { k.shadow(x, F + 3, 32), box(x, 12, 32, F - 9, "#a8b4c4", 0.3), p(x + 2, 14, 28, 46, "#22304a"), p(x + 2, 14, 28, 1, "#4a5e80"), box(x + 3, 64, 26, 20, "#8a98ac", 0.25), p(x + 5, 67, 22, 5, "#22304a"), p(x + 5, 76, 22, 1, "#5a6880"), p(x + 5, 79, 22, 1, "#5a6880"), p(x + 13, 42, 6, 6, "#c8d4e0"), p(x + 7, 51, 18, 6, "#3a4a68"); });
    live.push((t) => {
      const st = lit ? Math.floor(t / 900 + i) % 3 : 1;
      const a = (lit ? t / 260 : 0) * (st === 1 ? 0.2 : 1) + i;
      for (const [cx, cy, d] of [[x + 9, 26, 1], [x + 23, 26, 1]] as const) { s.disc(cx, cy, 6, 6, "#c8d4e0"), s.disc(cx, cy, 5, 5, "#4a2c24"), s.disc(cx, cy, 2, 2, "#e8ecf4"); for (let q = 0; q < 3; q += 1) p(cx + Math.round(Math.cos(a * d + q * 2.09) * 4), cy + Math.round(Math.sin(a * d + q * 2.09) * 4), 1, 1, "#e8ecf4"); }
      line(x + 4, 30, x + 13, 45, "#7a5a4a"), line(x + 28, 30, x + 18, 45, "#7a5a4a"); lit && [0, 1, 2, 3].forEach((q) => g(x + 8 + q * 4, 53, 2, 2, blink(t, i * 5 + q, 200) ? ["#5af090", "#ffc040", "#ff5a5a", "#5ab8f0"][q]! : "#22304a"));
    });
  });
  // le stampanti a modulo continuo
  const print = (x: number, y: number, i: number) => {
    at(y, () => { k.shadow(x, y, 38), box(x, y - 18, 38, 18, "#b8bcc4", 0.3), p(x + 2, y - 5, 34, 3, "#8a8e98"), box(x + 2, y - 26, 34, 9, "#d8d4c8", 0.3), p(x + 5, y - 23, 28, 2, "#22242e"), g(x + 30, y - 20, 2, 1, "#5af090", 220); });
    live.push((t) => {
      const o = lit ? Math.floor(t / 150) % 6 : 0;
      for (let j = 0; j < 17; j += 1) { const w = 26; const X = x + 6; const Y = y - 21 + j; const band = Math.floor((j - o + 60) / 3) % 2; if (j < 3 || Y > y - 1) continue; p(X, Y, w, 1, band ? "#c8ecd4" : "#f4f4ea"), p(X, Y, 1, 1, "#8a8e98"), p(X + w - 1, Y, 1, 1, "#8a8e98"), (j - o + 60) % 3 === 1 && (p(X + 3, Y, 7 + ((j - o + 60) * 5) % 5, 1, "#5a6478"), p(X + 17, Y, 5, 1, "#5a6478")); }
      lit && p(x + 6 + (Math.floor(t / 40) % 24), y - 22, 4, 2, "#e84a5a");
    });
    at(y + 6, () => { for (let j = 0; j < 5; j += 1) p(x + 4 + (j % 2) * 2, y + 5 - j, 28, 1, j % 2 ? "#c8ecd4" : "#f4f4ea"); });
  };
  print(m - 62, F + 25, 0), print(m + 24, F + 25, 1), sides(86, 66, (x, i) => { print(x + 4, F + 27, i), k.crate(x + 46, F + 28, 18, 13), at(F + 28, () => k.papers(x + 47, F + 15, 8, 14)); });
  k.desk(m - 20, F + 30, 40, { c: "#8a90a0", kind: "steel" }), at(F + 30, () => { k.crt(m - 16, F + 17, "#5ad8f0", { kind: "table" }), k.phone(m + 4, F + 17, "#22242e"), k.papers(m + 13, F + 17, 4, 6); });
  k.hang(m - 60, 8, "tube", "#f0f4ff", 0.7), k.hang(m + 60, 8, "tube", "#f0f4ff", 0.7);
  k.spot(m - 2, F + 20, "phone", 1), k.spot(m + 14, F + 14, "read", 1), k.spot(m - 28, F + 14, "read", -1), k.spot(m + 70, F + 34, "carry", -1);
};

export const cassette: Room = (k) => {
  const { m, p, g, at, sides, lit, live, over, box, s, line, W, text } = k;
  k.amb("#e8ecf8", 0.4, "#d8dcec", 0.38), p(0, 0, W, F, "#3a4050"), k.floor("marble", "#c8c8d0", "#7a7c8c", "#ffffff", 0.5), p(0, 0, W, 8, "#22262f"), p(0, 8, W, 1, "#d8b050");
  // le cassette, in ordine numerico: due serrature, un numero, nessun nome
  let n = 0;
  for (let r = 0; r < 7; r += 1) for (let x = (m % 16) - 16; x < W; x += 16) {
    if (x + 16 > m - 34 && x < m + 34) continue;
    const h = r < 5 ? 10 : 13;
    const y = r < 5 ? 11 + r * 10 : 61 + (r - 5) * 13;
    const z = grain(n, 2, 8);
    box(x, y, 16, h, tone("#a4acbc", (z - 0.5) * 0.14), 0.3), p(x + 2, y + 2, 5, 3, "#d8b050"), p(x + 3, y + 3, 3, 1, "#6a4a18"), s.dot(x + 10, y + 3, "#22262f"), s.dot(x + 13, y + 3, "#22262f"), p(x + 9, y + 6, 5, 1, "#6a7284"), n++;
  }
  k.skirt("#22262f", 3);
  // la porta tonda del caveau, aperta di un quarto
  at(F + 2, () => { box(m - 32, 8, 64, F - 6, "#5a6274", 0.35); s.disc(m, 48, 29, 32, "#22262f"), s.disc(m, 48, 28, 31, "#8a92a4"), s.disc(m, 48, 25, 28, "#c8d0e0"), s.disc(m, 48, 24, 27, "#9aa2b4"), s.disc(m, 48, 18, 20, "#b0b8c8"), s.ring(m, 48, 18, 20, "#6a7284"), s.ring(m, 48, 24, 27, "#5a6274"); for (let i = 0; i < 16; i += 1) { const a = (i / 16) * 6.283; s.ball(Math.round(m + Math.cos(a) * 21), Math.round(48 + Math.sin(a) * 23.5), 1, "#e0e6f0"); } box(m + 26, 24, 8, 12, "#5a6274", 0.4), box(m + 26, 60, 8, 12, "#5a6274", 0.4); });
  live.push((t) => { const a = Math.sin(t / 5200) * 1.4; for (let i = 0; i < 5; i += 1) { const q = a + (i / 5) * 6.283; const x = Math.round(m + Math.cos(q) * 12); const y = Math.round(48 + Math.sin(q) * 13); line(m, 48, x, y, "#e8c058"), line(m + 1, 48, x + 1, y, "#a87c30"), s.ball(x, y, 1, "#ffe090"); } s.disc(m, 48, 4, 4, "#a87c30"), s.disc(m, 48, 3, 3, "#ffe090"), g(m - 1, 47, 1, 1, "#ffffff"); });
  box(m - 60, 24, 17, 22, "#2c3040", 0.35), g(m - 58, 26, 13, 5, lit ? "#5af090" : "#1a4a32", lit ? 255 : 160), [0, 1, 2].forEach((r) => [0, 1, 2].forEach((c) => box(m - 58 + c * 5, 33 + r * 4, 4, 3, "#c8d0e0", 0.2)));
  // il tavolo di velluto: una cassetta aperta, due chiavi
  at(F + 32, () => {
    k.shadow(m - 38, F + 32, 76, 0.45), box(m - 38, F + 14, 76, 5, "#7a4a2c", 0.35), p(m - 36, F + 13, 72, 2, "#7a1c34"), p(m - 36, F + 13, 72, 1, "#a83050"), p(m - 34, F + 19, 5, 13, "#5a3420"), p(m + 29, F + 19, 5, 13, "#5a3420"), p(m - 29, F + 19, 58, 3, "#5a3420");
    box(m - 20, F + 4, 30, 9, "#8a92a4", 0.35), p(m - 18, F + 3, 26, 2, "#22262f"), box(m - 20, F - 6, 30, 5, "#a4acbc", 0.3), k.papers(m - 15, F + 4, 2, 9), p(m - 4, F + 1, 4, 3, "#e8c058"), p(m + 1, F + 2, 5, 2, "#e8c058"), p(m - 3, F, 3, 1, "#ffe8a0");
    for (const x of [m + 17, m + 25]) s.ring(x, F + 11, 1, 1, "#ffe090"), p(x + 1, F + 11, 5, 1, "#e8c058"), p(x + 4, F + 12, 1, 1, "#e8c058");
  });
  for (const x of [m - 22, m + 22]) k.hang(x, 10, "spot", "#fff0d0", 0.9);
  sides(74, 76, (x, i) => { k.hang(x + 30, 10, "spot", "#fff0d0", 0.7); i % 2 ? (k.chair(x + 14, F + 26, 1, "#5a3420", "#7a1c34"), k.spot(x + 14, F + 26, "chair", 1)) : at(F + 22, () => { k.shadow(x + 12, F + 22, 32), p(x + 12, F + 8, 32, 2, "#c8d0e0"), p(x + 14, F + 10, 1, 12, "#8a92a4"), p(x + 41, F + 10, 1, 12, "#8a92a4"), p(x + 14, F + 17, 28, 1, "#8a92a4"), box(x + 16, F, 22, 8, "#8a92a4", 0.35), p(x + 24, F + 3, 6, 2, "#d8b050"); }); });
  k.cctv(m - 66, 14), k.cctv(m + 64, 14);
  // dopo l'orario, i raggi
  if (!lit) over.push((t) => { for (let i = 0; i < 4; i += 1) { const y0 = F - 6 + i * 8; for (let x = 0; x < W; x += 1) s.beam(x, Math.round(y0 + (x / W) * (i % 2 ? 14 : -10) + Math.sin(t / 3000 + i) * 3), "#ff2a3a", 0.6); } });
  k.spot(m - 48, F + 30, "read", 1, { coat: "giacca" }), k.spot(m + 48, F + 30, "stand", -1), k.spot(m + 60, F + 10, "stand", -1, { coat: "divisa", hat: "guard" }), k.spot(m - 70, F + 12, "carry", 1, { coat: "giacca" });
  void text;
};

export const borsa: Room = (k) => {
  const { m, p, g, at, sides, lit, live, over, box, s, W, line } = k;
  k.amb("#e0f0e8", 0.42, "#d0e0d8", 0.4), k.plaster("#46584f", F, 0.03), k.floor("carpet", "#3a5a4c", "#2c463a", "#6a8a6a"), k.cornice("#2a3a32", 4), k.skirt("#22302a", 4);
  // il nastro dei titoli
  p(0, 6, W, 11, "#22302a"), p(0, 7, W, 9, "#0a100c");
  const N = ["AETH", "NEXO", "LUMA", "KRN", "VTX", "ORB", "SOL", "MIRA", "TNK", "PLX"];
  live.push((t) => { if (!lit) return; const o = Math.floor(t / 34); s.self = 255; for (let i = 0; i < W / 58 + 2; i += 1) { const x = i * 58 - (o % 58); const z = (i + Math.floor(o / 58)) % 10; const up = (z * 7) % 3 !== 0; k.text(x, 9, N[z]!, "#ffd890"), k.text(x + 19, 9, `${up ? "+" : "-"}${1 + ((z * 3) % 8)}.${(z * 7) % 10}`, up ? "#4af090" : "#ff5a5a"), s.art(x + 38, 10, up ? ["..#..", ".###.", "#####"] : ["#####", ".###.", "..#.."], { "#": up ? "#4af090" : "#ff5a5a" }); } s.self = 0; });
  // il grande grafico a candele
  box(m - 66, 20, 132, 48, "#2c3a34", 0.35), p(m - 63, 23, 126, 42, "#080e0a"), s.lamp(m, 44, 90, "#4af090", lit ? 0.34 : 0.2, 0.7);
  live.push((t) => {
    if (!lit) return;
    for (let j = 0; j < 4; j += 1) g(m - 63, 29 + j * 9, 126, 1, "#14241a");
    const o = Math.floor(t / 1600);
    const v = (i: number) => smooth(i, 1, 9, 3) * 0.62 + smooth(i, 2, 3, 7) * 0.38;
    for (let i = 0; i < 25; i += 1) { const a = v(o + i); const b = v(o + i + 1) + (i === 24 ? Math.sin(t / 170) * 0.04 : 0); const up = b >= a; const c = up ? "#3ae088" : "#f04a54"; const y0 = 62 - Math.max(a, b) * 36; const h = Math.max(1, Math.abs(a - b) * 36); const X = m - 61 + i * 5; g(X + 1, y0 - 2 - grain(o + i, 1) * 3, 1, h + 4 + grain(o + i, 2) * 4, tone(c, -0.35)), g(X, y0, 3, h, c), g(X, 64 - Math.round(grain(o + i, 4) * 5), 3, Math.round(grain(o + i, 4) * 5) + 1, "#2a4a5a"); }
    for (let i = 0; i < 125; i += 1) { const y = 62 - (v(o + i / 5) * 0.5 + v(o + i / 5 + 3) * 0.5) * 36; g(m - 62 + i, y, 1, 1, "#ffd050"); }
  });
  sides(70, 58, (x, i) => { box(x + 4, 20, 48, 46, "#2c3a34", 0.35), k.panel(x + 7, 23, 42, 40, "table", i % 2 ? "#5af0a0" : "#ffb84a", { seed: i + 2, body: "#22302a", glow: 0.4 }); });
  for (const [i, off] of [-6, 0, 1, 8].entries()) k.clock(m - 30 + i * 20, F - 12, off, "#c8d8d0", 5);
  // i banchi: due telefoni a testa, tre schermi, la voce alta
  const seat = (x: number, y: number, i: number) => {
    k.desk(x, y, 52, { c: "#8a7a5c", kind: "steel", h: 14 });
    at(y, () => { const T = y - 14; k.crt(x + 2, T, "#5af0a0", { kind: "graph", body: "#4a544e", seed: i }), k.crt(x + 19, T, "#ff6a6a", { kind: "graph", body: "#4a544e", seed: i + 5 }), k.crt(x + 36, T, "#ffb84a", { w: 14, kind: "table", body: "#4a544e", seed: i + 3 }), k.phone(x + 15, T + 1, "#e83a44"); });
    k.spot(x + 14, y + 8, i % 2 ? "phone" : "talk", 1, { coat: "giacca" }), k.spot(x + 38, y + 9, i % 2 ? "talk" : "phone", -1);
  };
  seat(m - 54, F + 18, 1), seat(m + 4, F + 18, 2), sides(62, 58, (x, i) => seat(x + 4, F + 17 + (i % 2) * 3, i + 3));
  at(0, () => { for (let i = 0; i < W / 9; i += 1) { const x = (i * 41) % W; const y = F + 22 + ((i * 13) % 20); const z = i % 3; p(x, y, 5 - z, 2, ["#f4f0e4", "#d8d0bc", "#f0d870"][z]!), p(x + 1, y, 2, 1, "#8a8678"); } });
  lit && over.push((t) => { for (let i = 0; i < 5; i += 1) { const z = (t / 1500 + i * 0.63) % 3; if (z > 1) continue; const x = m - 80 + ((i * 47 + Math.floor(t / 1500 + i * 0.63) * 31) % 160); p(x + Math.sin(z * 7) * 6, F - 10 + z * 40, 4, 1 + (Math.floor(z * 12) % 2), "#f4f0e4"); } });
  k.spot(m - 6, F + 34, "talk", 1, { coat: "giacca" }), k.spot(m + 58, F + 36, "phone", 1, { coat: "giacca" });
  void line;
};

export const radar: Room = (k) => {
  const { m, p, g, at, sides, lit, live, box, s, line, W } = k;
  k.amb("#d0f4e0", 0.44, "#c0e8d4", 0.42), k.plates("#646c78", 48, 29), k.floor("steel", "#4a5c52", "#38463e", "#5a7064", 0.26), k.pipe(5, 5, "#5a6e62", 60), k.skirt("#26302a", 4);
  const cy = 46;
  at(0, () => { s.disc(m, cy, 39, 39, "#1c2620"), s.disc(m, cy, 38, 38, "#7a8a80"), s.disc(m, cy, 36, 36, "#5a6a60"), s.disc(m, cy, 34, 34, "#06140c"); for (let i = 0; i < 24; i += 1) { const a = (i / 24) * 6.283; i % 6 ? p(Math.round(m + Math.cos(a) * 36), Math.round(cy + Math.sin(a) * 36), 1, 1, "#c8d8cc") : s.ball(Math.round(m + Math.cos(a) * 36), Math.round(cy + Math.sin(a) * 36), 1, "#c8d8cc"); } });
  s.lamp(m, cy, 84, "#4af090", lit ? 0.42 : 0.5, 0.95);
  // l'eco: ogni punto ricorda quando è passata la linea
  const D: [number, number, number, number][] = [];
  for (let y = -33; y <= 33; y += 1) for (let x = -33; x <= 33; x += 1) { const r = Math.hypot(x, y); r <= 33 && D.push([x, y, r, Math.atan2(y, x)]); }
  live.push((t) => {
    const a = (t / 760) % 6.2832;
    for (const [x, y, r, b] of D) {
      const d = (((a - b) % 6.2832) + 6.2832) % 6.2832;
      const land = smooth(x + 80, y + 80, 13, 4) > 0.6;
      const grid = Math.abs(r - 11) < 0.5 || Math.abs(r - 22) < 0.5 || Math.abs(r - 33) < 0.6 || x === 0 || y === 0;
      const v = (d < 0.05 ? 1 : Math.max(0, 0.5 - d * 0.26)) + (grid ? 0.24 : 0) + (land ? 0.1 + Math.max(0, 0.2 - d * 0.05) : 0);
      g(m + x, cy + y, 1, 1, v > 0.9 ? "#d8ffe4" : mix("#06180e", "#4af090", Math.min(1, v)));
    }
    for (let i = 0; i < 4; i += 1) { const b = i * 1.7 + 0.6 + t / 90000; const r = 9 + ((i * 11) % 22); const d = (((a - b) % 6.2832) + 6.2832) % 6.2832; const x = m + Math.cos(b) * r; const y = cy + Math.sin(b) * r; d < 4.5 && (g(x - 1, y - 1, 2, 2, d < 1.4 ? "#f0fff4" : "#7af0b0"), d < 1.4 && g(x + 2, y - 3, 4, 1, "#4af090")); }
  });
  // le carte trasparenti, i livelli di allerta, le consolle
  sides(46, 62, (x, i) => {
    if (i % 2 === 0) { box(x + 2, 14, 50, 44, "#3a4a40", 0.35), p(x + 5, 17, 44, 38, "#0c2018"); s.self = 110; for (let y = 0; y < 38; y += 1) for (let q = 0; q < 44; q += 1) { const z = smooth(q + i * 50, y, 11, 6); const e = Math.floor(z * 9); (e !== Math.floor(smooth(q + 1 + i * 50, y, 11, 6) * 9) || e !== Math.floor(smooth(q + i * 50, y + 1, 11, 6) * 9)) && p(x + 5 + q, 17 + y, 1, 1, z > 0.6 ? "#c8a050" : "#3a9a68"); } s.self = 0; live.push((t) => { const z = (t / 90 + i * 9) % 44; for (let q = 0; q < z; q += 3) g(x + 5 + q, 50 - Math.sin((q / 44) * 3.14) * 26, 1, 1, "#ff6a5a"); g(x + 4 + z, 49 - Math.sin((z / 44) * 3.14) * 26, 2, 2, "#ffffff"); }); }
    else { box(x + 14, 12, 24, 52, "#26302a", 0.35); for (let q = 0; q < 5; q += 1) { const c = ["#f0f0f0", "#ff4a4a", "#ffa030", "#4af090", "#4a9af0"][q]!; const on = q === 3; g(x + 17, 15 + q * 9.6, 18, 7, on ? c : tone(c, -0.72), on ? 255 : 90), k.text(x + 24, 16 + q * 9.6, String(q + 1), on ? "#0c1c14" : tone(c, -0.35)); } s.lamp(x + 26, 46, 26, "#4af090", 0.4); }
    const y = F + 13;
    k.counter(x, y, 54, { c: "#5a6e62", top: "#8aa090", h: 17, kind: "steel" });
    at(y, () => { const T = y - 17; k.crt(x + 4, T, "#5af0a0", { kind: "map", body: "#6a7a70", seed: i + 4 }), k.crt(x + 22, T, "#ffb84a", { kind: "wave", body: "#6a7a70", seed: i }), k.phone(x + 41, T, "#c83a3a"); for (let q = 0; q < 8; q += 1) s.ball(x + 6 + q * 6, y - 9, 1, ["#c8d0c8", "#e8c040", "#c83a3a"][(q + i) % 3]!); });
    k.swivel(x + 24, y + 9, i % 2 ? -1 : 1, "#3a4a40"), k.spot(x + 24, y + 9, "type", i % 2 ? -1 : 1, { coat: "divisa", phones: true });
  });
  // il pulsante, sotto il suo coperchio
  at(F + 28, () => { k.shadow(m - 13, F + 28, 26), box(m - 13, F + 12, 26, 16, "#4a5a50", 0.3), p(m - 15, F + 9, 30, 4, "#e8c030"); for (let x = 0; x < 30; x += 6) p(m - 15 + x, F + 9, 3, 4, "#22261c"); p(m - 6, F + 5, 12, 4, "#22261c"), p(m - 5, F + 3, 10, 3, "#e83040"), p(m - 4, F + 2, 8, 1, "#ff8a90"), s.veil(m - 8, F - 1, 16, 10, "#c8f0e0", 0.22), p(m - 8, F - 1, 16, 1, "#c8f0e0"), p(m - 8, F - 1, 1, 10, "#a8d8c8"), p(m + 7, F - 1, 1, 10, "#a8d8c8"); });
  s.lamp(m, F + 4, 22, "#ff5a5a", 0.5);
  lit && live.push((t) => blink(t, 1, 1100) && g(m - 3, F + 4, 6, 1, "#ff9aa0"));
  k.spot(m - 28, F + 30, "stand", 1, { coat: "divisa", hat: "guard" }), k.spot(m + 26, F + 31, "phone", -1, { coat: "divisa" });
  void line, void W;
};

export const esperimenti: Room = (k) => {
  const { m, p, g, at, sides, lit, live, over, box, s, line, text } = k;
  k.amb("#e0fff8", 0.46, "#d0f0ec", 0.42), k.tiles("#8ab0b0", 0, F, 8), k.cornice("#5a7c80", 4), k.skirt("#3a5a60", 4), k.floor("check", "#c8d8d8", "#9ab0b4", "#ffffff", 0.36);
  // la vasca, con qualcosa che dorme
  at(F + 14, () => { k.shadow(m - 21, F + 14, 42, 0.45), box(m - 21, F - 2, 42, 16, "#5a7078", 0.35), box(m - 21, 10, 42, 7, "#5a7078", 0.35), s.tube(m - 4, 0, 8, 10, "#c8d4d8"), [0, 1, 2, 3].forEach((q) => p(m - 16 + q * 9, F + 2, 5, 8, "#2c4048")); s.self = lit ? 150 : 190; for (let i = 0; i < 36; i += 1) { const u = Math.abs(i - 17.5) / 18; p(m - 18 + i, 17, 1, F - 19, mix("#1aa87a", "#0a4a3c", u * u)); } s.self = 0; });
  s.lamp(m, 52, 78, "#4af0b0", lit ? 0.5 : 0.62);
  live.push((t) => {
    const b = Math.round(Math.sin(t / 1300) * 4);
    const c = "#c8f0b0";
    const y = 40 + b;
    s.self = 210;
    for (let q = 0; q < 6; q += 1) { let x = m - 7 + q * 3; for (let j = 0; j < 17; j += 1) p(x + Math.round(Math.sin(t / 420 + j * 0.45 + q * 1.3) * (j * 0.16)), y + 9 + j, 2 - (j > 10 ? 1 : 0), 1, tone(c, -0.18 - j * 0.02)); x += 0; }
    s.disc(m, y, 9, 8, tone(c, -0.12)), s.disc(m - 1, y - 1, 8, 7, c), s.disc(m - 3, y - 4, 3, 2, tone(c, 0.4)), p(m - 7, y + 6, 15, 3, tone(c, -0.14));
    const open = t % 7000 > 6500; for (const d of [-4, 4]) open ? (p(m + d - 1, y - 1, 3, 4, "#12241c"), p(m + d, y, 1, 1, "#ffffff")) : p(m + d - 1, y + 1, 3, 1, "#4a7a58"); p(m - 1, y + 4, 3, 1, "#4a7a58");
    for (let i = 0; i < 12; i += 1) { const z = (t / 34 + i * 13) % 66; p(m - 15 + ((i * 11) % 31) + Math.round(Math.sin(z / 6 + i)), F - 5 - z, i % 3 ? 1 : 2, i % 3 ? 1 : 2, "#b8ffe4"); }
    p(m - 15, 19, 2, F - 25, "#7af0c8"), p(m - 12, 24, 1, 20, "#4ad8a4"), p(m + 14, 19, 1, F - 25, "#2a9070");
    s.self = 0;
  });
  // «giorni dall'ultimo incidente»
  const days = 1 + (Math.floor(k.hour) % 4);
  box(m + 28, 10, 46, 22, "#f0f0e4", 0.2), p(m + 28, 10, 46, 6, "#2f8a5a"), s.art(m + 31, 11, ["..#..", ".###.", "#####", ".###."], { "#": "#ffffff" }), p(m + 39, 12, 26, 1, "#e0f4e8"), p(m + 32, 20, 18, 1, "#6a7a78"), p(m + 32, 23, 14, 1, "#6a7a78"), p(m + 32, 26, 16, 1, "#6a7a78"), box(m + 54, 18, 16, 12, "#22242e", 0.3), text(m + 58, 19, String(days), "#ffd050", 2);
  // la tavola periodica
  box(m - 78, 10, 50, 26, "#f0f0e4", 0.15); for (let r = 0; r < 6; r += 1) for (let c = 0; c < 15; c += 1) (r > 2 || c < 2 || c > 9 || (r === 0 && c === 14)) && p(m - 76 + c * 3, 13 + r * 3.6, 2, 3, ["#e8705a", "#e8b04a", "#5ab0d8", "#7ac07a", "#b07ad0"][Math.floor(c / 3.2 + (r === 5 ? 2 : 0)) % 5]!);
  // i banconi: vetri, fiamme, vapori
  const bench = (x: number, y: number, i: number) => {
    k.counter(x, y, 58, { c: "#6a8a94", top: "#e0ecec", h: 18, kind: "steel" });
    const T = y - 18;
    const col = (q: number) => ["#ff5ac0", "#ffb030", "#5ad8ff", "#8af050", "#c07aff"][(q + i) % 5]!;
    at(y, () => {
      // beuta sul fornello
      p(x + 6, T - 5, 9, 1, "#3a4a50"), p(x + 6, T - 5, 1, 5, "#3a4a50"), p(x + 14, T - 5, 1, 5, "#3a4a50"), s.self = 90; for (let j = 0; j < 8; j += 1) p(x + 10 - 1 - (j >> 1), T - 13 + j, 3 + (j >> 1) * 2, 1, j > 3 ? col(0) : "#c8e8f0"); p(x + 9, T - 17, 3, 4, "#c8e8f0"), p(x + 7, T - 7, 1, 1, "#ffffff"), s.self = 0;
      // provette nel portaprovette
      box(x + 20, T - 5, 16, 5, "#b87c44", 0.3); for (let q = 0; q < 4; q += 1) s.self = 90, p(x + 21 + q * 4, T - 11, 3, 7, "#d8f0f8"), p(x + 21 + q * 4, T - 8 + (q % 3), 3, 4 - (q % 3), col(q + 1)), p(x + 21 + q * 4, T - 11, 1, 6, "#ffffff"), s.self = 0;
      // la serpentina e il microscopio
      if (i % 2) p(x + 41, T - 20, 1, 20, "#8a9aa0"), p(x + 38, T - 1, 8, 1, "#5a6a70"), s.self = 90, s.disc(x + 47, T - 5, 4, 4, col(3)), s.disc(x + 46, T - 6, 1, 1, "#ffffff"), [0, 1, 2, 3].forEach((q) => s.ring(x + 47, T - 11 - q * 2, 2, 1, "#c8e8f0")), s.self = 0;
      else p(x + 42, T - 1, 10, 1, "#22303a"), p(x + 49, T - 12, 2, 11, "#22303a"), line(x + 44, T - 5, x + 49, T - 14, "#3a4a5a", 3), p(x + 43, T - 6, 7, 1, "#5a6a78"), p(x + 48, T - 16, 4, 3, "#c8d4d8");
    });
    lit && live.push((t) => { g(x + 10, T - 4 + (blink(t, i, 60) ? 0 : 1), 1, 3, "#5ab8ff"), g(x + 10, T - 2, 1, 2, "#ffffff"); for (let q = 0; q < 3; q += 1) { const z = (t / 90 + q * 3 + i) % 6; g(x + 8 + ((q * 3 + i) % 4), T - 6 - z * 0.6, 1, 1, "#ffffff"); } });
    k.smoke(x + 10, T - 17, col(0), 26, 0.4);
  };
  bench(m - 86, F + 16, 0), bench(m + 28, F + 16, 1), sides(94, 66, (x, i) => { bench(x + 4, F + 16, i + 2); if (i % 2) k.bookcase(x + 8, F - 26, 48, 44, { kind: "bottles", c: "#8aa0a4", colors: ["#5ad8ff", "#ffb030", "#8af050", "#d8e8f0", "#c86a3a"] }); else { // il cappotto di Faraday e la bobina
      box(x + 12, 14, 40, 46, "#22303a", 0.35), p(x + 15, 17, 34, 40, "#0c141c"), s.cyl(x + 29, 38, 6, 19, "#c8783a", 0.4), s.ball(x + 32, 34, 5, "#c8d4d8"); lit && s.lamp(x + 32, 36, 40, "#a08aff", 0.5), lit && live.push((t) => { for (let q = 0; q < 3; q += 1) { let X = x + 32; let Y = 34; const a = (Math.floor(t / 90) * 2.4 + q * 2.1) % 6.283; for (let z = 0; z < 6; z += 1) { const nx = Math.round(X + Math.cos(a) * 3 + (grain(z, Math.floor(t / 90), q) - 0.5) * 5); const ny = Math.round(Y + Math.sin(a) * 3 + (grain(z, Math.floor(t / 90), q + 5) - 0.5) * 5); if (nx < x + 16 || nx > x + 47 || ny < 18 || ny > 55) break; s.self = 255, line(X, Y, nx, ny, z % 2 ? "#d8d0ff" : "#ffffff"), s.self = 0, (X = nx), (Y = ny); } } }); } });
  at(F + 36, () => { const x = m - 40; k.shadow(x, F + 36, 13), s.cyl(x, F + 20, 13, 16, "#e8c030", 0.4), p(x, F + 23, 13, 1, "#a8841c"), p(x, F + 31, 13, 1, "#a8841c"), s.art(x + 4, F + 25, ["#.#.#", ".###.", "..#..", ".#.#."], { "#": "#22221c" }); });
  k.hang(m - 56, 40, "tube", "#f0ffff", 0.4), k.hang(m + 56, 40, "tube", "#f0ffff", 0.4);
  over.push((t) => { void t; });
  k.spot(m - 28, F + 26, "read", 1, { coat: "camice" }), k.spot(m + 34, F + 28, "stand", -1, { coat: "camice" }), k.spot(m - 60, F + 28, "talk", 1, { coat: "camice" }), k.spot(m + 66, F + 28, "cup", -1, { coat: "camice" }), k.spot(m + 4, F + 34, "phone", -1, { coat: "camice" });
};

export const macchine: Room = (k) => {
  const { m, p, g, at, sides, lit, live, over, box, s, W, text } = k;
  k.amb("#a8c8ff", 0.36, "#90b0f0", 0.34), k.plates("#3a4866", 50, 44), k.floor("steel", "#4a5a7a", "#3a4660", "#6a7ea8", 0.42);
  // soffitto: passerelle di cavi colorati, luci fredde
  p(0, 0, W, 10, "#1a2238"); for (let x = (m % 9) - 9; x < W; x += 9) p(x, 9, 7, 2, "#5a6a8c"), p(x, 9, 7, 1, "#8a9cc0");
  for (const [i, c] of ["#e84a54", "#4a8af0", "#f0c040", "#4ad890"].entries()) for (let x = 0; x < W; x += 1) p(x, 4 + i + Math.round(Math.sin(x / (11 + i * 3) + i) * 1.2), 1, 1, c);
  // gli armadi neri
  sides(17, 23, (x, i) => { k.rack(x + 1, F + 4, 72, { w: 21, seed: i * 11 + 3, c: i % 5 === 3 ? "#2a3a5a" : "#1c2234" }); s.sag(x + 11, 9, x + 14, 18, -1, ["#e84a54", "#4a8af0", "#f0c040"][i % 3]!); });
  // in mezzo: la consolle, e l'interruttore che non si tocca
  at(F + 4, () => { k.shadow(m - 17, F + 4, 34), box(m - 17, 14, 34, F - 10, "#2a3450", 0.35), p(m - 15, 16, 30, F - 16, "#1c2438"); });
  k.panel(m - 13, 19, 26, 17, "text", "#5ad8f0", { seed: 9, body: "#3a4868" });
  box(m - 12, 43, 24, 26, "#e8c030", 0.3); for (let j = 0; j < 26; j += 1) for (let i = 0; i < 24; i += 1) (i < 3 || i > 20 || j < 3 || j > 22) && Math.floor((i + j) / 4) % 2 && s.dot(m - 12 + i, 43 + j, "#22221c");
  box(m - 7, 48, 14, 16, "#d8d8dc", 0.3), box(m - 3, 51, 6, 10, "#22242e", 0.3), box(m - 2, 51, 4, 5, "#e83040", 0.4);
  // l'etichetta scritta a mano, con il nastro adesivo: il segno di divieto lo capiscono tutti
  p(m - 10, 71, 21, 10, "#f4ecc8"), p(m - 10, 71, 21, 1, "#ffffff"), p(m - 12, 70, 5, 2, "#d8cca0"), p(m + 8, 70, 5, 2, "#d8cca0"), text(m - 8, 73, "NO", "#c82c3c"), s.ring(m + 5, 75, 3, 3, "#c82c3c"), s.line(m + 3, 73, m + 7, 77, "#c82c3c");
  lit && s.lamp(m, 50, 30, "#ffe8b0", 0.5);
  live.push((t) => { g(m - 6, 40, 2, 1, "#5af090"), blink(t, 1, 300) && g(m - 2, 40, 2, 1, "#ffc040"), g(m + 2, 40, 2, 1, blink(t, 5, 900) ? "#5ab8f0" : "#1c3a5a"); });
  // le griglie nel pavimento, da cui sale l'aria gelata
  sides(24, 58, (x) => at(0, () => { for (let j = 0; j < 9; j += 1) { const w = 22 + j; p(x + 6 - (j >> 1), F + 18 + j, w, 1, j % 2 ? "#10182a" : "#7a8cb0"); } s.lamp(x + 18, F + 22, 34, "#5aa8ff", 0.5, 0.5); }));
  over.push((t) => { for (let i = 0; i < W / 26; i += 1) { const x = ((i * 53 + t / (90 + (i % 3) * 30)) % (W + 40)) - 20; const y = F + 12 + ((i * 11) % 26); const w = 14 + ((i * 7) % 14); const a = 0.1 + 0.07 * Math.sin(t / 1100 + i); s.veil(x, y, w, 1, "#d0e8ff", a), s.veil(x + 3, y - 1, w - 7, 1, "#d0e8ff", a * 0.7), s.veil(x + 2, y + 1, w - 3, 1, "#d0e8ff", a * 0.8); } });
  k.hang(m - 52, 13, "tube", "#c8e0ff", 0.55), k.hang(m + 52, 13, "tube", "#c8e0ff", 0.55), k.cctv(m + 26, 15);
  at(F + 30, () => { const x = m + 34; k.shadow(x, F + 30, 24), box(x, F + 16, 24, 3, "#8a9cc0", 0.35), p(x + 1, F + 19, 1, 10, "#5a6a8c"), p(x + 22, F + 19, 1, 10, "#5a6a8c"), p(x + 1, F + 25, 22, 1, "#5a6a8c"), s.disc(x + 3, F + 29, 1, 1, "#15181f"), s.disc(x + 20, F + 29, 1, 1, "#15181f"), k.crt(x + 4, F + 16, "#5af0a0", { kind: "code", body: "#5a6484" }); });
  k.spot(m + 30, F + 28, "read", 1), k.spot(m - 34, F + 18, "phone", -1, { coat: "gilet" }), k.spot(m - 10, F + 28, "stand", 1, { hat: "wool" }), k.spot(m + 62, F + 14, "stand", 1, { coat: "gilet" });
};

void ((c: C) => c);
void H;
