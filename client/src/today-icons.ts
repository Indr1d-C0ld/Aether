// Le icone della giornata: sedici modi di passare il tempo e otto umori. Ventiquattro punti di lato, contorno scuro,
// la luce dall'alto a sinistra come nel resto del gioco.
import type { AreaId, MoodId } from "../../shared/today.ts";
import { sculpt } from "./blob.ts";
import { Pix, tone, type C } from "./pix.ts";

export const TI = 26;
const EMPTY = 0xff000001;
type D = (s: Pix) => void;
const AREA: Record<AreaId, D> = {
  // le cuffie su un pezzo di sughero, con un filo rosso
  sala: (s) => { s.box(2, 3, 22, 16, "#7a5236", 0.3), s.p(4, 5, 18, 12, "#c49058"); s.p(5, 6, 5, 4, "#fff4dc"), s.p(16, 7, 5, 4, "#e8f0f4"), s.p(10, 12, 5, 4, "#f8e0b8"), s.line(7, 8, 18, 9, "#c8402e"), s.line(7, 8, 12, 14, "#c8402e"), s.disc(7, 7, 1, 1, "#ff5a4a"); for (let i = 0; i <= 20; i += 1) { const a = Math.PI * (i / 20); s.p(13 + Math.cos(a) * 9, 19 - Math.sin(a) * 9, 2, 2, "#22242c"); } s.box(2, 17, 6, 7, "#3a3e4a", 0.35), s.box(19, 17, 6, 7, "#3a3e4a", 0.35), s.p(4, 19, 2, 3, "#8fd0a8"), s.p(21, 19, 2, 3, "#8fd0a8"); },
  // un piccolo monitor, con l'immagine arrivata a metà
  rotte: (s) => { s.disc(13, 13, 11, 11, "#5a4630"), s.disc(13, 13, 9, 9, "#0e2418"), s.ring(13, 13, 6, 6, "#1f5a3a"), s.ring(13, 13, 3, 3, "#1f5a3a"), s.line(13, 4, 13, 22, "#17402a", 1), s.line(4, 13, 22, 13, "#17402a", 1), s.line(13, 13, 20, 7, "#5affa0", 1), s.line(13, 13, 21, 9, "#2a8a58", 1), s.p(8, 9, 1, 1, "#ffb84a"), s.p(7, 10, 3, 1, "#ffd88a"), s.p(8, 11, 1, 2, "#ffb84a"), s.p(17, 16, 3, 1, "#a8ffd0"), s.p(18, 15, 1, 3, "#a8ffd0"), s.p(9, 18, 1, 1, "#3ac878"), s.p(10, 19, 1, 1, "#2a8a58"), s.p(12, 2, 3, 1, "#d8b070"); },
  righe: (s) => { s.box(2, 5, 22, 18, "#8a9a92", 0.3), s.p(4, 7, 15, 13, "#1a2426"), s.p(5, 8, 13, 5, "#3a78c0"), s.p(5, 11, 13, 2, "#e8a860"), s.disc(14, 10, 2, 2, "#fff0a0"), s.p(5, 13, 13, 1, "#2a5a4a"), s.p(5, 14, 13, 1, "#fffbe0"), s.p(6, 16, 3, 1, "#2c4a4a"), s.p(12, 18, 4, 1, "#2c4a4a"), s.disc(21, 9, 1, 1, "#22282a"), s.disc(21, 13, 1, 1, "#22282a"), s.p(21, 18, 2, 2, "#5affa0"), s.line(9, 5, 5, 0, "#c8d0dc", 1), s.line(14, 5, 19, 0, "#c8d0dc", 1), s.p(5, 23, 3, 1, "#4a5450"), s.p(18, 23, 3, 1, "#4a5450"); },
  // un foglietto di cifre, e le cuffie appoggiate sopra
  numeri: (s) => { s.p(5, 8, 16, 16, "#e8dcb8"), s.p(5, 8, 16, 1, "#fff8e0"), s.p(20, 9, 1, 15, "#b8a880"); for (const [y, l] of [[13, "11011"], [16, "10110"], [19, "11101"]] as const) [...l].forEach((c, i) => { if (c === "1") s.p(8 + i * 2, y, 1, 2, "#a83a34"); }); s.p(7, 22, 9, 1, "#a89870"), s.p(6, 3, 14, 2, "#5a6484"), s.p(5, 4, 2, 5, "#4a5474"), s.p(19, 4, 2, 5, "#3a4260"), s.p(7, 3, 11, 1, "#8a94b8"), s.disc(5, 11, 3, 4, "#2a3048"), s.disc(20, 11, 3, 4, "#20263c"), s.p(4, 9, 2, 3, "#ffb42a"), s.p(20, 9, 1, 3, "#c88a1a"); },
  // la testa di latta, con due bottoni spaiati
  latta: (s) => { s.p(12, 1, 2, 5, "#8a92a8"), s.disc(13, 2, 2, 2, "#ff5a4a"), s.p(4, 6, 18, 14, "#c8ccd8"), s.p(4, 6, 18, 2, "#f0f4fa"), s.p(4, 18, 18, 2, "#7a8298"), s.p(20, 8, 2, 10, "#9aa2b4"), s.disc(9, 12, 3, 3, "#1c2438"), s.disc(17, 12, 2, 2, "#1c2438"), s.p(8, 11, 2, 2, "#8affc8"), s.p(17, 11, 1, 1, "#ffd23d"), s.p(9, 16, 8, 1, "#3a4258"), s.p(2, 10, 2, 5, "#d89a34"), s.p(22, 10, 2, 5, "#d89a34"), s.p(9, 20, 8, 3, "#6a7288"), s.p(6, 23, 14, 2, "#d88a4a"); },
  // un satellite sopra il bordo della Terra
  orbite: (s) => { s.disc(13, 34, 17, 14, "#4a9aff"), s.disc(13, 35, 16, 14, "#1e5a9a"), s.disc(8, 24, 4, 2, "#4a9450"), s.disc(18, 23, 3, 1, "#4a9450"); s.p(2, 7, 8, 7, "#c8ccd8"), s.p(3, 8, 6, 5, "#2a5ac0"), s.p(16, 7, 8, 7, "#c8ccd8"), s.p(17, 8, 6, 5, "#2a5ac0"), s.p(5, 8, 1, 5, "#8ab0ff"), s.p(20, 8, 1, 5, "#8ab0ff"), s.p(9, 10, 8, 1, "#a8b0c0"), s.p(11, 5, 5, 10, "#d89a34"), s.p(11, 5, 2, 10, "#ffd890"), s.p(12, 3, 3, 2, "#e8ecf4"), s.p(13, 15, 1, 3, "#e8ecf4"), s.p(11, 18, 5, 1, "#8affd0"); },
  // il sole dietro la nuvola, e due gocce
  cielo: (s) => { for (let i = 0; i < 8; i += 1) { const a = i * 0.785; s.line(9 + Math.cos(a) * 6, 9 + Math.sin(a) * 6, 9 + Math.cos(a) * 8, 9 + Math.sin(a) * 8, "#ffb42a"); } s.disc(9, 9, 5, 5, "#ffd23d"), s.disc(8, 8, 2, 2, "#fff4b8"); sculpt(s, [{ x: 11, y: 16, rx: 5, ry: 4, c: "#dfe8f4" }, { x: 17, y: 14, rx: 5.4, ry: 5.4, z: 2, c: "#f4f8ff" }, { x: 21, y: 17, rx: 3.4, ry: 3, c: "#c8d4e8" }], { line: 0.3 }), s.p(8, 18, 16, 2, "#a8b8d0"); for (const [x, y] of [[11, 21], [16, 22], [21, 21]] as const) s.p(x, y, 1, 3, "#5ac0ff"), s.dot(x, y, "#c8f0ff"); },
  // un server con una porta socchiusa e la luce che esce
  rete: (s) => { s.box(5, 3, 16, 20, "#3a4460", 0.3); for (let i = 0; i < 3; i += 1) s.p(7, 5 + i * 5, 12, 4, "#222a40"), s.p(8, 6 + i * 5, 6, 1, "#5a6a94"), s.dot(17, 7 + i * 5, ["#4affa0", "#ffd23d", "#ff4a6a"][i]!); s.p(14, 11, 9, 13, "#ff2e88"), s.p(14, 11, 9, 1, "#ff9ac8"), s.p(15, 12, 2, 11, "#ffe0f0"), s.p(20, 17, 1, 2, "#5a1030"); },
  // la lente sull'impronta
  caccia: (s) => { s.line(16, 16, 22, 22, "#6a4428", 3), s.line(16, 16, 21, 21, "#b88050"), s.disc(10, 10, 8, 8, "#c8d0dc"), s.disc(10, 10, 6, 6, "#12344a"); for (const r of [5, 3, 1]) s.ring(10, 11, r * 0.8, r, "#3ae0ff"); s.p(6, 5, 3, 1, "#ffffff"), s.dot(5, 6, "#ffffff"); },
  // due teste e un fumetto
  gente: (s) => { sculpt(s, [{ x: 8, y: 22, rx: 7, ry: 6, c: "#c84a5a" }, { x: 8, y: 13, rx: 4.4, ry: 5, z: 3, c: "#e0b090" }], { line: 0.4 }), s.p(4, 8, 9, 3, "#4a2a1c"), s.p(4, 10, 2, 3, "#4a2a1c"); sculpt(s, [{ x: 19, y: 23, rx: 6, ry: 5, c: "#3a7a9a" }, { x: 19, y: 15, rx: 4, ry: 4.4, z: 3, c: "#a87050" }], { line: 0.4 }), s.p(15, 11, 8, 2, "#1c1820"); s.p(12, 2, 12, 6, "#f4f0e4"), s.p(14, 8, 2, 2, "#f4f0e4"); for (let i = 0; i < 3; i += 1) s.p(14 + i * 3, 4, 2, 2, "#5a5468"); },
  // il palazzo con le finestre accese
  casa: (s) => { s.box(4, 5, 18, 19, "#b0644a", 0.25), s.p(3, 4, 20, 2, "#7a3e30"), s.p(3, 4, 20, 1, "#d88a6a"); for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3; i += 1) if (j < 2 || i !== 1) s.p(6 + i * 5, 8 + j * 5, 3, 3, (i + j) % 2 ? "#ffd880" : "#2c3a5a"), s.p(6 + i * 5, 11 + j * 5, 3, 1, "#e8c8a8"); s.p(11, 18, 4, 6, "#3c5a50"), s.dot(13, 21, "#ffd23d"), s.p(17, 1, 2, 3, "#5a5468"); },
  // il tendone a righe
  botteghe: (s) => { s.box(4, 9, 18, 15, "#e8dcc0", 0.15), s.p(6, 13, 7, 7, "#5ab0c8"), s.p(6, 13, 7, 1, "#c8f0ff"), s.line(7, 18, 11, 14, "#a8e0f0"), s.p(15, 13, 5, 11, "#7a4a30"), s.dot(16, 18, "#ffd23d"); for (let i = 0; i < 10; i += 1) s.p(3 + i * 2, 3, 2, 7 + (i % 2), i % 2 ? "#f4f0e4" : "#e0483c"); s.p(3, 3, 20, 1, "#ff9a80"), s.p(6, 20, 7, 2, "#b88050"); },
  // il treno che arriva di muso
  viaggi: (s) => { s.box(6, 3, 14, 17, "#2c5a8a", 0.3), s.p(8, 6, 10, 6, "#ffe8a8"), s.p(12, 6, 2, 6, "#2c5a8a"), s.p(8, 6, 10, 1, "#ffffff"), s.p(7, 14, 12, 2, "#e84a3a"), s.disc(9, 18, 1, 1, "#fff8d0"), s.disc(17, 18, 1, 1, "#fff8d0"), s.p(10, 1, 6, 2, "#5a6a84"), s.p(5, 20, 16, 2, "#3a3e4c"), s.line(5, 24, 8, 21, "#a8783c"), s.line(21, 24, 18, 21, "#a8783c"), s.p(3, 24, 20, 1, "#8a929e"); },
  // l'antenna con le onde
  etere: (s) => { s.line(8, 24, 13, 9, "#8a929e", 1), s.line(18, 24, 13, 9, "#c8ccd8", 1), s.p(10, 17, 7, 1, "#a8b0bc"), s.p(9, 21, 9, 1, "#a8b0bc"), s.line(10, 21, 15, 17, "#6a7280"), s.disc(13, 8, 2, 2, "#ff4a5a"), s.dot(12, 7, "#ffc0c0"); for (const r of [5, 8]) for (let a = -0.75; a <= 0.75; a += 0.08) s.dot(13 + Math.cos(a) * r * 1.2, 8 + Math.sin(a) * r, "#5ae0ff"), s.dot(13 - Math.cos(a) * r * 1.2, 8 + Math.sin(a) * r, "#5ae0ff"); },
  // la porta blindata e il tesserino
  sedi: (s) => { s.box(4, 2, 15, 22, "#7a8494", 0.3), s.p(6, 4, 11, 18, "#5a6474"), s.p(6, 4, 11, 1, "#3a424e"), s.p(9, 7, 5, 5, "#22303c"), s.p(9, 7, 5, 1, "#8ac8e0"), s.p(15, 13, 2, 4, "#e0b850"); s.p(14, 15, 10, 8, "#f0ece0"), s.p(14, 15, 10, 2, "#ff8a2a"), s.p(15, 18, 3, 4, "#d8a080"), s.p(19, 18, 4, 1, "#5a5468"), s.p(19, 20, 3, 1, "#8a8698"), s.p(18, 13, 2, 2, "#5a5468"); },
  // la macchina fotografica
  foto: (s) => { s.box(3, 7, 20, 14, "#2c2a36", 0.35), s.p(3, 12, 20, 5, "#8a4a34"), s.p(7, 4, 7, 4, "#4a4858"), s.p(7, 4, 7, 1, "#9a98a8"), s.disc(13, 14, 6, 6, "#c8ccd8"), s.disc(13, 14, 5, 5, "#1a1c2c"), s.disc(13, 14, 3, 3, "#3a5aa8"), s.p(11, 12, 2, 2, "#c8e0ff"), s.p(18, 8, 3, 2, "#ffe8a0"), s.p(4, 5, 3, 2, "#e84a4a"); },
  // il cacciavite e la saldatura
  banco: (s) => { s.p(3, 14, 20, 9, "#1e6a48"), s.p(3, 14, 20, 1, "#5ac890"), s.p(6, 17, 5, 4, "#16181f"), s.p(5, 18, 7, 1, "#c8ccd8"), s.p(14, 17, 7, 1, "#d8c050"), s.p(17, 17, 1, 5, "#d8c050"), s.disc(20, 20, 1, 1, "#e8ecf4"); s.line(9, 12, 14, 6, "#d8dce4", 2), s.line(14, 7, 20, 1, "#ff8a2a", 4), s.line(15, 6, 20, 1, "#ffc080"), s.dot(8, 13, "#fff8d0"); },
  // il sughero e il filo
  agenzia: (s) => { s.p(2, 3, 22, 20, "#6a4424"), s.p(2, 3, 22, 1, "#c08a54"), s.p(4, 5, 18, 16, "#c0905a"); s.p(5, 6, 7, 8, "#f4f0e4"), s.p(6, 7, 5, 4, "#7a98b0"), s.disc(8, 9, 1, 1, "#e0b090"), s.p(14, 12, 7, 7, "#f4e8a0"), s.p(15, 14, 5, 1, "#8a8698"), s.p(15, 16, 3, 1, "#8a8698"), s.p(15, 6, 5, 4, "#c8e0f0"), s.line(8, 6, 17, 12, "#e83040"), s.line(17, 12, 17, 6, "#e83040"); for (const [x, y] of [[8, 6], [17, 12], [17, 6]] as const) s.disc(x, y, 1, 1, "#ff4a5a"); },
  // il microfono e la luce accesa
  onda: (s) => { s.p(3, 3, 20, 8, "#8a1c38"), s.p(4, 4, 18, 6, "#ff3a5a"), s.p(4, 4, 18, 1, "#ff9ab0"); for (const x of [6, 9, 12, 15, 18]) s.p(x, 6, 2, 2, "#fff0f0"); s.box(9, 12, 8, 9, "#d8dce8", 0.35); for (let y = 13; y < 19; y += 2) s.p(10, y, 6, 1, "#7a8296"); s.p(9, 18, 8, 1, "#e0b050"), s.p(12, 21, 2, 3, "#8a92a4"), s.p(8, 23, 10, 2, "#6a7284"); for (const d of [-1, 1]) for (const r of [6, 9]) s.p(13 + d * r - (d < 0 ? 0 : 1), 17 - r / 3, 1, Math.round(r * 0.7), "#ffb0c0"); },
  // il martelletto sul codice
  toga: (s) => { s.p(3, 17, 20, 5, "#5a4ac8"), s.p(3, 17, 20, 1, "#a89aff"), s.p(4, 21, 19, 2, "#fff4d8"), s.p(3, 17, 2, 6, "#3a2a8a"), s.p(9, 19, 8, 1, "#ffe8a0"); s.disc(13, 15, 6, 1.6, "#4a2614"), s.disc(13, 14, 6, 1.4, "#a8683c"); s.line(12, 9, 22, 13, "#c88a54", 2), s.line(12, 8, 22, 12, "#f0c088"); s.p(6, 3, 8, 10, "#8a4a28"), s.p(6, 3, 8, 1, "#d8945c"), s.p(6, 3, 1, 10, "#b8703c"), s.p(13, 4, 1, 9, "#5a2c14"), s.p(6, 5, 8, 1, "#e0b050"), s.p(6, 10, 8, 1, "#e0b050"); s.dot(3, 12, "#ffe8a0"), s.dot(20, 6, "#ffe8a0"), s.dot(22, 4, "#fff4d0"); },
  // un quadrante, con l'ago che ha appena visto qualcosa
  misure: (s) => { sculpt(s, [{ x: 13, y: 13, rx: 10, ry: 10, c: "#3a5a52" }], { line: 0.35 }), s.disc(13, 13, 7.4, 7.4, "#f0e8cc"), s.p(8, 9, 2, 2, "#5a8a72"), s.p(12, 7, 3, 2, "#d8a83a"), s.p(17, 9, 2, 2, "#d8484a"), s.line(13, 15, 17, 10, "#c02838"), s.disc(13, 15, 1.4, 1.4, "#22222e"), s.p(10, 18, 7, 1, "#8a8468"); },
  // due maschere: una ride, l'altra sa perché
  nomi: (s) => { sculpt(s, [{ x: 17, y: 10, rx: 7, ry: 8, c: "#5a6ac8" }], { line: 0.35 }), s.p(13, 8, 3, 2, "#141a3a"), s.p(19, 8, 3, 2, "#141a3a"), s.p(15, 14, 5, 1, "#141a3a"), s.dot(14, 15, "#141a3a"), s.dot(20, 15, "#141a3a"); sculpt(s, [{ x: 9, y: 15, rx: 7, ry: 8.4, z: 9, c: "#ffd890" }], { line: 0.35 }), s.p(5, 13, 3, 2, "#3a1a24"), s.p(11, 13, 3, 2, "#3a1a24"), s.p(6, 18, 7, 1, "#a83a4a"), s.p(7, 19, 5, 1, "#a83a4a"), s.dot(5, 17, "#a83a4a"), s.dot(13, 17, "#a83a4a"), s.dot(5, 16, "#ff9a8a"), s.dot(13, 16, "#ff9a8a"), s.line(2, 14, 0, 20, "#e8405c"), s.line(23, 9, 25, 15, "#e8405c"); },
  // un furgone sotto un lampione
  ruote: (s) => { s.p(21, 3, 1, 18, "#5a6278"), s.p(17, 3, 5, 1, "#5a6278"), s.p(16, 4, 3, 1, "#ffe8a0"), s.lamp(17, 9, 9, "#ffd070", 0.5); s.box(3, 8, 13, 10, "#e8d8b4", 0.35), s.p(3, 14, 18, 4, "#c8603c"), s.box(15, 11, 6, 7, "#d87a4c", 0.3), s.p(17, 12, 3, 3, "#8ad0e8"), s.p(3, 13, 13, 1, "#fff4dc"), s.p(6, 9, 6, 3, "#c8603c"), s.dot(20, 16, "#fff4d0"), s.dot(3, 15, "#ff4a4a"); for (const x of [7, 17]) s.disc(x, 19, 2.6, 2.6, "#15161e"), s.disc(x, 19, 1, 1, "#b8c0cc"); s.p(1, 21, 23, 1, "#2a3044"); },
  // il quadro con le spine e un cavo infilato
  filo: (s) => { s.box(3, 3, 20, 14, "#7a4a2c", 0.35), s.p(5, 5, 16, 10, "#1c1a26"); for (let j = 0; j < 2; j += 1) for (let i = 0; i < 4; i += 1) s.disc(7 + i * 4, 7 + j * 5, 1.6, 1.6, "#e0b050"), s.dot(7 + i * 4, 7 + j * 5, "#0a0810"); s.p(6, 6, 3, 3, "#ffd23d"), s.dot(7, 7, "#ffffff"); s.sag(15, 12, 9, 22, 5, "#ff5a4a"), s.p(14, 10, 3, 4, "#ffe8a0"), s.wood(2, 17, 22, 4, "#a8683a", { step: 4, seed: 3 }), s.p(2, 17, 22, 1, "#f0b880"), s.p(8, 20, 3, 4, "#d8dce8"), s.p(16, 20, 3, 4, "#d8dce8"); },
  // il grafico e le monete
  affari: (s) => { s.p(2, 2, 22, 15, "#141c2c"), s.p(2, 2, 22, 1, "#5a6a94"), s.line(4, 13, 9, 9, "#4affa0", 2), s.line(9, 9, 13, 11, "#4affa0", 2), s.line(13, 11, 21, 4, "#4affa0", 2); for (let i = 0; i < 3; i += 1) s.disc(8 + i * 5, 21 - i, 4, 2, "#a87820"), s.disc(8 + i * 5, 20 - i, 4, 2, "#ffd23d"), s.p(6 + i * 5, 19 - i, 3, 1, "#fff0a8"); },
  // la creatura in provetta
  virus: (s) => { s.p(8, 1, 10, 3, "#a87850"), s.p(9, 4, 8, 19, "#b8d8e0"), s.p(10, 9, 6, 13, "#58c040"), s.p(10, 9, 6, 1, "#c8ff90"), s.p(9, 23, 8, 1, "#7a98a8"), s.disc(13, 15, 2, 2, "#2c1c40"), s.dot(12, 14, "#ff4a8a"), s.dot(14, 14, "#ff4a8a"); for (const [x, y] of [[10, 12], [16, 12], [10, 18], [16, 18]] as const) s.line(13, 15, x, y, "#2c1c40"); s.p(10, 5, 1, 16, "#ffffff"); },
  // la cornetta e il modem
  linea: (s) => { s.box(3, 14, 20, 9, "#c8c0a8", 0.25); for (let i = 0; i < 5; i += 1) s.p(5 + i * 3, 19, 2, 1, i % 2 ? "#ff4a4a" : "#4affa0"); s.p(5, 16, 9, 1, "#8a8270"), s.tube(4, 5, 18, 4, "#3a3644"), s.box(3, 5, 6, 7, "#3a3644", 0.3), s.box(17, 5, 6, 7, "#3a3644", 0.3), s.p(5, 10, 2, 1, "#8a8698"), s.p(19, 10, 2, 1, "#8a8698"), s.sag(12, 9, 14, 14, 1, "#5a5468"); },
  // la pianta delle stanze
  stanze: (s) => { s.p(3, 3, 20, 20, "#12283c"), s.p(3, 3, 20, 1, "#5ac8ff"), s.p(3, 22, 20, 1, "#5ac8ff"), s.p(3, 3, 1, 20, "#5ac8ff"), s.p(22, 3, 1, 20, "#5ac8ff"), s.p(12, 3, 1, 7, "#5ac8ff"), s.p(12, 13, 1, 10, "#5ac8ff"), s.p(3, 13, 6, 1, "#5ac8ff"), s.p(12, 14, 6, 1, "#5ac8ff"), s.disc(7, 8, 1, 1, "#ffd23d"), s.disc(17, 9, 2, 2, "#ff5a8a"), s.p(16, 18, 3, 3, "#4affa0"), s.p(6, 17, 3, 3, "#ff8a2a"); },
  // lo stemma della crew, con le due lame dietro
  amici: (s) => { for (const d of [-1, 1]) s.line(13 - d * 10, 3, 13 + d * 9, 22, "#c8d0dc", 2), s.line(13 - d * 10, 3, 13 + d * 9, 22, "#f4f8ff"), s.line(13 + d * 6, 22, 13 + d * 11, 18, "#e0a838", 2), s.p(13 + d * 10 - (d > 0 ? 0 : 1), 22, 2, 3, "#8a4a2c"); for (let j = 0; j < 17; j += 1) { const w = j < 9 ? 7 : 7 * Math.sqrt(Math.max(0, 1 - ((j - 9) / 8.4) ** 2)); s.p(13 - w, 4 + j, w, 1, tone("#e0405a", 0.12 - j * 0.015)), s.p(13, 4 + j, w, 1, tone("#3a6ae0", 0.06 - j * 0.02)); } s.p(6, 4, 14, 1, "#ffe0a0"), s.art(10, 8, ["...a...", "...a...", "aaaaaaa", ".aaaaa.", "..aaa..", ".aa.aa.", ".a...a."], { a: "#ffd23d" }); },
};
const face = (s: Pix, c: C) => (s.disc(13, 13, 10, 10, tone(c, -0.25)), s.disc(13, 13, 9, 9, c), s.p(8, 6, 6, 1, tone(c, 0.4)), s.p(6, 8, 2, 3, tone(c, 0.4)));
const cloud = (s: Pix, y: number, c: C) => sculpt(s, [{ x: 8, y: y + 3, rx: 6, ry: 5, c }, { x: 14, y, rx: 7, ry: 7, z: 2, c }, { x: 19, y: y + 3, rx: 5, ry: 5, c }], { line: 0.35 });
const MOOD: Record<MoodId, D> = {
  sole: (s) => { for (let i = 0; i < 8; i += 1) { const a = (i / 8) * 6.2832; s.line(13 + Math.cos(a) * 8, 13 + Math.sin(a) * 8, 13 + Math.cos(a) * 11, 13 + Math.sin(a) * 11, "#ffb42a", 2); } s.disc(13, 13, 6, 6, "#ffd23d"), s.p(10, 9, 4, 1, "#fff8c0"), s.p(11, 12, 1, 2, "#7a4a08"), s.p(15, 12, 1, 2, "#7a4a08"), s.p(11, 16, 5, 1, "#7a4a08"), s.dot(10, 15, "#7a4a08"), s.dot(16, 15, "#7a4a08"); },
  luna: (s) => { s.disc(12, 13, 10, 10, "#e8e0b0"), s.disc(12, 13, 9, 9, "#fff4c8"); const d: number[] = []; for (let y = 2; y < 25; y += 1) for (let x = 0; x < 26; x += 1) if (Math.hypot(x - 17, y - 10) < 8.6) d.push(y * TI + x); for (const i of d) s.a[i] = EMPTY; s.p(20, 4, 1, 3, "#c8d8ff"), s.p(19, 5, 3, 1, "#c8d8ff"), s.p(22, 13, 1, 1, "#c8d8ff"), s.p(16, 9, 1, 1, "#ffffff"); },
  pioggia: (s) => { cloud(s, 9, "#8a9ab8"); for (const [x, y] of [[7, 17], [12, 19], [17, 17], [10, 22], [20, 21]] as const) s.line(x, y, x - 1, y + 2, "#5ac0ff"), s.dot(x, y, "#d0f0ff"); },
  fulmine: (s) => { cloud(s, 8, "#5a5a78"), s.line(14, 13, 10, 18, "#ffd23d", 2), s.p(10, 18, 6, 1, "#ffd23d"), s.line(14, 18, 10, 24, "#ffd23d", 2), s.line(14, 13, 11, 17, "#fff8d0"); },
  fuoco: (s) => { sculpt(s, [{ x: 13, y: 16, rx: 8, ry: 8, c: "#f0502a" }, { x: 11, y: 9, rx: 4, ry: 7, a: 0.2, z: 1, c: "#f0502a" }, { x: 18, y: 12, rx: 2.6, ry: 5, a: -0.2, z: 1, c: "#f0502a" }], { line: 0.3 }), s.disc(13, 18, 5, 5, "#ffa02a"), s.disc(13, 20, 3, 3, "#fff0a0"); },
  tazza: (s) => { s.box(5, 11, 13, 11, "#d85a4a", 0.3), s.p(5, 11, 13, 2, "#5a3018"), s.ring(20, 16, 3, 3, "#d85a4a"), s.p(4, 23, 16, 1, "#e8dcc0"); for (const [x, d] of [[8, 0], [12, 2], [15, 1]] as const) for (let i = 0; i < 7; i += 1) s.dot(x + Math.round(Math.sin(i * 0.9 + d)), 9 - i, "#e8e8f4"); s.p(8, 15, 3, 3, "#ffe8d0"); },
  cuore: (s) => { for (let y = 0; y < 26; y += 1) for (let x = 0; x < 26; x += 1) { const [u, v] = [(x - 12.5) / 9.2, (14 - y) / 9.2]; const q = u * u + v * v - 0.82; if (q * q * q - u * u * v * v * v * 1.5 > 0) continue; const k = (12 - x) * 0.018 + (12 - y) * 0.026; s.dot(x, y, tone("#f03a6a", Math.round(k * 6) / 9)); } s.p(7, 7, 3, 2, "#ffd0e0"), s.dot(6, 9, "#ffd0e0"); },
  teschio: (s) => { face(s, "#e8e4d8"), s.p(8, 18, 11, 6, "#e8e4d8"), s.p(8, 11, 4, 5, "#2a2432"), s.p(15, 11, 4, 5, "#2a2432"), s.dot(9, 12, "#ff4a6a"), s.dot(16, 12, "#ff4a6a"), s.p(13, 16, 1, 3, "#5a5468"); for (let i = 0; i < 4; i += 1) s.p(10 + i * 2, 20, 1, 4, "#8a8478"); },
};
const made = new Map<string, Uint32Array>();
/** «area:rete» o «umore:sole», su un canvas piccolo e trasparente. */
export function drawDayIcon(g: Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">, id: string) {
  let a = made.get(id);
  if (!a) {
    const [k, n] = id.split(":");
    const s = new Pix(TI, TI);
    s.a.fill(EMPTY);
    (k === "umore" ? MOOD[n as MoodId] : AREA[n as AreaId])?.(s);
    a = s.a.slice();
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < TI && y < TI && s.a[y * TI + x] !== EMPTY;
    for (let y = 0; y < TI; y += 1) for (let x = 0; x < TI; x += 1) if (s.a[y * TI + x] === EMPTY && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) a[y * TI + x] = 0x0e0c14;
    made.set(id, a);
  }
  const q = new Pix(TI, TI);
  for (let i = 0; i < a.length; i += 1) if (a[i] !== EMPTY) q.a[i] = a[i]!;
  q.ambient("#ffffff"), q.develop(0);
  const im = g.createImageData(TI, TI);
  for (let i = 0; i < a.length; i += 1) { if (a[i] === EMPTY) continue; const c = q.base[i]!; (im.data[i * 4] = c >> 16), (im.data[i * 4 + 1] = (c >> 8) & 255), (im.data[i * 4 + 2] = c & 255), (im.data[i * 4 + 3] = 255); }
  g.putImageData(im, 0, 0);
}
