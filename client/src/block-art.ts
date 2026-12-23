// Il palazzo visto in sezione, come una casa di bambole: cinque piani, le scale con l'ascensore, la cantina, la caldaia, il tetto.
// La parte ferma si dipinge una volta e si rifà solo quando cambia qualcosa (chi è in casa, i mobili, il tempo, i lavori della
// settimana); persone, schermi, ascensore, pioggia e luci che tremano si disegnano sopra a ogni immagine.
import { easeOf, FLATS, type BlockFlat, type BlockView, type WorkId } from "../../shared/block.ts";
import { kitOf, LINE, type FlatKit, type Live, type Room } from "./block-kit.ts";
import { cat, lum, person, under, type Pose } from "./folk-art.ts";
import { bayer, grain, hash, hex, mix, Pix, rnd, skyAt, smooth, tone, type C, type Sky } from "./pix.ts";
import { WALLS, type Hit } from "./street-art.ts";
import { townOf, type Style } from "./towns-art.ts";
import { lookOf } from "./faces.ts";

export const BLOCK_H = 296;
const ROOF = 46; // la riga su cui si cammina, sul tetto
const TALL = 36; // l'altezza di una stanza
const STEP = 40; // da un pavimento all'altro
const GROUND = 286;
const STAIR = 24;
const floorY = (f: number) => ROOF + 4 + (4 - f) * STEP + TALL;

type Man = { x: number; y: number; pose: Pose; dir: number; depth?: number; seed: number; who: { face: { id: string; sex: "f" | "m" } } | null; kit?: Parameters<typeof person>[4] extends infer O ? (O extends { kit?: infer K } ? K : never) : never; ms?: number };
type Made = { key: string; s: Pix; live: Live[]; over: Live[]; men: Man[]; hits: Hit[] };
let made: Made | null = null;

// ------------------------------------------------------------------ le pareti di casa
const PAPER: [string, C, C][] = [
  ["righe", "#5a7a6a", "#6a8c7a"], ["righe", "#7a4a50", "#8c5a5e"], ["liscio", "#c8a878", "#b89868"], ["fiori", "#3e5878", "#7a9cc0"], ["liscio", "#8a9a88", "#7a8a78"], ["mattoni", "#a05a44", "#7a4030"], ["righe", "#b89a5c", "#c8ac70"],
  ["zoccolo", "#d8ccb0", "#7a5a40"], ["fiori", "#8a6478", "#c89ab0"], ["zoccolo", "#7aa0a8", "#e0dcd0"], ["liscio", "#c07a58", "#b06a4a"], ["legno", "#8a6040", "#6a4830"], ["zoccolo", "#5a5478", "#3e3a58"], ["liscio", "#d0c8b8", "#c0b8a8"], ["fiori", "#c8b890", "#a88860"],
];
const MINE: Record<string, [string, C, C]> = { crepe: ["crepe", "#b0a894", "#8a8270"], verde: ["fiori", "#3f7a5c", "#74ac84"], notte: ["stelle", "#28346a", "#e8e0a0"], rosa: ["fiori", "#c08088", "#e0b0b0"], mattoni: ["mattoni", "#b0543c", "#7a3a2c"], legno: ["legno", "#a87444", "#7a5030"] };
function paper(s: Pix, r: Room, [kind, c, d]: [string, C, C]) {
  const { x0, x1, y0, y1, seed } = r;
  const w = x1 - x0;
  const h = y1 - y0;
  if (kind === "mattoni") s.bricks(x0, y0, w, h, c, { bw: 5, bh: 2, seed, vary: 0.14 });
  else if (kind === "legno") s.wood(x0, y0, w, h, c, { step: 6, vert: true, seed });
  else s.plaster(x0, y0, w, h, c, kind === "crepe" ? 0.07 : 0.035, seed);
  if (kind === "righe") for (let x = x0 + 2; x < x1; x += 6) s.p(x, y0, 2, h, d), s.p(x + 3, y0, 1, h, tone(c, 0.08));
  if (kind === "fiori") for (let j = 0; j * 6 < h; j += 1) for (let i = 0; i * 8 < w; i += 1) { const x = x0 + 3 + i * 8 + (j % 2) * 4; const y = y0 + 3 + j * 6; if (x < x1 - 2) s.dot(x, y, d), s.dot(x - 1, y + 1, mix(c, d, 0.6)), s.dot(x + 1, y + 1, mix(c, d, 0.6)), s.dot(x, y + 2, mix(c, d, 0.35)); }
  if (kind === "stelle") for (let k = 0; k < w * 0.4; k += 1) s.dot(x0 + 1 + grain(k, 1, seed) * (w - 2), y0 + 1 + grain(k, 2, seed) * (h - 4), k % 5 ? mix(c, d, 0.45) : d);
  if (kind === "zoccolo") { s.p(x0, y1 - 13, w, 13, d), s.p(x0, y1 - 14, w, 1, tone(d, 0.25)), s.p(x0, y1 - 13, w, 1, tone(d, -0.3)); for (let x = x0 + 4; x < x1; x += 7) s.p(x, y1 - 12, 1, 11, tone(d, -0.18)), s.p(x + 1, y1 - 12, 1, 11, tone(d, 0.08)); }
  if (kind === "crepe") for (let k = 0; k < 3; k += 1) { let x = x0 + 6 + grain(k, 3, seed) * (w - 12); let y = y0 + grain(k, 4, seed) * 8; for (let n = 0; n < 12; n += 1) s.dot(x, y, tone(c, -0.35)), (x += grain(n, k, seed) > 0.5 ? 1 : -1), (y += 1); }
  s.p(x0, y1 - 2, w, 2, tone(c, 0.32)), s.p(x0, y1 - 2, w, 1, tone(c, 0.48)), s.p(x0, y1 - 3, w, 1, tone(c, -0.2));
  s.p(x0, y0, w, 1, tone(c, 0.2));
}
/** Il pavimento: due righe di legno, piastrelle o moquette, sopra il solaio. */
function floorOf(s: Pix, r: Room) {
  const w = r.x1 - r.x0;
  const c: C = ["#9a6a40", "#7a5034", "#b89060", "#a8a49a", "#6a4a5a"][r.seed % 5]!;
  s.p(r.x0, r.y1, w, 2, c), s.p(r.x0, r.y1, w, 1, tone(c, 0.25));
  for (let x = r.x0 + (r.seed % 4); x < r.x1; x += 5) s.p(x, r.y1, 1, 2, tone(c, -0.25));
}

export function drawBlock(g: CanvasRenderingContext2D, W: number, v: BlockView, t: number, pick: string | null = null): Hit[] {
  const hour = Math.floor(v.hour * 3) / 3;
  const key = `${W}|${v.city}|${hour}|${v.weather}|${v.work}|${v.flats.map((f) => `${f.kind}:${f.who?.id ?? f.handle ?? ""}:${f.act}:${f.home}:${f.look}:${f.use ? Object.values(f.use).join() : ""}`).join("|")}`;
  if (made?.key !== key) made = build(W, v, hour, key);
  const { s, live, over, men, hits } = made;
  s.begin();
  for (const f of live) f(t);
  for (const m of men) {
    const f = Math.floor(t / (m.ms ?? (m.pose === "type" ? 190 : 420)) + m.seed * 3);
    if (m.y !== GROUND + 6) under(s, m.x, m.y, 6, 0.3);
    person(s, m.x, m.y, m.who, { pose: m.pose, frame: f, dir: m.dir, seed: m.seed, depth: m.depth ?? 0, ...(m.kit ? { kit: m.kit } : {}) });
  }
  for (const f of over) f(t);
  // chi ha qualcosa da chiederti lo dice con un campanello accanto alla porta
  for (const f of v.flats) {
    if (!f.favor || f.favor.why) continue;
    const h = hits[f.slot]!;
    const x = f.slot % 2 ? h.x + 3 : h.x + h.w - 10;
    const y = h.y + 2 + (Math.sin(t / 260 + f.slot) > 0.3 ? 0 : 1);
    s.self = 255;
    s.p(x, y, 7, 7, "#1a1420"), s.p(x + 1, y - 1, 5, 9, "#1a1420"), s.p(x + 1, y, 5, 7, "#ffd23d"), s.p(x, y + 1, 7, 5, "#ffd23d"), s.p(x + 3, y + 1, 1, 3, "#1a1420"), s.p(x + 3, y + 5, 1, 1, "#1a1420"), s.p(x + 1, y, 2, 1, "#fff0a0");
    s.self = 0;
  }
  const h = hits.find((x) => x.id === pick);
  if (h) {
    s.self = 255;
    const c = Math.sin(t / 300) > -0.4 ? "#ffd23d" : "#fff0a0";
    s.p(h.x, h.y, h.w, 1, c), s.p(h.x, h.y + h.h - 1, h.w, 1, c), s.p(h.x, h.y, 1, h.h, c), s.p(h.x + h.w - 1, h.y, 1, h.h, c);
    s.self = 0;
  }
  s.flush(g);
  return hits;
}

function build(W: number, v: BlockView, hour: number, key: string): Made {
  const s = new Pix(W, BLOCK_H);
  const seed = hash(`pal:${v.city}`);
  const q = rnd(seed);
  const sky = skyAt(hour, v.weather);
  const night = sky.night;
  const town = townOf(v.city);
  const style: Style = town.styles[seed % town.styles.length]!;
  const wall: C = (WALLS[style] ?? WALLS.haus)[(seed >>> 4) % WALLS[style].length]!;
  const margin = W < 230 ? 1 : Math.min(18, Math.floor(W * 0.045));
  const FW = Math.min(130, Math.floor((W - STAIR - 10 - margin * 2) / 2));
  const B0 = Math.floor((W - (FW * 2 + STAIR + 10)) / 2);
  const B1 = B0 + FW * 2 + STAIR + 10;
  const A1 = B0 + 3 + FW; // dove finisce la casa di sinistra
  const S0 = A1 + 2;
  const S1 = S0 + STAIR;
  const C0 = S1 + 2;
  const live: Live[] = [];
  const over: Live[] = [];
  const men: Man[] = [];
  const hits: Hit[] = [];
  const snow = v.weather === "neve";

  backdrop(s, W, sky, v, seed);
  // la luce di fuori, che tocca solo quello che sta fuori
  s.ambient(sky.light, sky.lightK * (sky.grey ? 0.86 : 1));

  // ---------------------------------------------------------------- lo scheletro: muri, solai, tetto
  const cut = tone(wall, -0.1);
  s.p(B0, ROOF, B1 - B0, GROUND - ROOF, "#5a5660");
  for (const x of [B0, B1 - 3]) s.bricks(x, ROOF, 3, GROUND - ROOF, cut, { bw: 3, bh: 2, seed }), s.p(x === B0 ? x : x + 2, ROOF, 1, GROUND - ROOF, x === B0 ? tone(cut, 0.22) : tone(cut, -0.3));
  for (let f = -1; f <= 4; f += 1) {
    const y = f < 0 ? GROUND : floorY(f);
    s.p(B0 + 3, y, B1 - B0 - 6, 4, "#8a8690"), s.p(B0 + 3, y + 2, B1 - B0 - 6, 1, "#6a6670"), s.p(B0 + 3, y + 3, B1 - B0 - 6, 1, "#4a4652");
    for (let x = B0 + 5; x < B1 - 5; x += 9) s.dot(x, y + 2, "#a84a30");
  }
  roof(s, { B0, B1, S0, S1, W, v, sky, wall, seed, live, over, men, style, snow });

  // ---------------------------------------------------------------- le stanze
  const real = { lamp: s.lamp, shade: s.shade };
  /** Dentro una stanza la luce resta in quella stanza. */
  const inside = (r: Pick<Room, "x0" | "x1" | "y0" | "y1">, c: C, k: number, f: () => void) => {
    const n = typeof c === "number" ? c : hex(c);
    for (let y = r.y0; y < r.y1 + 2; y += 1) for (let x = r.x0; x < r.x1; x += 1) { const o = y * W + x; (s.lr[o] = ((n >> 16) / 255) * k), (s.lg[o] = (((n >> 8) & 255) / 255) * k), (s.lb[o] = ((n & 255) / 255) * k); }
    s.lamp = (cx, cy, rad, col, kk = 1, sq = 1) => {
      const m = typeof col === "number" ? col : hex(col);
      const ry = rad * sq;
      for (let y = Math.max(r.y0, Math.floor(cy - ry)); y < Math.min(r.y1 + 2, cy + ry); y += 1)
        for (let x = Math.max(r.x0, Math.floor(cx - rad)); x < Math.min(r.x1, cx + rad); x += 1) {
          const d = Math.sqrt(((x - cx) / rad) ** 2 + ((y - cy) / ry) ** 2);
          if (d >= 1) continue;
          const z = (1 - d) * (1 - d) * (1 + d * 0.6) * kk;
          const o = y * W + x;
          (s.lr[o]! += ((m >> 16) / 255) * z), (s.lg[o]! += (((m >> 8) & 255) / 255) * z), (s.lb[o]! += ((m & 255) / 255) * z);
        }
    };
    f();
    s.lamp = real.lamp;
  };
  const day = 1 - night;
  for (let slot = 0; slot < FLATS; slot += 1) {
    const f = v.flats[slot]!;
    const mir = slot % 2 === 1;
    const y1 = floorY(slot >> 1);
    const zz = f.kind === "gente" ? f.look : hash(`${v.city}:${slot}:${f.handle ?? ""}`) % 997;
    const awake = f.home && f.act !== "dorme" && f.kind !== "vuoto";
    const dim = night > 0.3 || sky.grey;
    const r: Room = { x0: mir ? C0 : B0 + 3, x1: mir ? C0 + FW : A1, y0: y1 - TALL, y1, mir, lit: awake && dim, act: f.home ? f.act : "", seed: zz, wood: ["#8a5a34", "#6a4430", "#b08450", "#5a3a34", "#9a7a5a"][zz % 5]!, cloth: ["#a83c4a", "#3c6a9c", "#4a8a5c", "#c08838", "#7a4a8c", "#5a6a7a"][(zz >> 2) % 6]!, live, over };
    hits.push({ id: `f${slot}`, x: r.x0 - 1, y: r.y0 - 1, w: FW + 2, h: TALL + 4 });
    const asleep = f.home && f.act === "dorme" && f.kind !== "vuoto";
    // di giorno la luce entra dalla finestra; di notte resta quella che c'è
    const k = r.lit ? 0.76 : asleep ? 0.56 + day * 0.1 : f.kind === "vuoto" ? 0.5 + day * 0.2 : 0.52 + day * (awake ? 0.46 : 0.26);
    const c = r.lit ? "#ffe8cc" : mix("#8494e4", sky.light, day * 0.9);
    inside(r, c, k, () => flat(s, r, f, { FW, sky, night, day, awake, asleep, men, v }));
  }

  // ---------------------------------------------------------------- scale e ascensore
  stairs(s, { S0, S1, v, live, over, men, seed, inside, night, day, sky });
  ground(s, { B0, B1, S0, S1, A1, C0, FW, v, live, over, men, seed, inside, night, day, hits, wall, style, W, sky });
  street(s, { W, v, B0, B1, live, over, men, sky, night, snow });
  if (["pioggia", "temporale", "neve"].includes(v.weather)) over.push(weather(s, W, v.weather, B0, B1));
  void q;
  s.develop(6);
  return { key, s, live, over, men, hits };
}

// ------------------------------------------------------------------ un appartamento
type Env = { FW: number; sky: Sky; night: number; day: number; awake: boolean; asleep: boolean; men: Man[]; v: BlockView };
const ZONE: Record<string, string> = {
  irc: "comp", bbs: "comp", scarica: "comp", codice: "comp", ansi: "comp", scacchi: "comp", colpo: "comp", saldatore: "bench", tracker: "synth", radio: "radio", tv: "tv", cinema: "tv", legge: "books", piante: "plants", gatto: "cat",
  cane: "dog", palestra: "weights", corsa: "bike", concerto: "guitar", karaoke: "mic", carte: "cards", giochi: "cab", foto: "tripod", bar: "cart", cucina: "kitchen", cena: "kitchen", sveglia: "kitchen",
};
const WIDE: Record<string, number> = { bed: 24, comp: 24, bench: 25, synth: 22, radio: 22, tv: 25, books: 22, plants: 21, cat: 20, dog: 14, weights: 18, bike: 21, guitar: 14, mic: 10, cards: 14, cab: 12, tripod: 10, cart: 12, kitchen: 23 };
const LOW = new Set(["comp", "tv", "synth", "cat", "dog", "weights", "bike", "cards", "tripod", "cart", "plants"]);

function flat(s: Pix, r: Room, f: BlockFlat, e: Env) {
  const { FW, sky, men } = e;
  const k = kitOf(s, r);
  const { X, q } = k;
  const vacant = f.kind === "vuoto";
  const use = f.use;
  paper(s, r, use ? MINE[use.muri!] ?? MINE.crepe! : vacant ? ["crepe", "#a8a498", "#8a8270"] : PAPER[r.seed % PAPER.length]!);
  floorOf(s, r);
  s.shade(r.x0, r.y0, FW, 3, 0.72), s.shade(X(0, 3), r.y0, 3, TALL, 0.82), s.shade(X(FW - 4, 4), r.y0, 4, TALL, 0.86);

  // la finestra, con quello che c'è fuori
  const win = (i: number, w: number, shut: boolean) => {
    const x = X(i, w);
    const y = r.y1 - 33;
    const h = 15;
    const fr = "#d8d2c4";
    s.p(x - 1, y - 1, w + 2, h + 2, tone(fr, -0.45)), s.p(x, y, w, h, fr);
    s.self = 255;
    for (let b = 1; b < h - 1; b += 1) for (let a = 1; a < w - 1; a += 1) { const z = b / h; s.dot(x + a, y + b, z < 0.45 ? mix(sky.top, sky.mid, z * 2.2) : mix(sky.mid, sky.low, (z - 0.45) * 1.8)); }
    for (let a = 1; a < w - 1; a += 1) { const b = 2 + Math.floor(grain(Math.floor((a + r.seed) / 3), 1, r.seed) * 5); s.p(x + a, y + h - 1 - b, 1, b, sky.near); if (e.night > 0.4 && grain(a, 7, r.seed) > 0.7) s.dot(x + a, y + h - 1 - Math.max(1, b - 2), "#ffd880"); }
    s.self = 0;
    s.p(x + (w >> 1), y, 1, h, fr), s.p(x, y + 6, w, 1, fr), s.p(x - 2, y + h, w + 4, 1, tone(fr, 0.3)), s.p(x - 2, y + h + 1, w + 4, 1, tone(fr, -0.35));
    const c = r.cloth;
    if (shut) for (let a = 0; a < w; a += 1) s.p(x + a, y, 1, h, tone(c, a % 3 === 0 ? -0.25 : a % 3 === 1 ? 0.05 : -0.08));
    else for (const a of [-1, w - 3]) s.p(x + a, y - 1, 4, h + 1, c), s.p(x + a + 1, y, 1, h, tone(c, 0.25)), s.p(x + a + 3, y, 1, h, tone(c, -0.3));
    s.p(x - 3, y - 2, w + 6, 1, "#6a4a34");
    if (e.day > 0.25 && !shut) s.lamp(x + (w >> 1), y + 10, 40, sky.light, 0.55 * e.day), s.lamp(x + (r.mir ? -4 : w + 4), r.y1 - 2, 18, sky.light, 0.35 * e.day, 0.4);
  };
  /** La luce del soffitto. */
  const top = (i: number, kind: string) => {
    const x = X(i, 1);
    const on = r.lit;
    if (kind === "neon") {
      s.p(x - 7, r.y0 + 1, 15, 2, "#c8ccd8"), s.g(x - 6, r.y0 + 3, 13, 1, on ? "#ffb0f0" : "#8a7a8c", on ? 255 : 0);
      return on && (s.lamp(x, r.y0 + 6, 46, "#ff7ad8", 0.75), s.lamp(x, r.y0 + 4, 18, "#ffd0f8", 0.5));
    }
    s.p(x, r.y0, 1, 3, "#1c1824");
    if (kind === "cristallo") {
      s.p(x - 4, r.y0 + 3, 9, 1, "#d8b058"), s.p(x - 2, r.y0 + 4, 5, 1, "#d8b058"), s.self = on ? 255 : 60;
      for (const [a, b] of [[-4, 4], [-3, 5], [-1, 6], [1, 6], [3, 5], [4, 4], [0, 7]] as const) s.p(x + a, r.y0 + b, 1, 2, on ? "#fff4d0" : "#a8c0d8"), s.dot(x + a, r.y0 + b + 2, on ? "#a8e0ff" : "#7a90a8");
      s.self = 0;
    } else if (kind === "nuda") s.p(x, r.y0 + 3, 1, 2, "#1c1824"), s.p(x - 1, r.y0 + 5, 3, 1, "#8a8478"), s.g(x - 1, r.y0 + 6, 3, 3, on ? "#fff2c0" : "#a8a8a0", on ? 255 : 0);
    else if (kind === "paralume") s.g(x - 4, r.y0 + 3, 9, 5, on ? "#ffe8b0" : "#d8d0bc", on ? 220 : 0), s.g(x - 3, r.y0 + 2, 7, 7, on ? "#fff0c8" : "#e4dcc8", on ? 220 : 0), [3, 5, 7].forEach((b) => s.g(x - 4, r.y0 + b, 9, 1, on ? "#f0c880" : "#b8b09c", on ? 200 : 0));
    else {
      const c = ["#c8503c", "#3c7a6a", "#d8a040", "#4a5a8c"][r.seed % 4]!;
      for (let b = 0; b < 3; b += 1) s.p(x - 1 - b * 2, r.y0 + 3 + b, 3 + b * 4, 1, tone(c, 0.15 - b * 0.12));
      s.g(x - 3, r.y0 + 6, 7, 1, on ? "#fff4d0" : "#5a5058", on ? 255 : 0);
    }
    if (on) s.lamp(x, r.y0 + 8, FW * 0.62, kind === "nuda" ? "#ffe0a0" : "#ffcc88", kind === "cristallo" ? 1 : 0.8, 0.9), s.lamp(x, r.y0 + 6, 16, "#ffe8c0", 0.55);
  };
  const man = (i: number, pose: Pose, away = false, up = 0, depth = 0, more: Partial<Man> = {}) =>
    men.push({ x: X(i, 1), y: r.y1 - up, pose, dir: (r.mir ? 1 : -1) * (away ? -1 : 1), depth, seed: f.kind === "gente" ? r.seed : 2000 + f.look * 7, who: f.kind === "gente" && f.who ? { face: f.who.face } : null, ...more });
  /** I colori di chi dorme, per la testa sul cuscino. */
  const head = () => {
    if (!e.asleep) return null;
    if (f.kind === "gente" && f.who) { const l = lookOf(f.who.face); const by = (a: string[]) => a.map(hex).sort((p, z) => lum(z) - lum(p)); return { skin: by(l.skin)[0]! as C, hair: by(l.hair)[0]! as C }; }
    const z = hash(`l${f.look}`);
    return { skin: ["#e0b090", "#c08a64", "#94603f", "#e8c4a8"][z % 4]! as C, hair: ["#3a2a24", "#8a5a34", "#1c1a24", "#c89a50", "#a84a30"][(z >>> 3) % 5]! as C };
  };

  if (vacant) {
    win(6, 14, false), top(FW * 0.55, "nuda");
    const o = hash(`${r.y1}:${r.mir}`);
    if (o % 3) k.boxes(26);
    if (o % 2) k.sofa(FW - 48, "#c8c4bc"), s.veil(X(FW - 49, 23), r.y1 - 15, 23, 15, "#e8e4dc", 0.45);
    // una scala da imbianchino e una latta: prima o poi qualcuno verrà
    s.line(X(FW - 22, 1), r.y1 - 1, X(FW - 17, 1), r.y1 - 20, "#a88860"), s.line(X(FW - 12, 1), r.y1 - 1, X(FW - 17, 1), r.y1 - 20, "#8a6a48"), [4, 8, 12, 16].forEach((j) => q(FW - 21 + Math.round(j / 4), j, 9 - Math.round(j / 2), 1, "#c0a070"));
    q(FW - 10, 0, 5, 5, "#c8ccd0"), q(FW - 10, 4, 5, 1, "#e8e4d8"), q(FW - 9, 2, 3, 2, "#4a8a7a");
    s.veil(r.x0, r.y0, FW, TALL, "#6a6878", 0.16);
    return;
  }
  if (use) {
    // casa di chi gioca: i mobili scelti, ognuno al suo posto
    const wide = FW > 100;
    const a = 24 + (wide ? 5 : 0);
    const b = a + 22 + (wide ? 8 : 0);
    const c = FW - 14;
    win(5, 14, e.asleep), top(FW * 0.5, use.luce!);
    if (use.parete === "poster") k.poster(b + 5, 19, 10, 14, 4), k.poster(b + 17, 22, 8, 10, r.seed + 3);
    else if (use.parete === "mappa") k.map(b + 1);
    else if (use.parete === "vinili") k.vinyl(b + 2);
    else if (use.parete === "insegna") k.neonSign(b);
    else q(b + 9, 25, 1, 1, "#3a3430"), q(b + 9, 24, 1, 1, "#d8d4c8");
    k.bed(1, use.letto!, r.cloth, head());
    const on = f.act !== "dorme";
    r.act = on ? "irc" : "";
    if (use.salotto === "poltrona") k.armchair(b + 5, "#8c2c4c");
    else if (use.salotto === "amaca") k.hammock(b);
    else if (use.salotto === "divano") k.sofa(b, "#3c6a7c");
    else if (use.salotto === "cabinato") k.cabMini(b + 6, on);
    else k.boxes(b + 1);
    if (use.angolo === "ficus") k.ficus(c + 4);
    else if (use.angolo === "lava") k.lava(c + 4);
    else if (use.angolo === "acquario") k.tank(c);
    else if (use.angolo === "bibite") k.vending(c + 2);
    if (use.tavolo === "terminale") k.comp(a, on);
    else if (use.tavolo === "banco") k.bench(a, on), k.crt(a + 7, 13, on, "#39ff88", "#8a94a8");
    else if (use.tavolo === "regia") k.threeScreens(a - 1);
    else k.camping(a);
    if (use.compagnia === "canarino") k.canary(a + 14);
    else if (use.compagnia === "gatto") k.petCat(b - 6);
    else if (use.compagnia === "cane") k.dogBed(b + 1, true);
    else if (use.compagnia === "robot") k.bot(26, FW - 8);
    if (on) man(a + (use.tavolo === "banco" ? 19 : use.tavolo === "campeggio" ? 17 : use.tavolo === "regia" ? 20 : 18), "type", false, 1);
    else if (easeOf(use) > 12) q(FW - 6, 12, 1, 1, "#ffd880");
    return;
  }

  // gli abitanti: il letto, la cucina, e le passioni finché c'è posto; quello che stanno facendo adesso c'è sempre
  const zones = ["bed"];
  const add = (z: string | undefined) => z && !zones.includes(z) && zones.push(z);
  const hob = f.hob.map((h) => ZONE[h]);
  add(hob[0]), r.seed % 3 !== 1 && add("kitchen"), hob.forEach(add), add("kitchen"), add(r.seed % 3 ? "tv" : "books"), add("plants"), add("books");
  const need = f.home ? ZONE[f.act] : undefined;
  const room = FW - 3;
  const fits = (l: string[]) => l.reduce((n, z) => n + WIDE[z]!, 0) <= room;
  const set = ["bed"];
  if (need && need !== "bed") set.push(need);
  for (const z of zones) if (!set.includes(z) && fits([...set, z])) set.push(z);
  set.sort((p, z) => zones.indexOf(p) - zones.indexOf(z));
  const gap = Math.min(5, Math.floor((room - set.reduce((n, z) => n + WIDE[z]!, 0)) / set.length));
  top(Math.round(FW * 0.56), ["cup", "paralume", "cup", "nuda"][(r.seed >> 5) % 4]!);
  win(6, 13, e.asleep);
  let i = 1;
  let free = 0; // un posto dove stare in piedi
  const at: Record<string, number> = {};
  for (const z of set) {
    at[z] = i;
    const w = WIDE[z]!;
    if (LOW.has(z)) wallArt(k, i + 1, f, r, z);
    zone(k, z, i, f, r);
    if (z !== "bed") free = i + w - 6;
    i += w + gap;
  }
  // la lampada da lettura, se qualcuno è in piedi
  q(2, 17, 1, 3, "#8a6a40"), k.qg(1, 19, 3, 2, r.lit ? "#ffe0a0" : "#8a7a68", r.lit ? 255 : 0);
  if (r.lit) k.lamp(5, 14, 20, "#ffd090", 0.7);
  k.bed(at.bed!, f.trade === "ricercatore" ? "ottone" : r.seed % 5 === 0 ? "ottone" : "singolo", tone(r.cloth, -0.05), head());
  if (i < FW - 9 && !set.includes("plants")) k.ficus(FW - 11);
  // accanto alla porta: il cappotto, o l'ombrello
  q(FW - 4, 20, 3, 1, "#6a4a34"), q(FW - 3, 13, 2, 7, tone(r.cloth, -0.2));
  if (!e.awake) return;
  const z = need ? at[need] : undefined;
  const act = f.act;
  if (LINE.has(act) && z !== undefined) man(z + 18, "type", false, 1);
  else if (act === "saldatore") man(z! + 19, "type", false, 1);
  else if (act === "tracker") man(z! + 19, "brush", false);
  else if (act === "radio") man(z! + 17, "chair", false, 1);
  else if (act === "tv") man(z! + 17, "chair", false, 2);
  else if (act === "legge") man(z! + 18, "read", true);
  else if (act === "piante") man(z! + 17, "brush", false);
  else if (act === "gatto") man(z! + 14, "talk", false);
  else if (act === "cucina") man(z! + 17, "brush", false, 0, 0, { kit: { coat: "grembiule", hat: f.hob.includes("cucina") ? "cook" : null } });
  else if (act === "sveglia") man(z! + 14, "cup", r.seed % 2 === 0);
  else if (act === "cena") {
    const o = s.depth;
    s.depth = 1;
    k.box(z! + 2, 8, 11, 2, r.wood), q(z! + 7, 1, 1, 7, tone(r.wood, -0.3)), q(z! + 5, 0, 5, 1, tone(r.wood, -0.3)), q(z! + 4, 10, 5, 1, "#f0ece0"), q(z! + 5, 11, 3, 1, "#c8603c"), q(z! + 10, 10, 1, 3, "#7ab0c8"), q(z! + 2, 10, 1, 4, "#2f6a4c");
    s.depth = o;
    k.chair(z! + 17, "#7a4a30"), man(z! + 17, "chair", false, 1);
  } else if (act === "telefono") man(free || FW - 12, "phone", true);
  else man(free || FW - 12, "stand", true);
}
/** Quello che sta appeso sopra i mobili bassi: dice qualcosa di chi abita qui. */
function wallArt(k: FlatKit, i: number, f: BlockFlat, r: Room, z: string) {
  const n = hash(`${r.seed}:${z}`);
  if (z === "tripod" || (f.hob.includes("foto") && n % 2)) return k.photos(i - 1, Math.max(9, WIDE[z]! - 4));
  if (f.hob.includes("cinema") || f.hob.includes("concerto")) return k.poster(i + 2, 21, 9, 12, n % 6);
  if (z === "comp") return n % 7 === 0 ? k.map(i + 1) : n % 7 < 3 ? k.poster(i + 12, 20, 9, 12, n >>> 3) : n % 7 === 3 ? k.vinyl(i + 3) : n % 7 === 4 ? k.photos(i + 1, 19) : n % 7 === 5 ? k.clock(i + 16, 28) : k.frames(i + 1, 3);
  if (f.old || n % 4 === 0) return k.frames(i, Math.min(3, Math.floor(WIDE[z]! / 7)));
  if (n % 4 === 1) return k.clock(i + 6, 28);
  if (n % 4 === 2) return k.poster(i + 1, 21, 9, 12, n >>> 3);
}
function zone(k: FlatKit, z: string, i: number, f: BlockFlat, r: Room) {
  const on = f.home;
  const is = (...l: string[]) => on && l.includes(f.act);
  if (z === "comp") k.comp(i, on && LINE.has(f.act));
  else if (z === "bench") k.bench(i, is("saldatore"));
  else if (z === "synth") k.synth(i, is("tracker"));
  else if (z === "radio") k.radio(i, is("radio"));
  else if (z === "tv") k.tv(i, is("tv"));
  else if (z === "books") k.books(i);
  else if (z === "plants") k.plants(i);
  else if (z === "cat") k.catTree(i);
  else if (z === "dog") k.dogBed(i, f.act !== "cane");
  else if (z === "weights") k.weights(i);
  else if (z === "bike") k.wheels(i, r.cloth);
  else if (z === "guitar") k.guitar(i);
  else if (z === "mic") k.mic(i);
  else if (z === "cards") k.cards(i, f.hob.includes("scacchi"));
  else if (z === "cab") k.cabMini(i, false);
  else if (z === "tripod") k.tripod(i);
  else if (z === "cart") k.cart(i);
  else if (z === "kitchen") k.kitchen(i, f.hob.includes("cucina"));
}

// ------------------------------------------------------------------ fuori: il cielo e la città
function backdrop(s: Pix, W: number, sky: Sky, v: BlockView, seed: number) {
  s.self = 255;
  for (let y = 0; y < BLOCK_H; y += 1) {
    const z = Math.min(1, y / 190);
    for (let x = 0; x < W; x += 1) {
      const d = bayer(x, y) * 0.07;
      const n = Math.max(0, Math.min(1, z + d));
      s.dot(x, y, n < 0.5 ? mix(sky.top, sky.mid, n * 2) : mix(sky.mid, sky.low, (n - 0.5) * 2));
    }
  }
  if (sky.night > 0.6 && !sky.grey) for (let k = 0; k < W / 5; k += 1) s.dot(grain(k, 1, seed) * W, grain(k, 2, seed) * 120, k % 4 ? mix(sky.mid, "#cfe4ff", 0.5) : "#e8f0ff");
  if (!sky.grey) {
    const h = v.hour;
    const sun = h > 6.5 && h < 18.5;
    const k = sun ? (h - 6.5) / 12 : ((h + 24 - 18.5) % 24) / 12;
    const x = W * (0.1 + 0.8 * k);
    const y = 30 - Math.sin(k * Math.PI) * 20;
    if (sun) s.disc(x, y, 6, 6, mix("#fff4d0", sky.low, 0.15)), s.disc(x, y, 4, 4, "#fffbe8");
    else s.disc(x, y, 5, 5, "#e8ecf8"), s.disc(x + 2, y - 1, 4, 4, sky.top), s.dot(x - 3, y + 1, "#c0c8e0");
  }
  if (sky.grey || seed % 3 === 0) for (let y = 4; y < 60; y += 1) for (let x = 0; x < W; x += 1) if (smooth(x, y * 2.4, 26, seed) * (1 - Math.abs(y - 26) / 40) > 0.46 + bayer(x, y) * 0.08) s.dot(x, y, mix(s.a[y * W + x]!, sky.night > 0.5 ? "#2c3050" : "#eef2f8", sky.grey ? 0.34 : 0.5));
  // i tetti della città, in due file
  for (const [c, base, amp, step, n] of [[sky.far, 74, 40, 13, 1], [sky.near, 104, 46, 19, 2]] as const) {
    for (let x = -4; x < W + 8; x += step - (n === 1 ? 2 : 4)) {
      const z = grain(x, n, seed);
      const h = Math.round(base + z * amp);
      s.p(x, BLOCK_H - 60 - h - (n === 1 ? 60 : 10), step, h + 120, c), s.p(x, BLOCK_H - 60 - h - (n === 1 ? 60 : 10), 1, h + 120, tone(c, 0.1));
      if (z > 0.72) s.p(x + (step >> 1), BLOCK_H - 60 - h - (n === 1 ? 68 : 19), 1, 9, c);
      for (let b = 4; b < h + 90; b += 5) for (let a = 2; a < step - 3; a += 4) if (grain(x + a, b, seed + n) < 0.12 + sky.night * 0.28) s.p(x + a, BLOCK_H - 60 - h - (n === 1 ? 60 : 10) + b, 2, 2, sky.night > 0.3 ? mix(c, "#ffc870", n === 1 ? 0.45 : 0.8) : tone(c, 0.12));
    }
  }
  s.self = 0;
}

type RoofEnv = { B0: number; B1: number; S0: number; S1: number; W: number; v: BlockView; sky: Sky; wall: C; seed: number; live: Live[]; over: Live[]; men: Man[]; style: Style; snow: boolean };
function roof(s: Pix, e: RoofEnv) {
  const { B0, B1, S0, S1, v, sky, wall, seed, live, over, snow } = e;
  const night = sky.night > 0.35;
  const Y = ROOF;
  const wide = B1 - B0;
  // il solaio, il parapetto, il cornicione
  s.p(B0 - 1, Y, wide + 2, 4, "#6a6670"), s.p(B0 - 1, Y, wide + 2, 1, snow ? "#f0f6ff" : "#9a96a0"), s.p(B0 - 1, Y + 3, wide + 2, 1, tone(wall, -0.4));
  for (const x of [B0 - 1, B1 - 4]) s.bricks(x, Y - 9, 5, 10, wall, { bw: 3, bh: 2, seed }), s.p(x - 1, Y - 11, 7, 2, tone(wall, 0.25)), snow && s.p(x - 1, Y - 12, 7, 1, "#f4f8ff");
  // il parapetto di dietro, basso e in ombra
  s.p(B0 + 4, Y - 6, wide - 8, 6, tone(wall, -0.28)), s.p(B0 + 4, Y - 7, wide - 8, 1, snow ? "#e8f0fc" : tone(wall, -0.05));
  for (let x = B0 + 8; x < B1 - 8; x += 11) s.p(x, Y - 5, 1, 4, tone(wall, -0.4));
  // il casotto delle scale, con il motore dell'ascensore
  s.box(S0 - 1, Y - 24, S1 - S0 + 2, 24, wall, 0.16), s.p(S0 - 3, Y - 26, S1 - S0 + 6, 2, tone(wall, 0.22)), snow && s.p(S0 - 3, Y - 28, S1 - S0 + 6, 2, "#f4f8ff");
  s.box(S0 + 3, Y - 17, 9, 17, "#5a6a78", 0.2), s.p(S0 + 10, Y - 9, 1, 2, "#e0c070"), s.p(S0 + 4, Y - 15, 7, 4, night ? "#ffd890" : "#8ab0c8"), [0, 2, 4].forEach((k) => s.p(S0 + 15, Y - 15 + k * 2, 6, 1, tone(wall, -0.4)));
  if (night) s.lamp(S0 + 7, Y - 18, 30, "#ffd890", 0.8), s.g(S0 + 6, Y - 20, 3, 2, "#fff0c0");
  const L = B0 + 7; // lo spazio a sinistra del casotto
  const LW = S0 - 5 - L;
  const R = S1 + 5;
  const RW = B1 - 7 - R;
  /** Il comignolo fuma quando fa freddo o qualcuno cucina. */
  const chimney = (x: number) => {
    s.bricks(x, Y - 19, 8, 19, "#8a4a3c", { bw: 3, bh: 2, seed }), s.p(x - 1, Y - 21, 10, 2, "#6a6670"), s.cyl(x + 2, Y - 25, 4, 4, "#b8603c"), snow && s.p(x - 1, Y - 22, 10, 1, "#f4f8ff");
    live.push((t) => { for (let k = 0; k < 5; k += 1) { const z = (t / 110 + k * 7) % 35; s.veil(x + 2 + Math.sin(z / 5 + k) * 2 + z * 0.3, Y - 27 - z * 0.7, 2 + z / 10, 2, sky.night > 0.5 ? "#8a90b0" : "#e8ecf4", 0.34 * (1 - z / 35)); } });
  };
  const aerial = (x: number, h: number) => (s.p(x, Y - h, 1, h, "#a8acb8"), [0, 3, 6].forEach((k, n) => s.p(x - 4 + n, Y - h + k, 9 - n * 2, 1, "#c8ccd8")));
  const dish = (x: number, y: number, dir: number) => (s.p(x, y, 1, 5, "#8a90a0"), s.disc(x + dir, y - 1, 2.6, 3, "#d8dce8"), s.dot(x + dir * 4, y - 2, "#5a6078"));
  const washing = (x: number, w: number) => {
    s.p(x, Y - 17, 1, 17, "#8a90a0"), s.p(x + w, Y - 17, 1, 17, "#8a90a0"), s.sag(x, Y - 16, x + w, Y - 16, 2, "#c8ccd8");
    if (["pioggia", "temporale", "neve"].includes(v.weather)) return;
    live.push((t) => { for (let k = 0; k * 7 + 9 < w; k += 1) { const c = ["#e8ecf4", "#c8503c", "#4a7ab0", "#e0b048", "#5a9a6a"][(k + seed) % 5]!; const sw = Math.round(Math.sin(t / 700 + k) * 0.8); s.p(x + 3 + k * 7, Y - 14, 5, 3, c), s.p(x + 3 + k * 7 + sw, Y - 11, 5, 4 + (k % 2) * 2, tone(c, -0.08)), s.p(x + 3 + k * 7, Y - 14, 5, 1, tone(c, 0.2)); } });
  };
  // il serbatoio dell'acqua sta da una parte, i comignoli dall'altra
  const tank = (x: number) => { for (const a of [1, 11]) s.p(x + a, Y - 8, 1, 8, "#5a5058"); s.line(x + 1, Y - 8, x + 11, Y - 1, "#4a4048"), s.wood(x, Y - 23, 13, 15, "#8a6040", { step: 3, vert: true, seed }), s.shade(x + 9, Y - 23, 4, 15, 0.7), [Y - 21, Y - 15, Y - 10].forEach((y) => s.p(x, y, 13, 1, "#4a4048")); for (let k = 0; k < 4; k += 1) s.p(x + k * 1.6, Y - 24 - k, 13 - k * 3.2, 1, snow ? "#f4f8ff" : tone("#5a4a48", 0.1 + k * 0.06)); };
  const w = v.work;
  chimney(B1 - 21);
  // sul tetto c'è qualcosa del posto: il serbatoio, una palma in vaso, il glicine, i pannelli, un bersò di bambù
  const own = (x: number) => {
    if (["trop", "sand"].includes(e.style)) {
      s.cyl(x + 3, Y - 7, 8, 7, "#b8603c"), s.p(x + 2, Y - 8, 10, 2, "#d07a50");
      for (let k = 0; k < 14; k += 1) s.p(x + 6 + Math.round(Math.sin(k / 5) * 2), Y - 9 - k, 2, 1, k % 3 ? "#8a6440" : "#6a4a30");
      live.push((t) => { const sw = Math.sin(t / 1100) * 1.2; for (const [a, n, c] of [[-1.5, 8, "#2f8a48"], [1.5, 8, "#3fa058"], [-0.8, 7, "#58b868"], [0.8, 7, "#2f8a48"], [-2.4, 6, "#3fa058"], [2.4, 6, "#58b868"]] as const) for (let k = 0; k < n; k += 1) s.p(x + 8 + Math.sign(a) * k + (k > 4 ? sw : 0), Y - 24 + Math.abs(a) * 2 - 4 + (k * k) / (7 + Math.abs(a) * 3), 2, 2, c); });
    } else if (e.style === "asia") {
      // un graticcio di bambù con le lanterne di carta, e due bonsai
      for (const a of [0, 7, 14]) s.p(x + a, Y - 19, 1, 19, "#b8a050"), s.p(x + a, Y - 14, 1, 1, "#7a6a30"), s.p(x + a, Y - 7, 1, 1, "#7a6a30");
      s.p(x - 2, Y - 20, 19, 1, "#d0b860"), s.p(x - 2, Y - 11, 19, 1, "#a89048");
      for (const [a, c] of [[2, "#ff5a3a"], [9, "#ffb84a"]] as const) s.p(x + a + 1, Y - 19, 1, 2, "#3a1c1c"), s.g(x + a, Y - 17, 4, 5, c, night ? 255 : 60), s.p(x + a, Y - 15, 4, 1, tone(c, -0.25)), s.p(x + a + 1, Y - 12, 2, 1, "#3a1c1c");
      s.p(x + 2, Y - 3, 4, 3, "#4a6a8c"), s.p(x + 3, Y - 6, 1, 3, "#6a4a30"), s.p(x + 1, Y - 8, 5, 2, "#3f8f4c"), s.p(x + 9, Y - 3, 4, 3, "#8c4a3c"), s.p(x + 11, Y - 5, 1, 2, "#6a4a30"), s.p(x + 9, Y - 7, 5, 2, "#58a85a");
      if (night) s.lamp(x + 7, Y - 14, 24, "#ff9a5a", 0.8);
    } else if (["med", "haus", "gable"].includes(e.style)) {
      for (const a of [0, 13]) s.p(x + a, Y - 17, 1, 17, "#a8805a");
      s.p(x - 2, Y - 18, 18, 1, "#c89a6a");
      for (let a = -2; a < 16; a += 1) for (let b = 0; b < 4 + grain(a, 2, seed) * 6; b += 1) s.dot(x + a, Y - 19 + b, snow ? (b < 2 ? "#f4f8ff" : "#4a5a4c") : b > 4 ? "#a878c8" : grain(a, b, seed) > 0.4 ? "#4a8a4c" : "#6aa858");
      s.p(x + 4, Y - 5, 7, 1, "#d8d0c0"), s.p(x + 7, Y - 4, 1, 4, "#8a90a0"), s.p(x + 2, Y - 4, 1, 4, "#3c5a4a"), s.p(x + 2, Y - 3, 3, 1, "#3c5a4a"), s.p(x + 1, Y - 8, 1, 6, "#3c5a4a");
    } else if (e.style === "modern") {
      for (const a of [0, 9]) { s.line(x + a, Y - 3, x + a + 6, Y - 13, "#c8d0dc"); for (let k = 0; k < 9; k += 1) s.p(x + a + Math.round(k * 0.62), Y - 4 - k, 3, 1, k % 3 ? "#24407a" : "#4a78b8"); s.p(x + a + 5, Y - 9, 1, 9, "#7a8090"); }
    } else tank(x);
  };
  if (w !== "orto" && w !== "festa") own(L + 1);
  if (w === "antenna") {
    // un traliccio alto quanto il cielo che c'è
    const x = R + Math.min(20, RW >> 1) - 6;
    s.line(x, Y - 1, x + 6, Y - 42, "#c8ccd8"), s.line(x + 12, Y - 1, x + 6, Y - 42, "#8a90a0");
    for (let k = 0; k < 7; k += 1) { const y = Y - 3 - k * 6; const a = 5.4 - k * 0.8; s.p(x + 6 - a, y, a * 2, 1, "#a8acb8"), s.line(x + 6 - a, y, x + 6 + a - 0.8, y - 6, "#7a8090"); }
    s.p(x + 6, Y - 45, 1, 5, "#e8ecf4"), s.disc(x + 1, Y - 28, 4, 5, "#e8ecf4"), s.disc(x + 1, Y - 28, 2.6, 3.4, "#b8c0d0"), s.p(x - 5, Y - 28, 4, 1, "#5a6078"), s.p(x + 9, Y - 20, 5, 6, "#c8ccd8"), s.p(x + 10, Y - 19, 3, 4, "#8a90a0");
    s.p(x + 14, Y - 6, 8, 6, "#4a5a5c"), s.p(x + 14, Y - 6, 8, 1, "#7a8a8c"), s.g(x + 16, Y - 4, 1, 1, "#39ff88");
    over.push((t) => { s.self = 255; if (Math.sin(t / 420) > 0) { s.p(x + 6, Y - 45, 1, 1, "#ff3355"); for (let a = -3; a <= 3; a += 1) for (let b = -3; b <= 3; b += 1) s.beam(x + 6 + a, Y - 45 + b, "#ff3355", 0.4 / (1 + a * a + b * b)); } const z = (t / 260) % 9; s.self = 0; for (let a = -3; a <= 3; a += 1) s.beam(x - 5 - z, Y - 28 + a * (0.5 + z / 6), "#5af4ff", 0.6 * (1 - z / 9)); });
    washing(L + 18, Math.max(16, LW - 24));
  } else if (w === "orto") {
    const bed = (x: number, n: number) => { s.wood(x, Y - 6, n, 6, "#8a5a34", { step: 3, seed }), s.p(x, Y - 7, n, 1, "#4a3428"); for (let k = 0; k < n - 2; k += 4) { const h = 5 + Math.floor(grain(k, x, seed) * 8); s.p(x + 2 + k, Y - 7 - h, 1, h, "#8a6a40"); for (let b = 0; b < h; b += 1) s.p(x + 1 + k + (b % 2), Y - 8 - b, 2, 1, b % 3 ? "#3f8f4c" : "#6ab85a"); if (k % 8 === 0) s.p(x + 1 + k, Y - 6 - Math.floor(h / 2), 2, 2, "#e8402c"), s.dot(x + 1 + k, Y - 6 - Math.floor(h / 2), "#ff9a80"); } };
    bed(L + 1, Math.min(34, LW - 4));
    if (LW > 60) bed(L + 40, LW - 44);
    // la serra, che di notte resta accesa
    const x = R + 1;
    const n = Math.min(30, RW - 26);
    s.p(x, Y - 17, n, 17, night ? "#8ab068" : "#b8d8c8"), s.p(x, Y - 18, n, 1, "#e8ecf0");
    for (let k = 0; k < 5; k += 1) s.p(x + k * 2, Y - 19 - k, n - k * 4, 1, night ? "#a8c888" : "#d0e8e0");
    for (let k = 0; k < n; k += 7) s.p(x + k, Y - 18, 1, 18, "#e8ecf0");
    s.p(x, Y - 10, n, 1, "#e8ecf0"), s.p(x + n - 1, Y - 18, 1, 18, "#a8b0b8");
    for (let k = 2; k < n - 3; k += 3) s.p(x + k, Y - 8 + (k % 2), 2, 7 - (k % 2), k % 2 ? "#3f8f4c" : "#58a85a"), k % 6 === 2 && s.dot(x + k, Y - 5, "#ff6a4a");
    if (night) s.lamp(x + n / 2, Y - 10, 30, "#d8ff9a", 0.9);
  } else if (w === "festa") {
    // lucine da un capo all'altro, sedie spaiate, una cassa
    for (const [a, b] of [[L, S0 - 4], [R - 2, B1 - 23]] as const) {
      s.p(a, Y - 24, 1, 24, "#8a6a48"), s.p(b, Y - 24, 1, 24, "#8a6a48"), s.sag(a, Y - 23, b, Y - 23, 6, "#2a2434");
      live.push((t) => { s.self = 255; for (let x = a + 3, n = 0; x < b - 1; x += 5, n += 1) { const y = Y - 22 + Math.sin(((x - a) / (b - a)) * Math.PI) * 6; const on = Math.sin(t / 500 + n * 1.9) > -0.6; const c = ["#ffd23d", "#ff5a8a", "#5af4ff", "#9aff6a"][n % 4]!; s.p(x, y, 1, 2, on ? c : tone(c, -0.5)); if (on && night) for (let i = -2; i <= 2; i += 1) for (let j = -2; j <= 3; j += 1) s.beam(x + i, y + j, c, 0.22 / (1 + i * i + j * j)); } s.self = 0; });
    }
    if (night) s.lamp(L + LW / 2, Y - 14, LW * 0.7, "#ffc88a", 0.9, 0.7), s.lamp(R + RW / 2, Y - 14, RW * 0.7, "#ffc88a", 0.9, 0.7);
    s.box(L + 3, Y - 13, 8, 13, "#22202c"), s.disc(L + 6, Y - 4, 2.4, 2.4, "#5a5468"), s.disc(L + 6, Y - 9, 1.6, 1.6, "#5a5468"), s.g(L + 9, Y - 12, 1, 1, "#39ff88");
    s.p(L + 24, Y - 9, 18, 2, "#a87444"), s.p(L + 24, Y - 9, 18, 1, "#d8a468"), s.p(L + 26, Y - 7, 1, 7, "#6a4830"), s.p(L + 39, Y - 7, 1, 7, "#6a4830"), [["#2f7a4c", 4], ["#c8503c", 9], ["#e8ecf4", 13]].forEach(([c, x]) => s.p(L + 24 + (x as number), Y - 12, 2, 3, c as C));
    if (["sereno", "nuvole", "afa"].includes(v.weather) && (night || v.hour > 17)) for (const [x, pose, dir, n] of [[L + 18, "cup", 1, 31], [L + 46, "talk", -1, 57]] as const) if (x < S0 - 8) e.men.push({ x, y: Y, pose, dir, seed: seed % 97 + n, who: null });
  } else {
    washing(L + 18, Math.max(16, LW - 24));
    const x = R + 2;
    aerial(x + 6, 23), dish(x + 14, Y - 6, 1);
    if (RW > 60) aerial(x + 32, 18), dish(x + 44, Y - 6, -1);
  }
  if (w !== "antenna" && w !== "orto" && w !== "festa") void 0;
  else if (RW > 74) dish(B1 - 28, Y - 6, -1);
  // il gatto del tetto cambia posto ogni ora
  if (!["pioggia", "temporale"].includes(v.weather) && Math.floor(v.hour + seed) % 3 === 0) live.push((t) => cat(s, S0 + 4, ROOF - 26, "#2a2632", Math.sin(t / 5000) > 0, Math.sin(t / 800) > 0.5 ? 1 : 0));
}

// ------------------------------------------------------------------ le scale
type Inside = (r: Pick<Room, "x0" | "x1" | "y0" | "y1">, c: C, k: number, f: () => void) => void;
function stairs(s: Pix, e: { S0: number; S1: number; v: BlockView; live: Live[]; over: Live[]; men: Man[]; seed: number; inside: Inside; night: number; day: number; sky: Sky }) {
  const { S0, S1, v, live, seed, inside, night, day } = e;
  const w = S1 - S0;
  const plaster: C = ["#a8a08c", "#8ca09c", "#a89088", "#9a9ca8"][seed % 4]!;
  const X = S0 + w - 11; // la gabbia dell'ascensore
  for (let f = 0; f < 5; f += 1) {
    const y1 = floorY(f);
    const y0 = y1 - TALL - (f === 4 ? 0 : 4);
    inside({ x0: S0, x1: S1, y0: y1 - TALL - 4, y1: y1 + 2 }, mix("#ffe8c0", "#e0ecff", day), 0.62 + day * 0.14, () => {
      s.plaster(S0, y0, w, y1 - y0 + 4, plaster, 0.05, seed + f), s.p(S0, y1 - 12, w, 12, tone(plaster, -0.26)), s.p(S0, y1 - 13, w, 1, tone(plaster, 0.22));
      if (v.work === "murale") mural(s, S0, y0, w, y1 - y0 + 4, seed);
      // la rampa che sale verso il piano di sopra, e il pianerottolo
      flights(s, S0, y1, f === 4 ? y0 : y0 - 4, plaster);
      s.p(S0, y1, w, 2, "#a89c90"), s.p(S0, y1, w, 1, "#c8beb0"), s.p(S0, y1 + 2, w, 2, "#5a5460");
      // l'ascensore: la gabbia di rete, e il buio dietro
      s.p(X, y0, 10, y1 - y0 + 4, "#2a2834"), s.p(X, y0, 1, y1 - y0 + 4, "#7a8090"), s.p(X + 9, y0, 1, y1 - y0 + 4, "#4a5060");
      s.p(X, y1, 10, 1, "#5a6070"), s.g(X + 4, y1 - 27, 2, 1, "#ff8a3a");
      for (let y = y0; y < y1 + 4; y += 4) s.p(X + 1, y, 8, 1, "#3a3a48");
      s.g(S0 + 14 - (w < 24 ? 1 : 0) - 2, y1 - TALL + 2, 3, 2, night > 0.3 ? "#fff0c0" : "#d8d0bc", night > 0.3 ? 255 : 0);
      if (night > 0.3) s.lamp(S0 + 13, y1 - TALL + 6, 26, "#ffd8a0", 0.7);
    });
    // le porte di casa, viste di taglio, con lo zerbino
    for (const x of [S0 - 2, S1]) s.p(x, y1 - TALL, 2, TALL, tone(plaster, -0.4)), s.p(x, y1 - 23, 2, 23, ["#8a3c34", "#3c5a4a", "#6a4a34", "#34486a"][(f + (x === S1 ? 2 : 0) + seed) % 4]!), s.dot(x === S1 ? x : x + 1, y1 - 11, "#ffd880"), s.p(x, y1 - 24, 2, 1, tone(plaster, 0.2));
    s.p(S0, y1 - 1, 4, 1, "#8a5a3c");
  }
  // la cabina che va e viene: sta un po' a ogni piano, poi riparte
  const stops = Array.from({ length: 12 }, (_, i) => Math.floor(grain(i, 4, seed) * 6) - 1);
  live.push((t) => {
    const n = Math.floor(t / 5200);
    const a = stops[n % 12]!;
    const b = stops[(n + 1) % 12]!;
    const k = Math.max(0, Math.min(1, ((t % 5200) - 2300) / (500 * Math.abs(b - a) + 1)));
    const y = (f: number) => (f < 0 ? GROUND : floorY(f));
    const Y = Math.round(y(a) + (y(b) - y(a)) * (k * k * (3 - 2 * k)));
    s.p(X + 4, ROOF + 4, 1, Math.max(0, Y - 28 - ROOF - 4), "#6a7080");
    s.self = 255;
    s.p(X + 1, Y - 28, 8, 28, "#c8a878"), s.p(X + 1, Y - 28, 8, 2, "#fff4d0"), s.p(X + 1, Y - 13, 8, 1, "#e8d0a0"), s.p(X + 1, Y - 2, 8, 2, "#6a4a38"), s.p(X + 1, Y - 28, 1, 28, "#8a6a4c"), s.p(X + 8, Y - 28, 1, 28, "#8a6a4c"), s.p(X + 3, Y - 24, 4, 9, "#e8f0f4"), s.p(X + 3, Y - 24, 1, 9, "#ffffff");
    s.self = 0;
    for (let y0 = Y - 27; y0 < Y - 1; y0 += 5) s.p(X + 1, y0, 8, 1, "#8a7458");
    if (n % 3 !== 1 && a >= 0) person(s, X + 5, Y - 1, null, { pose: "stand", seed: (seed + n * 13) % 89, dir: -1, depth: 0 });
    s.p(X, Y - 28, 1, 28, "#a8b0c0"), s.p(X + 9, Y - 28, 1, 28, "#5a6070");
  });
}
/** Due rampe a zig zag: quella dietro sale verso destra, in ombra; quella davanti verso il pianerottolo a metà piano. */
function flights(s: Pix, x0: number, y1: number, top: number, c: C) {
  const n = 13;
  const run = (right: boolean, base: number, k0: number) => {
    for (let k = 0; k < n; k += 1) {
      const x = right ? x0 + k : x0 + n - 1 - k;
      const y = base - Math.round(((k + 1) * 20) / n);
      if (y < top) break;
      s.p(x, y, 1, 1, tone("#e4dccc", k0)), s.p(x, y + 1, 1, 3, tone("#a89c94", k0 + (k % 2 ? 0 : -0.1))), s.p(x, y + 4, 1, 1, tone("#5a5058", k0));
      if (y - 6 >= top) s.p(x, y - 6, 1, 1, tone("#a8683c", k0)), k % 3 === 1 && s.p(x, y - 5, 1, 5, tone("#4a3a34", k0));
    }
  };
  run(true, y1 - 20, -0.24);
  s.shade(x0, y1 - 19, n, 19, 0.86);
  run(false, y1, 0);
  s.p(x0, y1 - 20, 3, 1, "#f0e8d8"), s.p(x0, y1 - 19, 3, 3, tone(c, -0.3));
}
/** Il murale: onde, soli e una mano che tiene un filo, dal portone fino al tetto. */
function mural(s: Pix, x0: number, y0: number, w: number, h: number, seed: number) {
  const set = [["#1c2c5c", "#e8508a", "#ffb84a", "#3ac8c0"], ["#3a1c54", "#ff7a3a", "#ffe06a", "#4a9ae8"], ["#0f3a44", "#f0d050", "#e85a4a", "#8ae0a0"]][seed % 3]!;
  for (let y = y0; y < y0 + h; y += 1)
    for (let x = x0; x < x0 + w; x += 1) {
      const a = y + Math.sin((x - x0) / 5 + seed) * 6;
      const b = Math.floor(a / 9);
      const d = Math.hypot(x - x0 - w * 0.4, ((y - 40) % 74) - 37);
      s.dot(x, y, d < 7 ? set[2]! : d < 9 ? set[1]! : d > 14 && d < 15.4 ? set[3]! : Math.floor(a) % 9 === 0 ? tone(set[b & 3]!, 0.3) : tone(set[((b % 4) + 4) & 3]!, bayer(x, y) * 0.12 - 0.05));
    }
}

// ------------------------------------------------------------------ l'androne, la cantina, la caldaia
type GroundEnv = { B0: number; B1: number; S0: number; S1: number; A1: number; C0: number; FW: number; v: BlockView; live: Live[]; over: Live[]; men: Man[]; seed: number; inside: Inside; night: number; day: number; hits: Hit[]; wall: C; style: Style; W: number; sky: Sky };
function ground(s: Pix, e: GroundEnv) {
  const { B0, B1, S0, S1, v, live, over, seed, inside, day, night, hits, wall } = e;
  const y1 = GROUND;
  const y0 = GROUND - TALL;
  const hall = Math.max(20, Math.min(46, Math.floor(e.FW * 0.36))); // quanto l'androne si allarga ai lati delle scale
  const H0 = S0 - hall;
  const H1 = S1 + hall;
  const w = v.work;
  const plate = (x: number, y: number, n: number, h: number, c: C) => s.box(x, y, n, h, c);
  // ---- la cantina
  const c0 = B0 + 3;
  const c1 = H0 - 2;
  const shop = w === "officina";
  inside({ x0: c0, x1: c1, y0, y1: y1 + 2 }, shop ? "#ffe8c8" : "#8a90b8", shop ? 0.62 : 0.5, () => {
    const n = c1 - c0;
    s.bricks(c0, y0, n, TALL, shop ? "#a87058" : "#6a5a58", { bw: 6, bh: 3, seed }), s.p(c0, y1, n, 2, "#7a7680"), s.p(c0, y1, n, 1, "#9a96a0"), s.shade(c0, y0, n, 4, 0.7);
    s.tube(c0, y0 + 2, n, 2, "#8a5a40"), s.tube(c0, y0 + 5, n, 1, "#6a7080");
    if (shop) {
      // il banco, la morsa, gli attrezzi con la loro sagoma
      s.p(c0 + 3, y0 + 9, Math.min(30, n - 8), 12, "#c8a878");
      [["#c84838", 4, 1, 5], ["#8a90a0", 8, 1, 7], ["#e0b048", 12, 2, 4], ["#8a90a0", 17, 1, 8], ["#4a7ab0", 21, 2, 5], ["#5a5a68", 26, 1, 7]].forEach(([c, x, a, b]) => (x as number) < n - 8 && (s.p(c0 + 1 + (x as number), y0 + 11, a as number, b as number, c as C), s.p(c0 + (x as number), y0 + 10, (a as number) + 2, 2, tone(c as C, 0.2))));
      const b = Math.min(34, n - 4);
      s.p(c0 + 2, y1 - 11, b, 3, "#8a5a34"), s.p(c0 + 2, y1 - 11, b, 1, "#c8905c"), s.p(c0 + 4, y1 - 8, 2, 8, "#5a3a28"), s.p(c0 + b - 2, y1 - 8, 2, 8, "#5a3a28"), plate(c0 + 8, y1 - 7, 10, 7, "#a83c34"), s.p(c0 + 9, y1 - 5, 8, 1, "#5a1c1c"), s.p(c0 + 9, y1 - 3, 8, 1, "#5a1c1c");
      s.p(c0 + 5, y1 - 15, 6, 4, "#4a6a8c"), s.p(c0 + 4, y1 - 14, 8, 1, "#8ab0d0"), plate(c0 + 15, y1 - 17, 9, 6, "#3a4048"), s.g(c0 + 16, y1 - 16, 4, 3, "#39ff88"), s.g(c0 + 22, y1 - 15, 1, 1, "#ff3355");
      s.p(c0 + 14, y0 + 4, 1, 3, "#1c1824"), s.p(c0 + 9, y0 + 7, 11, 1, "#c8ccd8"), s.g(c0 + 10, y0 + 8, 9, 1, "#ffffff"), s.lamp(c0 + 14, y0 + 12, 38, "#fff0d0", 0.9);
      over.push((t) => { if (Math.floor(t / 140) % 11 < 4) for (let k = 0; k < 6; k += 1) s.beam(c0 + 26 + grain(k, Math.floor(t / 90)) * 7, y1 - 13 - grain(k, 3, Math.floor(t / 90)) * 5, "#ffc060", 0.9); });
      e.men.push({ x: c0 + Math.min(33, n - 7), y: y1, pose: "brush", dir: -1, seed: seed % 71, who: null, kit: { coat: "tuta" }, ms: 260 });
    } else {
      s.g(c0 + 12, y0 + 7, 2, 2, "#ffdc90"), s.p(c0 + 13, y0 + 3, 1, 4, "#1c1824"), s.lamp(c0 + 13, y0 + 9, 30, "#ffc880", 0.7);
      plate(c0 + 2, y1 - 13, 12, 13, "#8a6a48"), s.p(c0 + 7, y1 - 13, 2, 13, "#b8986a"), plate(c0 + 4, y1 - 21, 9, 8, "#a07a50"), plate(c0 + 15, y1 - 7, 8, 7, "#7a5a40");
      // una bicicletta che nessuno reclama
      for (const x of [c0 + 27, c0 + 38]) if (x < c1 - 4) s.ring(x, y1 - 5, 4.2, 4.2, "#1c1a24");
      if (c0 + 38 < c1 - 4) s.line(c0 + 27, y1 - 5, c0 + 31, y1 - 11, "#a83c34"), s.line(c0 + 31, y1 - 11, c0 + 37, y1 - 11, "#a83c34"), s.line(c0 + 32, y1 - 5, c0 + 37, y1 - 11, "#a83c34"), s.line(c0 + 38, y1 - 5, c0 + 36, y1 - 13, "#a83c34");
      s.g(c0 + 20, y1 - 1, 1, 1, "#c8f060"), s.p(c0 + 17, y1 - 2, 4, 2, "#4a4450"), s.p(c0 + 14, y1 - 1, 3, 1, "#7a6a70");
    }
  });
  // ---- la caldaia
  const b0 = H1 + 2;
  const b1 = B1 - 3;
  const neu = w === "caldaia";
  inside({ x0: b0, x1: b1, y0, y1: y1 + 2 }, neu ? "#e8f0ff" : "#a08a88", neu ? 0.74 : 0.5, () => {
    const n = b1 - b0;
    if (neu) s.tiles(b0, y0, n, TALL, "#d0d8dc", { s: 5, seed }), s.p(b0, y1 - 12, n, 1, "#4a9ab0");
    else s.plaster(b0, y0, n, TALL, "#7a7068", 0.12, seed);
    s.p(b0, y1, n, 2, "#7a7680"), s.p(b0, y1, n, 1, "#9a96a0"), s.shade(b0, y0, n, 4, 0.7);
    const x = b1 - Math.min(26, n - 10);
    const c: C = neu ? "#e8ecf4" : "#a8583c";
    s.cyl(x + 14, y0, 4, 14, neu ? "#c8d0d8" : "#7a5a4c"), s.tube(b0, y0 + 4, x - b0 + 4, 3, neu ? "#d88a4a" : "#8a5a44"), s.tube(b0, y0 + 9, x - b0 + 4, 2, neu ? "#4a9ae0" : "#6a6a70");
    s.box(x, y1 - 24, 20, 24, c, 0.2), s.p(x + 1, y1 - 25, 18, 1, tone(c, 0.3)), s.disc(x + 14, y1 - 18, 2.4, 2.4, "#f4f4ec"), s.line(x + 14, y1 - 18, x + (neu ? 15 : 16), y1 - 20, "#c02c2c"), s.p(x + 3, y1 - 20, 7, 3, neu ? "#1c3040" : "#6a3828");
    if (neu) s.g(x + 4, y1 - 19, 5, 1, "#5af4ff");
    else for (let k = 0; k < 14; k += 1) s.dot(x + 1 + grain(k, 1, seed) * 18, y1 - 23 + grain(k, 2, seed) * 20, k % 2 ? "#6a3424" : "#d08850");
    s.p(x + 4, y1 - 11, 10, 7, "#1a1420"), s.lamp(x + 9, y1 - 7, 28, neu ? "#7ac8ff" : "#ff8a3a", 0.8);
    live.push((t) => { s.self = 255; for (let k = 0; k < 8; k += 1) { const h = 2 + Math.round((Math.sin(t / 110 + k * 2.3) + 1) * 1.6); s.p(x + 5 + k, y1 - 5 - h, 1, h, neu ? "#4ab0ff" : "#ff7a2a"), s.p(x + 5 + k, y1 - 6, 1, 2, neu ? "#d8f4ff" : "#ffd23d"); } s.self = 0; if (!neu) { const z = (t / 60) % 40; if (z < 24) s.p(b0 + 9, y0 + 11 + z, 1, 2, "#8ac0e0"); } });
    if (!neu) s.p(b0 + 6, y1 - 5, 7, 5, "#4a7ab0"), s.p(b0 + 6, y1 - 5, 7, 1, "#8ab8e0");
    else plate(b0 + 4, y1 - 8, 6, 8, "#4a5a6c"), s.g(b0 + 6, y1 - 6, 2, 1, "#39ff88");
  });
  // ---- l'androne
  const mat: C = ["#c0a888", "#a8b0a0", "#b8a8a8", "#c8b890"][seed % 4]!;
  inside({ x0: H0, x1: H1, y0, y1: y1 + 2 }, "#ffe8c8", 0.72, () => {
    const n = H1 - H0;
    s.plaster(H0, y0, n, TALL, mat, 0.04, seed), s.p(H0, y1 - 13, n, 13, "#6a4a40"), s.p(H0, y1 - 14, n, 1, "#c8a060");
    for (let x = H0 + 5; x < H1; x += 9) s.p(x, y1 - 12, 1, 11, "#4a322c"), s.p(x + 1, y1 - 12, 1, 11, "#8a6454");
    if (w === "murale") mural(s, S0, y0 - 4, 14, TALL - 9, seed);
    for (let x = H0; x < H1; x += 1) s.p(x, y1, 1, 2, Math.floor((x - H0) / 4) % 2 ? "#e8e0d0" : "#4a4450");
    s.p(S0 + 6, y0, 1, 4, "#1c1824"), s.g(S0 + 3, y0 + 4, 7, 4, "#fff0c8"), s.lamp(S0 + 6, y0 + 9, n * 0.62, "#ffd898", 0.62), s.lamp(S0 + 6, y0 + 6, 16, "#fff0d0", 0.5);
    // le scale partono da qui
    flights(s, S0, y1, y0 - 4, mat);
    const X = S1 - 11;
    s.p(X, y0 - 4, 10, TALL + 4, "#2a2834"), s.p(X, y0 - 4, 1, TALL + 4, "#7a8090"), s.p(X + 9, y0 - 4, 1, TALL + 4, "#4a5060");
    // le cassette della posta: una per appartamento
    const mx = H1 - 16;
    for (let k = 0; k < FLATS; k += 1) { const x = mx + (k % 2) * 7; const y = y1 - 30 + (k >> 1) * 3; s.p(x, y, 6, 2, "#a8803c"), s.p(x, y, 6, 1, "#e0b860"), s.p(x + 2, y + 1, 2, 1, "#3a2c20"); }
    // il portone
    const px = H0 + 1;
    if (w === "portone") {
      s.p(px - 1, y1 - 29, 14, 29, "#2a303c"), s.box(px, y1 - 28, 12, 28, "#7a8898", 0.3), s.p(px + 1, y1 - 20, 10, 1, "#4a5464"), s.p(px + 1, y1 - 10, 10, 1, "#4a5464");
      for (const y of [25, 17, 13, 7, 3]) s.dot(px + 1, y1 - y, "#d8e0ec"), s.dot(px + 10, y1 - y, "#d8e0ec");
      s.disc(px + 6, y1 - 15, 2.4, 2.4, "#d8b058"), s.dot(px + 6, y1 - 15, "#4a3a1c"), s.p(px + 8, y1 - 24, 6, 2, "#d8dce8"), s.p(px + 8, y1 - 6, 6, 2, "#d8dce8"), s.g(px + 4, y1 - 24, 3, 1, "#39ff88"), s.p(px + 14, y1 - 22, 3, 5, "#22242e"), s.g(px + 15, y1 - 21, 1, 1, "#ff3355");
    } else s.p(px - 1, y1 - 28, 13, 28, "#3a2a24"), s.box(px, y1 - 27, 11, 27, "#7a4a30", 0.3), s.g(px + 2, y1 - 25, 7, 10, day > 0.4 ? "#c8dce8" : "#4a5a8a", 200), s.p(px + 5, y1 - 25, 1, 10, "#5a3424"), s.p(px + 2, y1 - 11, 7, 8, "#6a3c28"), s.p(px + 9, y1 - 14, 1, 3, "#ffd880");
    // la libreria, o la bacheca con gli avvisi
    const lx = H1 - 16 - (hall > 34 ? 18 : 0);
    if (w === "libri") {
      const at = hall > 34 ? lx : H0 + 14;
      const m = hall > 34 ? 15 : Math.max(8, S0 - H0 - 13);
      s.box(at, y1 - 26, m, 26, "#5a3424", 0.3);
      for (let k = 0; k < 4; k += 1) { s.p(at + 1, y1 - 25 + k * 6, m - 2, 5, "#1a1218"); for (let a = 0; a < m - 2; a += 1) { const h = 3 + Math.floor(grain(a, k, seed) * 2.6); s.p(at + 1 + a, y1 - 20 + k * 6 - h, 1, h, ["#c84838", "#4a7ab0", "#5a9a6a", "#e0b048", "#d8d0c0", "#7a5ab0"][Math.floor(grain(a >> 1, k + 5, seed) * 6)]!); } }
      s.lamp(at + m / 2, y1 - 24, 18, "#ffe0a0", 0.5);
    } else if (S0 - H0 > 24) s.box(H0 + 16, y1 - 29, Math.min(14, S0 - H0 - 18), 11, "#b08850", 0.25), [["#f4f0e4", 1, 2, 4], ["#ffe88a", 6, 1, 4], ["#f0b8c8", 3, 6, 3]].forEach(([c, a, b, m]) => s.p(H0 + 17 + (a as number), y1 - 28 + (b as number), m as number, 3, c as C));
    if (night > 0.3) s.shade(H0, y0, n, 3, 0.8);
  });
  for (const x of [c1, H1]) s.p(x, y0, 2, TALL, "#5a5460"), s.p(x, y1 - 22, 2, 22, "#6a4a34");
  // chi guarda se c'è posta
  if (e.v.hour > 7 && e.v.hour < 22) e.men.push({ x: H1 - 21, y: y1, pose: Math.floor(v.hour) % 2 ? "read" : "talk", dir: 1, seed: (seed + Math.floor(v.hour)) % 89, who: null });
  hits.push({ id: "work", x: H0, y: y0 - 1, w: H1 - H0, h: TALL + 4 }, { id: "work", x: c0, y: y0 - 1, w: c1 - c0, h: TALL + 4 }, { id: "work", x: b0, y: y0 - 1, w: b1 - b0, h: TALL + 4 }, { id: "work", x: B0, y: 0, w: B1 - B0, h: ROOF });
  void wall;
}

// ------------------------------------------------------------------ il marciapiede e il tempo
function street(s: Pix, e: { W: number; v: BlockView; B0: number; B1: number; live: Live[]; over: Live[]; men: Man[]; sky: Sky; night: number; snow: boolean }) {
  const { W, snow, over, B0, B1, night } = e;
  const y = GROUND + 4;
  s.p(0, GROUND, B0, 4, "#6a6e7c"), s.p(B1, GROUND, W - B1, 4, "#6a6e7c");
  s.p(0, y, W, 3, snow ? "#dce6f4" : "#8a8e9c"), s.p(0, y, W, 1, snow ? "#ffffff" : "#b0b4c0"), s.p(0, y + 3, W, 1, "#5a5e6c"), s.p(0, y + 4, W, 2, "#2c303c");
  for (let x = 3; x < W; x += 14) s.p(x, y, 1, 3, snow ? "#c0cce0" : "#6a6e7c");
  if (night > 0.3) s.lamp(B0 < 6 ? 0 : B0 / 2, y, 34, "#ffd090", 0.9, 0.5), s.lamp(W, y, 34, "#ffd090", 0.9, 0.5);
  // ogni tanto passa qualcuno, davanti a tutto: in ogni città persone diverse
  const who = hash(e.v.city) % 97;
  over.push((t) => {
    const span = W + 420;
    const n = Math.floor(t / 85 / span);
    const x = ((t / 85) % span) - 20;
    if (x > W + 16) return;
    const back = n % 2 === 1;
    const X = back ? W - x : x;
    person(s, X, GROUND + 9, null, { pose: "walk", frame: Math.floor(t / 125), dir: back ? -1 : 1, seed: (who + n * 17) % 97, depth: 255 });
  });
}
function weather(s: Pix, W: number, w: string, B0: number, B1: number): Live {
  const out = (x: number, y: number) => y < ROOF || x < B0 || x >= B1;
  if (w === "neve")
    return (t) => { s.self = 255; for (let k = 0; k < W * 0.7; k += 1) { const y = (t / (34 + (k % 4) * 9) + grain(k, 1) * BLOCK_H) % BLOCK_H; const x = (grain(k, 2) * W + Math.sin(t / 900 + k) * 4 + W) % W; if (out(x, y)) s.dot(x, y, k % 3 ? "#e8f0ff" : "#ffffff"); } s.self = 0; };
  return (t) => {
    for (let k = 0; k < W * 0.8; k += 1) { const y = (t / 2.6 + grain(k, 1) * BLOCK_H * 3) % (BLOCK_H + 8); const x = (grain(k, 2) * (W + 40) - y * 0.12 + W) % W; for (let j = 0; j < 5; j += 1) if (out(x - j * 0.2, y + j)) s.veil(x - j * 0.2, y + j, 1, 1, "#b8d0f0", 0.42); }
    if (w === "temporale" && t % 9000 < 130) for (let y = 0; y < ROOF; y += 1) for (let x = 0; x < W; x += 1) s.beam(x, y, "#d8e4ff", 0.5);
  };
}
