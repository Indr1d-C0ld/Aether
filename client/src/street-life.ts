// Le scenette del marciapiede: chi suona, chi dipinge, il carretto, i piccioni, i ragazzi. Dipendono dalla città,
// dall'ora e dal tempo, e ogni due ore cambiano. Sono sfondo: non si toccano e non promettono nulla.
import { person, stamp, under, type Kit } from "./folk-art.ts";
import { hash, tone, type C, type Pix } from "./pix.ts";
import type { Town } from "./towns-art.ts";

export type Spot = { y: number; f: () => void };
/** Quello che passa per strada adesso, e dove: lo riconosce chi fotografa (client/src/photo-art.ts). */
export type Mark = { tag: string; x: number; y: number; w: number; h: number };
export const marks: Mark[] = [];
const mark = (tag: string, x: number, y: number, w: number, h: number) => { marks.push({ tag, x: x - w / 2, y: y - h, w, h }); };
type Sort = "musica" | "piccioni" | "carretto" | "pallone" | "skate" | "pittura" | "scopa" | "carrozzina";

/** Un ragazzo, alto diciotto. */
function kid(s: Pix, x: number, y: number, z: number, frame: number, dir: number, how: "sta" | "corre" | "tira" | "skate") {
  const f = how === "corre" ? ((frame % 4) + 4) % 4 : how === "tira" ? frame & 1 : 0;
  stamp(s, `kid${z % 24}${how}${f}`, x, y, dir < 0, (q, X, Y) => {
    const skin = [["#e8b896", "#b88468"], ["#c08a64", "#8c5c40"], ["#8c5a3c", "#5c3826"], ["#f0cca8", "#c49880"]][z % 4]!;
    const hair = ["#2a1e20", "#6a4028", "#c8963c", "#a8442c", "#1c1824"][z % 5]!;
    const top = ["#e8443c", "#3c8cd8", "#f0b42c", "#4cb06a", "#a85cc8", "#f07830"][z % 6]!;
    const low = ["#2c3a64", "#4a3a34", "#3c5a8c"][z % 3]!;
    const p = (i: number, j: number, w: number, h: number, c: C) => q.p(X + i, Y - j, w, h, c);
    const st = how === "corre" ? [[3, -2], [1, 0], [-1, 3], [1, 1]][f]! : how === "tira" ? (f ? [4, -1] : [-3, 1]) : how === "skate" ? [2, -2] : [0, 1];
    const lift = how === "corre" && f % 2 ? 1 : how === "tira" ? 1 : 0;
    q.line(X, Y - 6, X + st[1]!, Y - 2, tone(low, -0.3), 2), p(st[1]!, 1, 3, 1, "#a8b0c8");
    q.line(X, Y - 6, X + st[0]!, Y - 2 - lift, low, 2), p(st[0]!, 1 + lift, 3, 1, "#f0f4ff");
    p(-2, 11, 5, 5, top), p(-2, 11, 1, 5, tone(top, -0.3)), p(2, 11, 1, 4, tone(top, 0.2)), p(-1, 9, 3, 1, "#f4f0e0");
    if (how === "corre" || how === "skate") q.line(X - 2, Y - 10, X - 4, Y - 8, tone(top, -0.2)), q.dot(X - 5, Y - 7, skin[1]!), q.line(X + 2, Y - 10, X + 4, Y - 9, top), q.dot(X + 5, Y - 9, skin[0]!);
    else q.line(X - 1, Y - 10, X - 1, Y - 7, tone(top, -0.2)), q.dot(X - 1, Y - 6, skin[1]!);
    p(-3, 17, 7, 6, skin[0]!), p(-3, 13, 1, 2, skin[1]!), p(-1, 12, 4, 1, skin[1]!), p(-3, 18, 6, 2, hair), p(-3, 17, 2, 4, hair), p(-2, 19, 4, 1, tone(hair, 0.2)), q.dot(X + 1, Y - 15, "#120e18"), q.dot(X + 3, Y - 15, "#120e18");
    if (z % 2) p(-4, 16, 1, 6, hair), p(-4, 14, 2, 1, "#ff5c9c"); // la codina
    else if (z % 3 === 0) p(-3, 19, 7, 2, tone(top, -0.2)), p(3, 17, 3, 1, tone(top, -0.4)); // il berretto
  });
}
/** Un piccione: a terra becca, in aria batte le ali. */
function pigeon(s: Pix, x: number, y: number, fly: number, peck: boolean, dir: number, z: number) {
  const c = ["#8a92a8", "#6a7288", "#b8b4b0"][z % 3]!;
  stamp(s, `piccione${z % 3}${fly}${peck}`, x, y, dir < 0, (q, X, Y) => {
    const p = (i: number, j: number, w: number, h: number, k: C) => q.p(X + i, Y - j, w, h, k);
    if (fly) return p(-2, 3, 5, 2, c), p(3, 4, 2, 2, tone(c, -0.2)), q.dot(X + 5, Y - 3, "#e8a03c"), p(-3, 3, 1, 1, "#3a4058"), fly === 1 ? p(-1, 7, 3, 4, tone(c, 0.2)) : p(-1, 1, 3, 3, tone(c, -0.15));
    p(-2, 3, 5, 2, c), p(-3, 3, 2, 1, "#3a4058"), p(-1, 3, 2, 1, tone(c, 0.2)), q.dot(X, Y, "#e06a5c");
    if (peck) p(3, 2, 2, 2, "#4a7a6c"), q.dot(X + 5, Y - 1, "#e8a03c");
    else p(2, 5, 2, 3, "#4a7a6c"), q.dot(X + 4, Y - 4, "#e8a03c"), q.dot(X + 3, Y - 5, tone(c, -0.3)), q.dot(X + 2, Y - 3, "#8a5c98");
  });
}

const SORTS: [Sort, (h: number, dry: boolean, w: string) => boolean][] = [
  ["musica", (h, dry) => dry && h >= 10 && h < 23.5],
  ["piccioni", (h, _dry, w) => w !== "temporale" && h >= 6.5 && h < 19.5],
  ["carretto", (h, _dry, w) => w !== "temporale" && h >= 9.5 && h < 23.5],
  ["pallone", (h, dry) => dry && h >= 14 && h < 20],
  ["skate", (h, dry) => dry && h >= 13 && h < 22],
  ["pittura", (h, dry, w) => dry && w !== "vento" && h >= 8 && h < 18.5],
  ["scopa", (h) => h >= 4.5 && h < 8.5 || h >= 22.5],
  ["carrozzina", (h, dry) => dry && h >= 8.5 && h < 19],
];

/** Il giorno di laggiù, contato dall'inizio: cambia alla mezzanotte della città, non alla nostra. */
export const localDate = (hour: number, now = Date.now()) => Math.floor((now / 3_600_000 - hour + 12) / 24);

/** Le scenette di adesso, da mettere in fila con chi cammina. Cambiano ogni due ore e ogni giorno (`day` lo fissa, per le prove). */
export function streetLife(s: Pix, v: { city: string; hour: number; weather: string; day?: number }, town: Town, W: number, base: number, t: number, on: boolean): Spot[] {
  const dry = v.weather !== "pioggia" && v.weather !== "temporale" && v.weather !== "neve";
  const turn = `${v.day ?? localDate(v.hour)}.${Math.floor(v.hour / 2)}.`;
  const now = SORTS.filter(([, ok]) => ok(v.hour, dry, v.weather)).map(([k]) => k).sort((a, b) => (hash(`${v.city}${turn}${a}`) % 997) - (hash(`${v.city}${turn}${b}`) % 997));
  const n = Math.min(now.length, Math.max(1, Math.round(W / 170)));
  const out: Spot[] = [];
  const cold = v.weather === "neve";
  for (let i = 0; i < n; i += 1) {
    const kind = now[i]!;
    const z = hash(`${kind}${v.city}${turn}`);
    const x = Math.round(((i + 0.3 + ((z % 100) / 100) * 0.4) / n) * W);
    const kit: Kit = { hat: cold ? "wool" : null };
    const add = (y: number, f: () => void) => out.push({ y, f });
    if (kind === "musica") {
      mark("musica", x, base + 9, 22, 34);
      add(base + 8, () => {
        under(s, x, base + 8), person(s, x, base + 8, null, { pose: "guitar", frame: Math.floor(t / 210), seed: 60 + (z % 20), kit });
        stamp(s, "custodia", x + 17, base + 11, false, (q, X, Y) => { q.p(X - 7, Y - 3, 15, 4, "#2a1c1c"), q.p(X - 6, Y - 2, 13, 2, "#8c2c40"), q.p(X - 8, Y - 9, 15, 6, "#3a2828"), q.p(X - 7, Y - 8, 13, 4, "#6a2030"), q.p(X - 8, Y - 9, 15, 1, "#5a4038"); for (const [a, c] of [[-4, "#ffd23d"], [-1, "#d8dce8"], [1, "#ffd23d"], [4, "#c88a3c"], [2, "#e8c050"]] as const) q.dot(X + a, Y - 2 + (a & 1), c); });
        // le note salgono e si spengono
        for (let k = 0; k < 3; k += 1) { const u = ((t / 1900 + k / 3) % 1); const X = Math.round(x + 8 + k * 5 + Math.sin(u * 7 + k) * 3); const Y = Math.round(base - 14 - u * 24); const c = ["#ffd23d", "#ff7ab8", "#7ae0ff"][k]!; if (u < 0.86) s.g(X, Y, 1, 4, c), s.g(X - 2, Y + 3, 2, 2, c), k === 1 ? (s.g(X + 3, Y - 1, 1, 4, c), s.g(X + 1, Y + 2, 2, 2, c), s.g(X, Y - 1, 4, 1, c)) : s.g(X + 1, Y, 1, 2, c); }
      });
      if (n > 1) add(base + 6, () => (under(s, x + 36, base + 6), person(s, x + 36, base + 6, null, { pose: "stand", dir: -1, seed: 80 + (z % 15), kit })));
    } else if (kind === "piccioni") {
      mark("piccioni", x, base + 13, 46, 14);
      // beccano, si alzano tutti insieme quando qualcuno si avvicina, fanno un giro e tornano
      for (let k = 0; k < 7; k += 1) {
        const q = hash(`p${k}${z}`);
        const px = x + ((q % 44) - 22);
        const py = base + 4 + ((q >>> 6) % 9);
        const c = (t / 1000 + (z % 23)) % 26;
        const off = k * 0.09;
        add(py, () => {
          if (c < 17 + off || c > 25) return pigeon(s, px + (Math.floor(t / 2600 + k) % 3), py, 0, Math.sin(t / 260 + k * 2) > 0.2, q % 2 ? 1 : -1, q);
          const u = c < 21 ? (c - 17 - off) / 4 : 1 - (c - 21) / 4;
          const up = Math.sin(Math.max(0, Math.min(1, u)) * 1.57);
          const wing = Math.floor(t / 70 + k) % 2 ? 1 : 2;
          pigeon(s, px + (c < 21 ? up * 60 : -up * 46) * (z % 2 ? 1 : -1), py - up * (64 + k * 7), wing, false, (c < 21 ? 1 : -1) * (z % 2 ? 1 : -1), q);
        });
      }
    } else if (kind === "carretto") {
      mark("carretto", x + 8, base + 9, 38, 48);
      const asia = town.script === "jp" || town.script === "cn" || town.script === "kr";
      const what = cold || (!asia && v.hour >= 17.5) ? "castagne" : asia ? "ramen" : v.weather === "sereno" || v.weather === "afa" ? "gelati" : "panini";
      const [c1, c2] = { castagne: ["#8c3a28", "#e8b45c"], ramen: ["#a82c34", "#f0e4c8"], gelati: ["#f0a0c0", "#f8f4ec"], panini: ["#d8a02c", "#d84a34"] }[what] as [string, string];
      add(base + 5, () => (person(s, x - 4, base + 5, null, { pose: "stand", seed: 100 + (z % 12), kit: { coat: "grembiule", hat: what === "ramen" || what === "panini" ? "cook" : cold ? "wool" : "cap" } })));
      add(base + 9, () => {
        under(s, x + 8, base + 9, 16);
        stamp(s, `carro${what}`, x + 8, base + 9, false, (q, X, Y) => {
          const p = (i: number, j: number, w: number, h: number, c: C) => q.p(X + i, Y - j, w, h, c);
          p(-15, 38, 1, 24, "#8a929e"), p(15, 38, 1, 24, "#6a7280");
          for (let k = 0; k < 9; k += 1) p(-18 + k * 4, 43, 4, 5, k % 2 ? c2 : c1), p(-18 + k * 4, 38, 4, 2, tone(k % 2 ? c2 : c1, -0.18)), p(-17 + k * 4, 36, 2, 1, tone(k % 2 ? c2 : c1, -0.3));
          p(-18, 43, 36, 1, tone(c2, 0.2)), p(-14, 45, 28, 2, tone(c1, 0.1));
          p(-16, 18, 32, 13, c1), p(-16, 18, 32, 1, tone(c1, 0.35)), p(-16, 6, 32, 1, tone(c1, -0.4)), p(-16, 17, 1, 12, tone(c1, -0.25)), p(15, 17, 1, 12, tone(c1, -0.35)), p(-18, 20, 36, 2, "#d8dce4"), p(-18, 18, 36, 1, "#8a929e"), p(-13, 15, 26, 7, tone(c1, -0.16));
          if (what === "gelati") for (let k = 0; k < 3; k += 1) p(-9 + k * 8, 14, 3, 2, ["#ff8ab8", "#fff0c8", "#9ae0a8"][k]!), p(-9 + k * 8, 12, 3, 1, "#d8a060"), q.dot(X - 8 + k * 8, Y - 11, "#d8a060"), q.dot(X - 8 + k * 8, Y - 10, "#b87c40"), p(-12 + k * 9, 22, 6, 2, ["#ff8ab8", "#fff0c8", "#a8683c"][k]!);
          if (what === "castagne") p(-8, 24, 17, 4, "#3a3440"), p(-7, 25, 15, 1, "#ff7a2c"), [-6, -3, -2, 1, 2, 5].forEach((k) => p(k, 26, 2, 1, "#6a3420")), p(-3, 14, 7, 1, "#8c4a28"), p(-4, 13, 9, 3, "#7a3c20"), p(-3, 10, 7, 1, "#d8b080"), p(0, 15, 1, 1, "#d8b080"), p(-2, 13, 2, 1, "#c87c48");
          if (what === "ramen") p(-8, 26, 8, 6, "#8a929e"), p(-8, 26, 8, 1, "#d8dce4"), p(3, 23, 7, 3, "#f0f0f0"), p(3, 23, 7, 1, "#d84a34"), p(4, 24, 5, 1, "#f0d080"), p(-6, 14, 12, 4, "#f0e4c8"), p(-4, 13, 8, 1, "#d84a34"), p(-12, 36, 5, 8, "#e8382c"), p(-12, 36, 5, 1, "#2a1c1c"), p(-12, 29, 5, 1, "#2a1c1c"), p(-10, 34, 1, 4, "#ffd8a0");
          if (what === "panini") p(-9, 23, 9, 3, "#d8903c"), p(-8, 24, 7, 1, "#b8382c"), p(3, 25, 2, 5, "#d83a2c"), p(6, 25, 2, 5, "#f0c02c"), p(-7, 14, 14, 4, "#d8903c"), p(-6, 13, 12, 2, "#b8382c"), q.dot(X - 3, Y - 13, "#f0c02c"), q.dot(X + 1, Y - 12, "#f0c02c"), q.dot(X + 4, Y - 13, "#f0c02c");
          for (const a of [-9, 9]) q.disc(X + a, Y - 3, 3, 3, "#1c1a24"), q.ring(X + a, Y - 3, 2, 2, "#8a929e"), q.dot(X + a, Y - 3, "#d8dce4");
        });
        if (what !== "gelati") for (let k = 0; k < 4; k += 1) { const u = (t / 60 + k * 9) % 36; s.veil(x + 6 + Math.sin(u / 5 + k) * 2, base - 18 - u * 0.5, 2 + u / 14, 2, "#e8ecf4", 0.4 * (1 - u / 36)); }
        if (on) for (let a = -14; a <= 14; a += 1) for (let b = 0; b < 16; b += 1) s.beam(x + 8 + a, base - 26 + b, "#ffd890", 0.3 * (1 - b / 16) * (1 - Math.abs(a) / 18));
      });
      add(base + 10, () => (under(s, x + 34, base + 10), person(s, x + 34, base + 10, null, { pose: Math.floor(t / 5000) % 2 ? "cup" : "stand", dir: -1, seed: 30 + (Math.floor(t / 40000 + z) % 30), kit })));
    } else if (kind === "pallone") {
      mark("pallone", x, base + 10, 50, 24);
      const T = 1500;
      const u = (t % T) / T;
      const go = Math.floor(t / T) % 2 ? 1 : -1;
      const bx = x + go * (-17 + 34 * u);
      add(base + 9, () => (under(s, x - 20, base + 9, 4), kid(s, x - 20, base + 9, z, go > 0 && u < 0.22 ? 1 : 0, 1, go > 0 && u < 0.3 ? "tira" : "sta")));
      add(base + 9, () => (under(s, x + 20, base + 9, 4), kid(s, x + 20, base + 9, z >>> 5, go < 0 && u < 0.22 ? 1 : 0, -1, go < 0 && u < 0.3 ? "tira" : "sta")));
      add(base + 10, () => { const by = base + 9 - Math.abs(Math.sin(u * Math.PI)) * 9; under(s, bx, base + 10, 3, 0.3), stamp(s, `palla${Math.floor(t / 120) % 2}`, bx, by, false, (q, X, Y) => (q.disc(X, Y - 2, 2, 2, "#f4f6fc"), q.dot(X, Y - 2, "#22202c"), q.dot(X + (Math.floor(t / 120) % 2 ? 2 : -2), Y - 3, "#22202c"), q.dot(X, Y, "#a8b0c4"))); });
    } else if (kind === "skate") {
      const T = 15000;
      const u = ((t + z) % T) / T;
      const dir = Math.floor((t + z) / T) % 2 ? 1 : -1;
      const sx = dir > 0 ? -20 + u * (W + 40) : W + 20 - u * (W + 40);
      const jump = Math.max(0, Math.sin(((t + z) % 2600) / 2600 * Math.PI * 6)) * (((t + z) % 2600) < 433 ? 9 : 0);
      mark("skate", sx, base + 11, 18, 34);
      add(base + 11, () => { under(s, sx, base + 11, 6), stamp(s, "tavola", sx, base + 11 - jump, dir < 0, (q, X, Y) => (q.p(X - 6, Y - 2, 13, 1, "#d84a8c"), q.dot(X - 7, Y - 3, "#d84a8c"), q.dot(X + 7, Y - 3, "#d84a8c"), q.p(X - 5, Y - 1, 2, 2, "#f0f0e0"), q.p(X + 4, Y - 1, 2, 2, "#f0f0e0"))), kid(s, sx, base + 8 - jump, z >>> 3, 0, dir, "skate"); });
    } else if (kind === "pittura") {
      mark("pittura", x + 8, base + 8, 34, 34);
      add(base + 7, () => {
        under(s, x, base + 7), under(s, x + 17, base + 7, 5);
        stamp(s, `tela${z % 3}`, x + 17, base + 8, false, (q, X, Y) => {
          q.line(X - 5, Y, X, Y - 27, "#8c6438"), q.line(X + 5, Y, X + 1, Y - 27, "#6a4828"), q.p(X - 7, Y - 11, 15, 1, "#a87c48");
          q.p(X - 7, Y - 25, 15, 14, "#f4f0e4"), q.p(X - 6, Y - 24, 13, 12, ["#7ac0e8", "#f0a068", "#b8a8e0"][z % 3]!), q.p(X - 6, Y - 16, 13, 4, "#5a8a5c"), q.p(X - 4, Y - 20, 3, 6, "#c8785c"), q.p(X, Y - 22, 3, 8, "#e0c090"), q.p(X + 4, Y - 18, 2, 4, "#a85c4c"), q.dot(X + 4, Y - 22, "#fff4c0"), q.p(X + 7, Y - 25, 1, 14, "#b8b0a0");
        });
        person(s, x, base + 7, null, { pose: "brush", frame: Math.floor(t / 420), seed: 120 + (z % 12), kit: { hat: z % 2 ? "wool" : null } });
      });
    } else if (kind === "scopa") {
      const sx = x + Math.sin(t / 9000) * 16;
      mark("scopa", sx, base + 8, 20, 32);
      add(base + 8, () => (under(s, sx, base + 8), person(s, sx, base + 8, null, { pose: "sweep", frame: Math.floor(t / 260), dir: Math.cos(t / 9000) > 0 ? 1 : -1, seed: 140 + (z % 9), kit: { coat: "gilet", hat: "cap" } })));
    } else {
      const T = 62000;
      const dir = z % 2 ? 1 : -1;
      const u = ((t + (z % 9000) + T * 0.4) % T) / T;
      const sx = dir > 0 ? -30 + u * (W + 60) : W + 30 - u * (W + 60);
      mark("carrozzina", sx + dir * 8, base + 8, 34, 32);
      add(base + 7, () => {
        under(s, sx, base + 7), under(s, sx + dir * 16, base + 7, 6);
        const c = ["#3c6ca8", "#b84a5c", "#4a8c6c"][z % 3]!;
        stamp(s, `culla${z % 3}`, sx + dir * 16, base + 8, dir < 0, (q, X, Y) => {
          q.line(X - 9, Y - 14, X - 4, Y - 9, "#8a929e"), q.line(X - 5, Y - 6, X + 5, Y - 2, "#8a929e"), q.line(X + 5, Y - 6, X - 5, Y - 2, "#8a929e");
          q.p(X - 6, Y - 11, 13, 5, c), q.p(X - 5, Y - 6, 11, 1, tone(c, -0.35)), q.p(X - 6, Y - 11, 13, 1, tone(c, 0.3)), q.p(X + 1, Y - 16, 6, 5, c), q.p(X + 2, Y - 17, 4, 1, tone(c, 0.2)), q.p(X + 4, Y - 16, 1, 5, tone(c, -0.25)), q.p(X + 6, Y - 15, 1, 4, tone(c, -0.35)), q.p(X - 1, Y - 13, 3, 3, "#f0c8a8"), q.dot(X + 1, Y - 12, "#120e18"), q.p(X - 4, Y - 12, 4, 1, "#f4f0e4");
          for (const a of [-5, 5]) q.disc(X + a, Y - 2, 2, 2, "#1c1a24"), q.dot(X + a, Y - 2, "#d8dce4");
        });
        person(s, sx, base + 7, null, { pose: "push", frame: Math.floor(t / 150), dir, seed: 150 + (z % 14), kit });
      });
    }
  }
  return out;
}

/** Chi va su due ruote, in strada: di giorno più bici, di sera più scooter. y è la riga delle ruote. */
export function twoWheels(s: Pix, v: { city: string; hour: number; weather: string }, W: number, y: number, t: number, on: boolean, left: boolean) {
  const T = 17000;
  const slot = Math.floor((t + 6500) / T);
  const c = ((t + 6500) % T) / 1000;
  const z = hash(`ruote${v.city}${slot}`);
  if (v.weather === "temporale" || (v.hour < 6 && z % 3)) return;
  const scooter = z % 10 < (v.hour >= 19 || v.hour < 7 ? 7 : 4);
  const dur = scooter ? 6 : 12;
  if (c > dur) return;
  const dir = left ? 1 : -1; // nella corsia di là
  const x = Math.round(dir > 0 ? -30 + (c / dur) * (W + 60) : W + 30 - (c / dur) * (W + 60));
  const col = ["#d84a4a", "#3c9cc8", "#f0c040", "#5cb07a", "#e8e4d8", "#e07ab0"][(z >>> 4) % 6]!;
  under(s, x, y, 14, 0.5);
  if (!scooter) mark("bici", x, y, 30, 32);
  if (scooter) {
    person(s, x - dir * 3, y - 6, null, { pose: "type", dir, seed: 170 + (z % 20), kit: { hat: "moto", bag: z % 2 ? "#e8743c" : null } });
    stamp(s, `vespa${col}`, x, y, dir < 0, (q, X, Y) => {
      q.disc(X - 10, Y - 4, 4, 4, "#15161e"), q.disc(X + 11, Y - 4, 4, 4, "#15161e"), q.disc(X - 10, Y - 4, 1, 1, "#a8b0bc"), q.disc(X + 11, Y - 4, 1, 1, "#a8b0bc");
      q.p(X - 15, Y - 10, 14, 6, col), q.p(X - 14, Y - 11, 12, 1, tone(col, 0.3)), q.p(X - 15, Y - 5, 14, 1, tone(col, -0.35)), q.p(X - 12, Y - 9, 5, 3, tone(col, 0.18)), q.p(X - 15, Y - 13, 13, 2, "#2a2028"), q.p(X - 2, Y - 5, 11, 2, tone(col, -0.2)), q.p(X - 2, Y - 5, 11, 1, "#8a929e");
      q.line(X + 7, Y - 5, X + 10, Y - 17, col, 2), q.p(X + 7, Y - 14, 1, 9, tone(col, -0.3)), q.p(X + 8, Y - 8, 7, 3, col), q.p(X + 8, Y - 8, 7, 1, tone(col, 0.3)), q.p(X + 9, Y - 20, 3, 3, col), q.p(X + 12, Y - 19, 1, 2, "#fff4c8"), q.line(X + 7, Y - 20, X + 10, Y - 21, "#3a3e4a"), q.dot(X + 8, Y - 23, "#a8b0bc"), q.p(X - 16, Y - 9, 1, 2, "#ff3a4a");
    });
    for (let k = 0; k < 3; k += 1) { const u = (t / 45 + k * 6) % 18; s.veil(x - dir * (16 + u), y - 4 - u * 0.2, 2 + u / 7, 2, "#c8ccd8", 0.3 * (1 - u / 18)); }
  } else {
    const ang = Math.floor(t / 90) % 4;
    stamp(s, `bici${col}${ang}`, x, y, dir < 0, (q, X, Y) => {
      for (const a of [-9, 9]) { q.ring(X + a, Y - 5, 5, 5, "#1a1c26"), q.ring(X + a, Y - 5, 4, 4, "#5a626e"); const w = (ang / 4) * 1.57; for (let k = 0; k < 4; k += 1) q.dot(X + a + Math.round(Math.cos(w + k * 1.57) * 2.4), Y - 5 + Math.round(Math.sin(w + k * 1.57) * 2.4), "#8a929e"); q.dot(X + a, Y - 5, "#d8dce4"); }
      q.line(X - 9, Y - 5, X - 4, Y - 13, col), q.line(X - 4, Y - 13, X + 6, Y - 13, col), q.line(X + 6, Y - 13, X - 1, Y - 5, col), q.line(X - 4, Y - 13, X - 1, Y - 5, col), q.line(X - 9, Y - 5, X - 1, Y - 5, col), q.line(X + 6, Y - 16, X + 9, Y - 5, "#8a929e"), q.p(X - 6, Y - 15, 5, 2, "#2a2028"), q.line(X + 5, Y - 17, X + 9, Y - 17, "#3a3e4a"), q.p(X + 9, Y - 15, 5, 4, "#b88a4c"), q.p(X + 9, Y - 15, 5, 1, "#d8b070");
    });
    person(s, x - dir * 3, y - 3, null, { pose: "ride", frame: Math.floor(t / 110), dir, seed: 190 + (z % 24), kit: { hat: z % 3 ? null : "cap" } });
  }
  if (on) for (let i = 0; i < 30; i += 1) for (let j = -2; j < 3 + i * 0.16; j += 1) s.beam(x + dir * ((scooter ? 13 : 12) + i), y - (scooter ? 18 : 13) + j + i * 0.3, "#fff0c0", 0.34 * (1 - i / 30) * (1 - Math.abs(j) / (5 + i * 0.16)));
}
