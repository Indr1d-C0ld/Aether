// Le cose piccole di un'indagine: quello che resta per terra, e i segni che si imparano di una persona. Ogni disegno sta in
// una casella di 28×22 e serve dappertutto: sotto la torcia, sui cartoncini del pannello, nella lente di chi pedina.
import { mix, Pix, rnd, tone, type C } from "./pix.ts";
import { write } from "./towns-art.ts";

export const CW = 28;
export const CH = 22;
type Draw = (s: Pix, x: number, y: number) => void;
const INK = "#1a1622";
const PAPER = "#ece6d2";
/** Un foglio appoggiato, un po' storto, con un'ombra e le righe. */
const sheet = (s: Pix, x: number, y: number, w: number, h: number, c: C = PAPER, rows = 3, ink: C = "#8a8698") => {
  s.p(x + 1, y + 1, w, h, "#0e0c14");
  s.p(x, y, w, h, c), s.p(x, y, w, 1, tone(c, 0.3)), s.p(x + w - 1, y, 1, h, tone(c, -0.16)), s.p(x, y + h - 1, w, 1, tone(c, -0.22));
  for (let i = 0; i < rows; i += 1) s.p(x + 2, y + 3 + i * 3, w - 5 - ((i * 3) % 5), 1, ink);
};
const shine = (s: Pix, x: number, y: number) => (s.dot(x, y, "#ffffff"), s.dot(x + 1, y, "#e8f0ff"));
/** Una mano che regge qualcosa: il palmo, le dita, la manica. */
const hand = (s: Pix, x: number, y: number, dir: 1 | -1, skin: C = "#d8a07c", sleeve: C = "#3a4a78") => {
  const X = (i: number, w: number) => (dir > 0 ? x + i : x - i - w + 1);
  const p = (i: number, j: number, w: number, h: number, c: C) => s.p(X(i, w), y + j, w, h, c);
  p(-9, 3, 6, 8, tone(sleeve, -0.2)), p(-9, 3, 6, 2, sleeve), p(-4, 3, 2, 7, tone(sleeve, 0.25));
  p(-2, 3, 8, 7, skin), p(-2, 3, 8, 1, tone(skin, 0.24)), p(-2, 9, 8, 1, tone(skin, -0.24));
  for (let i = 0; i < 3; i += 1) p(5, 3 + i * 2, 4 - (i === 2 ? 1 : 0), 2, i % 2 ? tone(skin, -0.08) : skin), p(8 - (i === 2 ? 1 : 0), 4 + i * 2, 1, 1, tone(skin, -0.3));
  p(2, 0, 5, 3, skin), p(2, 0, 5, 1, tone(skin, 0.24)), p(6, 1, 2, 2, tone(skin, -0.12));
};
const cig = (s: Pix, x: number, y: number, c: C) => { s.p(x, y, 12, 3, "#f2eee4"), s.p(x, y + 2, 12, 1, "#b8b4b0"), s.p(x + 12, y, 5, 3, c), s.p(x + 12, y + 2, 5, 1, tone(c, -0.3)); };
const INKS: Record<string, C> = { blu: "#2a58d8", nero: "#20202c", verde: "#1e9a5a", viola: "#8a3ac8" };
const SCENTS: Record<string, [C, C]> = { lavanda: ["#9a78e0", "#5a3a9a"], limone: ["#f4e048", "#b89818"], tabacco: ["#a86a34", "#5a3418"], sapone: ["#bfe8f0", "#6aa8b8"], officina: ["#3a4048", "#14161c"], vaniglia: ["#f0dcae", "#c09a58"] };
const HAIRS: Record<string, C> = { neri: "#26202c", chiari: "#c8c4cc", rossi: "#c8482a", tinti: "#38a8e0" };
const CLOTHS: Record<string, C> = { blu: "#2f58a8", rosso: "#b03240", verde: "#2f8a58", marrone: "#7a4e30", viola: "#7a3a98", giallo: "#c89a28", scuro: "#2a2a34", chiaro: "#d8d4cc" };

export const CLUE_ART: Record<string, Draw> = {
  // ---- quello che resta per terra
  nodo: (s, x, y) => { for (let i = 0; i < 24; i += 1) s.p(x + 2 + i, y + 11 + Math.sin(i / 3.2) * 3, 1, 2, i % 3 ? "#d8b078" : "#a87c48"); s.ring(x + 13, y + 9, 5, 4, "#d8b078"), s.ring(x + 13, y + 9, 4, 3, "#a87c48"), s.disc(x + 13, y + 12, 2, 2, "#ecc890"); },
  orma: (s, x, y) => { const c = "#5a4a3c"; s.disc(x + 9, y + 10, 6, 5, c), s.disc(x + 20, y + 11, 3, 4, c), s.p(x + 13, y + 9, 5, 4, c); for (let i = 0; i < 5; i += 1) s.p(x + 4 + i * 2.4, y + 7, 1, 7, "#8a7660"); s.p(x + 18, y + 9, 1, 5, "#8a7660"), s.p(x + 21, y + 9, 1, 5, "#8a7660"); },
  cicca: (s, x, y) => { for (let i = 0; i < 16; i += 1) s.dot(x + 5 + ((i * 7) % 15), y + 13 + ((i * 5) % 4), i % 2 ? "#8a8690" : "#5e5a66"); cig(s, x + 7, y + 9, "#d8903c"), s.p(x + 5, y + 9, 3, 3, "#4a4652"), s.dot(x + 5, y + 10, "#ff7a3a"); },
  goccia: (s, x, y) => { s.disc(x + 13, y + 12, 6, 4, "#2a2a40"), s.disc(x + 13, y + 12, 5, 3, "#3a3a5c"), s.p(x + 10, y + 10, 3, 1, "#b8c0e8"); for (const [a, b] of [[4, 8], [21, 9], [6, 16], [20, 16], [14, 4]] as const) s.p(x + a, y + b, 2, 1, "#2a2a40"); },
  fazzoletto: (s, x, y) => {
    // un quadrato di stoffa caduto di punta: quattro lembi, le pieghe, il bordo rosa e un'iniziale ricamata
    for (let j = 0; j < 17; j += 1) { const k = j < 9 ? j : 16 - j; const [a, w] = [13 - k * 1.45, 2 + k * 2.9]; s.p(x + a, y + 2 + j, w, 1, j % 5 === 3 ? "#d4d8e6" : "#f2f2f6"), s.p(x + a, y + 2 + j, 2, 1, "#e07a98"), s.p(x + a + w - 2, y + 2 + j, 2, 1, "#c25a7c"); }
    s.line(x + 13, y + 4, x + 11, y + 11, "#b4bace"), s.line(x + 11, y + 11, x + 5, y + 11, "#c4cada"), s.line(x + 11, y + 11, x + 17, y + 15, "#a8b0c6"), s.line(x + 14, y + 6, x + 13, y + 10, "#ffffff"), s.line(x + 13, y + 12, x + 18, y + 14, "#ffffff");
    s.p(x + 17, y + 8, 1, 4, "#3a5ac8"), s.p(x + 20, y + 8, 1, 4, "#3a5ac8"), s.dot(x + 18, y + 9, "#3a5ac8"), s.dot(x + 19, y + 9, "#3a5ac8");
  },
  peli: (s, x, y) => { const r = rnd(5); for (let i = 0; i < 15; i += 1) { const [a, b, k] = [x + 4 + r() * 18, y + 5 + r() * 12, r() * 6]; s.line(a, b, a + Math.cos(k) * 4, b + Math.sin(k) * 2, i % 3 ? "#d8a868" : "#a8763c"); } },
  biglietto: (s, x, y) => { s.p(x + 5, y + 7, 19, 10, "#0e0c14"), s.p(x + 4, y + 6, 19, 10, "#e8a878"), s.p(x + 4, y + 6, 19, 1, "#ffd0a8"); for (let i = 0; i < 5; i += 1) s.dot(x + 17, y + 7 + i * 2, "#7a4a30"); s.p(x + 6, y + 9, 8, 1, "#7a4a30"), s.p(x + 6, y + 12, 6, 1, "#7a4a30"), s.disc(x + 20, y + 11, 1, 1, INK); },
  serratura: (s, x, y) => { s.box(x + 7, y + 1, 13, 20, "#c8a040", 0.3), s.disc(x + 13, y + 8, 3, 3, INK), s.p(x + 12, y + 9, 3, 7, INK), s.dot(x + 9, y + 3, "#fff0b0"), s.dot(x + 17, y + 18, "#6a4c14"); s.p(x + 11, y + 10, 1, 4, "#e8e0c8"); },
  chiave: (s, x, y) => { s.ring(x + 7, y + 11, 5, 5, "#d8b050"), s.ring(x + 7, y + 11, 4, 4, "#a87c28"), s.p(x + 12, y + 10, 13, 2, "#e8c868"), s.p(x + 12, y + 12, 13, 1, "#8a6420"), s.p(x + 19, y + 13, 2, 4, "#d8b050"), s.p(x + 23, y + 13, 2, 3, "#d8b050"), shine(s, x + 5, y + 7); },
  mani: (s, x, y) => { for (const [a, d] of [[5, 1], [17, -1]] as const) { s.disc(x + a + 2, y + 14, 4, 4, "#b8b4c0"); for (let i = 0; i < 4; i += 1) s.p(x + a - 1 + i * 2, y + 5 + Math.abs(i - 1.5) * 1.4, 1, 6, "#d8d4de"); s.p(x + a + (d > 0 ? 6 : -4), y + 12, 3, 2, "#b8b4c0"); } },
  vetro: (s, x, y) => { for (const [a, b, w, h] of [[4, 8, 9, 7], [13, 5, 6, 9], [17, 12, 8, 5]] as const) { for (let j = 0; j < h; j += 1) s.p(x + a + (j * w) / h / 2, y + b + j, w - (j * w) / h, 1, j % 3 ? "#8ac0d8" : "#c8ecf8"); s.line(x + a, y + b, x + a + w - 1, y + b, "#f4ffff"); } },
  terra: (s, x, y) => { const r = rnd(9); s.disc(x + 13, y + 15, 10, 4, "#4a3020"), s.disc(x + 13, y + 13, 7, 4, "#6a4630"); for (let i = 0; i < 18; i += 1) s.dot(x + 4 + r() * 19, y + 10 + r() * 8, i % 3 ? "#8a6040" : "#2c1c12"); s.line(x + 14, y + 11, x + 17, y + 4, "#5a9a4a"), s.p(x + 17, y + 3, 3, 2, "#7ac05a"); },
  tegola: (s, x, y) => { for (let j = 0; j < 11; j += 1) s.p(x + 4 + j * 0.5, y + 6 + j, 18 - (j > 7 ? (j - 7) * 3 : 0), 1, j < 2 ? "#e89068" : j > 8 ? "#7a3420" : "#b85a38"); s.p(x + 6, y + 9, 13, 1, "#8a4028"), s.disc(x + 21, y + 17, 3, 1, "#5a4030"); },
  scala: (s, x, y) => { s.line(x + 6, y + 20, x + 11, y + 1, "#a8703c", 2), s.line(x + 17, y + 20, x + 20, y + 1, "#c88c50", 2); for (let i = 0; i < 5; i += 1) s.line(x + 7 + i, y + 17 - i * 3.6, x + 18 + i * 0.6, y + 17 - i * 3.6, i % 2 ? "#d8a468" : "#a8703c", 1); },
  lampadina: (s, x, y) => { s.disc(x + 13, y + 9, 7, 7, "#e8e0b8"), s.disc(x + 13, y + 9, 5, 5, "#fff8d8"), s.line(x + 11, y + 11, x + 13, y + 7, "#c88a30"), s.line(x + 13, y + 7, x + 15, y + 11, "#c88a30"), s.p(x + 10, y + 16, 7, 5, "#9aa2ac"), s.p(x + 10, y + 17, 7, 1, "#5a626c"), s.p(x + 10, y + 19, 7, 1, "#5a626c"), shine(s, x + 9, y + 5); },
  acqua: (s, x, y) => { s.ring(x + 13, y + 12, 9, 5, "#7ab0d8"), s.ring(x + 13, y + 12, 8, 4, "#4a7aa8"), s.p(x + 7, y + 9, 5, 1, "#d8f0ff"), s.disc(x + 23, y + 17, 1, 1, "#7ab0d8"), s.disc(x + 4, y + 18, 1, 1, "#7ab0d8"); },
  briciole: (s, x, y) => { const r = rnd(3); s.box(x + 4, y + 8, 10, 7, "#d89a50", 0.3), s.p(x + 4, y + 8, 10, 2, "#a8642c"); for (let i = 0; i < 16; i += 1) s.p(x + 13 + r() * 12, y + 8 + r() * 10, 1 + (i % 3 === 0 ? 1 : 0), 1, i % 2 ? "#e8b878" : "#b87c3c"); },
  foglio: (s, x, y) => { sheet(s, x + 5, y + 2, 17, 18, PAPER, 5), s.p(x + 17, y + 2, 5, 5, "#c8c0a8"), s.line(x + 17, y + 2, x + 21, y + 6, "#8a8470"); },
  tesserino: (s, x, y) => { s.p(x + 12, y, 3, 4, "#8a92a0"), s.p(x + 3, y + 4, 22, 15, "#0e0c14"), s.p(x + 2, y + 3, 22, 15, "#e8ecf0"), s.p(x + 2, y + 3, 22, 4, "#c03a48"), s.p(x + 4, y + 8, 7, 8, "#a8c0d0"), s.disc(x + 7, y + 11, 2, 2, "#d8a07c"), s.p(x + 5, y + 14, 5, 2, "#3a4a78"), s.p(x + 13, y + 9, 8, 1, INK), s.p(x + 13, y + 12, 6, 1, "#8a8698"), s.p(x + 13, y + 15, 7, 1, "#8a8698"); },
  tazza: (s, x, y) => { s.disc(x + 12, y + 18, 10, 2, "#c8ccd4"), s.box(x + 6, y + 6, 12, 12, "#e8eaf0", 0.25), s.ring(x + 20, y + 11, 3, 4, "#d0d4dc"), s.p(x + 7, y + 6, 10, 2, "#5a3018"); for (let i = 0; i < 3; i += 1) s.p(x + 8 + i * 3, y + 1 + (i % 2), 1, 3, "#b0b4c4"); },
  cavo: (s, x, y) => { for (let i = 0; i < 42; i += 1) s.p(x + 13 + Math.cos(i / 5) * (9 - i / 9), y + 11 + Math.sin(i / 5) * (6 - i / 12), 2, 2, i % 6 < 2 ? "#6a7280" : "#363c48"); s.box(x + 20, y + 13, 6, 5, "#c8ccd0", 0.3), s.p(x + 26, y + 14, 2, 1, "#e8c040"), s.p(x + 26, y + 16, 2, 1, "#e8c040"); },
  nastro: (s, x, y) => { for (let i = 0; i < 24; i += 1) { const b = Math.sin(i / 3.4) * 4; s.p(x + 2 + i, y + 8 + b, 1, 6, i % 7 === 0 ? "#d0c8a8" : "#f0e8c8"); if (i % 2) s.dot(x + 2 + i, y + 9 + b + ((i * 5) % 4), "#5a4a3c"); } },
  gettone: (s, x, y) => { s.disc(x + 14, y + 12, 8, 8, "#6a4818"), s.disc(x + 13, y + 11, 8, 8, "#c89040"), s.ring(x + 13, y + 11, 7, 7, "#e8c070"), s.p(x + 12, y + 5, 1, 12, "#8a5c20"), s.p(x + 15, y + 5, 1, 12, "#8a5c20"), shine(s, x + 8, y + 6); },
  busta: (s, x, y) => { s.p(x + 4, y + 6, 22, 14, "#0e0c14"), s.p(x + 3, y + 5, 22, 14, "#e8dcc0"), s.line(x + 3, y + 5, x + 14, y + 13, "#a89878"), s.line(x + 24, y + 5, x + 14, y + 13, "#a89878"), s.p(x + 3, y + 5, 22, 1, "#fff6dc"), s.p(x + 19, y + 7, 4, 4, "#c03a48"), s.dot(x + 20, y + 8, "#ffd8c0"); },
  zerbino: (s, x, y) => { for (let j = 0; j < 12; j += 1) s.p(x + 2 + j * 0.4, y + 6 + j, 22, 1, j % 2 ? "#8a5c38" : "#a8744a"); for (let i = 0; i < 11; i += 1) s.dot(x + 3 + i * 2, y + 5, "#d8a878"), s.dot(x + 7 + i * 2, y + 18, "#d8a878"); s.p(x + 9, y + 11, 9, 2, "#4a2c18"); },
  orologio: (s, x, y) => { s.disc(x + 13, y + 11, 10, 10, "#2a2c38"), s.disc(x + 13, y + 11, 8, 8, "#f0ecd8"); for (let i = 0; i < 12; i += 1) s.dot(x + 13 + Math.cos(i / 1.91) * 7, y + 11 + Math.sin(i / 1.91) * 7, INK); s.line(x + 13, y + 11, x + 13, y + 5, INK, 1), s.line(x + 13, y + 11, x + 17, y + 13, "#c03a48", 1); },
  campanello: (s, x, y) => { s.disc(x + 13, y + 9, 8, 7, "#d8a838"), s.p(x + 4, y + 13, 19, 3, "#a87820"), s.p(x + 4, y + 13, 19, 1, "#f0d070"), s.disc(x + 13, y + 18, 2, 2, "#8a6420"), s.disc(x + 13, y + 2, 2, 1, "#8a6420"), shine(s, x + 8, y + 5); for (const a of [1, 25]) s.p(x + a, y + 6, 1, 5, "#ff8a5a"); },
  ciotola: (s, x, y) => { for (let j = 0; j < 9; j += 1) s.p(x + 4 + j * 0.6, y + 10 + j, 19 - j * 1.2, 1, j < 2 ? "#ff8a78" : "#c83a38"); s.disc(x + 13, y + 9, 8, 3, "#7a4a28"); for (let i = 0; i < 9; i += 1) s.disc(x + 7 + ((i * 5) % 13), y + 7 + (i % 3), 1, 1, i % 2 ? "#a8683c" : "#c88a50"); s.p(x + 9, y + 14, 8, 2, "#f0e8d8"); },
  chiavistello: (s, x, y) => { s.box(x + 3, y + 6, 10, 11, "#8a929c", 0.3), s.box(x + 17, y + 6, 8, 11, "#8a929c", 0.3), s.p(x + 1, y + 10, 18, 3, "#d8dee4"), s.p(x + 1, y + 12, 18, 1, "#6a727c"), s.disc(x + 6, y + 8, 2, 2, "#e8eef4"); for (const [a, b] of [[4, 15], [11, 15], [18, 7], [23, 15]] as const) s.dot(x + a, y + b, INK); },
  monete: (s, x, y) => { for (let k = 0; k < 3; k += 1) for (let i = 0; i < 4 - k; i += 1) { const [X, Y] = [x + 5 + k * 8, y + 18 - i * 3]; s.p(X - 3, Y, 8, 3, "#a87820"), s.p(X - 3, Y, 8, 1, "#ffe08a"), s.p(X - 3, Y + 1, 8, 1, "#e0b040"); } },
  foto: (s, x, y) => { s.p(x + 5, y + 3, 15, 17, "#0e0c14"), s.p(x + 4, y + 2, 15, 17, "#f0ece4"), s.p(x + 6, y + 4, 11, 10, "#5a7a98"), s.disc(x + 11, y + 9, 2, 2, "#e0b090"), s.p(x + 8, y + 11, 7, 3, "#a83c4c"); for (let j = 0; j < 17; j += 1) s.p(x + 17 + ((j * 3) % 4), y + 2 + j, 4, 1, "#1a1622"); },
  gesso: (s, x, y) => { s.ring(x + 13, y + 10, 9, 8, "#f0f0ec"), s.p(x + 9, y + 7, 2, 2, "#f0f0ec"), s.p(x + 15, y + 7, 2, 2, "#f0f0ec"); for (let i = 0; i < 9; i += 1) s.p(x + 9 + i, y + 12 + Math.sin((i / 8) * Math.PI) * 2.4, 1, 1, "#f0f0ec"); s.p(x + 20, y + 18, 6, 2, "#ffffff"); },
  giornale: (s, x, y) => { sheet(s, x + 3, y + 3, 21, 16, "#d8d2bc", 0), s.p(x + 5, y + 5, 17, 3, INK), s.p(x + 5, y + 10, 7, 7, "#8a8678"); for (let i = 0; i < 4; i += 1) s.p(x + 14, y + 10 + i * 2, 8 - (i % 2), 1, "#6a665a"); },
  fiore: (s, x, y) => { s.line(x + 12, y + 20, x + 14, y + 9, "#5a7a3a", 1), s.p(x + 9, y + 14, 4, 2, "#7a9a4a"); for (let i = 0; i < 6; i += 1) s.disc(x + 14 + Math.cos(i) * 4, y + 7 + Math.sin(i) * 4, 2, 2, i % 2 ? "#c86a8a" : "#e08aa8"); s.disc(x + 14, y + 7, 2, 2, "#f0c850"); },
  carte: (s, x, y) => { for (const [a, b, c, t] of [[3, 5, "#e8e8ec", "♣"], [9, 3, "#f4f4f8", ""], [14, 5, "#ffffff", ""]] as const) { s.p(x + a + 1, y + b + 1, 11, 15, "#0e0c14"), s.p(x + a, y + b, 11, 15, c), s.p(x + a, y + b, 11, 1, "#ffffff"); if (t) s.p(x + a + 1, y + b + 2, 2, 2, INK); } write(s, x + 16, y + 7, "A", "#c8303a"), s.disc(x + 19, y + 15, 2, 2, "#c8303a"), s.p(x + 18, y + 16, 3, 2, "#c8303a"); },
  coppa: (s, x, y) => { s.p(x + 8, y + 2, 11, 8, "#b8c0ca"), s.p(x + 8, y + 2, 11, 1, "#f0f6fc"), s.p(x + 9, y + 10, 9, 2, "#98a0aa"), s.ring(x + 6, y + 5, 3, 3, "#98a0aa"), s.ring(x + 20, y + 5, 3, 3, "#98a0aa"), s.p(x + 12, y + 12, 3, 4, "#8a929c"), s.box(x + 8, y + 16, 11, 4, "#5a3a28", 0.3), write(s, x + 12, y + 4, "2", INK); },
  bottone: (s, x, y) => { s.disc(x + 14, y + 12, 6, 6, "#0e0c14"), s.disc(x + 13, y + 11, 6, 6, "#a8885c"), s.ring(x + 13, y + 11, 5, 5, "#d8bc8c"); for (const [a, b] of [[11, 9], [14, 9], [11, 12], [14, 12]] as const) s.p(x + a, y + b, 1, 1, INK); },
  tappo: (s, x, y) => { for (let i = 0; i < 14; i += 1) s.disc(x + 13 + Math.cos(i / 2.23) * 7, y + 11 + Math.sin(i / 2.23) * 6, 1, 1, "#d84a3a"); s.disc(x + 13, y + 11, 6, 5, "#e8e8ec"), s.disc(x + 13, y + 11, 3, 2, "#c03a30"), shine(s, x + 9, y + 8); },
  graffetta: (s, x, y) => { const c = "#c8d0dc"; s.line(x + 5, y + 15, x + 9, y + 8, c, 1), s.line(x + 9, y + 8, x + 12, y + 5, c, 1), s.line(x + 12, y + 5, x + 15, y + 6, c, 1), s.line(x + 5, y + 15, x + 20, y + 15, c, 1), s.line(x + 20, y + 15, x + 24, y + 11, c, 1), s.line(x + 24, y + 11, x + 13, y + 12, c, 1), s.dot(x + 14, y + 7, "#ff9a4a"); },
  gomitolo: (s, x, y) => { s.disc(x + 12, y + 11, 8, 8, "#c83a5a"); for (let i = 0; i < 5; i += 1) s.line(x + 5 + i * 2, y + 16 - i, x + 13 + i * 1.6, y + 5 + i, i % 2 ? "#f08098" : "#8a2038", 1); for (let i = 0; i < 9; i += 1) s.dot(x + 18 + i, y + 18 + Math.sin(i) * 1.4, "#f08098"); },
  matita: (s, x, y) => { s.line(x + 4, y + 16, x + 20, y + 6, "#a87818", 4), s.line(x + 4, y + 15, x + 20, y + 5, "#f0c040", 2), s.p(x + 20, y + 3, 4, 4, "#e87a8a"), s.p(x + 1, y + 16, 4, 3, "#e8c8a0"), s.dot(x + 1, y + 18, INK), s.dot(x + 14, y + 8, "#7a5410"), s.dot(x + 16, y + 9, "#7a5410"); },
  guanto: (s, x, y) => { s.box(x + 7, y + 9, 12, 8, "#4a5a48", 0.3), s.p(x + 7, y + 16, 12, 4, "#6a7a64"); for (let i = 0; i < 4; i += 1) s.p(x + 7 + i * 3, y + 2 + Math.abs(i - 1.4) * 1.4, 2, 8, i % 2 ? "#5a6a56" : "#4a5a48"); s.p(x + 19, y + 10, 4, 2, "#4a5a48"); },
  conchiglia: (s, x, y) => { for (let i = 0; i < 9; i += 1) s.line(x + 13, y + 18, x + 3 + i * 2.4, y + 6 - Math.sin((i / 8) * Math.PI) * 4, i % 2 ? "#e8b8a0" : "#c88870", 2); s.p(x + 11, y + 17, 5, 3, "#a86850"); },
  dado: (s, x, y) => { s.box(x + 7, y + 5, 14, 14, "#f0ece0", 0.25); for (const k of [0, 1, 2]) s.p(x + 9 + k * 4, y + 7 + k * 4, 2, 2, "#c8303a"); },
  penna: (s, x, y) => { s.line(x + 3, y + 17, x + 23, y + 6, "#1a2a5a", 4), s.line(x + 4, y + 15, x + 23, y + 5, "#4a6ad0", 1), s.p(x + 1, y + 17, 3, 2, "#d8b050"), s.line(x + 16, y + 6, x + 23, y + 3, "#d8b050", 1); },
  // ---- quello che si sa di qualcuno
  "mano:destra": (s, x, y) => { sheet(s, x + 2, y + 11, 17, 9, PAPER, 2), hand(s, x + 17, y + 6, -1), s.line(x + 6, y + 13, x + 12, y + 5, "#2a58d8", 2); },
  "mano:sinistra": (s, x, y) => { sheet(s, x + 9, y + 11, 17, 9, PAPER, 2), hand(s, x + 10, y + 6, 1), s.line(x + 21, y + 13, x + 15, y + 5, "#c8303a", 2); },
  "vizio:filtro": (s, x, y) => { cig(s, x + 6, y + 13, "#d8903c"), s.dot(x + 5, y + 14, "#ff8a3a"), s.p(x + 4, y + 13, 2, 3, "#5a5664"); for (let i = 0; i < 9; i += 1) s.p(x + 5 + Math.sin(i / 1.6) * 2, y + 11 - i, 2, 1, i % 2 ? "#a8acbc" : "#d0d4e0"); },
  "vizio:rollate": (s, x, y) => { s.p(x + 4, y + 12, 20, 6, "#f0e8d0"), s.p(x + 4, y + 12, 20, 1, "#ffffff"), s.p(x + 4, y + 17, 20, 1, "#b8b098"); const r = rnd(2); for (let i = 0; i < 16; i += 1) s.line(x + 6 + r() * 15, y + 14 + r() * 2, x + 7 + r() * 16, y + 13 + r() * 2, i % 2 ? "#a8703c" : "#7a4a24"); s.box(x + 8, y + 2, 12, 8, "#2f7a4a", 0.3), s.p(x + 10, y + 5, 8, 2, "#f0d070"); },
  "vizio:gomma": (s, x, y) => { s.disc(x + 14, y + 9, 8, 8, "#f080a8"), s.disc(x + 13, y + 8, 6, 6, "#ffa8c8"), shine(s, x + 10, y + 4), s.p(x + 11, y + 17, 6, 3, "#c85a80"), s.p(x + 9, y + 17, 10, 1, "#8a3450"); },
  "vizio:menta": (s, x, y) => { s.box(x + 3, y + 10, 16, 9, "#3ab0a0", 0.3), s.p(x + 5, y + 12, 12, 3, "#e8fff8"), s.disc(x + 21, y + 8, 4, 3, "#ffffff"), s.ring(x + 21, y + 8, 2, 1, "#8ad8c8"), s.disc(x + 11, y + 6, 3, 2, "#e0f8f0"); },
  "vizio:stecchino": (s, x, y) => { s.line(x + 3, y + 17, x + 24, y + 5, "#6a4420", 3), s.line(x + 3, y + 16, x + 24, y + 4, "#f0cc90", 1), s.p(x + 15, y + 12, 9, 5, "#c85a50"), s.p(x + 15, y + 14, 9, 1, "#7a2c2c"); },
  "vizio:niente": (s, x, y) => { s.ring(x + 13, y + 11, 9, 9, "#5ad08a"), s.ring(x + 13, y + 11, 8, 8, "#2f8a58"), s.line(x + 9, y + 11, x + 12, y + 14, "#8affb8", 2), s.line(x + 12, y + 14, x + 18, y + 7, "#8affb8", 2); },
  "pelo:gatto": (s, x, y) => { const c = "#d8964e"; s.disc(x + 13, y + 12, 8, 7, c); for (const a of [5, 17]) for (let i = 0; i < 6; i += 1) s.p(x + a + (a < 10 ? 0 : 0) + Math.abs(i - 5) * 0.4, y + 2 + i, 1 + i * 0.8, 1, i > 2 ? "#f0b0a0" : c); s.p(x + 9, y + 10, 2, 3, "#8ae060"), s.p(x + 16, y + 10, 2, 3, "#8ae060"), s.p(x + 9, y + 10, 1, 3, INK), s.p(x + 17, y + 10, 1, 3, INK), s.p(x + 12, y + 14, 3, 1, "#d86a6a"); for (const [a, b] of [[2, 13], [2, 15], [20, 13], [20, 15]] as const) s.p(x + a, y + b, 5, 1, "#fff0d8"); s.p(x + 12, y + 5, 1, 3, "#9a5e2a"), s.p(x + 14, y + 5, 1, 3, "#9a5e2a"); },
  "pelo:cane": (s, x, y) => { const c = "#b07a48"; s.disc(x + 13, y + 9, 8, 7, c), s.disc(x + 13, y + 14, 5, 5, "#e0c0a0"), s.p(x + 3, y + 4, 4, 12, "#6a4424"), s.p(x + 20, y + 4, 4, 12, "#6a4424"), s.p(x + 9, y + 8, 2, 2, INK), s.p(x + 16, y + 8, 2, 2, INK), s.p(x + 12, y + 12, 4, 2, INK), s.p(x + 12, y + 17, 3, 3, "#e86a78"); },
  "pelo:penne": (s, x, y) => { s.disc(x + 12, y + 10, 7, 8, "#38b858"), s.disc(x + 11, y + 7, 5, 5, "#5ae07a"), s.p(x + 3, y + 7, 5, 4, "#f0b838"), s.p(x + 4, y + 11, 3, 2, "#b87818"), s.disc(x + 10, y + 6, 1, 1, INK), s.line(x + 15, y + 12, x + 21, y + 20, "#2a68d8", 3), s.line(x + 13, y + 13, x + 17, y + 21, "#e8404a", 2); },
  "pelo:niente": (s, x, y) => { s.box(x + 7, y + 11, 12, 9, "#b85a38", 0.3), s.p(x + 6, y + 10, 14, 2, "#d87a50"); for (const [a, b] of [[8, 3], [12, 0], [17, 3], [14, 5]] as const) s.line(x + 13, y + 10, x + a, y + b, "#4aa858", 2); },
  "mezzo:bici": (s, x, y) => { for (const a of [6, 21]) s.ring(x + a, y + 14, 5, 5, "#c8ccd8"), s.disc(x + a, y + 14, 1, 1, "#8a92a0"); s.line(x + 6, y + 14, x + 11, y + 7, "#e0483a", 1), s.line(x + 11, y + 7, x + 19, y + 7, "#e0483a", 1), s.line(x + 19, y + 7, x + 13, y + 14, "#e0483a", 1), s.line(x + 6, y + 14, x + 13, y + 14, "#e0483a", 1), s.line(x + 21, y + 14, x + 18, y + 4, "#e0483a", 1), s.p(x + 16, y + 3, 5, 1, "#e8ecf4"), s.p(x + 9, y + 5, 5, 2, "#6a4424"); },
  "mezzo:motorino": (s, x, y) => { for (const a of [7, 21]) s.disc(x + a, y + 16, 4, 4, INK), s.disc(x + a, y + 16, 2, 2, "#a8b0bc"); s.p(x + 4, y + 9, 12, 5, "#38a8a0"), s.p(x + 4, y + 9, 12, 1, "#8ae8e0"), s.p(x + 4, y + 7, 9, 2, "#6a3a28"), s.p(x + 14, y + 13, 6, 2, "#38a8a0"), s.line(x + 20, y + 14, x + 18, y + 4, "#38a8a0", 2), s.p(x + 15, y + 3, 5, 1, "#e8ecf4"), s.disc(x + 21, y + 6, 1, 1, "#fff0a0"); },
  "mezzo:auto": (s, x, y) => { s.p(x + 7, y + 5, 12, 5, "#4a6ab0"), s.p(x + 9, y + 6, 4, 4, "#bfe0f0"), s.p(x + 14, y + 6, 4, 4, "#bfe0f0"), s.p(x + 2, y + 10, 24, 6, "#4a6ab0"), s.p(x + 2, y + 10, 24, 1, "#8aa8e8"), s.p(x + 24, y + 11, 2, 2, "#fff0a0"), s.p(x + 2, y + 11, 1, 2, "#ff5a4a"); for (const a of [7, 20]) s.disc(x + a, y + 16, 3, 3, INK), s.disc(x + a, y + 16, 1, 1, "#c8d0dc"); },
  "mezzo:tram": (s, x, y) => { s.line(x + 13, y + 3, x + 17, y, "#8a92a0", 1), s.box(x + 3, y + 3, 21, 14, "#d8a030", 0.25), s.p(x + 3, y + 12, 21, 2, "#f0ecdc"); for (let i = 0; i < 4; i += 1) s.p(x + 5 + i * 5, y + 5, 4, 5, "#c0e4f4"); for (const a of [8, 19]) s.disc(x + a, y + 18, 2, 2, INK); s.p(x + 1, y + 20, 26, 1, "#8a92a0"); },
  "mezzo:piedi": (s, x, y) => { for (const [a, b] of [[3, 9], [14, 3]] as const) s.p(x + a, y + b + 5, 11, 4, "#7a4a2c"), s.p(x + a, y + b, 5, 6, "#a8683c"), s.p(x + a, y + b + 8, 11, 2, INK), s.p(x + a, y + b, 5, 1, "#d8a070"), s.p(x + a + 5, y + b + 4, 2, 1, "#f0e0c8"); },
  "voce:bassa": (s, x, y) => { for (let i = 0; i < 22; i += 1) s.p(x + 3 + i, y + 11 + Math.sin(i / 3.5) * 6, 1, 3, "#5a8ae0"); },
  "voce:roca": (s, x, y) => { const r = rnd(7); for (let i = 0; i < 22; i += 1) { const h = 2 + r() * 13; s.p(x + 3 + i, y + 11 - h / 2, 1, h, i % 2 ? "#e08a4a" : "#a85a2a"); } },
  "voce:squillante": (s, x, y) => { for (let i = 0; i < 22; i += 1) s.p(x + 3 + i, y + 4 + (i % 4 < 2 ? 0 : 13), 1, 2, "#ffe05a"), i % 2 && s.line(x + 3 + i, y + 5 + (i % 4 < 2 ? 0 : 12), x + 4 + i, y + 5 + (i % 4 < 2 ? 12 : 0), "#e0b030", 1); },
  "voce:naso": (s, x, y) => {
    // il profilo, con il naso in fuori, e la voce che esce da lì
    const [c, d] = ["#d8a07c", "#a8704c"];
    s.p(x + 3, y + 1, 8, 20, c), s.p(x + 1, y + 1, 4, 20, tone(c, -0.18)), s.p(x + 1, y + 1, 9, 2, "#5a3a26"), s.p(x + 1, y + 3, 3, 9, "#5a3a26");
    for (let j = 0; j < 7; j += 1) s.p(x + 11, y + 5 + j, 1 + j * 0.75, 1, j < 5 ? c : tone(c, 0.14));
    s.p(x + 11, y + 12, 4, 1, d), s.dot(x + 13, y + 11, "#7a4430"), s.p(x + 8, y + 5, 2, 1, INK), s.p(x + 7, y + 3, 4, 1, "#5a3a26"), s.p(x + 8, y + 15, 4, 1, "#9a4a44"), s.p(x + 11, y + 13, 1, 5, c), s.p(x + 5, y + 19, 6, 2, tone(c, -0.12));
    for (let k = 0; k < 3; k += 1) for (let a = -4; a <= 4; a += 1) s.dot(x + 17 + k * 3 + Math.cos(a / 4.5) * 2, y + 12 + a * (0.8 + k * 0.45), k % 2 ? "#5ad0a0" : "#3a9a78");
  },
  "occhiali:si": (s, x, y) => { for (const a of [7, 20]) s.ring(x + a, y + 11, 5, 5, "#e8ecf4"), s.disc(x + a, y + 11, 3, 3, "#6a9ac8"), s.line(x + a - 2, y + 12, x + a + 1, y + 9, "#d8f0ff"); s.p(x + 12, y + 10, 3, 1, "#e8ecf4"), s.p(x, y + 9, 2, 1, "#e8ecf4"), s.p(x + 25, y + 9, 2, 1, "#e8ecf4"); },
  "occhiali:no": (s, x, y) => { for (const a of [7, 20]) s.disc(x + a, y + 11, 5, 3, "#f0f0f4"), s.disc(x + a, y + 11, 2, 2, "#5a7a4a"), s.disc(x + a, y + 11, 1, 1, INK), s.dot(x + a - 1, y + 10, "#ffffff"), s.p(x + a - 5, y + 6, 10, 1, "#5a4030"); },
  posto: (s, x, y) => { s.box(x + 5, y + 2, 18, 19, "#7a4a2c", 0.3), s.p(x + 8, y + 5, 12, 8, "#ffd88a"), s.p(x + 14, y + 5, 1, 8, "#7a4a2c"), s.disc(x + 20, y + 15, 1, 1, "#f0d070"), s.p(x + 3, y, 22, 3, "#c83a4a"), s.p(x + 3, y + 2, 22, 1, "#f0ecdc"); },
  telefono: (s, x, y) => { s.box(x + 6, y + 1, 16, 20, "#c03040", 0.3), s.p(x + 8, y + 3, 12, 11, "#a8d0e0"), s.p(x + 9, y + 5, 3, 7, INK), s.p(x + 9, y + 5, 5, 2, INK), s.p(x + 9, y + 10, 5, 2, INK), s.p(x + 15, y + 5, 4, 7, "#5a626e"); for (let i = 0; i < 6; i += 1) s.dot(x + 16 + (i % 2) * 2, y + 6 + (i >> 1) * 2, "#f0f0e0"); },
  vetrina: (s, x, y) => { s.box(x + 3, y + 2, 22, 18, "#3a4a5a", 0.3), s.p(x + 5, y + 4, 18, 13, "#8ac8e8"), s.line(x + 7, y + 15, x + 15, y + 5, "#d8f4ff"), s.p(x + 15, y + 9, 5, 8, "#d86a4a"), s.disc(x + 17, y + 7, 2, 2, "#e8c8a8"); },
  prova: (s, x, y) => { s.ring(x + 11, y + 9, 8, 8, "#e8c050"), s.disc(x + 11, y + 9, 6, 6, "#8ac8f0"), s.line(x + 8, y + 11, x + 13, y + 6, "#ffffff"), s.line(x + 17, y + 14, x + 24, y + 20, "#a8783c", 3); },
  alibi: (s, x, y) => { s.p(x + 3, y + 3, 21, 12, "#f0f0f4"), s.p(x + 3, y + 3, 21, 1, "#ffffff"), s.p(x + 7, y + 15, 4, 3, "#f0f0f4"), s.p(x + 7, y + 18, 2, 1, "#f0f0f4"), s.p(x + 6, y + 6, 14, 1, "#8a8698"), s.p(x + 6, y + 9, 11, 1, "#8a8698"), s.p(x + 6, y + 12, 7, 1, "#8a8698"); },
  verifica: (s, x, y) => { sheet(s, x + 4, y + 2, 17, 18, "#d8e0c8", 4), s.disc(x + 20, y + 15, 5, 5, "#c03a48"), s.ring(x + 20, y + 15, 3, 3, "#ffb0a8"); },
  movente: (s, x, y) => { s.disc(x + 9, y + 8, 5, 5, "#c83a5a"), s.disc(x + 18, y + 8, 5, 5, "#c83a5a"); for (let j = 0; j < 9; j += 1) s.p(x + 5 + j, y + 10 + j, 18 - j * 2, 1, j < 3 ? "#d84a68" : "#a82844"); s.p(x + 7, y + 5, 3, 2, "#ff9ab0"), s.line(x + 14, y + 5, x + 12, y + 10, INK), s.line(x + 12, y + 10, x + 16, y + 13, INK), s.line(x + 16, y + 13, x + 13, y + 18, INK); },
};
for (const n of ["37", "39", "41", "43", "45"]) CLUE_ART[`scarpa:${n}`] = (s, x, y) => { const k = (Number(n) - 37) / 2; s.disc(x + 8, y + 7, 5 + k * 0.4, 5, "#8a7660"), s.p(x + 5, y + 7, 7 + k * 0.5, 8, "#8a7660"), s.disc(x + 8, y + 17, 3 + k * 0.3, 3, "#8a7660"); for (let i = 0; i < 4; i += 1) s.p(x + 5, y + 4 + i * 2, 7, 1, "#4a3c30"); s.p(x + 6, y + 17, 5, 1, "#4a3c30"), write(s, x + 16, y + 8, n, "#ffe0a0"); };
for (const [k, c] of Object.entries(INKS)) CLUE_ART[`inchiostro:${k}`] = (s, x, y) => { s.box(x + 3, y + 8, 13, 12, "#c8dce8", 0.25), s.p(x + 4, y + 12, 11, 7, c), s.p(x + 4, y + 12, 11, 1, tone(c, 0.35)), s.box(x + 6, y + 3, 7, 5, "#3a3e48", 0.3), s.line(x + 17, y + 19, x + 25, y + 5, "#e8e2d0", 2), s.line(x + 17, y + 19, x + 19, y + 15, c, 2), shine(s, x + 5, y + 10); };
for (const [k, [c, d]] of Object.entries(SCENTS)) CLUE_ART[`profumo:${k}`] = (s, x, y) => { s.box(x + 5, y + 9, 12, 12, c, 0.2), s.p(x + 7, y + 12, 8, 5, PAPER), s.p(x + 8, y + 14, 6, 1, d), s.p(x + 9, y + 5, 4, 4, "#d8b050"), s.p(x + 8, y + 3, 6, 2, "#f0d890"), shine(s, x + 6, y + 10); for (let i = 0; i < 7; i += 1) s.disc(x + 19 + ((i * 5) % 8), y + 2 + ((i * 7) % 12), i % 3 ? 0 : 1, i % 3 ? 0 : 1, mix(c, "#ffffff", 0.3)); };
for (const [k, c] of Object.entries(HAIRS)) CLUE_ART[`capelli:${k}`] = (s, x, y) => { s.disc(x + 13, y + 12, 6, 7, "#d8a07c"), s.disc(x + 13, y + 6, 8, 5, c), s.p(x + 5, y + 6, 3, 10, c), s.p(x + 19, y + 6, 3, 10, tone(c, -0.2)), s.p(x + 8, y + 3, 8, 1, tone(c, 0.35)), s.p(x + 10, y + 12, 1, 2, INK), s.p(x + 16, y + 12, 1, 2, INK); };
for (const [k, c] of Object.entries(CLOTHS)) CLUE_ART[`vestito:${k}`] = (s, x, y) => { s.p(x + 7, y + 4, 13, 17, c), s.p(x + 7, y + 4, 13, 1, tone(c, 0.35)), s.line(x + 6, y + 5, x + 2, y + 15, c, 4), s.line(x + 20, y + 5, x + 24, y + 15, tone(c, -0.15), 4), s.p(x + 11, y + 3, 5, 3, "#d8a07c"), s.p(x + 13, y + 6, 1, 15, tone(c, -0.4)); for (let i = 0; i < 3; i += 1) s.dot(x + 15, y + 9 + i * 4, "#f0e8d0"); };
/** Gli attrezzi del mestiere: gli stessi che poi si vedono in ufficio. */
const GEAR_ART: Record<string, Draw> = {
  trench: (s, x, y) => { const c = "#a89a7c"; s.p(x + 13, y, 2, 3, "#8a92a0"); for (let j = 0; j < 19; j += 1) s.p(x + 9 - j * 0.16, y + 2 + j, 10 + j * 0.32, 1, tone(c, j % 7 === 5 ? -0.1 : 0)); s.line(x + 8, y + 4, x + 5, y + 14, c, 3), s.line(x + 19, y + 4, x + 21, y + 14, tone(c, -0.18), 3), s.p(x + 8, y + 10, 12, 2, tone(c, -0.36)), s.box(x + 13, y + 9, 3, 4, "#c8a040", 0.3), s.line(x + 11, y + 2, x + 13, y + 7, tone(c, 0.34)), s.line(x + 17, y + 2, x + 15, y + 7, tone(c, 0.24)), s.p(x + 14, y + 12, 1, 9, tone(c, -0.4)); for (let j = 0; j < 2; j += 1) s.dot(x + 12, y + 14 + j * 3, "#4a3c28"), s.dot(x + 16, y + 14 + j * 3, "#4a3c28"); },
  giornale: (s, x, y) => { sheet(s, x + 2, y + 3, 12, 17, "#e2ddcc", 0), sheet(s, x + 14, y + 3, 12, 17, "#eee8d8", 0); s.p(x + 3, y + 5, 10, 2, INK), s.p(x + 15, y + 5, 7, 1, "#4a4652"); for (let i = 0; i < 4; i += 1) s.p(x + 3, y + 13 + i * 2, 9 - (i % 2) * 2, 1, "#8a8698"), s.p(x + 15, y + 13 + i * 2, 9 - (i % 3), 1, "#8a8698"); s.disc(x + 8, y + 10, 2, 2, INK), s.disc(x + 20, y + 10, 2, 2, INK), s.dot(x + 8, y + 9, "#f4f4ff"), s.dot(x + 20, y + 9, "#f4f4ff"); },
  gomma: (s, x, y) => { for (const [a, b] of [[2, 1], [8, 9]] as const) { s.p(x + a + 2, y + b + 2, 8, 6, "#6a4430"), s.disc(x + a + 13, y + b + 6, 5, 3, "#6a4430"), s.p(x + a + 2, y + b + 2, 8, 1, "#a87450"), s.p(x + a + 1, y + b + 8, 18, 3, "#d8d0bc"), s.p(x + a + 1, y + b + 10, 18, 1, "#8a8470"); for (let i = 0; i < 3; i += 1) s.p(x + a + 8 + i * 2, y + b + 3 + i, 3, 1, "#f0e8d0"); s.p(x + a + 3, y + b + 3, 4, 2, "#3a241a"); } },
  binocolo: (s, x, y) => { for (const a of [2, 16]) s.box(x + a, y + 7, 10, 13, "#7a2438", 0.3), s.p(x + a, y + 5, 10, 3, "#d8b050"), s.p(x + a + 2, y + 1, 6, 5, "#c89838"), s.p(x + a + 2, y + 1, 6, 1, "#fff0b0"), s.p(x + a, y + 17, 10, 3, "#d8b050"), s.p(x + a + 2, y + 18, 6, 1, "#4a6a88"); s.p(x + 12, y + 8, 4, 3, "#c89838"), s.disc(x + 14, y + 13, 2, 2, "#e8c870"), s.p(x + 4, y + 9, 1, 7, "#b85068"); },
  tele: (s, x, y) => { s.box(x + 1, y + 6, 9, 12, "#2a2e3a", 0.35), s.p(x + 3, y + 3, 5, 3, "#3a4050"), s.p(x + 2, y + 8, 6, 1, "#8a92a0"), s.box(x + 10, y + 7, 13, 10, "#3c4252", 0.4), s.p(x + 13, y + 7, 1, 10, "#a8b0c0"), s.p(x + 17, y + 7, 1, 10, "#c83a48"), s.box(x + 22, y + 5, 5, 14, "#262a36", 0.35), s.p(x + 25, y + 7, 2, 10, "#5a88b8"), s.p(x + 25, y + 8, 1, 4, "#d8f0ff"), s.dot(x + 8, y + 5, "#e04050"); },
  termos: (s, x, y) => { s.box(x + 7, y + 6, 11, 15, "#2a7a58", 0.35); for (let i = 0; i < 4; i += 1) s.p(x + 7, y + 9 + i * 3, 11, 1, i % 2 ? "#e8d8a0" : "#c83a48"); s.box(x + 8, y + 1, 9, 5, "#c8ccd4", 0.35), s.p(x + 9, y + 2, 2, 3, "#ffffff"), s.p(x + 7, y + 20, 11, 1, "#c8ccd4"), s.ring(x + 21, y + 13, 3, 4, "#8a92a0"), s.p(x + 20, y + 3, 1, 3, "#d8e0e8"), s.p(x + 22, y + 1, 1, 3, "#d8e0e8"); },
  torcia: (s, x, y) => { s.box(x + 2, y + 9, 13, 6, "#3a4252", 0.4); for (let i = 0; i < 4; i += 1) s.p(x + 3 + i * 3, y + 9, 1, 6, "#1c2028"); s.p(x + 15, y + 7, 3, 10, "#c8a040"), s.p(x + 18, y + 5, 3, 14, "#8a92a0"), s.p(x + 20, y + 6, 1, 12, "#fff4c0"), s.p(x + 8, y + 8, 3, 1, "#e04050"); for (let j = 0; j < 7; j += 1) s.p(x + 21, y + 9 + j, 7, 1, j % 2 ? "#f0d870" : "#fff0a8"); s.p(x + 21, y + 7, 5, 1, "#c8a850"), s.p(x + 21, y + 17, 5, 1, "#c8a850"); },
  registratore: (s, x, y) => { s.box(x + 3, y + 3, 22, 16, "#3a3e4a", 0.4), s.box(x + 6, y + 5, 16, 8, "#8a98a8", 0.3), s.disc(x + 10, y + 9, 2, 2, "#20222c"), s.disc(x + 18, y + 9, 2, 2, "#20222c"), s.dot(x + 10, y + 9, "#f0f0f0"), s.dot(x + 18, y + 9, "#f0f0f0"), s.p(x + 12, y + 8, 5, 2, "#c8b088"); for (let i = 0; i < 4; i += 1) s.p(x + 6 + i * 4, y + 15, 3, 2, i ? "#b8c0cc" : "#e04050"); s.p(x + 23, y + 5, 1, 6, "#181a22"); },
  rubrica: (s, x, y) => { s.p(x + 6, y + 3, 17, 18, "#0e0c14"), s.box(x + 5, y + 2, 16, 18, "#8a3a2c", 0.3), s.p(x + 5, y + 2, 3, 18, "#5a2018"), s.p(x + 11, y + 6, 7, 4, "#e8c870"), s.p(x + 12, y + 7, 5, 1, "#8a5c20"); for (let i = 0; i < 6; i += 1) s.p(x + 21, y + 3 + i * 3, 3, 2, ["#e8dcc0", "#8ac0d8", "#e8a878", "#a8d08a", "#e8dcc0", "#d890b8"][i]!); },
  polvere: (s, x, y) => { s.box(x + 2, y + 8, 12, 12, "#b8c0cc", 0.35), s.p(x + 3, y + 5, 10, 3, "#8a92a0"), s.p(x + 4, y + 11, 8, 5, PAPER), s.p(x + 5, y + 13, 6, 1, "#5a6272"), s.line(x + 24, y + 1, x + 18, y + 11, "#a8703c", 2), s.p(x + 15, y + 11, 6, 3, "#d8b050"); for (let i = 0; i < 6; i += 1) s.line(x + 15 + i, y + 14, x + 14 + i * 1.4, y + 19, i % 2 ? "#4a4650" : "#6e6a76"); for (let i = 0; i < 10; i += 1) s.dot(x + 14 + ((i * 7) % 13), y + 19 + (i % 2), "#d8e0ea"); },
};
for (const [k, f] of Object.entries(GEAR_ART)) CLUE_ART[`gear:${k}`] = f;
export const has = (id: string) => Object.hasOwn(CLUE_ART, id);
export function clue(s: Pix, id: string, x: number, y: number) { (CLUE_ART[id] ?? CLUE_ART.foglio!)(s, x, y); }
const EMPTY = 0xff000000;
const made = new Map<string, Uint32Array>();
/** Il disegno ritagliato, con un contorno scuro: EMPTY dove non c'è niente. */
export function cut(id: string): Uint32Array {
  let a = made.get(id);
  if (!a) {
    const s = new Pix(CW + 2, CH + 2);
    s.a.fill(EMPTY);
    clue(s, id, 1, 1);
    a = s.a.slice();
    for (let y = 0; y < CH + 2; y += 1) for (let x = 0; x < CW + 2; x += 1) {
      const i = y * (CW + 2) + x;
      if (s.a[i] !== EMPTY) continue;
      const on = (X: number, Y: number) => X >= 0 && Y >= 0 && X < CW + 2 && Y < CH + 2 && s.a[Y * (CW + 2) + X] !== EMPTY;
      if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) a[i] = 0x0e0c14;
    }
    made.set(id, a);
  }
  return a;
}
/** Il disegno su un canvas piccolo, trasparente. */
export function drawClue(g: CanvasRenderingContext2D, id: string) {
  const a = cut(id);
  const im = g.createImageData(CW + 2, CH + 2);
  const q = new Pix(CW + 2, CH + 2);
  for (let i = 0; i < a.length; i += 1) { if (a[i] === EMPTY) continue; q.a[i] = a[i]!; }
  q.lr.fill(1), q.lg.fill(1), q.lb.fill(1);
  q.develop(0);
  for (let i = 0; i < a.length; i += 1) { if (a[i] === EMPTY) continue; const c = q.base[i]!; (im.data[i * 4] = c >> 16), (im.data[i * 4 + 1] = (c >> 8) & 255), (im.data[i * 4 + 2] = c & 255), (im.data[i * 4 + 3] = 255); }
  g.putImageData(im, 0, 0);
}
export const drawGear = (g: CanvasRenderingContext2D, id: string) => drawClue(g, `gear:${id}`);
export { EMPTY as NOTHING };
