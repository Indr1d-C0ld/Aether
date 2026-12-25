// La veglia: la strada vera vista dal finestrino di fianco, con dentro il ripiano, gli strumenti montati, le tendine, il gatto.
// Chi bussa riempie il vetro.
import type { Slot, StakeView } from "../../shared/van.ts";
import type { StreetView, Weather } from "../../shared/crowd.ts";
import { isOpen, shopsOf } from "../../shared/shops.ts";
import { cat, closeUp } from "./folk-art.ts";
import { grain, hash, mix, tone, type C, type Pix } from "./pix.ts";
import { car, drawStreet, STREET_H, type Hit } from "./street-art.ts";

type G = Pick<CanvasRenderingContext2D, "createImageData" | "putImageData">;
export const STK_W = 480;
export const STK_H = STREET_H;
export type StakeScene = { v: Pick<StakeView, "city" | "hour" | "folk" | "things" | "knock" | "att" | "low" | "seed" | "turn" | "watt" | "lone">; sky: Weather; day: number; slots: Slot[]; pick: string | null; body: C };
/** Dove si toccano le cose che non sono persone. */
export type StakeHit = Hit;
export function drawStakeout(g: G, q: StakeScene, t: number): StakeHit[] {
  const { v } = q, W = STK_W, H = STK_H;
  const has = (id: string) => q.slots.includes(id as never);
  const view: StreetView = { city: v.city, lone: v.lone, clock: "", hour: v.hour, day: q.day, weather: q.sky, people: v.folk.map((r) => ({ ...r, act: "strada", story: false, trust: 0 })), asleep: 0, working: 0, home: 0, signs: [], all: 0, shops: shopsOf(v.city).slice(0, 4).map((kind) => ({ kind, open: isOpen(kind, v.hour) })) as StreetView["shops"] };
  const sel = v.things.find((x) => x.id === q.pick);
  const extra: StakeHit[] = [];
  const hits = drawStreet(g, W, view, t, sel?.pid ?? null, null, (s: Pix, lots, sky) => {
    const on = sky.night > 0.3, inside = lots.filter((l) => l.x > 24 && l.x + l.w < W - 24);
    const HOUSE = (z: number) => { const l = inside[z % Math.max(1, inside.length)]; return l ? Math.round(l.x + l.w / 2 - 5) : 60 + (z % 5) * 78; };
    const ROOF = (z: number) => inside[z % Math.max(1, inside.length)]?.top ?? 40;
    s.self = 255;
    // una sede: una finestra accesa e cerchiata. Un segnale: le onde sopra un tetto
    for (const x of v.things) {
      const z = hash(x.id + v.seed) >>> 4, hot = x.id === q.pick, c = hot ? "#ffb42a" : "#7ef9ff";
      if (x.k === "sede") { const X = HOUSE(z), Y = Math.min(88, ROOF(z) + 12 + (z % 3) * 9); s.g(X, Y, 11, 13, on ? "#fff0b0" : "#c8ecff"), s.g(X + 5, Y, 1, 13, "#4a5468"); for (const [a, b, w, h] of [[-3, -3, 17, 1], [-3, 15, 17, 1], [-3, -3, 1, 19], [13, -3, 1, 19]] as const) s.g(X + a, Y + b, w, h, c); s.p(X + 3 + Math.sin(t / 900) * 3, Y + 5, 3, 8, "#2a2432"), extra.push({ id: x.id, x: X - 6, y: Y - 6, w: 24, h: 26 }); }
      if (x.k === "segnale") { const X = HOUSE(z + 2) + 9, Y = Math.max(18, ROOF(z + 2) - 12); s.p(X, Y, 1, 14, "#c8d0dc"), s.p(X - 3, Y + 3, 7, 1, "#c8d0dc"); for (let r = 0; r < 3; r += 1) { const R = 4 + ((t / 90 + r * 6) % 18); for (let a = -0.9; a < 0.9; a += 0.14) for (const d of [-1, 1]) R < 17 && s.g(X + d * Math.cos(a) * R, Y + Math.sin(a) * R, 1, 1, c); } extra.push({ id: x.id, x: X - 14, y: Y - 12, w: 28, h: 30 }); }
    }
    s.self = 0;
    if (v.things.some((x) => x.k === "pattuglia")) {
      const x = 60 + ((t / 34) % 420) - 50; car(s, x, 131, "#2a3a6a", "#e8ecf4", "auto", on, 1, t);
      const l = Math.floor(t / 210) % 2; s.g(x + 17, 106, 5, 3, l ? "#4a8aff" : "#1a2a5a"), s.g(x + 23, 106, 5, 3, l ? "#5a1a24" : "#ff4a5a");
      for (let j = -18; j < 18; j += 1) for (let i = -30; i < 30; i += 1) { const d = Math.hypot(i / 1.6, j); if (d < 18) s.beam(x + 22 + i, 108 + j, l ? "#3a7aff" : "#ff3a4a", 0.5 * (1 - d / 18)); }
    }
    // chi bussa sta davanti a tutto il resto della strada
    if (v.knock) {
      s.self = 0;
      for (let y = 0; y < H; y += 1) s.veil(0, y, W, 1, "#0a0c18", 0.28);
      const who = v.knock.who;
      // più luce sul volto: viene dalla lampadina qui dentro
      const [r0, g0, b0] = [s.lr.slice(), s.lg.slice(), s.lb.slice()]; s.lr.fill(1), s.lg.fill(0.94), s.lb.fill(0.86);
      s.near = 255, closeUp(s, 240, 154, who ? { face: who.face } : null, { pose: "talk", frame: Math.floor(t / 240), dir: 1, seed: 7 });
      s.lr.set(r0), s.lg.set(g0), s.lb.set(b0);
      const k = Math.floor(t / 190) % 7 < 3 ? 2 : 0; s.self = 255, s.p(264 - k, 112, 7, 22, "#4a5674"), s.p(264 - k, 112, 1, 22, "#6a7898"), s.disc(267 - k, 108 - k, 5, 4.4, "#c89878"), s.disc(266 - k, 107 - k, 4, 3, "#e0b090"); for (let i = 0; i < 4; i += 1) s.p(263 - k + i * 2, 106 - k, 1, 3, "#a87860"); if (k) for (let i = 0; i < 6; i += 1) s.g(266 + Math.cos(i * 1.05) * 11, 105 + Math.sin(i * 1.05) * 10, 2, 1, "#fff0c0"); s.self = 0;
    }
    // ------------------------------------------------ dentro: il telaio del finestrino, arrotondato
    const lamp = v.low ? 0.5 : 1, inA = mix("#1a1826", q.body, 0.12), inB = mix("#2c2836", "#ffb870", 0.1 * lamp);
    const L = 22, R = W - 22, T = 12, B = 132, rad = 15;
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const dx = Math.max(L + rad - x, x - (R - rad), 0), dy = Math.max(T + rad - y, y - (B - rad), 0), d = Math.hypot(dx, dy) - rad;
      if (d < -1.6) { if (((x + y * 0.9) % 190 < 11 || (x + y * 0.9) % 190 > 180) && x < 190) s.beam(x, y, "#ffffff", 0.05); continue; }
      if (d < 0) { s.g(x, y, 1, 1, "#0c0b12"); continue; }
      s.g(x, y, 1, 1, d < 3 ? tone(inB, 0.22) : d < 4 ? "#121019" : tone(y > B ? inB : inA, (grain(x >> 1, y >> 1, 4) - 0.5) * 0.12 + (y < T ? -0.2 : 0)));
    }
    s.self = 255;
    for (let i = 0; i < 8; i += 1) s.disc(L + 40 + i * 58, 5, 1.4, 1.4, "#4a4658");
    // le tendine, se ci sono
    if (has("tendina")) for (const side of [0, 1]) for (let i = 0; i < 40; i += 1) { const e = Math.sin(i / 2.1), w = 40; if (i > w) break; s.p(side ? W - 1 - 16 - i : 16 + i, 10, 1, 112 - (i * i) / 60 + e, tone("#4a7a6a", e * 0.17 - 0.22 + (i > 36 ? -0.2 : 0))); }
    s.p(12, 8, W - 24, 2, has("tendina") ? "#c8a050" : "#3a3648");
    // il ripiano di legno, con le cose di chi veglia
    s.wood(0, 143, W, 17, "#6a4630", { vert: false, step: 6, seed: 7 }), s.p(0, 143, W, 1, "#b8845a"), s.p(0, 142, W, 1, "#0c0b12");
    const Y = 144;
    s.p(196, Y - 1, 40, 11, "#f0e8d0"), s.p(196, Y - 1, 40, 1, "#ffffff"), s.p(215, Y - 1, 1, 11, "#b8a888"); for (let i = 0; i < Math.min(7, v.turn); i += 1) s.p(199 + (i > 3 ? 19 : 0), Y + 1 + (i % 4) * 2, 9 + ((v.seed >> i) % 5), 1, "#5a5668"); s.line(238, Y + 8, 250, Y - 2, "#e8a030");
    s.cyl(60, Y - 26, 11, 28, "#a83a34"), s.p(60, Y - 26, 11, 3, "#d8dce4"), s.p(60, Y - 14, 11, 2, "#f0d890"), s.box(76, Y - 7, 9, 9, "#d8d0c0", 0.3), s.p(77, Y - 7, 7, 1, "#4a2a1a");
    s.self = 0; for (let i = 0; i < 3; i += 1) { const k = (t / 2500 + i / 3) % 1; s.fogDisc(80 + Math.sin(k * 6 + i) * 3, Y - 9 - k * 20, 1.4 + k * 3, "#e8e4f0", 0.34 * (1 - k)); } s.self = 255;
    if (has("scanner") || has("bobine")) { s.box(104, Y - 21, 40, 22, "#3a4250", 0.3), s.p(108, Y - 17, 21, 8, "#10281a"); for (let i = 0; i < 21; i += 1) s.dot(108 + i, Y - 13 + Math.sin(i * 0.8 + t / 100) * 3 * grain(i, Math.floor(t / 150)), "#5aff8a"); s.disc(137, Y - 13, 3, 3, "#c8ccd8"); for (let i = 0; i < 5; i += 1) s.dot(109 + i * 5, Y - 4, i % 2 ? "#ffb42a" : "#c83a3a"); }
    else s.disc(118, Y, 9, 3, "#22242e"), s.disc(136, Y, 9, 3, "#22242e"), s.sag(118, Y - 2, 136, Y - 2, -9, "#5a5e6c");
    if (has("tele") || has("cono") || has("camera")) s.tube(262, Y - 16, 34, 13, "#2a2c38"), s.tube(294, Y - 18, 7, 17, "#3a3c4a"), s.p(299, Y - 16, 2, 13, "#7ac8f0"), s.box(250, Y - 19, 15, 18, "#1c1e28", 0.3), s.p(278, Y - 16, 2, 13, "#e04a4a");
    else s.box(262, Y - 13, 22, 13, "#2a2c38", 0.3), s.disc(273, Y - 7, 5, 5, "#4a4e5e"), s.disc(273, Y - 7, 3, 3, "#7ac8f0"), s.p(265, Y - 15, 6, 2, "#5a5e6c");
    if (has("monitor")) { s.box(326, Y - 30, 40, 31, "#3a3e4e", 0.3); const c = ["#4ac8e0", "#5ae08a", "#8a9aff"][Math.floor(t / 2600) % 3]!; s.p(330, Y - 26, 32, 21, tone(c, -0.62)); for (let i = 0; i < 32; i += 1) { const h = 3 + grain(i >> 3, Math.floor(t / 2600)) * 11; s.p(330 + i, Y - 5 - h, 1, h, tone(c, -0.3)); } const w = (t / 130) % 40; w < 30 && s.p(330 + w, Y - 9, 2, 4, "#e8fff8"); s.p(330, Y - 26 + (Math.floor(t / 70) % 21), 32, 1, tone(c, -0.1)); }
    if (has("piante")) for (let i = 0; i < 9; i += 1) s.line(420, Y - 7, 420 + Math.cos(-2.9 + i * 0.32) * 17, Y - 9 + Math.sin(-2.9 + i * 0.32) * 13, ["#3f8a44", "#6ab058"][i % 2]!); if (has("piante")) s.box(414, Y - 7, 12, 8, "#c86a4a", 0.3);
    if (has("periscopio")) s.cyl(392, 0, 10, 104, "#b08a48"), s.box(384, 98, 26, 13, "#8a6a34", 0.3), s.disc(384, 104, 4, 4, "#1a1c26"), s.disc(384, 104, 2, 2, "#7ef9ff");
    s.self = 0;
    s.self = 255;
    if (has("gatto")) cat(s, 170, Y, "#d88a4a", Math.floor(t / 9000) % 3 !== 1, Math.sin(t / 620));
    if (v.things.some((x) => x.k === "gatto")) { cat(s, 330 + Math.sin(t / 2600) * 12, B + 9, ["#6a6478", "#c8c4bc", "#a8845a"][v.seed % 3]!, false, Math.sin(t / 300)); const id = v.things.find((x) => x.k === "gatto")!.id; extra.push({ id, x: 306, y: B - 6, w: 50, h: 20 }); }
    s.self = 0;
    // la spia della batteria, e l'attenzione che arrossa i bordi
    s.g(24, 150, 26, 5, "#121019"); for (let i = 0; i < 6; i += 1) s.g(25 + i * 4, 151, 3, 3, i * 3 < v.watt ? (v.watt < 5 ? "#ff5a4a" : "#4affa0") : "#2a2636");
    if (v.att > 45) { const k = ((v.att - 45) / 55) * 0.42 * (0.7 + 0.3 * Math.sin(t / 260)); for (let y = 0; y < H; y += 1) for (let i = 0; i < 40; i += 1) s.beam(i, y, "#ff2a3a", k * (1 - i / 40)), s.beam(W - 1 - i, y, "#ff2a3a", k * (1 - i / 40)); }
  });
  const out = [...extra];
  for (const h of hits) { const x = v.things.find((q2) => q2.pid === h.id); if (x) out.push({ ...h, id: x.id }); }
  return out;
}
