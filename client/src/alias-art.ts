// Doppia vita, disegnata: la stanza delle identità (lo specchio, l'armadio con i vestiti che hai, le parrucche sulle teste di legno, il
// sughero con i fili rossi), gli otto posti dove si va a farsi conoscere, e le icone di mestieri, trucchi, vestiti, documenti e storie.
import type { Face } from "../../shared/crowd.ts";
import { DOCS, JOB_IDS, OUTFIT_IDS, PLACE_IDS, TOPIC_IDS, TRICK_IDS, faceOf, type AliasView2, type EndView, type Guise, type JobId, type OutfitId, type PlaceId, type SceneView, type TopicId, type TrickId } from "../../shared/alias.ts";
import { sculpt } from "./blob.ts";
import { weather } from "./court-art.ts";
import { cat, closeUp, under, type Kit } from "./folk-art.ts";
import { town } from "./onair-art.ts";
import { grain, hash, mix, Pix, rnd, skyAt, tone, type C } from "./pix.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
const made = new Map<string, Pix>();
const keep = (key: string, f: () => Pix) => { let s = made.get(key); if (!s) { if (made.size > 5) made.clear(); made.set(key, (s = f())); } return s; };
export const COAT: Record<OutfitId, Kit["coat"]> = { solito: null, grigio: "grigio", gessato: "gessato", papillon: "papillon", maglione: "maglione", felpa: "felpa", trench: "trench", camice: "camice", tuta: "tuta", grembiule: "grembiule" };
const BAG: Partial<Record<JobId, C>> = { fiori: "#4a9a5a", ascensori: "#d8902a", conti: "#5a3a28", polizze: "#3a3a4a", case: "#a8683c", uccelli: "#6a7a3a" };
export const kitOf = (g: Guise, job: JobId | null): Kit => ({ coat: COAT[g.outfit], bag: job ? (BAG[job] ?? null) : null });
/** I capelli di ogni trucco, per le parrucche sulle teste di legno. */
const WIG: Record<TrickId, [C, C, C]> = { nudo: ["#6a4028", "#8a5a3a", "#3c2418"], occhiali: ["#6a4028", "#8a5a3a", "#3c2418"], biondo: ["#d8aa58", "#f4d890", "#9a7030"], corvo: ["#22222e", "#444458", "#0c0c14"], rame: ["#b4481c", "#e88040", "#6a200c"], grigio: ["#8c8c98", "#c0c0cc", "#565664"], baffi: ["#6a4028", "#8a5a3a", "#3c2418"], scuri: ["#6a4028", "#8a5a3a", "#3c2418"] };

// ------------------------------------------------------------------ la stanza
export const ROOM2_W = 480;
export const ROOM2_H = 196;
const F = 152;
export type StanzaView = { hour: number; sky: string; seed: number; guise: Guise; job: JobId | null; tricks: TrickId[]; outfits: OutfitId[]; pins: { face: Face; doubt: number; worn: boolean }[]; risk: number; notes: number };
export const stanzaOf = (v: AliasView2): StanzaView => {
  const w = v.list.find((x) => x.worn) ?? null;
  return { hour: v.hour, sky: v.sky, seed: hash(v.city) % 9973, guise: w?.guise ?? { volto: v.volto, trick: "nudo", outfit: "solito" }, job: w?.job ?? null, tricks: v.tricks, outfits: v.outfits, pins: v.list.map((x) => ({ face: x.face, doubt: x.burning ? 100 : x.doubt, worn: x.worn })), risk: v.list.reduce((n, x) => n + x.risks.length, 0), notes: v.notes };
};
export const STANZA_SPOTS = { armadio: { x: 10, y: 22, w: 98, h: 132 }, parrucche: { x: 114, y: 34, w: 74, h: 56 }, specchio: { x: 196, y: 14, w: 78, h: 142 }, sughero: { x: 288, y: 20, w: 96, h: 66 }, scrivania: { x: 286, y: 96, w: 104, h: 62 }, porta: { x: 408, y: 26, w: 62, h: 130 } } as const;
export type StanzaSpot = keyof typeof STANZA_SPOTS;
const FABRIC: Record<OutfitId, C> = { solito: "#5a7ab0", grigio: "#7a8090", gessato: "#2a3054", papillon: "#2a2430", maglione: "#a84a3a", felpa: "#3a6ac0", trench: "#c8a068", camice: "#eef2f8", tuta: "#3a5a8a", grembiule: "#4a9a6a" };
/** Un vestito appeso, largo una spanna, con il suo dettaglio. */
function hung(s: Pix, x: number, y: number, id: OutfitId) {
  const c = FABRIC[id];
  s.p(x + 3, y - 4, 1, 3, "#c8ccd8"), s.p(x + 2, y - 5, 2, 1, "#e8ecf4"), s.line(x, y + 1, x + 3, y - 1, "#8a5a34"), s.line(x + 3, y - 1, x + 7, y + 1, "#8a5a34");
  const long = id === "trench" || id === "camice" || id === "grembiule" ? 52 : id === "tuta" ? 56 : 38;
  for (let j = 0; j < long; j += 1) { const w = j < 3 ? 6 + j : 9; const X = x - (j < 3 ? 0 : 1); s.p(X, y + j, w, 1, tone(c, j % 9 === 7 ? -0.12 : 0)), s.p(X, y + j, 1, 1, tone(c, 0.26)), s.p(X + w - 2, y + j, 2, 1, tone(c, -0.34)), s.dot(X + 3 + (j % 17 > 9 ? 1 : 0), y + j, tone(c, -0.2)); }
  s.p(x - 1, y + long - 1, 9, 1, tone(c, -0.45));
  if (id === "gessato") for (let j = 2; j < long; j += 1) s.dot(x + 1, y + j, "#7a86c0"), s.dot(x + 5, y + j, "#7a86c0");
  if (id === "papillon") s.p(x + 1, y + 3, 6, 9, "#f0f2fa"), s.p(x + 1, y + 2, 6, 2, "#e0405c"), s.dot(x + 4, y + 2, "#ffb0c0");
  if (id === "maglione") for (let i = 0; i < 8; i += 1) s.dot(x + i, y + 12 + (i % 4 < 2 ? i % 4 : 4 - (i % 4)), "#ffe0a0"), s.dot(x + i, y + 15 - (i % 4 < 2 ? i % 4 : 4 - (i % 4)), "#ffe0a0");
  if (id === "felpa") s.p(x + 1, y + 1, 6, 4, tone(c, -0.3)), s.p(x + 1, y + 18, 6, 6, tone(c, 0.16)), s.dot(x + 3, y + 7, "#fff"), s.dot(x + 5, y + 7, "#fff");
  if (id === "trench") s.p(x - 1, y + 20, 9, 2, "#7a5a30"), s.dot(x + 4, y + 20, "#ffe0a0"), s.dot(x + 2, y + 9, "#5a4020"), s.dot(x + 5, y + 9, "#5a4020");
  if (id === "camice") s.p(x + 1, y + 10, 3, 4, "#cfd6e4"), s.dot(x + 2, y + 9, "#3a6ad8");
  if (id === "tuta") s.p(x + 3, y + 2, 1, 26, "#c8d0e0"), s.p(x - 1, y + 28, 9, 1, "#e8c83a"), s.p(x + 3, y + 32, 1, 24, tone(c, -0.5));
  if (id === "grembiule") s.p(x + 1, y + 16, 6, 7, tone(c, 0.18)), s.p(x + 1, y + 16, 6, 1, "#c8f0d0");
  if (id === "grigio") s.p(x + 3, y + 2, 1, 10, "#3a5a9a"), s.p(x + 1, y + 7, 2, 1, "#f0f2fa");
}
/** Una testa di legno, con o senza parrucca. */
function stand(s: Pix, x: number, y: number, id: TrickId, own: boolean) {
  const [c, hi, lo] = WIG[id];
  s.p(x - 5, y - 2, 11, 2, "#6a4426"), s.p(x - 5, y - 2, 11, 1, "#a87444"), s.p(x - 1, y - 7, 3, 5, "#c89868");
  sculpt(s, [{ x, y: y - 14, rx: 6, ry: 8, c: "#e0b888" }, { x: x + 4, y: y - 13, rx: 2, ry: 2, z: 2, c: "#e8c498" }], { line: 0.35 });
  if (!own) { s.p(x - 3, y - 15, 2, 1, "#b08858"), s.p(x + 2, y - 15, 2, 1, "#b08858"); return; }
  if (id === "occhiali" || id === "scuri") { const f = id === "scuri" ? "#14141e" : "#5a3a28"; for (const i of [-4, 1]) s.p(x + i, y - 16, 4, 3, f), s.p(x + i + 1, y - 15, 2, 1, id === "scuri" ? "#4a6aa8" : "#dff0ff"); s.p(x, y - 15, 1, 1, f); return; }
  if (id === "baffi") { s.p(x - 3, y - 11, 7, 2, lo), s.p(x - 4, y - 12, 2, 1, c), s.p(x + 3, y - 12, 2, 1, c), s.p(x - 2, y - 11, 2, 1, hi); return; }
  const l = id === "corvo" ? 15 : id === "biondo" ? 18 : 10;
  for (let j = 0; j < 9; j += 1) { const w = Math.round(Math.sqrt(1 - ((j - 8) / 9) ** 2) * 8); for (let i = -w; i <= w; i += 1) s.dot(x + i, y - 24 + j, (i * 3 + j * 2) % 7 === 0 ? lo : i < -1 && j > 2 && (i + j) % 3 === 0 ? hi : c); }
  for (let j = 0; j < l; j += 1) for (const d of [-1, 1]) for (let k = 0; k < 3; k += 1) s.dot(x + d * (6 + k - (j > l - 3 ? 1 : 0)) + (id === "biondo" ? Math.round(Math.sin(j / 2.4)) : 0), y - 16 + j, k === 0 ? lo : (j + k) % 4 === 0 ? hi : c);
}
const DOORS: Record<string, [C, C]> = { wall: ["#4a3a5e", "#3c2e50"], wood: ["#6a4026", "#4a2a18"] };
function stanza(v: StanzaView): Pix {
  const s = new Pix(ROOM2_W, ROOM2_H);
  // carta da parati a rombi, e una boiserie
  for (let y = 0; y < F; y += 1) for (let x = 0; x < ROOM2_W; x += 1) { const a = Math.abs(((x + 9) % 18) - 9), b = Math.abs(((y + 12) % 24) - 12); const q = Math.abs(a / 9 + b / 12 - 1); s.dot(x, y, tone(DOORS.wall![0], (q < 0.09 ? 0.16 : 0) + (a < 1.5 && b < 1.5 ? 0.3 : 0) + (grain(x, y, 3) - 0.5) * 0.06)); }
  s.wood(0, 116, ROOM2_W, F - 116, "#5a3826", { step: 16, vert: true, seed: 5 }), s.box(0, 113, ROOM2_W, 4, "#7a5034", 0.3), s.p(0, F - 5, ROOM2_W, 5, "#4a2c1c"), s.p(0, F - 5, ROOM2_W, 1, "#8a6040"), s.p(0, 0, ROOM2_W, 4, "#2c2038"), s.p(0, 4, ROOM2_W, 1, "#8a6aa8");
  for (let y = F; y < ROOM2_H; y += 1) { const z = (y - F) / (ROOM2_H - F); for (let x = 0; x < ROOM2_W; x += 1) { const u = (x - 240) / (0.6 + z * 0.8), r = Math.floor((y - F) / (3 + z * 5)); const c = grain(Math.floor(u / 30 + (r % 2) * 0.5), r, 3); s.dot(x, y, tone("#7a4e30", (c - 0.5) * 0.26 + (Math.abs(u % 30) < 0.8 ? -0.3 : 0))); } }
  // il tappeto
  for (let y = 160; y < 190; y += 1) { const w = 92 + (y - 160) * 1.1; for (let x = -w; x < w; x += 1) { const e = Math.min(w - Math.abs(x), (y - 160) * 1.6, (189 - y) * 1.6); const m = (Math.floor(Math.abs(x) / 9) + Math.floor((y - 160) / 5)) % 2; s.dot(236 + x, y, e < 2 ? "#e0b860" : e < 7 ? "#7a2038" : m ? "#a03048" : "#8c2840"); } }
  for (let y = 161; y < 189; y += 2) { const w = 92 + (y - 160) * 1.1; s.p(236 - w - 3, y, 3, 1, "#e8d8b0"), s.p(236 + w, y, 3, 1, "#e8d8b0"); }
  // l'armadio, con le ante aperte
  s.depth = 154;
  s.box(12, 24, 94, 130, DOORS.wood![0], 0.32), s.p(18, 32, 82, 112, "#1c1018"), s.box(8, 18, 102, 8, "#8a5a38", 0.35), s.p(8, 18, 102, 1, "#c89060"), s.box(18, 140, 82, 5, "#7a4c30", 0.3), s.p(14, 152, 8, 6, "#3a2014"), s.p(96, 152, 8, 6, "#3a2014");
  s.tube(18, 38, 82, 3, "#c8a858");
  v.outfits.forEach((id, i) => hung(s, 21 + i * Math.min(12, 78 / Math.max(1, v.outfits.length)), 45, id));
  if (v.outfits.length < 6) for (let i = v.outfits.length; i < 6; i += 1) s.p(24 + i * 12, 41, 1, 3, "#c8ccd8"), s.line(21 + i * 12, 47, 24 + i * 12, 44, "#8a5a34"), s.line(24 + i * 12, 44, 28 + i * 12, 47, "#8a5a34"), s.p(21 + i * 12, 47, 8, 1, "#6a4426");
  for (const [x, c] of [[24, "#3a2a28"], [40, "#8a3030"], [58, "#2a3a5a"], [76, "#c8a878"]] as const) s.p(x, 135, 6, 5, c), s.p(x + 5, 137, 5, 3, c), s.p(x, 135, 6, 1, tone(c, 0.3)), s.p(x, 139, 10, 1, tone(c, -0.5));
  s.box(30, 6, 34, 12, "#a86a3c", 0.3), s.p(45, 4, 6, 2, "#5a3420"), s.p(36, 6, 2, 12, "#6a3c20"), s.p(56, 6, 2, 12, "#6a3c20"), s.box(70, 9, 26, 9, "#d8d0c0", 0.25), s.p(70, 12, 26, 1, "#c83a4a");
  // la finestrella in alto, a livello della strada: di lì si vede che tempo fa
  s.depth = 0;
  const air = skyAt(v.hour, v.sky);
  pane(s, { x: 122, y: 9, w: 60, h: 21 }, air, v.seed, "#8a5a38"), s.p(116, 34, 72, 2, "#c89060"), s.p(112, 0, 84, 4, "#2c2038"), s.p(112, 4, 84, 1, "#8a6aa8");
  // le teste di legno, su due mensole
  for (const [y, l] of [[62, TRICK_IDS.slice(1, 5)], [96, TRICK_IDS.slice(5)]] as const) { s.box(114, y, 76, 4, "#8a5a38", 0.35), s.p(114, y + 4, 76, 2, "#2a1c30"), s.p(118, y + 4, 3, 5, "#6a4028"), s.p(183, y + 4, 3, 5, "#6a4028"); l.forEach((id, i) => stand(s, 123 + i * (l.length > 3 ? 19 : 25), y, id, v.tricks.includes(id))); }
  // lo specchio con le lampadine
  s.depth = 156;
  s.box(200, 14, 70, 140, "#a87838", 0.4), (s.depth = 100), s.p(206, 20, 58, 128, "#2a3a4a"), s.fade(206, 20, 58, 128, "#8aa8b8", "#4a5a74", 9);
  for (let i = 0; i < 40; i += 1) for (const k of [0, 9]) { const X = 212 + k + i * 0.9; if (X < 264) s.veil(X, 60 - i, 3, 1, "#ffffff", 0.16); }
  s.p(206, 116, 58, 32, "#4a3a3e"), s.p(206, 115, 58, 1, "#6a5458"), (s.depth = 156), s.p(192, 152, 86, 5, "#5a3820"), s.p(192, 152, 86, 1, "#c89050");
  for (let i = 0; i < 6; i += 1) for (const x of [203, 267]) s.disc(x, 26 + i * 22, 2.6, 2.6, "#fff0c0"), s.dot(x - 1, 25 + i * 22, "#ffffff"), s.lamp(x, 26 + i * 22, 26, "#ffd890", 0.2);
  // il sughero
  s.depth = 0;
  s.box(290, 20, 92, 66, "#7a4c2c", 0.35), s.p(294, 24, 84, 58, "#c89a64"); for (let i = 0; i < 260; i += 1) s.dot(294 + grain(i, 1) * 84, 24 + grain(i, 2) * 58, grain(i, 3) > 0.5 ? "#a87c4c" : "#dcb27c");
  s.p(300, 66, 14, 11, "#f4f0e0"), s.p(302, 69, 10, 1, "#8a88a0"), s.p(302, 72, 7, 1, "#8a88a0"), s.p(358, 64, 16, 13, "#ffe88a"), s.p(360, 67, 11, 1, "#a88a3a"), s.p(360, 70, 8, 1, "#a88a3a"), s.p(326, 68, 22, 10, "#a8d0e8"), s.line(328, 76, 346, 70, "#3a6a9a");
  // la scrivania: la lampada, la macchina da scrivere, i timbri
  s.depth = 158;
  s.box(288, 118, 100, 6, "#8a5a38", 0.35), s.box(292, 124, 28, 32, "#6a4028", 0.3), s.box(356, 124, 28, 32, "#6a4028", 0.3); for (const x of [292, 356]) for (const y of [126, 136, 146]) s.box(x + 2, y, 24, 8, "#7c4e32", 0.25), s.p(x + 12, y + 3, 4, 2, "#e0b860");
  s.p(320, 124, 36, 30, "#160e16"), s.box(306, 106, 34, 12, "#3a4a5a", 0.35), s.box(311, 98, 24, 9, "#2a3644", 0.3), s.p(314, 90, 18, 10, "#fffaf0"), s.p(316, 93, 12, 1, "#8a88a0"), s.p(316, 96, 9, 1, "#8a88a0"); for (let i = 0; i < 8; i += 1) s.dot(309 + i * 4, 111, "#e8ecf4"), s.dot(311 + i * 3.6, 114, "#e8ecf4");
  s.p(372, 114, 12, 4, "#2a6a4a"), s.p(377, 98, 2, 16, "#c8a040"), s.box(366, 90, 20, 9, "#2a8a5a", 0.4), s.p(368, 99, 16, 1, "#fff0b0"), s.cyl(345, 109, 6, 9, "#c84a3a"), s.cyl(353, 111, 5, 7, "#3a5ac8"), s.p(296, 113, 8, 5, "#e8e0c8"), s.p(296, 113, 8, 1, "#ffffff");
  // la porta, con la valigia pronta
  s.depth = 156;
  s.box(408, 24, 62, 132, "#4a2c1c", 0.3), s.box(414, 30, 50, 124, "#7a4c30", 0.35); for (const [y, h] of [[38, 40], [88, 54]] as const) s.box(421, y, 36, h, "#6a4028", -0.25), s.box(425, y + 4, 28, h - 8, "#84543a", 0.25);
  s.ball(419, 96, 2.6, "#e8c060"), s.disc(439, 34, 2, 2, "#e8c060"), s.p(424, 40, 2, 5, "#c8ccd8"), s.p(421, 45, 14, 22, "#c8a068"), s.p(421, 45, 14, 1, "#f0d0a0"), s.p(428, 48, 1, 19, "#8a6a3c"), s.p(424, 26, 30, 3, "#ffe8a0");
  s.depth = 176;
  s.box(384, 160, 34, 20, "#9a5a34", 0.35), s.p(396, 156, 10, 2, "#4a2814"), s.p(396, 156, 2, 4, "#4a2814"), s.p(404, 156, 2, 4, "#4a2814"), s.p(390, 160, 2, 20, "#6a3818"), s.p(410, 160, 2, 20, "#6a3818"), s.p(398, 166, 9, 7, "#e0d8c0"), s.p(399, 168, 5, 1, "#c83a4a");
  s.depth = 0;
  const n = air.night;
  s.ambient(mix("#b8a8c0", "#8878a8", n), 0.86, mix("#a89098", "#7a6890", n), 0.8);
  s.lamp(235, 84, 120, "#ffdc98", 0.44), s.lamp(376, 104, 74, "#ffe8a8", 0.62, 0.8), s.lamp(236, 176, 150, "#ffcf90", 0.24, 0.4), s.lamp(60, 80, 90, "#ffc890", 0.2);
  s.develop();
  return s;
}
export function drawStanza(g: G, v: StanzaView, t: number) {
  const s = keep(JSON.stringify(["s", v.outfits, v.tricks, Math.floor(v.hour), v.sky]), () => stanza(v));
  s.begin();
  // chi c'è nello specchio, e chi ci sta davanti
  const who = { face: faceOf(v.guise.volto, v.guise.trick) }, kit = kitOf(v.guise, v.job);
  const pose = Math.floor(t / 5200) % 3 === 2 ? "talk" : "stand";
  closeUp(s, 236, 144, who, { pose, frame: Math.floor(t / 220), dir: -1, kit });
  for (let y = 40; y < 148; y += 1) for (let x = 206; x < 264; x += 1) if ((x + y) % 23 < 2) s.veil(x, y, 1, 1, "#dff0ff", 0.18);
  under(s, 192, 178, 13), closeUp(s, 192, 178, who, { pose, frame: Math.floor(t / 220), dir: 1, kit });
  // le foto appuntate, con i fili rossi quando due storie non tornano
  v.pins.slice(0, 3).forEach((p, i) => {
    const x = 300 + i * 27, y = 30 + (i % 2) * 3;
    s.p(x, y, 20, 25, p.worn ? "#fff4c0" : "#f4f0e8"), s.p(x, y + 24, 20, 1, "#a8a090");
    s.fade(x + 2, y + 2, 16, 16, "#7a9ab8", "#b8c8d0", 3);
    s.p(x + 2, y + 20, 11, 1, "#8a88a0");
    bust(s, x + 10, y + 18, p.face);
    s.g(x + 9, y - 1, 3, 3, p.doubt >= 50 ? "#ff4a4a" : p.worn ? "#4affa0" : "#4a8aff"), s.g(x + 9, y - 1, 1, 1, "#ffffff");
    if (p.doubt >= 50 && Math.floor(t / 600) % 2) s.beam(x + 10, y, "#ff5a4a", 0.6);
  });
  for (let i = 0; i < Math.min(4, v.risk); i += 1) { const x0 = 310 + (i % 3) * 27, x1 = [307, 366, 337, 372][i]!; s.sag(x0, 31, x1, 66, 5, "#ff3a4a"); }
  for (let i = 0; i < v.notes; i += 1) s.p(343 + i * 5, 116, 4, 3, "#fffaf0"), s.dot(344 + i * 5, 117, "#6a6a8a");
  cat(s, 446, 182, "#c88a4a", true, 0);
  s.flush(g);
}
/** Testa e spalle, in piccolo, per una fototessera appuntata. */
function bust(s: Pix, x: number, y: number, f: Face) {
  const id = TRICK_IDS[Number(f.id.slice(3))] ?? "nudo";
  const dark = [3, 5, 6, 8].includes(Number(f.id.slice(1, 3)) - 1), sk = dark ? "#8a5638" : "#e8b48c";
  const [c, hi, lo] = WIG[id];
  s.p(x - 7, y - 4, 14, 4, "#4a5a7a"), s.p(x - 5, y - 5, 10, 1, "#6a7a9a"), s.p(x - 1, y - 7, 3, 3, tone(sk, -0.2));
  s.disc(x, y - 9, 4, 4.4, sk), s.disc(x, y - 13, 4.6, 2.6, c), s.p(x - 5, y - 13, 2, 5, c), s.p(x + 4, y - 13, 1, 4, lo), s.p(x - 2, y - 15, 4, 1, hi);
  s.dot(x - 2, y - 9, "#1a1420"), s.dot(x + 2, y - 9, "#1a1420"), s.p(x - 1, y - 6, 3, 1, "#a04a4a");
  if (id === "scuri") s.p(x - 3, y - 10, 7, 2, "#14141e"); if (id === "occhiali") s.p(x - 3, y - 10, 3, 1, "#5a3a28"), s.p(x + 1, y - 10, 3, 1, "#5a3a28"); if (id === "baffi") s.p(x - 3, y - 7, 7, 1, "#3a2418");
}

// ------------------------------------------------------------------ gli otto posti
export const OUT_W = 480;
export const OUT_H = 180;
const OF = 140;
export type OutView = { place: PlaceId; seed: number; hour: number; sky: string; me: Guise; job: JobId; cast: Face[]; talk: number; doubt: number };
export type OutFx = { k: "ok" | "no" | "info"; at: number } | null;
export const outOf = (s: SceneView, v: { hour: number; sky: string }, doubt = 0): OutView => ({ place: s.place, seed: s.seed, hour: v.hour, sky: v.sky, me: s.guise, job: s.job, cast: s.cast.map((c) => c.face), talk: Math.max(0, s.cast.findIndex((c) => c.id === s.beat.who.id)), doubt });
export const endScene = (e: EndView, v: { hour: number; sky: string }, job: JobId): OutView => ({ place: e.place, seed: e.seed, hour: v.hour, sky: v.sky, me: e.guise, job, cast: e.cast.map((c) => c.face), talk: 0, doubt: 0 });
type Sky = ReturnType<typeof skyAt>;
type Place = { wins: { x: number; y: number; w: number; h: number }[]; indoor: boolean; warm: C; lamps: [number, number, number][]; paint: (s: Pix, sky: Sky, seed: number) => void };
const boards = (s: Pix, c: C, step = 30) => { for (let y = OF; y < OUT_H; y += 1) { const z = (y - OF) / (OUT_H - OF); for (let x = 0; x < OUT_W; x += 1) { const u = (x - 240) / (0.6 + z * 0.8), r = Math.floor((y - OF) / (3 + z * 5)); s.dot(x, y, tone(c, (grain(Math.floor(u / step + (r % 2) * 0.5), r, 3) - 0.5) * 0.28 + (Math.abs(u % step) < 0.8 ? -0.3 : 0))); } } };
const checks = (s: Pix, a: C, b: C, k = 34) => { for (let y = OF; y < OUT_H; y += 1) { const z = 1 / (0.35 + ((y - OF) / (OUT_H - OF)) * 0.9); for (let x = 0; x < OUT_W; x += 1) { const p = Math.floor(((x - 240) * z) / k + 100), q = Math.floor(z * 5.2); s.dot(x, y, tone((p + q) % 2 ? a : b, (grain(p, q, 4) - 0.5) * 0.14 + (grain(x, y, 2) - 0.5) * 0.05)); } } };
const pane = (s: Pix, w: { x: number; y: number; w: number; h: number }, sky: Sky, seed: number, frame: C) => { town(s, w.x, w.y, w.w, w.h, sky, seed); s.box(w.x - 4, w.y - 4, w.w + 8, 4, frame, 0.3), s.box(w.x - 4, w.y + w.h, w.w + 8, 5, frame, 0.3), s.box(w.x - 4, w.y, 4, w.h, frame, 0.3), s.box(w.x + w.w, w.y, 4, w.h, frame, 0.3), s.p(w.x + (w.w >> 1), w.y, 2, w.h, frame), s.p(w.x, w.y + (w.h >> 1), w.w, 2, frame); };
const bottle = (s: Pix, x: number, y: number, c: C) => { s.cyl(x, y - 11, 5, 11, c, 0.4), s.p(x + 1, y - 15, 3, 4, tone(c, -0.1)), s.p(x + 1, y - 16, 3, 1, "#e8d8a0"), s.p(x + 1, y - 7, 3, 3, "#f0e8d0"); };
const books = (s: Pix, x: number, y: number, w: number, h: number, seed: number) => { const r = rnd(seed); for (let i = x; i < x + w - 2; ) { const bw = 2 + Math.floor(r() * 3), bh = h - Math.floor(r() * 5), c = ["#8a3030", "#2a5a7a", "#c89a3a", "#3a6a4a", "#6a3a6a", "#d8c8a0", "#3a3a5a"][Math.floor(r() * 7)]!; s.p(i, y + h - bh, bw, bh, c), s.p(i, y + h - bh, 1, bh, tone(c, 0.25)), s.p(i, y + h - bh + 2, bw, 1, "#e8d090"), (i += bw + (r() < 0.08 ? 2 : 0)); } };
const frameArt = (s: Pix, x: number, y: number, w: number, h: number, seed: number) => {
  s.box(x, y, w, h, "#c89a3c", 0.45), s.box(x + 3, y + 3, w - 6, h - 6, "#8a6424", -0.3);
  const [X, Y, W, H] = [x + 6, y + 6, w - 12, h - 12]; const k = seed % 5; const r = rnd(seed);
  if (k === 0) { s.fade(X, Y, W, H, "#5a8ac8", "#ffd0a0", 6), s.disc(X + W * 0.7, Y + H * 0.45, 5, 5, "#fff0b0"); for (let i = 0; i < W; i += 1) { const a = Math.sin(i / 7) * 3 + H * 0.65; s.p(X + i, Y + a, 1, H - a, "#2a5a5a"), s.dot(X + i, Y + a, "#6aa88a"); } }
  if (k === 1) { s.p(X, Y, W, H, "#e8e0d0"); for (let i = 0; i < 9; i += 1) s.p(X + r() * (W - 8), Y + r() * (H - 8), 4 + r() * 10, 3 + r() * 10, ["#c83a3a", "#2a4a9a", "#e8c030", "#1a1a24"][i % 4]!); }
  if (k === 2) { s.p(X, Y, W, H, "#3a2a24"), sculpt(s, [{ x: X + W / 2, y: Y + H, rx: W * 0.4, ry: H * 0.4, c: "#5a2a3a" }, { x: X + W / 2, y: Y + H * 0.42, rx: W * 0.18, ry: H * 0.25, z: 3, c: "#e0b088" }, { x: X + W / 2, y: Y + H * 0.22, rx: W * 0.24, ry: H * 0.13, z: 4, c: "#4a2a1a" }], { line: 0.3 }); }
  if (k === 3) { s.fade(X, Y, W, H, "#14204a", "#3a4a9a", 5); for (let i = 0; i < 14; i += 1) { const a = X + r() * W, b = Y + r() * H * 0.6; s.dot(a, b, "#fff0a0"), s.dot(a + 1, b, "#e8c860"), s.dot(a - 1, b, "#e8c860"); } s.p(X, Y + H * 0.78, W, H * 0.22, "#101830"), s.p(X + W * 0.2, Y + H * 0.35, 4, H * 0.45, "#0c1224"); }
  if (k === 4) for (let i = 0; i < H; i += 1) for (let j = 0; j < W; j += 1) s.dot(X + j, Y + i, tone("#2a6ac8", (grain(j >> 1, i >> 1, seed) - 0.5) * 0.35));
};
const PLACE: Record<PlaceId, Place> = {
  bar: { wins: [{ x: 22, y: 22, w: 86, h: 66 }], indoor: true, warm: "#ffc880", lamps: [[196, 40, 80], [288, 40, 80], [380, 40, 80]], paint: (s, sky, seed) => {
    s.plaster(0, 0, OUT_W, OF, "#7a4a3a", 0.06, 3), s.wood(0, 96, OUT_W, OF - 96, "#5a3424", { step: 14, vert: true, seed: 3 }), s.box(0, 93, OUT_W, 4, "#8a5a38", 0.3); checks(s, "#c8b8a0", "#6a4a44");
    pane(s, PLACE.bar.wins[0]!, sky, seed, "#4a2a1c");
    s.box(160, 14, 262, 80, "#4a2a1e", 0.3), s.p(166, 20, 250, 68, "#8aa0a8"), s.fade(166, 20, 250, 68, "#7a9098", "#4a5a68", 6); for (let i = 0; i < 40; i += 1) s.veil(230 + i, 62 - i, 6, 1, "#ffffff", 0.12);
    for (const y of [48, 76]) { s.box(166, y, 250, 4, "#7a4e30", 0.35); const r = rnd(y); for (let x = 170; x < 410; x += 8) if (r() < 0.86) bottle(s, x, y, ["#3a8a4a", "#c8782a", "#d8d8c0", "#8a2a3a", "#2a5a9a", "#e8c040"][Math.floor(r() * 6)]!); }
    s.depth = 134; s.box(134, 98, 310, 7, "#a86a40", 0.4), s.p(134, 98, 310, 1, "#f0c090"), s.wood(140, 105, 298, 36, "#6a3c26", { step: 18, vert: true, seed: 9 }); for (let x = 146; x < 430; x += 36) s.box(x, 110, 30, 25, "#7a4a30", 0.25); s.tube(140, 134, 298, 3, "#e0b850");
    s.box(392, 76, 38, 22, "#c8ccd8", 0.4), s.p(396, 80, 30, 6, "#3a3a4a"), s.p(400, 88, 4, 6, "#4a4a58"), s.p(414, 88, 4, 6, "#4a4a58"), s.disc(425, 83, 2, 2, "#ff5a4a"), s.p(398, 73, 8, 3, "#f0ece0"), s.p(408, 73, 8, 3, "#f0ece0");
    s.box(150, 84, 22, 14, "#d8b080", 0.3), s.veil(150, 80, 22, 18, "#dff0ff", 0.2), s.disc(156, 90, 3, 2, "#a85a2a"), s.disc(164, 91, 3, 2, "#c87a3a");
    for (const x of [196, 288, 380]) s.p(x, 0, 1, 26, "#1a1218"), s.box(x - 8, 26, 17, 6, "#c83a3a", 0.4), s.p(x - 6, 32, 13, 1, "#fff0c0"); s.depth = 0; } },
  mercato: { wins: [], indoor: false, warm: "#ffd890", lamps: [[110, 60, 90], [250, 56, 90], [390, 60, 90]], paint: (s, sky, seed) => {
    town(s, 0, 0, OUT_W, 96, sky, seed); s.bricks(0, 74, OUT_W, OF - 74, "#8a6a5a", { seed: 4 }); for (let x = 20; x < OUT_W; x += 90) s.box(x, 82, 26, 40, "#4a5a6a", 0.3), s.p(x + 3, 85, 20, 16, "#2a3a4a"), s.p(x - 2, 80, 30, 3, "#c8b8a0");
    for (let y = OF; y < OUT_H; y += 1) for (let x = 0; x < OUT_W; x += 1) { const r = Math.floor((y - OF) / 7), u = Math.floor((x + r * 9) / 18); s.dot(x, y, tone("#7a7480", (grain(u, r, 5) - 0.5) * 0.3 + ((x + r * 9) % 18 === 0 || (y - OF) % 7 === 0 ? -0.34 : (y - OF) % 7 === 1 ? 0.1 : 0))); }
    [["#d83a4a", "#f4ecd8"], ["#2a8a6a", "#f4ecd8"], ["#e8a020", "#f4ecd8"]].forEach(([a, b], k) => {
      const x = 40 + k * 142; s.depth = 132; s.p(x + 2, 54, 3, 86, "#6a4a30"), s.p(x + 111, 54, 3, 86, "#6a4a30");
      s.box(x - 2, 112, 120, 6, "#a87448", 0.35), s.wood(x, 118, 116, 20, "#7a5030", { step: 10, seed: k });
      for (let i = 0; i < 7; i += 1) { const X = x + 3 + i * 16; s.box(X, 104, 14, 9, "#c89058", 0.3); const c = [["#e83a3a", "#ff9a2a", "#4aa84a", "#e8d040", "#8a3a8a", "#e8603a", "#6ac05a"], ["#ff8ac0", "#fff0f0", "#e83a5a", "#ffd23d", "#c08aff", "#ff9a5a", "#ffffff"], ["#d8a868", "#f0d8a0", "#c87a3a", "#e8e0c8", "#e8c050", "#a85a3a", "#f0e8d0"]][k]![i]!; for (let q = 0; q < 6; q += 1) s.ball(X + 2.5 + (q % 3) * 4, 104 - (q > 2 ? 3 : 0), 2.4, c); if (k === 1) for (let q = 0; q < 3; q += 1) s.line(X + 3 + q * 4, 108, X + 3 + q * 4, 101, "#3a8a4a"); }
      for (let i = 0; i < 15; i += 1) { const X = x - 5 + i * 8.4, c = i % 2 ? b! : a!; for (let j = 0; j < 24; j += 1) s.p(X, 40 + j, 9, 1, tone(c, 0.12 - j * 0.012)); s.disc(X + 4, 64, 4.4, 3.6, tone(c, -0.14)); } s.p(x - 5, 40, 127, 1, "#ffffff"); }); s.depth = 0; } },
  circolo: { wins: [{ x: 366, y: 22, w: 66, h: 60 }], indoor: true, warm: "#ffe0a0", lamps: [[150, 50, 110], [300, 50, 90]], paint: (s, sky, seed) => {
    s.plaster(0, 0, OUT_W, 84, "#c8c098", 0.028, 8), s.plaster(0, 84, OUT_W, OF - 84, "#4a7a62", 0.03, 2), s.p(0, 82, OUT_W, 3, "#2a4a3c"), checks(s, "#a8543c", "#c8a888", 30);
    pane(s, PLACE.circolo.wins[0]!, sky, seed, "#6a4a30"); s.p(360, 18, 14, 74, "#a8483a"), s.p(424, 18, 14, 74, "#a8483a"); for (let i = 0; i < 74; i += 1) s.dot(364 + (i % 3), 18 + i, "#c86a54"), s.dot(429 + (i % 3), 18 + i, "#c86a54");
    s.box(24, 16, 54, 62, "#6a4028", 0.35), s.p(28, 20, 46, 54, "#2a1c1c"); for (let k = 0; k < 6; k += 1) { const x = 31 + (k % 3) * 15, y = 42 + Math.floor(k / 3) * 27; s.box(x, y - 3, 10, 4, "#4a3020", 0.3), s.disc(x + 4.5, y - 14, 4, 5, "#e8c040"), s.p(x + 1, y - 19, 8, 2, "#fff0a0"), s.p(x + 4, y - 9, 2, 6, "#c89820"), s.p(x - 1, y - 17, 2, 4, "#c89820"), s.p(x + 8, y - 17, 2, 4, "#c89820"); }
    s.box(96, 22, 64, 40, "#e0d8c0", 0.2), s.p(99, 25, 58, 34, "#a8b0a0"); for (let i = 0; i < 11; i += 1) { const x = 103 + (i % 6) * 9 + (i > 5 ? 4 : 0), y = i > 5 ? 50 : 38; s.p(x, y, 6, 8, "#c83a3a"), s.disc(x + 3, y - 3, 2.4, 2.8, i % 3 ? "#e0b088" : "#a8704a"), s.p(x + 1, y - 6, 4, 2, "#3a2418"); }
    for (const [x, y] of [[176, 26], [204, 32], [186, 54]] as const) s.p(x, y, 20, 14, "#fffaf0"), s.p(x + 3, y + 3, 12, 1, "#8a88a0"), s.p(x + 3, y + 6, 9, 1, "#8a88a0"), s.dot(x + 10, y, "#e83a4a");
    s.disc(268, 40, 15, 15, "#5a3420"), s.disc(268, 40, 13, 13, "#f4eedc"), s.line(268, 40, 268, 31, "#1a1420"), s.line(268, 40, 275, 43, "#1a1420"); s.p(318, 26, 14, 52, "#7a4a2c"); for (let i = 0; i < 4; i += 1) s.line(320 + i * 3, 28, 321 + i * 3, 76, "#d8a868");
    s.depth = 138; for (const x of [64, 214]) { s.p(x + 10, 128, 4, 18, "#4a2a1a"), s.p(x + 74, 128, 4, 18, "#4a2a1a"), s.box(x, 118, 90, 10, "#5a3420", 0.3), s.p(x + 3, 118, 84, 7, "#2a7a4a"), s.p(x + 3, 118, 84, 1, "#4aa86a"); for (let i = 0; i < 6; i += 1) s.p(x + 14 + i * 11, 119 + (i % 2) * 2, 6, 3, i % 3 ? "#fffaf0" : "#c83a4a"); s.cyl(x + 70, 110, 5, 9, "#d8a040"), s.p(x + 70, 108, 5, 2, "#fff8e0"); } s.depth = 0; } },
  biblioteca: { wins: [{ x: 206, y: 16, w: 68, h: 80 }], indoor: true, warm: "#fff0c0", lamps: [[90, 96, 80], [390, 96, 80]], paint: (s, sky, seed) => {
    s.plaster(0, 0, OUT_W, OF, "#6a5a5a", 0.05, 6), boards(s, "#6a3e28"), pane(s, PLACE.biblioteca.wins[0]!, sky, seed, "#8a6440");
    for (const x of [8, 104, 290, 386]) { s.box(x, 6, 88, 136, "#5a3422", 0.35), s.p(x, 3, 88, 4, "#8a5a3a"); for (let i = 0; i < 5; i += 1) { const y = 12 + i * 26; s.p(x + 4, y, 80, 22, "#1c1014"), books(s, x + 5, y + 1, 78, 21, x * 7 + i + 1), s.box(x + 3, y + 22, 82, 3, "#7a4c30", 0.3); } }
    s.depth = 132; s.line(300, 140, 322, 14, "#a87444", 2), s.line(312, 140, 334, 14, "#a87444", 2); for (let i = 0; i < 9; i += 1) s.p(303 + i * 2.4, 128 - i * 13, 11, 2, "#c89058");
    s.depth = 138; for (const x of [40, 336]) { s.p(x + 6, 124, 4, 20, "#4a2a1a"), s.p(x + 98, 124, 4, 20, "#4a2a1a"), s.box(x, 116, 108, 8, "#8a5434", 0.4), s.p(x + 50, 98, 2, 18, "#d8a840"), s.box(x + 38, 90, 26, 8, "#2a8a5a", 0.45), s.p(x + 40, 98, 22, 1, "#fff8c8"), s.p(x + 12, 112, 24, 4, "#fffaf0"), s.p(x + 24, 111, 1, 5, "#a8a090"), s.p(x + 74, 108, 18, 8, "#8a3030"), s.p(x + 76, 105, 15, 3, "#2a5a7a"); } s.disc(240, 122, 14, 14, "#2a6a9a"), s.disc(236, 118, 6, 5, "#4a9a5a"), s.disc(246, 126, 5, 4, "#4a9a5a"), s.p(238, 136, 5, 6, "#8a5a34"), s.p(230, 141, 20, 3, "#6a4028"); s.depth = 0; } },
  condominio: { wins: [{ x: 300, y: 18, w: 46, h: 60 }], indoor: true, warm: "#ffe8b0", lamps: [[150, 30, 110], [400, 30, 90]], paint: (s, sky, seed) => {
    s.plaster(0, 0, OUT_W, 88, "#d0c8a8", 0.03, 11), s.plaster(0, 88, OUT_W, OF - 88, "#8a9a7a", 0.03, 12), s.p(0, 86, OUT_W, 3, "#5a6a50"), checks(s, "#d8d0c0", "#5a5058", 26); pane(s, PLACE.condominio.wins[0]!, sky, seed, "#e8e4d4");
    s.box(18, 24, 66, 44, "#8a909c", 0.35); for (let i = 0; i < 15; i += 1) { const x = 21 + (i % 5) * 12.4, y = 27 + Math.floor(i / 5) * 13; s.box(x, y, 11, 11, "#a8b0bc", 0.35), s.p(x + 2, y + 2, 7, 2, "#2a2a38"), s.p(x + 3, y + 6, 5, 2, "#f4eedc"), i % 4 === 1 && s.p(x + 2, y, 6, 3, "#fffaf0"); }
    s.box(100, 20, 54, 122, "#5a4030", 0.35), s.box(105, 26, 44, 114, "#7a5438", 0.3), s.p(112, 34, 30, 34, "#2a3a44"), s.veil(112, 34, 30, 34, "#ffe8a0", 0.35); for (let i = 0; i < 6; i += 1) s.p(112 + i * 5, 34, 1, 34, "#c8a050"), s.p(112, 34 + i * 7, 30, 1, "#c8a050"); s.ball(144, 88, 2.4, "#e8c060"), s.p(118, 12, 20, 6, "#3a6a9a"), s.p(121, 14, 14, 2, "#ffffff");
    s.box(172, 34, 44, 106, "#6a707c", 0.35), s.p(177, 40, 16, 98, "#9aa2ae"), s.p(195, 40, 16, 98, "#8a929e"), s.p(193, 40, 2, 98, "#2a2a34"), s.p(182, 26, 24, 7, "#1a1a24"), s.p(186, 28, 4, 3, "#ff9a2a"), s.p(196, 28, 6, 3, "#ff9a2a"), s.disc(222, 88, 3, 3, "#c8ccd8"), s.disc(222, 88, 1.6, 1.6, "#ff5a4a"), s.p(178, 60, 26, 14, "#fffaf0"), s.p(181, 63, 18, 1, "#c83a3a"), s.p(181, 66, 20, 1, "#8a88a0"), s.p(181, 69, 14, 1, "#8a88a0");
    s.depth = 140; for (let i = 0; i < 9; i += 1) { const x = 372 + i * 12, y = 134 - i * 11; s.box(x, y, 120, 11, "#b8b0a0", 0.3), s.p(x, y, 120, 2, "#e0d8c8"); if (x < 478) s.p(x + 3, y - 34, 2, 34, "#2a2a34"); } s.line(374, 99, 480, 2, "#8a4a2a", 3), s.line(374, 98, 480, 1, "#d08a50", 1);
    s.cyl(246, 118, 20, 22, "#c06a40", 0.4), s.box(243, 114, 26, 5, "#d07a4c", 0.3); sculpt(s, Array.from({ length: 11 }, (_, i) => { const a = (i - 5) * 0.27, l = 24 - Math.abs(i - 5) * 1.6; return { x: 256 + Math.sin(a) * l, y: 113 - Math.cos(a) * l, rx: 3.6, ry: 13 - Math.abs(i - 5) * 0.6, a, z: 6 - Math.abs(i - 5), c: i % 2 ? "#3a8a4a" : "#4cae5e" }; }), { line: 0.4 });
    s.disc(292, 128, 11, 11, "#1a1a24"), s.disc(292, 128, 9, 9, "#8a929e"), s.disc(326, 128, 11, 11, "#1a1a24"), s.disc(326, 128, 9, 9, "#8a929e"), s.line(292, 128, 306, 112, "#c83a4a", 2), s.line(306, 112, 322, 112, "#c83a4a", 2), s.line(306, 112, 310, 128, "#c83a4a", 2), s.line(322, 112, 326, 128, "#c83a4a", 2), s.p(302, 108, 9, 2, "#2a1a14"), s.p(320, 104, 8, 2, "#2a2a34"); s.depth = 0; } },
  stazione: { wins: [], indoor: false, warm: "#ffe8b8", lamps: [[90, 40, 100], [250, 40, 100], [410, 40, 100]], paint: (s, sky, seed) => {
    town(s, 0, 0, OUT_W, 108, sky, seed); s.p(0, 0, OUT_W, 14, "#3a4450"), s.p(0, 13, OUT_W, 2, "#7a8a9a"); for (let x = 0; x < OUT_W; x += 24) s.line(x, 14, x + 12, 26, "#4a5866"), s.line(x + 24, 14, x + 12, 26, "#4a5866"); s.p(0, 26, OUT_W, 3, "#4a5866");
    s.box(120, 50, 250, 66, "#2a5a8a", 0.35), s.p(120, 88, 250, 5, "#f0ece0"), s.p(120, 48, 250, 4, "#8a9aa8"); for (let i = 0; i < 6; i += 1) { const x = 132 + i * 39; s.box(x, 58, 28, 24, "#1a2834", -0.3), s.p(x + 2, 60, 24, 20, sky.night > 0.4 ? "#ffdc90" : "#a8c8d8"), s.p(x + 13, 60, 1, 20, "#1a2834"); } s.p(120, 114, 250, 6, "#1a1a24");
    s.p(0, 118, OUT_W, 22, "#5a5660"), s.p(0, 118, OUT_W, 2, "#8a8690"), s.p(0, OF - 4, OUT_W, 4, "#ffd23d"), s.p(0, OF, OUT_W, OUT_H - OF, "#6a6670"); for (let y = OF; y < OUT_H; y += 8) s.p(0, y, OUT_W, 1, "#56525c"); for (let x = 0; x < OUT_W; x += 26) s.p(x, OF, 1, OUT_H - OF, "#56525c");
    s.depth = 142; for (const x of [44, 238, 434]) s.cyl(x, 14, 9, 128, "#4a5a68", 0.4), s.box(x - 4, 132, 17, 10, "#3a4854", 0.3), s.box(x - 5, 24, 19, 5, "#5a6a78", 0.3);
    s.box(62, 34, 96, 26, "#14141e", 0.3); for (let j = 0; j < 3; j += 1) for (let i = 0; i < 14; i += 1) (i * 7 + j * 3) % 5 && s.p(67 + i * 6, 38 + j * 7, 4, 3, j === 1 ? "#ff8a2a" : "#ffd23d"); s.disc(410, 46, 14, 14, "#2a3440"), s.disc(410, 46, 12, 12, "#fffaf0"), s.line(410, 46, 410, 38, "#14141e", 2), s.line(410, 46, 416, 49, "#14141e", 2), s.dot(410, 46, "#e83a4a");
    s.box(292, 126, 78, 5, "#8a5a34", 0.35), s.box(292, 112, 78, 5, "#8a5a34", 0.35), s.p(298, 112, 3, 34, "#2a2a34"), s.p(362, 112, 3, 34, "#2a2a34"); s.box(92, 122, 26, 22, "#a8683c", 0.35), s.p(100, 118, 10, 2, "#5a3018"), s.p(96, 122, 2, 22, "#6a3c1c"), s.p(112, 122, 2, 22, "#6a3c1c"), s.box(120, 130, 18, 14, "#3a6a5a", 0.35); s.depth = 0; } },
  sala: { wins: [], indoor: true, warm: "#ffdca0", lamps: [[240, 34, 170], [80, 60, 80], [400, 60, 80]], paint: (s, sky, seed) => {
    s.plaster(0, 0, OUT_W, OF, "#8a3a4a", 0.05, 9); for (let x = 0; x < OUT_W; x += 60) s.box(x + 5, 44, 50, 88, "#983f52", 0.25), s.box(x + 9, 48, 42, 80, "#822f42", -0.2); s.p(0, 0, OUT_W, 10, "#f0e0c0"), s.p(0, 10, OUT_W, 3, "#d8a840"), boards(s, "#b87a48", 24); void sky;
    for (let k = 0; k < 6; k += 1) for (let i = 0; i <= 80; i += 1) { const x = k * 80 + i, y = 16 + Math.sin((i / 80) * Math.PI) * 13; s.p(x, y, 1, 4, i % 8 < 4 ? "#ffd8e0" : "#ff8aa8"), i % 20 === 10 && s.disc(x, y + 6, 3, 3, ["#ffd23d", "#8ae0ff", "#fff0f0", "#b8f0a0"][(k + i) % 4]!); }
    s.p(239, 13, 2, 16, "#d8a840"); for (let i = 0; i < 9; i += 1) { const a = (i / 8 - 0.5) * 64; s.line(240, 32, 240 + a, 40 - Math.abs(a) * 0.12, "#d8a840"), s.p(239 + a, 32 - Math.abs(a) * 0.12, 3, 7, "#fffaf0"), s.p(240 + a, 29 - Math.abs(a) * 0.12, 1, 3, "#ffe060"), s.dot(240 + a, 44 - Math.abs(a) * 0.12, "#c8f0ff"); }
    s.depth = 138; s.box(20, 112, 124, 6, "#fffdf6", 0.12); for (let x = 20; x < 144; x += 1) { const h = 26 + Math.sin(x / 5) * 2; s.p(x, 118, 1, h, tone("#f4eee4", Math.sin(x / 3.2) * 0.1 - 0.08)); }
    s.p(68, 98, 28, 14, "#fff4f6"), s.p(68, 98, 28, 2, "#ff9ab8"), s.p(73, 88, 18, 10, "#fff4f6"), s.p(73, 88, 18, 2, "#ff9ab8"), s.p(77, 80, 10, 8, "#fff4f6"), s.p(77, 80, 10, 2, "#ff9ab8"), s.p(81, 74, 2, 6, "#e83a5a"); for (const x of [28, 40, 52, 104, 116, 128]) s.p(x, 104, 3, 5, "#e8f4ff"), s.p(x, 104, 3, 2, "#ffd860"), s.p(x + 1, 109, 1, 3, "#c8d8e8");
    s.box(356, 128, 112, 12, "#5a2a34", 0.35); sculpt(s, [{ x: 404, y: 108, rx: 38, ry: 13, c: "#1c1c28" }], { line: 0.4 }); s.p(368, 104, 72, 10, "#1c1c28"), s.p(370, 108, 50, 3, "#fffaf0"); for (let x = 372; x < 420; x += 4) s.p(x, 108, 2, 2, "#14141e"); s.line(380, 98, 430, 76, "#2a2a3a", 3), s.line(424, 100, 424, 82, "#d8a840"), s.p(374, 114, 3, 16, "#14141e"), s.p(434, 114, 3, 16, "#14141e"); s.depth = 0; void seed; } },
  museo: { wins: [], indoor: true, warm: "#fff4dc", lamps: [[86, 24, 80], [204, 24, 80], [322, 24, 80], [430, 30, 70]], paint: (s, sky, seed) => {
    s.plaster(0, 0, OUT_W, OF, "#a8b0b0", 0.02, 14), s.p(0, OF - 10, OUT_W, 10, "#e8e8e4"), s.p(0, OF - 10, OUT_W, 1, "#ffffff"), s.p(0, 0, OUT_W, 8, "#dce0de"), s.p(0, 8, OUT_W, 1, "#7a8488"), boards(s, "#c8a070", 26); void sky;
    [[34, 26, 104, 68], [158, 20, 92, 78], [270, 26, 104, 66]].forEach(([x, y, w, h], i) => { frameArt(s, x!, y!, w!, h!, (seed >> 2) + i * 7 + 1); s.p(x! + w! / 2 - 7, y! + h! + 6, 14, 6, "#fffdf4"), s.p(x! + w! / 2 - 5, y! + h! + 8, 10, 1, "#5a5868"); s.box(x! + w! / 2 - 14, y! - 10, 28, 4, "#c8a040", 0.4); });
    s.depth = 142; s.box(400, 104, 50, 38, "#e0e0dc", 0.3), s.box(396, 100, 58, 5, "#f0f0ec", 0.3); sculpt(s, [{ x: 425, y: 90, rx: 15, ry: 12, c: "#e8e4da" }, { x: 425, y: 78, rx: 5, ry: 9, z: 2, c: "#e0dcd0" }, { x: 425, y: 62, rx: 9, ry: 11, z: 4, c: "#efeae0" }, { x: 425, y: 53, rx: 10, ry: 6, z: 5, c: "#d8d4c8" }, { x: 433, y: 63, rx: 2.4, ry: 2.4, z: 9, c: "#f4f0e6" }], { line: 0.35 }); s.p(414, 114, 22, 8, "#d8a840"), s.p(417, 117, 16, 1, "#6a4a14");
    for (const x of [30, 142, 260, 376]) s.cyl(x, 120, 4, 24, "#d8a840", 0.4), s.ball(x + 2, 118, 3, "#f0c860"), s.p(x - 3, 143, 10, 2, "#a87820"); for (const [a, b] of [[33, 142], [145, 260], [263, 376]] as const) s.sag(a, 122, b, 122, 9, "#b82a3a"), s.sag(a, 123, b, 123, 9, "#7a1a28"); s.depth = 0; } },
};
function place(v: OutView): Pix {
  const s = new Pix(OUT_W, OUT_H), sky = skyAt(v.hour, v.sky), d = PLACE[v.place], n = sky.night;
  d.paint(s, sky, v.seed % 997);
  if (d.indoor) s.ambient(mix("#d8d0cc", "#9a8cb0", n), 0.88, mix("#c0b4b0", "#8a7ca0", n), 0.82); else s.ambient(mix("#f0ece8", "#6a74b0", n), 0.98 - n * 0.2, mix("#d8d0d0", "#5a6098", n), 0.92 - n * 0.16);
  for (const [x, y, r] of d.lamps) s.lamp(x, y, r, d.warm, (d.indoor ? 0.34 : 0.1) + n * 0.34, 0.9);
  for (const w of d.wins) s.lamp(w.x + w.w / 2, w.y + w.h / 2, 90, sky.light, 0.34 * sky.lightK * (1 - n * 0.7));
  s.develop();
  return s;
}
/** Dove sta chi c'è: chi parla con te vicino, gli altri dietro. */
const SEATS = [[322, 168, -1], [384, 158, -1], [116, 160, 1], [430, 172, -1], [60, 172, 1]] as const;
export function drawOut(g: G, v: OutView, t: number, fx: OutFx = null) {
  const s = keep(JSON.stringify(["o", v.place, v.seed % 997, Math.floor(v.hour * 2), v.sky]), () => place(v));
  s.begin();
  const d = PLACE[v.place];
  weather(s, d.indoor ? d.wins : [{ x: 0, y: 14, w: OUT_W, h: 122 }], v.sky, t);
  const age = fx ? t - fx.at : 1e9, hot = age < 1500;
  const order = v.cast.map((f, i) => ({ f, seat: SEATS[i === v.talk ? 0 : i < v.talk ? i + 1 : i]! , talk: i === v.talk }));
  for (const { f, seat: [x, y, dir], talk } of [...order].sort((p, q) => p.seat[1] - q.seat[1])) {
    const X = talk ? 292 : x, Y = talk ? 172 : y, i = hash(f.id);
    under(s, X, Y, 13);
    closeUp(s, X, Y + (talk && hot && fx!.k === "no" && Math.floor(age / 90) % 2 && age < 500 ? -1 : 0), { face: f }, { pose: talk ? (Math.floor(t / 1900) % 3 ? "talk" : "stand") : (["stand", "cup", "read", "phone"] as const)[i % 4]!, frame: Math.floor(t / 190 + i), dir: talk ? -1 : dir });
  }
  under(s, 196, 172, 13);
  closeUp(s, 196, 172, { face: faceOf(v.me.volto, v.me.trick) }, { pose: Math.floor(t / 2300) % 4 === 1 ? "talk" : "stand", frame: Math.floor(t / 210), dir: 1, kit: kitOf(v.me, v.job) });
  // che effetto ha fatto
  if (hot) {
    const k = 1 - age / 1500, y = 70 - age / 60;
    if (fx!.k === "ok") for (let i = 0; i < 9; i += 1) { const a = i * 0.7 + age / 500; s.g(292 + Math.cos(a) * (14 + age / 60), y + 6 + Math.sin(a) * 9, 2, 2, i % 2 ? "#4affa0" : "#e8ffd0"); }
    if (fx!.k === "no") { s.g(289, y, 5, 13, "#ff4a4a"), s.g(289, y + 16, 5, 4, "#ff4a4a"), s.g(290, y + 1, 1, 11, "#ffc0b0"); for (let x = 0; x < OUT_W; x += 1) for (const j of [0, 1, OUT_H - 1, OUT_H - 2]) s.beam(x, j, "#ff3a3a", k * 0.8); }
    if (fx!.k === "info") for (let i = 0; i < 3; i += 1) s.g(284 + i * 6, y + 8, 3, 3, "#ffe08a");
  } else { // chi parla aspetta una risposta
    const n = Math.floor(t / 420) % 4; s.p(279, 62, 27, 14, "#fffdf4"), s.p(281, 60, 23, 18, "#fffdf4"), s.p(289, 78, 5, 3, "#fffdf4"), s.p(291, 81, 2, 2, "#fffdf4"); for (let i = 0; i < 3; i += 1) s.p(284 + i * 7, i < n ? 67 : 68, 3, 3, i < n ? "#3a2a4a" : "#c8c0d0");
  }
  // gli occhi di chi sospetta, sul fondo
  if (v.doubt >= 50) for (let i = 0; i < Math.floor(v.doubt / 25); i += 1) { const x = 150 + grain(i, 7) * 260, y = 98 + grain(i, 8) * 18; if (Math.floor(t / 300 + i * 3) % 9) s.g(x, y, 2, 1, "#ffe060"), s.g(x + 4, y, 2, 1, "#ffe060"); }
  s.flush(g);
}

// ------------------------------------------------------------------ le icone
export const AIC = 24;
const EMPTY = 0xff000001;
type D = (s: Pix) => void;
const head = (s: Pix, c: C, hi: C, lo: C, extra?: D) => { s.disc(12, 13, 6, 7, "#e8b890"), s.disc(13, 15, 4, 4, "#f4cca4"), s.disc(12, 7, 7, 4, c), s.p(5, 7, 2, 7, c), s.p(18, 7, 1, 6, lo), s.p(8, 4, 6, 1, hi), s.p(9, 12, 2, 2, "#2a1a24"), s.p(14, 12, 2, 2, "#2a1a24"), s.p(10, 18, 4, 1, "#b04a4a"), extra?.(s); };
const coatIcon = (c: C, extra?: D): D => (s) => { s.p(8, 3, 8, 3, tone(c, -0.35)), s.p(4, 5, 16, 5, c), s.p(3, 7, 3, 11, tone(c, -0.12)), s.p(18, 7, 3, 11, tone(c, -0.3)), s.p(6, 8, 12, 13, c), s.p(6, 8, 1, 13, tone(c, 0.24)), s.p(17, 8, 1, 13, tone(c, -0.36)), s.p(6, 20, 12, 1, tone(c, -0.4)), extra?.(s); };
const JOBI: Record<JobId, D> = {
  fiori: (s) => { for (const [x, y, c] of [[8, 7, "#ff5a8a"], [15, 6, "#ffd23d"], [12, 10, "#c08aff"], [18, 11, "#ff8a5a"], [6, 12, "#ffffff"]] as const) { s.line(x, y, 12, 19, "#3a8a4a"); s.disc(x, y, 3, 3, c), s.dot(x, y, "#7a3a14"); } s.p(9, 17, 7, 6, "#e8c8a0"), s.p(9, 19, 7, 1, "#c83a5a"); },
  ascensori: (s) => { s.box(4, 2, 16, 20, "#7a828e", 0.35), s.p(6, 6, 6, 15, "#b8c0cc"), s.p(12, 6, 6, 15, "#98a0ac"), s.p(12, 6, 1, 15, "#2a2a34"), s.p(7, 3, 4, 2, "#ff8a2a"), s.p(15, 3, 1, 2, "#4affa0"), s.p(16, 3, 1, 1, "#4affa0"), s.line(15, 14, 21, 22, "#e8b030", 2), s.disc(15, 13, 2.4, 2.4, "#ffd860"), s.dot(14, 12, "#7a828e"); },
  stampa: (s) => { s.p(4, 3, 13, 18, "#fff4d8"), s.p(4, 3, 13, 3, "#c83a4a"); for (let i = 0; i < 5; i += 1) s.p(6, 8 + i * 2, 9 - (i % 2) * 2, 1, "#8a88a0"); s.line(12, 19, 20, 7, "#ffb030", 2), s.p(20, 5, 2, 2, "#ff8aa0"), s.dot(11, 20, "#2a1a14"); },
  conti: (s) => { s.box(4, 2, 16, 20, "#3a5a8a", 0.35), s.p(6, 4, 12, 5, "#b8e8b0"), s.p(13, 6, 4, 2, "#2a4a2a"); for (let i = 0; i < 9; i += 1) s.p(6 + (i % 3) * 4, 11 + Math.floor(i / 3) * 3, 3, 2, i === 8 ? "#ff7a4a" : "#e8ecf4"); },
  piano: (s) => { s.p(2, 6, 20, 14, "#1c1c28"), s.p(2, 6, 20, 1, "#5a5a70"), s.p(3, 11, 18, 8, "#fffaf0"); for (let i = 1; i < 6; i += 1) s.p(3 + i * 3, 11, 1, 8, "#b8b0b0"), i !== 3 && s.p(2 + i * 3, 11, 2, 5, "#14141e"); s.disc(8, 4, 2, 1.6, "#c8a0ff"), s.p(10, 0, 1, 5, "#c8a0ff"), s.p(10, 0, 4, 1, "#c8a0ff"); },
  farmacia: (s) => { s.p(8, 2, 8, 20, "#2ac86a"), s.p(2, 8, 20, 8, "#2ac86a"), s.p(8, 2, 8, 1, "#a0ffc8"), s.p(2, 8, 6, 1, "#a0ffc8"), s.p(10, 5, 4, 14, "#eafff2"), s.p(5, 10, 14, 4, "#eafff2"); },
  lingue: (s) => { s.p(2, 3, 13, 9, "#6ad8ff"), s.p(4, 12, 3, 3, "#6ad8ff"), s.p(5, 6, 7, 1, "#14405a"), s.p(5, 8, 5, 1, "#14405a"), s.p(9, 10, 13, 9, "#ffd23d"), s.p(17, 19, 3, 3, "#ffd23d"), s.p(12, 13, 7, 1, "#6a4a00"), s.p(14, 15, 5, 1, "#6a4a00"); },
  scuola: (s) => { s.disc(12, 10, 8, 8, "#3a8ad8"), s.disc(9, 8, 3.4, 3, "#5ac06a"), s.disc(15, 12, 3, 3.4, "#5ac06a"), s.disc(8, 6, 2, 1.4, "#c8f0ff"), s.ring(12, 10, 9.6, 9.6, "#d8a840"), s.p(11, 19, 3, 3, "#a87820"), s.p(6, 21, 13, 2, "#d8a840"); },
  case: (s) => { for (let i = 0; i < 9; i += 1) s.p(12 - i, 2 + i, 1 + i * 2, 1, i % 2 ? "#d85a3a" : "#e86a48"); s.p(5, 11, 15, 11, "#f4e4c0"), s.p(10, 15, 5, 7, "#7a4a2c"), s.p(6, 13, 3, 3, "#6ab0e0"), s.p(16, 13, 3, 3, "#6ab0e0"), s.dot(14, 18, "#ffd23d"); },
  gusto: (s) => { s.disc(12, 14, 9.6, 6, "#f0f0f4"), s.disc(12, 13, 7, 4, "#d8dce6"), s.disc(12, 12, 4, 2.6, "#e8b030"), s.disc(11, 11, 2, 1.4, "#ffe08a"), s.p(3, 2, 1, 12, "#c8ccd8"), s.p(1, 2, 1, 5, "#c8ccd8"), s.p(5, 2, 1, 5, "#c8ccd8"), s.p(1, 7, 5, 1, "#c8ccd8"), s.p(20, 2, 2, 8, "#e0e4ee"), s.p(20, 10, 1, 5, "#a86a3c"); },
  uccelli: (s) => { s.disc(11, 13, 7, 5.4, "#3aa88a"), s.disc(16, 8, 4, 4, "#4ac8a0"), s.p(20, 8, 3, 2, "#ffb030"), s.p(17, 7, 2, 2, "#14141e"), s.disc(10, 15, 5, 3, "#ffe8b0"), s.line(1, 10, 6, 14, "#2a7a68", 3), s.p(10, 18, 1, 4, "#d88020"), s.p(13, 18, 1, 4, "#d88020"), s.p(4, 22, 17, 1, "#7a4a2c"); },
  polizze: (s) => { for (let j = 0; j < 9; j += 1) { const w = Math.round(Math.sqrt(1 - ((8 - j) / 9) ** 2) * 11); for (let i = -w; i <= w; i += 1) s.dot(12 + i, 3 + j, Math.floor((i + 11) / 5) % 2 ? "#4a6ac8" : "#e8ecff"); } s.p(12, 11, 1, 9, "#8a5a34"), s.p(9, 20, 4, 1, "#8a5a34"), s.p(9, 18, 1, 2, "#8a5a34"), s.dot(12, 1, "#ffd23d"); },
};
const TRICKI: Record<TrickId, D> = {
  nudo: (s) => head(s, ...WIG.nudo), biondo: (s) => head(s, ...WIG.biondo, (q) => (q.p(4, 8, 3, 13, "#d8aa58"), q.p(18, 8, 3, 13, "#9a7030"), q.p(4, 9, 1, 11, "#f4d890"))), corvo: (s) => head(s, ...WIG.corvo, (q) => (q.p(5, 8, 14, 2, "#22222e"), q.p(4, 8, 2, 8, "#22222e"), q.p(18, 8, 2, 8, "#0c0c14"))),
  rame: (s) => head(s, ...WIG.rame, (q) => { for (const [x, y] of [[8, 15], [10, 16], [15, 16], [17, 15]] as const) q.dot(x, y, "#c0703c"); q.p(4, 5, 3, 6, "#b4481c"), q.p(17, 5, 3, 6, "#e88040"); }), grigio: (s) => head(s, ...WIG.grigio, (q) => (q.p(8, 15, 3, 1, "#c08a68"), q.p(14, 15, 3, 1, "#c08a68"), q.p(9, 10, 6, 1, "#c89874"))),
  occhiali: (s) => { s.ring(7, 12, 5, 5, "#6a4028"), s.ring(7, 12, 4.2, 4.2, "#8a5a38"), s.disc(7, 12, 3.4, 3.4, "#d8f0ff"), s.ring(17, 12, 5, 5, "#6a4028"), s.ring(17, 12, 4.2, 4.2, "#8a5a38"), s.disc(17, 12, 3.4, 3.4, "#d8f0ff"), s.p(11, 11, 3, 1, "#6a4028"), s.p(5, 10, 2, 1, "#ffffff"), s.p(15, 10, 2, 1, "#ffffff"); },
  baffi: (s) => { sculpt(s, [{ x: 8, y: 12, rx: 5, ry: 3.4, a: 0.2, c: "#4a2c1a" }, { x: 16, y: 12, rx: 5, ry: 3.4, a: -0.2, c: "#4a2c1a" }, { x: 3.5, y: 9.5, rx: 2.4, ry: 2, a: 0.9, c: "#5a3822" }, { x: 20.5, y: 9.5, rx: 2.4, ry: 2, a: -0.9, c: "#5a3822" }], { line: 0.3 }), s.p(7, 10, 3, 1, "#9a6a44"), s.p(14, 10, 3, 1, "#9a6a44"); },
  scuri: (s) => { s.p(2, 8, 9, 7, "#14141e"), s.p(13, 8, 9, 7, "#14141e"), s.p(3, 15, 7, 1, "#14141e"), s.p(14, 15, 7, 1, "#14141e"), s.p(11, 9, 2, 1, "#14141e"), s.p(3, 9, 4, 2, "#4a6ab0"), s.p(14, 9, 4, 2, "#4a6ab0"), s.p(3, 9, 2, 1, "#c8dcff"), s.p(14, 9, 2, 1, "#c8dcff"); },
};
const SUITI: Record<OutfitId, D> = {
  solito: coatIcon(FABRIC.solito, (s) => s.p(9, 5, 6, 2, "#e8b890")), grigio: coatIcon(FABRIC.grigio, (s) => (s.p(10, 5, 4, 7, "#f0f2fa"), s.p(11, 6, 2, 8, "#3a5a9a"))), gessato: coatIcon(FABRIC.gessato, (s) => { for (const x of [7, 9, 15]) s.p(x, 8, 1, 12, "#7a86c0"); s.p(10, 5, 4, 7, "#f0f2fa"), s.p(11, 6, 2, 8, "#c83048"); }), papillon: coatIcon(FABRIC.papillon, (s) => (s.p(9, 5, 6, 12, "#f0f2fa"), s.p(8, 6, 3, 3, "#e0405c"), s.p(13, 6, 3, 3, "#e0405c"), s.p(11, 7, 2, 1, "#8c1c34"))),
  maglione: coatIcon(FABRIC.maglione, (s) => { for (const x of [8, 12, 16]) s.p(x, 11, 1, 5, "#ffe0a0"), s.p(x - 1, 12, 3, 3, "#ffe0a0"), s.dot(x, 13, "#3a6a8a"); }), felpa: coatIcon(FABRIC.felpa, (s) => (s.p(7, 2, 10, 5, "#2a4a8a"), s.p(9, 4, 6, 3, "#1a2a54"), s.p(8, 14, 8, 5, "#5a8ae0"), s.p(10, 7, 1, 5, "#fff"), s.p(13, 7, 1, 5, "#fff"))),
  trench: coatIcon(FABRIC.trench, (s) => (s.p(6, 13, 12, 2, "#7a5a30"), s.p(11, 13, 2, 2, "#ffe0a0"), s.p(8, 4, 3, 5, "#e0bc84"), s.p(13, 4, 3, 5, "#a88450"), s.dot(9, 11, "#5a4020"), s.dot(14, 11, "#5a4020"), s.dot(9, 17, "#5a4020"), s.dot(14, 17, "#5a4020"))), camice: coatIcon(FABRIC.camice, (s) => (s.p(10, 5, 4, 5, "#6ab0d8"), s.p(12, 9, 1, 12, "#b8c0d0"), s.p(14, 11, 3, 4, "#cfd6e4"), s.p(15, 9, 1, 3, "#e83a4a"))),
  tuta: coatIcon(FABRIC.tuta, (s) => (s.p(12, 5, 1, 15, "#c8d0e0"), s.p(6, 14, 12, 2, "#e8c83a"), s.p(7, 9, 3, 3, "#ffd23d"), s.p(14, 17, 3, 2, "#1a2a44"))), grembiule: (s) => { s.p(8, 3, 1, 5, "#3a7a52"), s.p(15, 3, 1, 5, "#3a7a52"), s.p(7, 7, 10, 5, FABRIC.grembiule), s.p(4, 11, 16, 10, FABRIC.grembiule), s.p(4, 11, 1, 10, "#8ad8a4"), s.p(2, 12, 2, 1, "#3a7a52"), s.p(20, 12, 2, 1, "#3a7a52"), s.p(8, 14, 8, 4, "#6abc88"), s.p(8, 14, 8, 1, "#c8f0d0"), s.p(4, 20, 16, 1, "#2a6a44"); },
};
const PLACEI: Record<PlaceId, D> = {
  bar: (s) => { s.p(4, 9, 13, 9, "#f4f0e8"), s.p(5, 18, 11, 1, "#d8d0c4"), s.p(4, 9, 13, 2, "#5a3018"), s.ring(18, 13, 3, 3, "#f4f0e8"), s.p(2, 20, 18, 2, "#c8c0b8"), s.p(7, 3, 1, 4, "#c8d8e8"), s.p(11, 2, 1, 5, "#c8d8e8"), s.p(15, 4, 1, 3, "#c8d8e8"); }, mercato: (s) => { for (let i = 0; i < 5; i += 1) s.p(2 + i * 4, 3, 4, 7, i % 2 ? "#f4ecd8" : "#d83a4a"), s.disc(4 + i * 4, 10, 1.8, 1.8, i % 2 ? "#e0d4b8" : "#b02a3a"); s.p(3, 10, 1, 12, "#6a4a30"), s.p(20, 10, 1, 12, "#6a4a30"), s.p(3, 17, 18, 5, "#a87448"), s.disc(7, 15, 2, 2, "#ff9a2a"), s.disc(12, 15, 2, 2, "#4aa84a"), s.disc(17, 15, 2, 2, "#e83a3a"); },
  circolo: (s) => { s.p(3, 5, 10, 15, "#fffaf0"), s.p(10, 3, 11, 16, "#ffffff"), s.p(10, 3, 1, 16, "#c8c0b8"), s.disc(14, 9, 2, 2, "#e83a4a"), s.disc(17, 9, 2, 2, "#e83a4a"), s.p(13, 10, 6, 2, "#e83a4a"), s.p(14, 12, 4, 1, "#e83a4a"), s.p(15, 13, 2, 1, "#e83a4a"), s.p(5, 8, 3, 3, "#1a1a24"); }, biblioteca: (s) => { s.p(3, 15, 18, 6, "#8a3030"), s.p(3, 16, 17, 1, "#fff4d8"), s.p(5, 10, 16, 5, "#2a5a7a"), s.p(5, 11, 15, 1, "#fff4d8"), s.p(3, 5, 16, 5, "#c89a3a"), s.p(3, 6, 15, 1, "#fff4d8"), s.p(6, 17, 3, 3, "#e8c040"), s.p(16, 10, 2, 7, "#e83a5a"); },
  condominio: (s) => { s.p(5, 2, 14, 20, "#c87a54"), s.p(5, 2, 14, 1, "#f0b088"), s.p(3, 1, 18, 1, "#7a4a34"); for (let i = 0; i < 9; i += 1) i !== 7 && s.p(7 + (i % 3) * 4, 5 + Math.floor(i / 3) * 5, 2, 3, (i * 5) % 3 ? "#ffe08a" : "#3a4a6a"); s.p(10, 16, 4, 6, "#4a2a1c"), s.dot(13, 19, "#ffd23d"); }, stazione: (s) => { s.p(4, 2, 16, 16, "#2a5a8a"), s.p(4, 2, 16, 1, "#8ac0f0"), s.p(6, 5, 5, 6, "#d8f0ff"), s.p(13, 5, 5, 6, "#d8f0ff"), s.p(4, 13, 16, 2, "#f0ece0"), s.disc(7, 16, 1.6, 1.6, "#ffe060"), s.disc(17, 16, 1.6, 1.6, "#ffe060"), s.line(7, 19, 3, 23, "#8a92a0", 2), s.line(16, 19, 20, 23, "#8a92a0", 2); },
  sala: (s) => { s.p(3, 14, 18, 7, "#fff4f6"), s.p(3, 14, 18, 2, "#ff9ab8"), s.p(6, 8, 12, 6, "#fff4f6"), s.p(6, 8, 12, 2, "#ff9ab8"), s.p(9, 5, 1, 3, "#8ae0ff"), s.p(12, 4, 1, 4, "#ffd23d"), s.p(15, 5, 1, 3, "#8ae0ff"), s.dot(9, 3, "#ffb030"), s.dot(12, 2, "#ffb030"), s.dot(15, 3, "#ffb030"), s.p(2, 21, 20, 1, "#c8c0d0"); }, museo: (s) => { for (let i = 0; i < 6; i += 1) s.p(12 - i * 2, 2 + i, 1 + i * 4, 1, "#e8e4da"); s.p(2, 8, 21, 2, "#d0ccc0"); for (const x of [4, 9, 14, 19]) s.cyl(x, 10, 3, 9, "#e8e4da", 0.35); s.p(2, 19, 21, 2, "#d0ccc0"), s.p(1, 21, 23, 1, "#a8a498"), s.disc(12, 6, 1, 1, "#d8a840"); },
};
const TOPICI: Record<TopicId, D> = {
  origine: (s) => { s.disc(12, 9, 6.4, 6.4, "#ff4a5a"), s.disc(12, 9, 2.6, 2.6, "#fff0f0"); for (let i = 0; i < 8; i += 1) s.p(8 + i / 2, 14 + i, 9 - i, 1, "#e03a4a"); s.disc(10, 6, 1.6, 1.6, "#ff9aa0"); }, famiglia: (s) => { for (const [x, y, r, c] of [[7, 8, 3.4, "#3a6ac0"], [17, 8, 3.4, "#c04a7a"], [12, 14, 2.6, "#e8a030"]] as const) s.disc(x, y, r, r, "#f0c098"), s.p(x - r, y - r - 1, r * 2 + 1, 2, "#5a3420"), s.p(x - r - 1, y + r + 1, r * 2 + 3, 7, c); }, animale: (s) => { s.disc(12, 16, 5, 4, "#c8845a"); for (const [x, y] of [[5, 11], [9, 6], [15, 6], [19, 11]] as const) s.disc(x, y, 2.2, 2.8, "#c8845a"); s.disc(11, 15, 2, 1.6, "#e8b088"), s.p(8, 19, 8, 1, "#8a4a2c"); for (const [x, y] of [[4, 10], [8, 5], [14, 5], [18, 10]] as const) s.p(x, y, 2, 1, "#f0c8a0"); }, studi: (s) => { s.p(3, 9, 18, 12, "#a86a3c"), s.p(3, 9, 18, 1, "#e0a06a"), s.p(9, 5, 6, 1, "#6a3c1c"), s.p(8, 5, 1, 4, "#6a3c1c"), s.p(15, 5, 1, 4, "#6a3c1c"), s.p(3, 14, 18, 1, "#6a3c1c"), s.p(11, 13, 3, 3, "#ffd23d"); },
  sport: (s) => { s.disc(12, 12, 9, 9, "#f4f4f8"), s.disc(9, 9, 4, 4, "#ffffff"), s.p(10, 10, 5, 5, "#2a2a38"), s.p(11, 9, 3, 7, "#2a2a38"), s.p(4, 8, 3, 3, "#2a2a38"), s.p(17, 7, 3, 4, "#2a2a38"), s.p(7, 18, 3, 2, "#2a2a38"), s.p(15, 17, 3, 3, "#2a2a38"); }, musica: (s) => { s.p(8, 4, 2, 14, "#8a6aff"), s.p(18, 2, 2, 14, "#8a6aff"), s.p(8, 3, 12, 4, "#a88aff"), s.disc(6, 18, 3.4, 2.8, "#c8b0ff"), s.disc(16, 16, 3.4, 2.8, "#c8b0ff"); }, piatto: (s) => { s.disc(12, 12, 9, 7, "#d8883a"), s.disc(12, 13, 5.4, 3.6, "#7a4018"), s.disc(11, 9, 6, 3, "#f0b060"), s.p(5, 14, 2, 3, "#a85a20"), s.p(18, 14, 2, 3, "#a85a20"), s.p(8, 7, 5, 1, "#ffe0a0"); }, paura: (s) => { s.disc(12, 10, 7, 8, "#e8ecff"), s.p(5, 10, 15, 9, "#e8ecff"); for (let i = 0; i < 4; i += 1) s.disc(7 + i * 3.6, 19, 1.8, 2.4, "#e8ecff"); s.p(8, 8, 3, 4, "#2a2a4a"), s.p(14, 8, 3, 4, "#2a2a4a"), s.disc(12, 15, 2, 2, "#2a2a4a"), s.p(19, 8, 1, 10, "#b0b8e0"); },
  ferie: (s) => { s.disc(17, 6, 3.6, 3.6, "#ffd23d"), s.p(1, 18, 22, 4, "#3a9ad8"), s.p(1, 18, 22, 1, "#a8e4ff"), s.disc(9, 18, 7, 3, "#f0d8a0"), s.line(9, 17, 11, 7, "#8a5a34", 2), s.line(11, 7, 4, 9, "#3aa85a", 2), s.line(11, 7, 17, 10, "#3aa85a", 2), s.line(11, 7, 8, 3, "#4ac86a", 2), s.line(11, 7, 15, 4, "#4ac86a", 2); }, mezzo: (s) => { s.ring(6, 16, 5, 5, "#e8ecf4"), s.ring(18, 16, 5, 5, "#e8ecf4"), s.line(6, 16, 10, 9, "#ff5a4a"), s.line(10, 9, 16, 9, "#ff5a4a"), s.line(16, 9, 18, 16, "#ff5a4a"), s.line(10, 9, 12, 16, "#ff5a4a"), s.line(12, 16, 16, 9, "#ff5a4a"), s.p(8, 7, 4, 1, "#c89058"), s.p(15, 6, 4, 1, "#c8ccd8"), s.p(16, 6, 1, 3, "#c8ccd8"); }, hobby: (s) => { s.p(3, 11, 15, 9, "#a8d8d0"), s.p(3, 11, 15, 1, "#e0fff8"), s.p(18, 14, 4, 3, "#a8d8d0"), s.p(22, 14, 1, 3, "#a86a3c"), s.p(5, 17, 10, 1, "#7a4a2c"), s.p(9, 12, 1, 5, "#5a3420"), s.p(6, 13, 3, 3, "#fffaf0"), s.p(10, 12, 3, 4, "#fffaf0"), s.p(2, 20, 17, 2, "#8a5a34"); }, sogno: (s) => { s.disc(11, 11, 8, 8, "#ffe08a"), s.disc(15, 8, 7, 7, EMPTY as unknown as C); s.disc(6, 13, 1.6, 1.4, "#d8a840"), s.disc(9, 17, 1.2, 1, "#d8a840"), s.p(4, 7, 1, 4, "#fff4c8"); for (const [x, y] of [[17, 6], [20, 12], [14, 12]] as const) s.p(x, y - 1, 1, 3, "#8ae0ff"), s.p(x - 1, y, 3, 1, "#8ae0ff"), s.dot(x, y, "#ffffff"); },
};
const DOCI: D[] = [
  (s) => { s.p(3, 7, 18, 11, "#fffaf0"), s.p(3, 7, 18, 1, "#ffffff"), s.p(6, 10, 9, 1, "#3a3a4a"), s.p(6, 13, 6, 1, "#8a88a0"), s.p(3, 17, 18, 1, "#c8c0b0"); }, (s) => { s.p(2, 5, 20, 14, "#4a9a6a"), s.p(2, 5, 20, 3, "#2a6a4a"), s.p(4, 10, 6, 7, "#e8f0e0"), s.disc(7, 13, 1.8, 2, "#e8b890"), s.p(4, 16, 6, 1, "#3a5a8a"), s.p(12, 11, 8, 1, "#e8fff0"), s.p(12, 14, 6, 1, "#e8fff0"); },
  (s) => { s.p(5, 1, 13, 18, "#e8ecf4"), s.p(3, 4, 13, 18, "#fffaf0"), s.p(3, 4, 13, 3, "#ffb030"), s.p(5, 10, 9, 1, "#8a88a0"), s.p(5, 12, 7, 1, "#8a88a0"), s.p(9, 17, 5, 2, "#e83a4a"), s.p(17, 12, 6, 9, "#3a8ad8"), s.p(18, 14, 4, 2, "#ffffff"); }, (s) => { s.p(3, 3, 17, 19, "#7a2a3a"), s.p(3, 3, 17, 1, "#c86a7a"), s.p(3, 3, 2, 19, "#4a1420"), s.disc(12, 10, 4, 4, "#ffd23d"), s.disc(12, 10, 2.4, 2.4, "#7a2a3a"), s.p(8, 17, 9, 1, "#ffd23d"), s.p(5, 21, 15, 1, "#fff4d8"), s.p(20, 6, 2, 12, "#fffaf0"); },
];
const DRAW: Record<string, Record<string, D>> = { j: JOBI, t: TRICKI, s: SUITI, p: PLACEI, f: TOPICI, d: Object.fromEntries(DOCI.map((x, i) => [String(i), x])) };
const icons = new Map<string, Pix>();
export function drawAliasIcon(g: G, id: string) {
  let s = icons.get(id);
  if (!s) {
    s = new Pix(AIC, AIC); s.a.fill(EMPTY);
    const [k, n] = id.split(":") as [string, string];
    DRAW[k]?.[n]?.(s);
    icons.set(id, s);
  }
  const img = g.createImageData(AIC, AIC), a = s.a;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < AIC && y < AIC && a[y * AIC + x] !== EMPTY;
  for (let y = 0; y < AIC; y += 1) for (let x = 0; x < AIC; x += 1) {
    const i = y * AIC + x;
    let c = a[i]!;
    if (c === EMPTY) { if (!(solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) continue; c = 0x0c0a14; }
    img.data[i * 4] = (c >> 16) & 255, img.data[i * 4 + 1] = (c >> 8) & 255, img.data[i * 4 + 2] = c & 255, img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}
export const ALIAS_ICONS = [...JOB_IDS.map((x) => `j:${x}`), ...TRICK_IDS.map((x) => `t:${x}`), ...OUTFIT_IDS.map((x) => `s:${x}`), ...PLACE_IDS.map((x) => `p:${x}`), ...TOPIC_IDS.map((x) => `f:${x}`), ...DOCS.map((_, i) => `d:${i}`)];
