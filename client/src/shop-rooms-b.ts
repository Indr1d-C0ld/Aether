// Gli interni delle botteghe, seconda metà: lavanderia, frutta e verdura, sala giochi, dischi, moda, videoteca, fotografo.
import { cabById, type CabId } from "../../shared/arcade.ts";
import { grain, mix, rnd, tone, type C } from "./pix.ts";
import { F, LEDS, blink } from "./room-kit.ts";
import { one, type ShopRoom } from "./shop-rooms-a.ts";

export const bucato: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, text } = k;
  const [w1, w2] = one(v, [["#d8e4e8", "#4a9ab8"], ["#e8e0d0", "#d88a4a"], ["#dce8dc", "#5aa078"]] as const);
  k.amb("#e8f4ff", 0.5, "#d0dce8", 0.48), k.tiles(w1, 0, F, 7), k.tiles(w2, 14, 21, 7, tone(w2, 0.3)), k.skirt("#6a7a88", 4), k.floor("check", "#d0d8dc", "#7a94a4", "#e0e8ec", 0.42);
  k.pipe(4, 4, "#a8b0bc", 38);
  // gli oblò: sopra le asciugatrici, sotto le lavatrici. Ognuno gira per conto suo
  const drum = (cx: number, cy: number, r: number, z: number, wet: boolean) => {
    disc(cx, cy, r + 2, r + 2, "#8a94a4"), disc(cx, cy, r + 1, r + 1, "#e8ecf4"), disc(cx, cy, r, r, "#1a2434");
    const cs = ["#c83a4a", "#f0ece0", "#3a6ad0", "#e8b040", "#5a9a6a", "#a85aa8"];
    const idle = z % 5 === 0;
    live.push((t) => {
      for (let y = -r + 1; y < r; y += 1) for (let x = -r + 1; x < r; x += 1) {
        const d = Math.hypot(x, y);
        if (d > r - 1) continue;
        const a = Math.atan2(y, x) + (idle ? 0 : (t / (wet ? 420 : 260)) * (z % 2 ? 1 : -1));
        const q = Math.floor(((a / (Math.PI * 2)) % 1 + 1) * 6 + d * 0.3) % 6;
        const u = y > (idle ? r * 0.35 : -r * 0.1);
        g(cx + x, cy + y, 1, 1, wet ? (u ? (d < 2 ? "#e8f8ff" : (x + y + z) % 5 === 0 ? "#e8f8ff" : tone(cs[(q + z) % 6]!, -0.08)) : "#24405a") : d > r * 0.45 ? tone(cs[(q + z) % 6]!, -0.12) : "#2a1c1c");
      }
      s.self = 255, g(cx - r + 3, cy - r + 4, 2, 1, "#ffffff"), g(cx - r + 2, cy - r + 5, 1, 2, "#d8ecff"), s.self = 0;
    });
  };
  const wash = (x: number, z: number) => at(F + 4, () => {
    k.shadow(x, F + 6, 24);
    box(x, 22, 24, 30, "#e0e4ea", 0.3), p(x + 1, 23, 22, 5, w2), g(x + 3, 24, 8, 3, "#1a2a1c"), [0, 1].forEach((i) => p(x + 14 + i * 4, 24, 2, 2, "#f0ece0")), drum(x + 12, 39, 8, z + 3, false);
    box(x, 54, 24, 38, "#eceff4", 0.3), p(x + 1, 55, 22, 7, tone(w2, -0.1)), p(x + 2, 56, 7, 4, "#f4f4f0"), disc(x + 14, 58, 2, 2, "#f0ece0"), p(x + 14, 56, 1, 2, "#15121c"), p(x + 19, 56, 3, 5, "#3a3e4c"), p(x + 20, 57, 1, 2, "#e0b850"), drum(x + 12, 75, 9, z, true), p(x + 1, 89, 22, 2, "#8a94a4");
    lit && live.push((t) => { g(x + 4, 25, 6, 1, blink(t, z, 500) ? "#5aff9a" : "#2a8a5a"), g(x + 17, 60, 1, 1, blink(t, z * 3, 700) ? "#ff5a5a" : "#5a1a1a"); });
  });
  for (let i = 0; i < 3; i += 1) wash(m - 78 + i * 25, i + (v.seed % 4)), wash(m + 4 + i * 25, i * 2 + 5);
  sides(80, 52, (x, i) => {
    if (i < 2) {
      if (i === 0) wash(x + 2, 9), wash(x + 27, 4);
      else at(F + 6, () => { // il distributore di detersivo e il cambiamonete
        k.shadow(x + 6, F + 7, 38), box(x + 22, 24, 26, F - 18, w2, 0.3), p(x + 24, 28, 22, 40, "#142030"), s.self = lit ? 90 : 0;
        for (let r = 0; r < 4; r += 1) p(x + 24, 37 + r * 10, 22, 1, "#c8ccd8"), [0, 1, 2, 3].forEach((q) => { const c = ["#ff8a3a", "#3a8aff", "#ff5a9a", "#5ad07a", "#ffd23d"][(r * 2 + q) % 5]!; p(x + 25 + q * 5, 30 + r * 10, 4, 7, c), p(x + 25 + q * 5, 32 + r * 10, 4, 2, "#f8f8f4"); });
        s.self = 0, p(x + 25, 74, 20, 6, "#0c1018"), p(x + 41, 70, 3, 3, "#e0b850"), box(x + 4, 34, 15, 34, "#c8ccd8", 0.3), g(x + 7, 38, 9, 4, "#5aff9a", lit ? 200 : 0), p(x + 10, 46, 3, 5, "#15121c"), p(x + 6, 56, 11, 7, "#3a3e4c");
      }), lit && s.lamp(x + 34, 48, 30, "#c8e8ff", 0.5);
    } else k.win(x + 6, 24, 40, 36, { c: "#8a94a4", seed: i + 1 }), k.seats(x + 8, F + 14, 3, w2), k.spot(x + 26, F + 13, "read", 1);
  });
  // il tavolo per piegare, con la pila e un cesto
  k.table(m - 34, F + 34, 56, "#c8ccd4", 13);
  at(F + 34, () => { [["#c83a4a", 0], ["#f0ece0", 1], ["#3a6ad0", 2], ["#e8b040", 3], ["#f0ece0", 4]].forEach(([c, i]) => (p(m - 30, F + 18 - Number(i) * 2, 14, 2, String(c)), p(m - 30, F + 18 - Number(i) * 2, 14, 1, tone(String(c), 0.3)))), p(m - 12, F + 17, 13, 3, "#5a9a6a"), p(m - 12, F + 17, 13, 1, "#8ac89a"), box(m + 6, F + 11, 7, 9, "#ff8a3a", 0.3), p(m + 7, F + 14, 5, 3, "#f8f8f4"), p(m + 8, F + 9, 3, 2, "#3a72c0"); });
  const basket = (x: number, y: number, c: C) => at(y, () => { k.shadow(x, y, 18), p(x, y - 9, 18, 9, c), p(x - 1, y - 11, 20, 2, tone(c, 0.3)); for (let i = 1; i < 17; i += 3) for (let j = 0; j < 3; j += 1) p(x + i, y - 8 + j * 3, 2, 1, tone(c, -0.45)); p(x + 2, y - 15, 9, 4, "#f0ece0"), p(x + 8, y - 14, 8, 3, "#c85a8a"), p(x + 13, y - 11, 3, 5, "#f0ece0"); });
  basket(m + 34, F + 32, one(v, ["#e85a4a", "#4a9ae8", "#e8b83a"])), basket(m - 70, F + 28, "#e8e4d8");
  // la corda da un capo all'altro, coi panni spaiati
  live.push((t) => { for (let i = 0; i < 5; i += 1) { const x = m - 40 + i * 19; const d = Math.sin(t / 900 + i) > 0.3 ? 1 : 0; p(x + d, 10, 3, 5, ["#e85a4a", "#f0ece0", "#4a7ad8", "#e8b83a", "#5aa078"][i]!), p(x + d + 1, 14, 4, 2, ["#e85a4a", "#f0ece0", "#4a7ad8", "#e8b83a", "#5aa078"][i]!), p(x + 1, 8, 1, 3, "#c89458"); } });
  p(m - 48, 9, 96, 1, "#d8d0b8"), k.hang(m - 46, 8, "tube", "#f0f8ff", 0.6), k.hang(m + 46, 8, "tube", "#f0f8ff", 0.6);
  k.spot(m + 30, F + 14, "stand", -1), k.spot(m - 42, F + 35, "carry", 1), k.spot(m + 26, F + 36, "read", -1), k.spot(m - 60, F + 16, "stand", 1);
  void text;
};

export const frutta: ShopRoom = (k, v) => {
  const { m, p, at, sides, lit, live, box, disc, s, line, text } = k;
  const [wall, st] = one(v, [["#c8b48a", "#2f8a4a"], ["#a8b890", "#c83a3a"], ["#d8c0a0", "#3a6aa8"]] as const);
  k.amb("#fff0d0", 0.52, "#e8d8b8", 0.48), k.plaster(wall, F, 0.07), k.skirt("#6a5a3c", 6), k.floor("wood", "#8a7050", "#6a5238", "#a08660");
  // la tenda a righe che corre in alto, con le balze
  for (let x = 0; x < k.W; x += 1) { const q = Math.floor((x + 400 - m) / 9) % 2; const c = q ? "#f0ece0" : st; p(x, 0, 1, 12, tone(c, -0.05)), p(x, 12, 1, 3 + ((x + 400 - m) % 9 > 1 && (x + 400 - m) % 9 < 7 ? 2 : 0), tone(c, 0.08)), p(x, 11, 1, 1, tone(c, -0.35)); }
  s.shade(0, 17, k.W, 6, 0.7, 6);
  const FR: [C, C][] = [["#e8443a", "#ff8a7a"], ["#ffa030", "#ffd080"], ["#8ac83a", "#c8f080"], ["#ffd83a", "#fff4a0"], ["#7a3a9a", "#b07ad0"], ["#c83a5a", "#ff7a9a"], ["#4a9a4a", "#8ad08a"], ["#e87a3a", "#ffb07a"], ["#5a2a3a", "#a05a6a"], ["#d8b080", "#f0d8b0"]];
  /** Una cassetta inclinata, colma: ogni frutto ha la sua luce. */
  const tray = (x: number, y: number, w: number, z: number) => {
    const [c, c2] = FR[z % 10]!;
    p(x, y - 13, w, 13, "#4a3420");
    for (let r = 0; r < 4; r += 1) for (let i = 0; i * 4 < w - 4 - (r % 2) * 2; i += 1) { const X = x + 2 + i * 4 + (r % 2) * 2; const Y = y - 10 + r * 3; const u = (grain(X, Y, z) - 0.5) * 0.24; p(X, Y - 1, 4, 3, tone(c, u - 0.1)), p(X + 1, Y - 2, 2, 1, tone(c, u)), p(X + 1, Y - 1, 1, 1, c2), p(X, Y + 1, 4, 1, tone(c, u - 0.38)), z % 10 < 3 && r === 0 && p(X + 2, Y - 3, 1, 1, "#3a6a2a"); }
    p(x, y - 3, w, 5, "#b08850"), p(x, y - 3, w, 1, "#d8b078"), p(x, y + 1, w, 1, "#6a4a28"), p(x, y - 14, 2, 15, "#c89c60"), p(x + w - 2, y - 14, 2, 15, "#8a6438");
    p(x + (w >> 1) - 4, y - 19, 9, 6, "#f8f4e4"), p(x + (w >> 1) - 2, y - 17, 5, 1, "#c83a3a"), p(x + (w >> 1) - 3, y - 15, 3, 1, "#5a5e6c"), p(x + (w >> 1), y - 13, 1, 2, "#8a8e9c");
  };
  sides(34, 58, (x, i) => {
    for (const [r, y] of [[0, F - 10], [1, F + 8], [2, F + 26]] as const) at(y, () => { r === 2 && k.shadow(x, F + 28, 54); for (let q = 0; q < 2; q += 1) tray(x + 1 + q * 27, y, 25, Math.floor(grain(q, r, i + (v.seed % 31)) * 40)); r === 2 && (p(x + 4, y + 2, 3, 6, "#6a4a28"), p(x + 46, y + 2, 3, 6, "#6a4a28")); });
    // in alto: trecce d'aglio, peperoncini, caschi di banane
    const X = x + 12;
    if (i % 3 === 0) for (let q = 0; q < 3; q += 1) { p(X + q * 13, 16, 1, 6, "#c8b088"); for (let j = 0; j < 7; j += 1) for (let u = 0; u < 3; u += 1) line(X + q * 13, 21 + j, X + q * 13 - 5 + u * 4 + (j >> 1), 27 + j, j % 3 === 0 ? "#fff0a0" : "#ffd83a"), p(X + q * 13 - 5 + u * 4 + (j >> 1), 27 + j, 1, 1, "#6a4a1c"); }
    else if (i % 3 === 1) for (let q = 0; q < 4; q += 1) { p(X + q * 10, 16, 1, 3, "#c8b088"); for (let j = 0; j < 7; j += 1) q % 2 ? (disc(X + q * 10 + (j % 2 ? 1 : -1), 20 + j * 3, 2, 1, "#f0ece0"), p(X + q * 10 + (j % 2 ? 1 : -1), 21 + j * 3, 2, 1, "#c8b8a0")) : (line(X + q * 10, 19 + j * 3, X + q * 10 + (j % 2 ? 3 : -3), 22 + j * 3, j % 3 ? "#e8342a" : "#ff6a4a"), p(X + q * 10, 18 + j * 3, 1, 3, "#3a7a3a")); }
    else k.poster(X, 24, 26, 18, "#f0e4c0", i), k.clock(X + 38, 32, 0, st, 6);
  });
  // la bilancia appesa, col piatto che dondola
  live.push((t) => { const d = Math.sin(t / 700); disc(m, 34, 7, 7, "#8a8e9c"), disc(m, 34, 6, 6, "#f4f0e4"), p(m, 28, 1, 1, "#15121c"), p(m - 5, 34, 1, 1, "#15121c"), p(m + 5, 34, 1, 1, "#15121c"), line(m, 34, m + Math.round(d + 2), 30, "#c83a3a"), line(m, 41, m - 9 + d, 52, "#a8acb8"), line(m, 41, m + 9 + d, 52, "#a8acb8"), p(m - 10 + d, 52, 21, 2, "#d8dce8"), p(m - 8 + d, 54, 17, 1, "#8a8e9c"), [[-5, 1], [0, 0], [5, 7]].forEach(([x, z]) => (disc(m + x! + d, 49, 2, 2, FR[z!]![0]), p(m + x! + d - 1, 48, 1, 1, FR[z!]![1]))); });
  p(m, 14, 1, 13, "#8a8e9c"), k.poster(m - 30, 26, 14, 18, "#d8e8b8", 1), k.poster(m + 17, 28, 14, 16, "#f0c8a0", 2);
  // il banco: cassa, sacchetti di carta, angurie per terra
  k.counter(m - 28, F + 22, 56, { c: "#8a6a3c", top: "#d8b880", h: 20 });
  at(F + 22, () => { const T = F + 2; box(m - 24, T - 12, 17, 12, "#5a7a8a", 0.35), p(m - 22, T - 16, 13, 4, "#22303c"), text(m - 21, T - 16, "99", lit ? "#5aff9a" : "#2a6a4a"), [0, 1].forEach((r) => [0, 1, 2].forEach((q) => p(m - 22 + q * 5, T - 9 + r * 4, 3, 2, "#f0ece0"))); for (let i = 0; i < 4; i += 1) p(m + 4 + i, T - 11 - i, 10, 11 + i, tone("#d8a868", i * 0.06 - 0.12)), p(m + 4 + i, T - 11 - i, 10, 1, "#f0cc98"); disc(m + 21, T - 3, 3, 3, "#8ac83a"), p(m + 20, T - 5, 1, 1, "#d8ffa0"), p(m + 21, T - 7, 1, 2, "#6a4a28"); });
  for (const [x, r] of [[m - 44, 9], [m + 40, 8], [m + 54, 6]] as const) at(F + 37, () => { k.shadow(x - r, F + 37, r * 2); for (let y = -r; y <= r; y += 1) for (let q = -r - 2; q <= r + 2; q += 1) { if ((q / (r + 2)) ** 2 + (y / r) ** 2 > 1) continue; const b = Math.abs(((q / Math.sqrt(1.05 - (y / r) ** 2) + 40) % 5) - 2.5) < 1.1; p(x + q, F + 37 - r + y, 1, 1, tone(b ? "#1f5a34" : "#5aa84a", (-y - q * 0.6) / r * 0.24)); } p(x - (r >> 1), F + 37 - r - (r >> 1), 2, 1, "#c8f0a8"); });
  k.hang(m - 24, 40, "cage", "#ffe0a0", 0.7), k.hang(m + 24, 40, "cage", "#ffe0a0", 0.7), k.dust(m - 60, 20, 120, 90, 16);
  k.spot(m + 2, F + 9, "stand", 1, { coat: "grembiule" }), k.spot(m - 22, F + 39, "carry", 1), k.spot(m + 18, F + 40, "stand", -1), k.spot(m - 60, F + 40, "talk", 1);
};

/** Quello che passa sul vetro di un cabinato da lontano: ogni gioco si riconosce da come si muove. */
export function cabScreen(g: (x: number, y: number, w: number, h: number, c: C) => void, id: CabId, x: number, y: number, w: number, h: number, t: number) {
  g(x, y, w, h, "#05060f");
  const T = t / 1000;
  const c = cabById.get(id)!.c;
  if (id === "coax") {
    const n = (w - 2) * 2 + (h - 2) * 2 - 8;
    const at = (i: number): [number, number] => { const q = ((i % n) + n) % n; const a = w - 5; const b = h - 5; return q < a ? [x + 2 + q, y + 2] : q < a + b ? [x + 2 + a, y + 2 + q - a] : q < a * 2 + b ? [x + 2 + a - (q - a - b), y + 2 + b] : [x + 2, y + 2 + b - (q - a * 2 - b)]; };
    for (let i = 0; i < 13; i += 1) { const [a, b] = at(Math.floor(T * 9) - i); g(a, b, 1, 1, i ? (i % 3 ? c : "#1f8a5a") : "#ffffff"); }
    g(x + (w >> 1), y + (h >> 1), 2, 2, blink(t, 1, 200) ? "#ff5a7a" : "#ffb0c0");
  } else if (id === "firewall") {
    for (let r = 0; r < 4; r += 1) for (let i = 0; i * 3 < w - 3; i += 1) grain(i, r, Math.floor(T / 4)) > 0.2 && g(x + 1 + i * 3, y + 1 + r * 2, 2, 1, ["#ff4a5a", "#ffa030", "#ffe04a", "#4ad0ff"][r]!);
    const bx = Math.abs(((T * 11) % (2 * (w - 3))) - (w - 3));
    const by = Math.abs(((T * 8) % (2 * (h - 12))) - (h - 12));
    g(x + 1 + bx, y + 9 + by, 1, 1, "#ffffff"), g(x + Math.max(0, Math.min(w - 5, bx - 2)), y + h - 2, 5, 1, c);
  } else if (id === "swarm") {
    const d = Math.floor(T * 2) % 4;
    for (let r = 0; r < 3; r += 1) for (let i = 0; i < 4; i += 1) g(x + 1 + i * 4 + [0, 1, 2, 1][d]!, y + 1 + r * 3, 2, 2, ["#ff6ad0", "#ffd23d", "#5ad0ff"][r]!), g(x + 1 + i * 4 + [0, 1, 2, 1][d]! + (d % 2), y + 3 + r * 3, 1, 1, "#8a8ea8");
    const sx = x + 2 + Math.round((Math.sin(T * 1.3) * 0.5 + 0.5) * (w - 6));
    g(sx, y + h - 2, 3, 1, c), g(sx + 1, y + h - 3, 1, 1, c), g(sx + 1, y + h - 4 - ((T * 14) % (h - 6)), 1, 2, "#ffffff");
  } else if (id === "ringroad") {
    for (let r = 0; r * 3 < h - 3; r += 1) { const dir = r % 2 ? 1 : -1; for (let i = 0; i < 3; i += 1) { const X = ((((i * 8 + dir * T * (4 + r * 1.7)) % (w + 4)) + w + 4) % (w + 4)) - 3; const a = Math.max(0, X); const b = Math.min(w, X + 3); b > a && g(x + a, y + 1 + r * 3, b - a, 2, LEDS[(r + i) % 5]!); } }
    g(x + (w >> 1), y + h - 2 - (Math.floor(T * 1.4) % Math.max(1, h - 3)), 2, 2, c);
  } else if (id === "nightline") {
    g(x, y, w, h * 0.45, "#1a1040"), g(x + w * 0.7, y + 1, 2, 2, "#ffe8a0");
    for (let j = Math.floor(h * 0.45); j < h; j += 1) { const u = (j - h * 0.45) / (h * 0.55); const hw = 1 + u * w * 0.42; const cx = w / 2 + Math.sin(T * 0.8) * (1 - u) * 4; g(x, y + j, w, 1, Math.floor(6 / (u + 0.1) + T * 9) % 2 ? "#12302a" : "#1a463a"), g(x + Math.max(0, cx - hw), y + j, Math.min(w, hw * 2), 1, "#3a3c50"), Math.floor(6 / (u + 0.1) + T * 9) % 2 && g(x + cx, y + j, 1, 1, "#ffffff"); }
    g(x + (w >> 1) - 2, y + h - 3, 5, 2, c), g(x + (w >> 1) - 2, y + h - 2, 1, 1, "#ff3a4a"), g(x + (w >> 1) + 2, y + h - 2, 1, 1, "#ff3a4a");
  } else {
    const n = Math.floor(T * 1.6) % (h - 5);
    for (let j = 0; j < n; j += 1) g(x + (w >> 1) - 4 + (grain(j, 1, 5) > 0.5 ? 1 : 0), y + h - 1 - j, 8 - Math.floor(j / 3), 1, LEDS[j % 5]!);
    g(x + Math.round((Math.sin(T * 2.4) * 0.5 + 0.5) * (w - 7)), y + h - 2 - n, 6, 1, c);
  }
}

export const giochi: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, line } = k;
  const [w1, w2, cc] = one(v, [["#1a1440", "#2a1c5a", "#ff4ab8"], ["#0f2438", "#163a54", "#39e0ff"], ["#2a1030", "#421a48", "#ffb84a"]] as const);
  k.amb("#8a80ff", 0.3, "#a088ff", 0.32), k.paper(w1, w2), k.cornice("#120e28", 5), k.skirt("#0c0a1c", 5), k.floor("carpet", "#1c1848", "#0e0c28", cc, 0.1);
  // la moquette con le comete, che si illumina da sotto alla luce nera
  for (let i = 0; i < k.W / 7; i += 1) { const x = grain(i, 1, v.seed % 50) * k.W; const y = F + 5 + grain(i, 2, 7) * 36; const c = LEDS[i % 5]!; s.self = 120, p(x, y, 2, 1, c), i % 3 === 0 && (p(x - 5, y, 4, 1, tone(c, -0.5)), p(x + 2, y, 1, 1, "#ffffff")), s.self = 0; }
  // l'insegna e i tubi al neon lungo la parete
  k.neon(m - 23, 7, "ARCADE", cc, 2);
  live.push((t) => { s.self = lit ? 255 : 0; for (let x = 0; x < k.W; x += 1) { if (Math.abs(x - m) < 32) continue; const a = 14 + Math.round(Math.sin(x / 17) * 3); g(x, a, 1, 1, lit ? (Math.floor(x / 24 - t / 500) % 5 === 0 ? "#ffffff" : tone(cc, 0.1)) : tone(cc, -0.7)), g(x, a + 4, 1, 1, lit ? "#5a7aff" : "#1a2450"); } s.self = 0; });
  lit && [m - 80, m - 40, m + 40, m + 80].forEach((x) => s.lamp(x, 18, 40, cc, 0.45));
  /** Un cabinato di fronte: insegna accesa, vetro, plancia, gettoniera. */
  const cab = (x: number, y: number, id: CabId) => {
    const { c } = cabById.get(id)!;
    const body = tone(c, -0.62);
    at(y, () => {
      const Y = y - 66;
      k.shadow(x - 1, y, 30), p(x, Y, 28, 66, tone(body, -0.2)), box(x, Y, 28, 10, body, 0.35);
      s.self = lit ? 210 : 0, s.fade(x + 2, Y + 2, 24, 6, tone(c, 0.15), tone(c, -0.35), 4), s.self = 0, p(x + 4, Y + 4, 20, 2, "#fff8e8"), p(x + 4, Y + 5, 20, 1, tone(c, -0.6)), [7, 12, 17, 21].forEach((d) => p(x + d, Y + 4, 1, 2, tone(c, -0.3)));
      p(x, Y + 10, 2, 28, tone(c, -0.15)), p(x + 26, Y + 10, 2, 28, tone(c, -0.4)), p(x + 2, Y + 10, 24, 26, "#0c0c14"), p(x + 4, Y + 13, 20, 19, "#1c1e2c"), p(x + 5, Y + 14, 18, 17, "#05060f");
      p(x - 1, Y + 36, 30, 4, "#2a2c3c"), p(x - 1, Y + 36, 30, 1, "#5a5e78"), p(x - 1, Y + 40, 30, 2, tone(c, -0.3)), p(x + 7, Y + 32, 1, 5, "#c8ccd8"), disc(x + 7, Y + 31, 1, 1, "#ff3a4a"), [["#ffd23d", 16], ["#5ad0ff", 20], ["#ff5a7a", 24]].forEach(([q, d]) => (p(x + Number(d), Y + 36, 2, 2, String(q)), p(x + Number(d), Y + 36, 1, 1, "#ffffff")));
      box(x + 1, Y + 42, 26, 22, body, 0.25);
      for (let j = 0; j < 20; j += 1) for (let i = 0; i < 24; i += 1) Math.floor((i * 0.7 + j) / 5) % 3 === 0 && p(x + 2 + i, Y + 43 + j, 1, 1, tone(c, -0.25));
      box(x + 8, Y + 48, 12, 13, "#22242e", 0.3), p(x + 10, Y + 50, 3, 4, "#c83a3a"), p(x + 15, Y + 50, 3, 4, "#c83a3a"), p(x + 11, Y + 51, 1, 2, "#ffe0a0"), p(x + 16, Y + 51, 1, 2, "#ffe0a0"), p(x + 11, Y + 57, 6, 2, "#0a0a12"), p(x, y - 2, 28, 2, "#0a0a14");
      lit && (s.lamp(x + 14, Y + 22, 34, c, 0.62), s.lamp(x + 14, y + 6, 26, c, 0.42, 0.5));
    });
    live.push((t) => { if (!lit) return; const Y = y - 66; cabScreen((a, b, w, h, q) => g(a, b, w, h, q), id, x + 5, Y + 14, 18, 17, t + x * 311), s.self = 255, g(x + 6, Y + 15, 3, 1, "#8a9ad0"), g(x + 6, Y + 16, 1, 3, "#6a7ab8"), s.self = 0; });
  };
  const at4 = [m - 86, m - 54, m + 26, m + 58];
  v.cabs.forEach((id, i) => (cab(at4[i]!, F + 6, id), k.stool(at4[i]! + 14, F + 22, ["#c83a5a", "#3a6ad0"][i % 2]!, 11), k.spot(at4[i]! + 14, F + 22, "type", i % 2 ? -1 : 1, {}, 7)));
  // la gabbia dei gettoni, in mezzo: chi la tiene sta dietro il vetro
  at(F + 6, () => {
    k.shadow(m - 21, F + 8, 42), box(m - 20, 28, 40, F - 22, "#2a2248", 0.35), p(m - 17, 34, 34, 34, "#0e1024"), s.self = lit ? 70 : 0, s.fade(m - 17, 34, 34, 34, "#4a3a7a", "#241c48", 5), s.self = 0;
    for (let r = 0; r < 2; r += 1) p(m - 17, 44 + r * 10, 34, 1, "#6a5a9a"), [0, 1, 2, 3, 4, 5].forEach((i) => { const c = ["#ff6a9a", "#ffd23d", "#5ad0ff", "#8aff9a", "#e8e4d8", "#ff9a4a"][(i + r * 2 + v.seed) % 6]!; disc(m - 14 + i * 6, 41 + r * 10, 2, 2, c), p(m - 16 + i * 6, 38 + r * 10, 1, 1, c), p(m - 12 + i * 6, 38 + r * 10, 1, 1, c), p(m - 14 + i * 6, 41 + r * 10, 1, 1, "#15121c"); });
    lit && s.lamp(m, 48, 34, "#ffd8a0", 0.6);
  });
  at(F + 9, () => { box(m - 21, 68, 42, 5, "#8a7ac8", 0.35), box(m - 20, 73, 40, 24, "#3a2e68", 0.3), disc(m, 85, 7, 7, "#e0b040"), disc(m, 85, 6, 6, "#ffd860"), p(m - 2, 82, 4, 6, "#c08a28"), p(m - 1, 82, 1, 6, "#fff0b0"), p(m - 14, 65, 8, 3, "#e0b850"), p(m - 13, 63, 6, 2, "#ffd860"), p(m - 5, 66, 6, 2, "#ffd860"), box(m + 7, 61, 9, 7, "#c8ccd8", 0.3), g(m + 8, 62, 6, 2, "#5aff9a", lit ? 255 : 0); });
  // ai lati: la pinza, il flipper, il calcetto
  sides(90, 58, (x, i) => {
    if (i % 4 === 0) {
      at(F + 8, () => {
        k.shadow(x + 6, F + 9, 40), box(x + 6, 24, 40, 10, "#ff5a9a", 0.35), [0, 1, 2, 3, 4, 5].forEach((q) => g(x + 9 + q * 6, 28, 3, 2, LEDS[q % 5]!, lit ? 255 : 0)), p(x + 8, 34, 36, 36, "#161030"), s.self = lit ? 100 : 0, s.fade(x + 9, 35, 34, 34, "#6a4a9a", "#c87ab0", 5), s.self = 0;
        for (let q = 0; q < 16; q += 1) { const c = ["#ff6a9a", "#ffd23d", "#5ad0ff", "#8aff9a", "#f0ece0", "#ff9a4a", "#b08aff"][(q * 3 + v.seed) % 7]!; const X = x + 12 + (q % 8) * 4 + (q > 7 ? 2 : 0); const Y = 67 - (q > 7 ? 4 : 0); disc(X, Y, 2, 2, c), p(X - 2, Y - 3, 1, 1, c), p(X + 1, Y - 3, 1, 1, c), p(X - 1, Y, 1, 1, "#15121c"), p(X + 1, Y, 1, 1, "#15121c"); }
        p(x + 8, 34, 1, 36, "#d8ecff"), p(x + 43, 34, 1, 36, "#8aa8c8"), p(x + 12, 37, 1, 20, "#f0f8ff"), box(x + 6, 70, 40, 26, "#ff5a9a", 0.3), p(x + 10, 76, 14, 10, "#1a0c1c"), p(x + 30, 68, 1, 4, "#c8ccd8"), disc(x + 30, 67, 1, 1, "#ffd23d"), p(x + 36, 71, 4, 2, "#ff3a4a");
      });
      lit && s.lamp(x + 26, 52, 38, "#ff9ad0", 0.7);
      live.push((t) => { const u = Math.sin(t / 1700); const X = Math.round(x + 26 + u * 11); const d = Math.abs(Math.cos(t / 1700)) < 0.25 ? 9 : 0; p(x + 9, 36, 34, 1, "#c8ccd8"), p(X, 36, 1, 8 + d, "#e8ecf4"), p(X - 2, 44 + d, 5, 2, "#c8ccd8"), p(X - 3, 46 + d, 1, 4, "#e8ecf4"), p(X + 3, 46 + d, 1, 4, "#e8ecf4"), p(X, 46 + d, 1, 3, "#a8b0c8"); });
      k.spot(x + 26, F + 24, "stand", 1);
    } else if (i % 4 === 1) {
      const y = F + 18;
      at(y, () => { k.shadow(x + 8, y, 38), box(x + 12, y - 62, 30, 26, "#c83a4a", 0.35), s.self = lit ? 150 : 0, s.fade(x + 14, y - 60, 26, 22, "#ffd060", "#c83a7a", 5), s.self = 0, disc(x + 27, y - 48, 6, 6, "#1a1440"), line(x + 14, y - 36, x + 8, y - 16, "#c8ccd8"), line(x + 40, y - 36, x + 46, y - 16, "#c8ccd8"); for (let j = 0; j < 20; j += 1) { const w = 26 + Math.round(j * 0.6); s.self = lit ? 90 : 0, p(x + 27 - (w >> 1), y - 36 + j, w, 1, tone("#2a4ab0", -0.1 + (j % 5 === 0 ? 0.2 : 0))), s.self = 0; } [[20, -32, "#ff5a7a"], [32, -30, "#ffd23d"], [26, -26, "#5aff9a"]].forEach(([a, b, c]) => (disc(x + Number(a), y + Number(b), 2, 1, String(c)), p(x + Number(a), y + Number(b), 1, 1, "#ffffff"))), box(x + 8, y - 16, 38, 6, "#8a2438", 0.35), line(x + 20, y - 18, x + 25, y - 16, "#ffffff"), line(x + 34, y - 18, x + 29, y - 16, "#ffffff"), [11, 40].forEach((d) => p(x + d, y - 10, 3, 10, "#c8ccd8")); });
      lit && s.lamp(x + 27, y - 40, 36, "#ff8ac0", 0.6), live.push((t) => { lit && [0, 1, 2, 3, 4].forEach((q) => g(x + 16 + q * 5, y - 58, 2, 1, blink(t, q, 170) ? "#ffffff" : "#8a5a2a")), g(x + 27 + Math.round(Math.sin(t / 260) * 9), y - 28 + Math.round(Math.cos(t / 390) * 7), 1, 1, "#ffffff"); });
      k.spot(x + 27, F + 30, "type", -1);
    } else {
      const y = F + 28;
      k.poster(x + 10, 26, 16, 24, ["#5a3a9a", "#c84a7a", "#3a7ab0"][i % 3]!, 1), k.poster(x + 32, 28, 16, 22, ["#c8883a", "#3aa07a", "#8a3a5a"][i % 3]!, 2);
      at(y, () => { k.shadow(x + 6, y, 44), box(x + 6, y - 20, 44, 13, "#6a4028", 0.3), p(x + 9, y - 20, 38, 6, "#2a8a4a"), p(x + 27, y - 20, 1, 6, "#d8f0d8"); for (let q = 0; q < 5; q += 1) p(x + 12 + q * 8, y - 23, 1, 10, "#c8ccd8"), p(x + 11 + q * 8, y - 20, 3, 4, q % 2 ? "#e8443a" : "#3a6ae8"), p(x + 11 + q * 8, y - 21, 3, 1, "#e0b080"), p(x + 11 + q * 8, y - 12, 3, 3, "#15121c"); [8, 45].forEach((d) => p(x + d, y - 7, 3, 7, "#4a2c1c")); });
      k.spot(x + 2, F + 30, "talk", 1), k.spot(x + 54, F + 30, "stand", -1);
    }
  });
  k.spots.unshift({ x: m + 1, y: F + 7, pose: "stand", dir: 1, kit: {}, up: 13 });
  void mix, void disc;
};

export const dischi: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, line, text } = k;
  const [wall, wood] = one(v, [["#7a3a3a", "#a86a38"], ["#3a4a6a", "#8a5a34"], ["#5a5a34", "#9a6a3a"]] as const);
  k.amb("#ffd0a0", 0.4, "#e8b890", 0.4), k.bricks(wall), k.cornice("#2a1c1c", 4), k.skirt("#3a2018", 5), k.floor("wood", "#7a5030", "#54341e", "#966a40", 0.2);
  /** Una copertina: ogni disco ha la sua grafica. */
  const sleeve = (x: number, y: number, w: number, z: number) => {
    const q = rnd(z * 97 + 13);
    const c = ["#d8403a", "#e8b030", "#2f6a9a", "#1c1a26", "#e8dcc0", "#3a8a6a", "#8a3a8a", "#e07a3a"][Math.floor(q() * 8)]!;
    const d = ["#f0ece0", "#ffd23d", "#15121c", "#ff5a8a", "#5ad0e0", "#c83a3a"][Math.floor(q() * 6)]!;
    p(x + 1, y + 1, w, w, "#15101a"), p(x, y, w, w, c), p(x, y, w, 1, tone(c, 0.25)), p(x + w - 1, y, 1, w, tone(c, -0.3));
    const u = Math.floor(q() * 7);
    const r = (w >> 1) - 2;
    if (u === 0) disc(x + (w >> 1), y + (w >> 1), r, r, d), disc(x + (w >> 1), y + (w >> 1), Math.max(1, r - 3), Math.max(1, r - 3), c);
    else if (u === 1) for (let i = 2; i < w - 2; i += 3) p(x + 2, y + i, w - 4, 1, i % 2 ? d : tone(d, -0.3));
    else if (u === 2) for (let i = 2; i < w - 2; i += 1) p(x + i, y + Math.round(w / 2 + Math.sin(i * 0.9) * (w / 4)), 1, 2, d);
    else if (u === 3) p(x + (w >> 1) - 2, y + 3, 4, 4, "#e0a880"), p(x + (w >> 1) - 2, y + 2, 4, 2, "#2a1a1a"), p(x + (w >> 1) - 4, y + 7, 8, w - 8, d);
    else if (u === 4) for (let i = 0; i < w - 4; i += 1) line(x + 2, y + w - 3, x + 2 + i, y + 2, i % 4 < 2 ? d : c);
    else if (u === 5) for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3; i += 1) p(x + 2 + (i * (w - 3)) / 3, y + 2 + (j * (w - 3)) / 3, Math.max(1, w / 3 - 2), Math.max(1, w / 3 - 2), (i + j) % 2 ? d : tone(d, -0.4));
    else p(x + 2, y + 2, w - 4, 2, d), p(x + 3, y + w - 5, w - 7, 2, tone(d, -0.2)), p(x + 3, y + 6, w - 7, w - 13, tone(c, -0.35));
  };
  // il muro delle copertine
  for (let r = 0; r < 3; r += 1) { for (let q = 0; q < 6; q += 1) sleeve(m - 50 + q * 17, 11 + r * 18, 15, v.seed % 700 + r * 6 + q); box(m - 53, 26 + r * 18, 106, 2, wood, 0.35); }
  // il disco d'oro e l'insegna
  k.neon(m - 11, 3, "VINYL", one(v, ["#ff8a3a", "#4ae0d0", "#ff5a9a"], 2));
  // le vasche: si sfogliano coi due indici
  const bin = (x: number, y: number, w: number, z: number) => at(y, () => {
    k.shadow(x, y, w), box(x, y - 20, w, 6, wood, 0.35), box(x + 1, y - 14, w - 2, 12, tone(wood, -0.2), 0.3), p(x + 3, y - 2, 3, 2, "#2a1810"), p(x + w - 6, y - 2, 3, 2, "#2a1810");
    for (let i = 0; i * 3 < w - 6; i += 1) { const c = ["#d8403a", "#e8b030", "#2f6a9a", "#e8dcc0", "#3a8a6a", "#8a3a8a", "#22202c", "#e07a3a"][Math.floor(grain(i, z, 8) * 8)]!; const h = 7 + Math.floor(grain(i, z, 3) * 3); p(x + 3 + i * 3, y - 20 - h + 4, 2, h, c), p(x + 3 + i * 3, y - 20 - h + 4, 2, 1, tone(c, 0.4)), p(x + 5 + i * 3, y - 20 - h + 5, 1, h - 1, "#15101a"); if (i % 6 === 3) p(x + 2 + i * 3, y - 31, 6, 4, "#f4f0e0"), p(x + 3 + i * 3, y - 30, 4, 1, "#c83a3a"); }
    p(x, y - 17, w, 1, tone(wood, 0.3));
  });
  bin(m - 88, F + 32, 44, 1 + (v.seed % 9)), bin(m + 44, F + 32, 44, 5 + (v.seed % 7)), bin(m - 24, F + 38, 48, 3);
  // il banco con i due giradischi
  k.counter(m - 36, F + 16, 72, { c: "#5a3420", top: wood, h: 18 });
  const T = F - 2;
  at(F + 16, () => {
    for (const x of [m - 31, m + 9]) box(x, T - 5, 22, 5, "#2a2c38", 0.35), disc(x + 9, T - 6, 8, 2, "#15121c"), p(x + 20, T - 9, 1, 4, "#c8ccd8");
    box(m - 7, T - 7, 14, 7, "#3a3c4c", 0.3), [0, 1, 2].forEach((i) => p(m - 5 + i * 4, T - 5, 1, 4, "#8a8e9c")), box(m + 33 - 12, T - 1, 10, 1, "#e8dcc0", 0.1);
  });
  live.push((t) => { for (const [x, d] of [[m - 31, 1], [m + 9, -1]] as const) { const a = (t / 190) * d; disc(x + 9, T - 6, 7, 1, "#1c1a24"), disc(x + 9, T - 6, 2, 1, d > 0 ? "#e8443a" : "#ffd23d"), g(x + 9 + Math.round(Math.cos(a) * 5), T - 6 + Math.round(Math.sin(a)), 2, 1, "#6a6e84"), line(x + 20, T - 9, x + 13, T - 6, "#e8ecf4"); } if (lit) for (let i = 0; i < 5; i += 1) g(m - 5 + i * 2, T - 9, 1, 1, Math.abs(Math.sin(t / 170 + i)) > 0.4 ? (i > 3 ? "#ff5a5a" : "#5aff9a") : "#1a3a2a"); });
  // ai lati: la cabina d'ascolto, le casse, i poster dei concerti
  sides(90, 62, (x, i) => {
    if (i % 2 === 0) {
      at(F + 6, () => { k.shadow(x + 8, F + 8, 42), box(x + 8, 18, 44, F - 12, tone(wood, -0.25), 0.35), p(x + 12, 24, 36, F - 24, "#2a1a24"); for (let r = 0; r < 8; r += 1) for (let q = 0; q < 5; q += 1) p(x + 13 + q * 7, 25 + r * 8, 6, 7, tone("#5a2a3a", (r + q) % 2 ? 0.05 : -0.12)), p(x + 15 + q * 7, 28 + r * 8, 2, 1, "#d8a860"); disc(x + 30, 38, 6, 6, "#22202c"), disc(x + 30, 38, 5, 5, tone("#5a2a3a", -0.3)), p(x + 23, 38, 4, 6, "#e8443a"), p(x + 34, 38, 4, 6, "#e8443a"), p(x + 30, 24, 1, 8, "#15121c"); });
      lit && s.lamp(x + 30, 40, 34, "#ff9a5a", 0.7), k.stool(x + 30, F + 14, "#c84a3a", 12), k.spot(x + 30, F + 13, "sit", 1, { phones: true });
    } else {
      at(F + 6, () => { for (const X of [x + 8, x + 34]) { k.shadow(X, F + 7, 20), box(X, F - 40, 20, 46, "#1c1a22", 0.35), disc(X + 10, F - 12, 8, 8, "#3a3c48"), disc(X + 10, F - 12, 6, 6, "#22242e"), disc(X + 10, F - 12, 2, 2, "#8a8e9c"), disc(X + 10, F - 30, 5, 5, "#3a3c48"), disc(X + 10, F - 30, 2, 2, "#8a8e9c"); } });
      live.push((t) => { const b = Math.sin(t / 118) > 0.5 ? 1 : 0; for (const X of [x + 8, x + 34]) s.ring(X + 10, F - 12, 4 + b, 4 + b, "#6a6e80"); });
      k.poster(x + 8, 14, 20, 28, ["#e8a030", "#c84a6a", "#4ab0a0"][i % 3]!, 1), k.poster(x + 34, 16, 18, 26, ["#5a4ab0", "#d8d0b8", "#c85a2a"][i % 3]!, 2);
    }
  });
  k.hang(m - 58, 44, "cup", "#ffc880", 0.8, "#c84a2a"), k.hang(m, 60, "cup", "#ffc880", 0.7, "#c84a2a"), k.hang(m + 58, 44, "cup", "#ffc880", 0.8, "#c84a2a"), k.dust(m - 60, 30, 120, 80, 18);
  k.spot(m, F + 5, "stand", 1, { phones: true }), k.spot(m - 66, F + 18, "read", 1), k.spot(m + 66, F + 18, "read", -1), k.spot(m + 34, F + 39, "stand", -1);
  void text;
};

export const moda: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, line } = k;
  const [w1, w2, ac] = one(v, [["#e0c8c8", "#d0b0b4", "#8a2c4a"], ["#c8d0d8", "#b0bccc", "#2c4a7a"], ["#d8d0b8", "#c8bc9c", "#5a6a2c"]] as const);
  k.amb("#fff0e4", 0.5, "#e8d8d0", 0.46), k.paper(w1, w2), k.wains("#f0e8e0", 24), k.cornice("#f0e8e0", 6), k.floor("wood", "#b08860", "#8a6844", "#c8a078", 0.24), k.rug(m, F + 16, H2, 120, ac, "#e8d0a0");
  const CL = ["#c83a4a", "#2f4a8a", "#e8b040", "#3a7a5a", "#e8e0d0", "#6a3a7a", "#22242e", "#d87a4a", "#7ab0c0"];
  /** Un abito sul manichino: ogni volta un taglio diverso. */
  const form = (x: number, y: number, z: number) => at(y, () => {
    const c = CL[z % 9]!;
    const c2 = CL[(z * 4 + 3) % 9]!;
    s.drop(x, y, 8, 3, 0.6), p(x - 5, y - 1, 11, 1, "#6a4a28"), p(x, y - 14, 1, 13, "#c0a060"), p(x - 1, y - 48, 3, 4, "#e8d0b0"), disc(x, y - 49, 1, 1, "#c0a060");
    if (z % 3 === 0) { for (let j = 0; j < 32; j += 1) { const w = j < 4 ? 5 + j : j < 12 ? 8 - (j > 7 ? 1 : 0) : 7 + Math.round((j - 12) * 0.62); p(x - (w >> 1), y - 45 + j, w, 1, tone(c, j % 7 === 6 ? -0.12 : 0)), p(x - (w >> 1), y - 45 + j, 1, 1, tone(c, 0.3)), p(x + (w >> 1), y - 45 + j, 1, 1, tone(c, -0.35)), j > 14 && j % 2 && p(x - (w >> 2), y - 45 + j, 1, 1, tone(c, -0.25)); } p(x - 4, y - 34, 9, 2, c2), p(x + 3, y - 32, 2, 5, c2); }
    else if (z % 3 === 1) { for (let j = 0; j < 27; j += 1) { const w = j < 3 ? 7 + j * 2 : 13 + (j > 20 ? 1 : 0); p(x - (w >> 1), y - 45 + j, w, 1, c), p(x - (w >> 1), y - 45 + j, 2, 1, tone(c, 0.18)), p(x + (w >> 1) - 1, y - 45 + j, 2, 1, tone(c, -0.3)); } p(x - 1, y - 45, 3, 9, "#f0ece0"), p(x, y - 43, 1, 8, c2), p(x, y - 36, 1, 18, tone(c, -0.45)), [0, 1, 2].forEach((i) => p(x + 1, y - 33 + i * 5, 1, 1, "#e0b850")), line(x - 2, y - 45, x - 4, y - 37, tone(c, 0.35)), line(x + 2, y - 45, x + 4, y - 37, tone(c, -0.4)); }
    else { for (let j = 0; j < 16; j += 1) { const w = j < 3 ? 7 + j * 2 : 12; p(x - (w >> 1), y - 45 + j, w, 1, j % 4 < 2 ? c : c2), p(x + (w >> 1) - 1, y - 45 + j, 1, 1, tone(c, -0.4)); } for (let j = 0; j < 15; j += 1) { const w = 9 + Math.round(j * 0.35); p(x - (w >> 1), y - 29 + j, w, 1, tone(c2, -0.12 + (j % 5 === 0 ? 0.1 : 0))), p(x, y - 29 + j, 1, 1, tone(c2, -0.4)); } p(x - 5, y - 30, 11, 1, "#e0b850"); }
  });
  // la pedana al centro, con lo specchio a tre ante
  at(F + 2, () => { for (const [x, w] of [[m - 32, 16], [m - 14, 28], [m + 16, 16]] as const) box(x, 18, w, 64, "#c8a050", 0.4), s.self = lit ? 40 : 6, s.fade(x + 2, 20, w - 4, 60, "#d8e4ec", "#8aa0b0", 6), s.self = 0, p(x + 2, 62, w - 4, 18, "#a08468"), p(x + 2, 62, w - 4, 1, "#f0e8e0"), s.veil(x + 4, 20, 3, 60, "#ffffff", 0.3), s.veil(x + 9, 20, 1, 60, "#ffffff", 0.3); disc(m, 16, 7, 4, "#c8a050"), disc(m, 16, 4, 2, "#f0d890"); });
  s.drop(m, F + 14, 24, 6, 0.6), at(F + 10, () => { disc(m, F + 10, 24, 6, "#8a5a38"), disc(m, F + 8, 24, 6, "#c89868"), disc(m, F + 8, 21, 5, ac); });
  form(m - 46, F + 14, v.seed % 9), form(m + 48, F + 14, (v.seed % 9) + 4), form(m, F + 11, (v.seed % 9) + 2);
  // il banco del sarto: macchina, metro, puntaspilli
  k.counter(m - 88, F + 28, 34, { c: "#8a5a38", top: "#d8a878", h: 18 });
  at(F + 28, () => { const t0 = F + 10; p(m - 84, t0 - 2, 20, 2, "#22202c"), p(m - 82, t0 - 9, 15, 4, "#22202c"), p(m - 82, t0 - 9, 4, 8, "#22202c"), p(m - 69, t0 - 6, 2, 4, "#22202c"), p(m - 68, t0 - 3, 1, 3, "#e8ecf4"), disc(m - 66, t0 - 7, 2, 2, "#c0a060"), p(m - 80, t0 - 8, 8, 1, "#e0b850"), p(m - 72, t0 - 1, 14, 2, ac), disc(m - 59, t0 - 2, 2, 2, "#e84a5a"), p(m - 60, t0 - 5, 1, 2, "#ffffff"), p(m - 58, t0 - 5, 1, 2, "#ffd23d"); for (let i = 0; i < 24; i += 1) p(m - 86 + i, F + 17 + Math.round(Math.sin(i / 3.6) * 2), 1, 2, i % 4 ? "#ffd84a" : "#22202c"); });
  // l'appenderia tonda
  at(F + 34, () => { const x = m + 60; const y = F + 34; k.shadow(x, y, 32), p(x + 15, y - 30, 2, 30, "#c8ccd8"), p(x + 6, y - 2, 20, 2, "#8a8e9c"), p(x, y - 30, 32, 1, "#e8ecf4"); for (let i = 0; i < 10; i += 1) { const c = CL[(i * 2 + v.seed) % 9]!; const h = 15 + ((i * 5) % 7); p(x + 1 + i * 3, y - 29, 1, 2, "#c8ccd8"), p(x + i * 3, y - 27, 3, h, c), p(x + i * 3, y - 27, 1, h, tone(c, 0.25)), p(x + 2 + i * 3, y - 27, 1, h, tone(c, -0.35)); } });
  sides(88, 60, (x, i) => {
    if (i % 2 === 0) { // i camerini: tende, e sotto spuntano le scarpe
      p(x + 4, 20, 52, 3, "#c0a060"), p(x + 4, 20, 52, 1, "#f0d890");
      at(F + 3, () => { for (const [q, X] of [[0, x + 5], [1, x + 31]] as const) { p(X, 23, 24, F - 23, "#3a2c34"); for (let d = 0; d < 24; d += 1) p(X + d, 23, 1, 57 - (q ? 0 : 0), tone(ac, [0.16, 0.04, -0.14, -0.28, -0.1][(d + q) % 5]!)); [2, 8, 14, 20].forEach((d) => p(X + d, 21, 2, 2, "#e0b850")); if (q) p(X + 8, 83, 4, 2, "#22202c"), p(X + 14, 83, 4, 2, "#22202c"); box(X - 1, 20, 2, F - 17, "#f0e8e0", 0.2); } });
    } else { // cappelliere e cappelli
      k.bookcase(x + 6, F + 3, 46, 62, { kind: "boxes", c: "#f0e8e0", colors: ["#e8b8c0", "#b8c8d8", "#e8d8a8", ac], row: 15 });
      at(F + 4, () => [0, 1, 2].forEach((q) => { const X = x + 14 + q * 15; const c = CL[(q * 2 + i) % 9]!; p(X - 6, F - 65, 13, 1, tone(c, -0.2)), disc(X, F - 68, 4, 3, c), p(X - 4, F - 67, 9, 2, tone(c, -0.45)), p(X - 2, F - 70, 2, 1, tone(c, 0.35)); }));
      k.chair(x + 28, F + 26, -1, "#c0a060", ac), k.spot(x + 28, F + 26, "sit", -1);
    }
  });
  k.hang(m - 52, 22, "globe", "#fff0e0", 0.36), k.hang(m + 52, 22, "globe", "#fff0e0", 0.36);
  lit && live.push((t) => { const i = Math.floor(t / 600) % 5; g(m - 24 + i * 11, 24 + ((i * 13) % 30), 1, 1, "#ffffff"), t % 600 < 260 && (g(m - 25 + i * 11, 24 + ((i * 13) % 30), 3, 1, "#ffffff"), g(m - 24 + i * 11, 23 + ((i * 13) % 30), 1, 3, "#ffffff")); });
  k.spot(m - 70, F + 13, "stand", 1), k.spot(m + 28, F + 30, "stand", -1), k.spot(m - 30, F + 34, "phone", 1), k.spot(m + 56, F + 18, "carry", 1);
};
const H2 = F + 41;

export const video: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, line } = k;
  const [wall, ac, ac2] = one(v, [["#24306a", "#ffd23d", "#e83a4a"], ["#5a1c3a", "#5ae0e8", "#ff8a3a"], ["#1f4a4a", "#ff6aa8", "#ffd23d"]] as const);
  k.amb("#e0e0ff", 0.42, "#c8c8e8", 0.4), k.plates(wall, 40, 88), p(0, 9, k.W, 5, ac), p(0, 14, k.W, 2, ac2), k.cornice("#15182c", 5), k.skirt("#15182c", 5), k.floor("carpet", tone(wall, -0.2), tone(wall, -0.5), ac);
  /** Uno scaffale di cassette: di piatto le novità, di costa il resto. */
  const rack = (x: number, w: number, y: number, h: number, z: number) => at(y, () => {
    k.shadow(x, y + 1, w), box(x, y - h, w, h, "#2a2c40", 0.3), p(x, y - h - 2, w, 3, ac2);
    for (let r = 0; r * 13 < h - 12; r += 1) {
      const Y = y - h + 13 + r * 13;
      p(x + 2, Y - 11, w - 4, 11, "#12131f"), p(x + 1, Y, w - 2, 2, "#5a5e7c"), p(x + 1, Y, w - 2, 1, "#8a8eb0");
      const flat = (r + z) % 3 === 0;
      if (flat) for (let i = 0; i * 9 < w - 11; i += 1) { const c = ["#c83a3a", "#2f5a9a", "#e8a030", "#1c1a26", "#3a8a5a", "#7a3a8a", "#e8dcc0"][Math.floor(grain(i, r, z) * 7)]!; const X = x + 3 + i * 9; p(X, Y - 11, 8, 11, c), p(X, Y - 11, 8, 1, tone(c, 0.35)), p(X + 7, Y - 11, 1, 11, tone(c, -0.35)), i % 3 === 0 ? disc(X + 3, Y - 6, 2, 2, tone(c, 0.5)) : i % 3 === 1 ? (p(X + 2, Y - 8, 3, 3, "#e0a880"), p(X + 1, Y - 5, 5, 3, tone(c, -0.5))) : line(X + 1, Y - 4, X + 6, Y - 9, tone(c, 0.55)), p(X + 1, Y - 2, 6, 1, "#f0ece0"); }
      else for (let i = 0; i * 3 < w - 7; i += 1) { const u = grain(i, r, z + 9); if (u < 0.05) continue; const c = ["#1c1a26", "#c83a3a", "#e8e4d8", "#2f5a9a", "#e8a030", "#3a3c50", "#7a3a8a", "#3a8a5a"][Math.floor(u * 8)]!; p(x + 3 + i * 3, Y - 10, 2, 10, c), p(x + 3 + i * 3, Y - 10, 2, 1, tone(c, 0.35)), p(x + 3 + i * 3, Y - 7, 2, 3, u > 0.5 ? "#f0ece0" : tone(c, 0.4)); }
    }
  });
  rack(m - 84, 54, F + 2, 66, v.seed % 6), rack(m + 30, 54, F + 2, 66, (v.seed % 5) + 7);
  // il televisore in alto, col film del giorno
  p(m - 1, 0, 3, 8, "#5a5e6c"), k.panel(m - 20, 9, 40, 25, "noise", "#c8d8ff", { seed: 4, glow: 0.8, body: "#2a2c38" });
  if (lit) live.push((t) => {
    // un inseguimento: colline, strada, due macchine
    const T = t / 1000;
    s.self = 255;
    for (let y = 0; y < 14; y += 1) g(m - 20, 9 + y, 40, 1, mix("#ff8a5a", "#5a2a7a", 1 - y / 14));
    disc(m + 8, 19, 4, 4, "#ffe8a0"), g(m - 20, 22, 40, 12, "#2a1c3a");
    for (let x = 0; x < 40; x += 1) { const h = 3 + Math.round(Math.sin((x + T * 9) / 5) * 1.5 + Math.sin((x + T * 9) / 2.3)); g(m - 20 + x, 23 - h, 1, h, "#3a1c4a"); }
    g(m - 20, 26, 40, 6, "#4a4c60"); for (let i = 0; i < 6; i += 1) { const X = ((i * 8 - T * 34) % 48 + 48) % 48; X < 38 && g(m - 20 + X, 29, 3, 1, "#f0ece0"); }
    const a = Math.round(Math.sin(T * 1.7) * 4);
    g(m - 14 + a, 27, 9, 3, "#e83a4a"), g(m - 12 + a, 25, 5, 2, "#ff8a8a"), g(m - 13 + a, 30, 2, 1, "#15121c"), g(m - 7 + a, 30, 2, 1, "#15121c"), g(m + 4 - a, 27, 9, 3, "#2a4ac0"), g(m + 6 - a, 25, 5, 2, "#a8c0ff"), g(m + 5 - a, 30, 2, 1, "#15121c"), g(m + 11 - a, 30, 2, 1, "#15121c"), g(m + 8 - a, 24, 1, 1, blink(t, 1, 150) ? "#ff3a4a" : "#3a6aff"), g(m - 20, 9, 40, 1, "#0a0a12"), g(m - 20, 33, 40, 1, "#0a0a12");
    s.self = 0;
  });
  // dietro il banco: la macchina del popcorn e la sagoma di cartone
  at(F + 2, () => { box(m - 24, F - 34, 22, 36, "#c83a3a", 0.35), p(m - 22, F - 28, 18, 18, "#2a1c14"), s.self = lit ? 130 : 0, s.fade(m - 22, F - 28, 18, 18, "#ffe8a0", "#e8a040", 4), s.self = 0; for (let i = 0; i < 26; i += 1) p(m - 21 + ((i * 7) % 16), F - 12 - ((i * 5) % 8), 2, 2, i % 3 ? "#fff8e0" : "#f0d890"); p(m - 17, F - 27, 8, 4, "#c8ccd8"), p(m - 24, F - 37, 22, 3, "#f0ece0"), [0, 1, 2, 3].forEach((i) => p(m - 24 + i * 6, F - 37, 3, 3, "#c83a3a")); });
  lit && s.lamp(m - 13, F - 18, 26, "#ffd890", 0.6), live.push((t) => { for (let i = 0; i < 3; i += 1) { const u = ((t / 500 + i * 0.37) % 1); g(m - 16 + i * 4, F - 14 - Math.round(Math.sin(u * Math.PI) * 9), 2, 2, "#ffffff"); } });
  k.counter(m - 38, F + 24, 76, { c: ac2, top: "#e8e4f0", h: 20, kind: "steel" });
  at(F + 24, () => { const T = F + 4; k.crt(m - 32, T, "#ffb84a", { w: 18, h: 14, kind: "table", seed: 2 }), k.keys(m - 13, T, 10); for (let i = 0; i < 4; i += 1) p(m + 4 + (i % 2), T - 4 - i * 4, 14, 4, ["#1c1a26", "#2a2c3c", "#1c1a26", "#c83a3a"][i]!), p(m + 6 + (i % 2), T - 3 - i * 4, 8, 2, "#f0ece0"); box(m + 22, T - 8, 13, 8, "#3a3c50", 0.3), p(m + 24, T - 6, 8, 2, "#0a0a12"); });
  live.push((t) => { lit && g(m + 33, F - 2, 1, 1, blink(t, 7, 300) ? "#ff4a4a" : "#3a1414"); });
  sides(88, 58, (x, i) => {
    if (i === 0) at(F + 10, () => { // un robot di cartone a grandezza naturale
      k.shadow(x + 10, F + 10, 24), box(x + 14, F - 44, 16, 12, "#a8b0c0", 0.4), g(x + 17, F - 40, 3, 2, "#ff3a4a", lit ? 200 : 0), g(x + 24, F - 40, 3, 2, "#ff3a4a", lit ? 200 : 0), p(x + 18, F - 35, 8, 1, "#22242e"), p(x + 21, F - 48, 1, 4, "#8a8e9c"), p(x + 20, F - 49, 3, 2, ac), box(x + 10, F - 31, 24, 22, "#8a94a8", 0.4), p(x + 15, F - 27, 14, 9, "#22304a"), [0, 1, 2].forEach((q) => g(x + 17 + q * 4, F - 25, 2, 2, LEDS[q]!, lit ? 180 : 0)), box(x + 5, F - 30, 5, 18, "#a8b0c0", 0.3), box(x + 34, F - 30, 5, 18, "#a8b0c0", 0.3), box(x + 13, F - 9, 7, 17, "#a8b0c0", 0.3), box(x + 24, F - 9, 7, 17, "#a8b0c0", 0.3), p(x + 8, F + 8, 28, 2, "#c89458");
    }), k.poster(x + 38, 24, 18, 28, ac, 2);
    else if (i === 1) at(F + 10, () => { k.shadow(x + 14, F + 10, 28), box(x + 14, F - 24, 28, 34, ac, 0.35), p(x + 18, F - 16, 20, 4, "#15121c"), p(x + 20, F - 7, 16, 9, "#f0ece0"), p(x + 22, F - 5, 12, 5, "#22242e"), disc(x + 25, F - 3, 1, 1, "#f0ece0"), disc(x + 31, F - 3, 1, 1, "#f0ece0"); }), k.poster(x + 8, 22, 18, 28, "#3a3a8a", 1), k.poster(x + 32, 24, 18, 26, "#c86a2a", 0);
    else rack(x + 4, 50, F + 2, 66, i * 3);
  });
  k.hang(m - 56, 12, "tube", "#f0f0ff", 0.5), k.hang(m + 56, 12, "tube", "#f0f0ff", 0.5);
  k.spot(m + 2, F + 12, "stand", 1), k.spot(m - 58, F + 20, "stand", 1), k.spot(m + 50, F + 22, "read", -1), k.spot(m + 14, F + 38, "talk", -1);
};

export const foto: ShopRoom = (k, v) => {
  const { m, p, g, at, sides, lit, live, box, disc, s, line } = k;
  const wall = one(v, ["#5a5464", "#4a5a5a", "#6a5648"]);
  const sky = one(v, [["#7ab0d8", "#e8d8c0"], ["#c88aa0", "#f0d0a8"], ["#5a8a8a", "#d8d8a8"]] as const, 1);
  k.amb("#f0e8ff", 0.42, "#d8d0e0", 0.4), k.plaster(wall, F, 0.05), k.cornice("#2a2630", 5), k.skirt("#2a2630", 5), k.floor("wood", "#8a7058", "#685040", "#a08468", 0.2);
  // il fondale dipinto, che scende e si allarga sul pavimento
  at(F - 1, () => {
    box(m - 38, 7, 76, 5, "#8a5a38", 0.4), disc(m - 39, 9, 2, 3, "#c0a060"), disc(m + 38, 9, 2, 3, "#c0a060");
    s.fade(m - 34, 12, 68, 46, sky[0], sky[1], 8);
    for (const [x, y, w] of [[m - 24, 24, 15], [m + 8, 18, 18], [m - 4, 34, 12]] as const) for (let j = 0; j < 4; j += 1) p(x + j, y - j, w - j * 2, 1, mix(sky[1], "#ffffff", 0.65));
    for (let i = 0; i < 68; i += 1) { const a = Math.round(8 + 5 * Math.sin(i / 9 + 1) + 2 * Math.sin(i / 3.1)); p(m - 34 + i, 58 - a, 1, a, "#6a8a8a"); const b = Math.round(4 + 3 * Math.sin(i / 6)); p(m - 34 + i, 58 - b, 1, b, "#4a6a5a"); }
    for (let j = 0; j < F - 58; j += 1) p(m - 34, 58 + j, 68, 1, tone("#a89878", -0.1 + j * 0.006));
    p(m - 34, 12, 1, F - 12, "#f0e8d8"), p(m + 33, 12, 1, F - 12, tone(sky[0], -0.4));
  });
  for (let j = 0; j < 20; j += 1) p(m - 34 - j * 0.5, F + j, 68 + j, 1, tone("#b8a888", -j * 0.014)), p(m - 34 - j * 0.5, F + j, 1, 1, "#d8ccb0");
  // due ombrelli bianchi sui cavalletti
  const brolly = (x: number, d: number) => at(F + 16, () => {
    p(x, 34, 1, F - 18, "#22202a"), line(x, F + 6, x - 6, F + 16, "#22202a"), line(x, F + 6, x + 6, F + 16, "#22202a");
    // l'ombrello, quasi di fronte: otto spicchi, l'orlo tirato fra una stecca e l'altra, la lampada in mezzo
    const X = x + d * 4;
    s.self = lit ? 170 : 0;
    for (let j = -14; j <= 14; j += 1) for (let i = -9; i <= 9; i += 1) { const a = Math.atan2(j / 14, (i * d) / 9); const u = Math.hypot(j / 14, i / 9); const q = ((a / (Math.PI / 4)) % 1 + 1) % 1; if (u > 0.86 + Math.abs(q - 0.5) * 0.28) continue; p(X + i, 34 + j, 1, 1, q < 0.1 || q > 0.92 ? "#a8a4b8" : tone("#f4f0e8", 0.1 - u * 0.24 + (Math.floor(a / (Math.PI / 4)) % 2 ? 0.05 : -0.05))); }
    s.self = lit ? 255 : 0, disc(X, 34, 2, 3, "#fffbe8"), s.self = 0, p(X - d * 9 - (d > 0 ? 3 : 0), 32, 4, 5, "#3a3c48"), p(X - d * 8 - (d > 0 ? 0 : 7), 34, 8, 1, "#5a5e6c"), lit && s.lamp(X, 36, 50, "#fff4e0", 0.7);
  });
  brolly(m - 56, 1), brolly(m + 56, -1);
  // lo sgabello, e la macchina a soffietto sul treppiede di legno
  k.stool(m, F + 13, "#5a2a38", 13);
  at(F + 34, () => {
    const x = m - 44;
    const y = F + 34;
    s.drop(x, y, 12, 3, 0.6), line(x, y - 22, x - 8, y, "#c08848", 2), line(x + 2, y - 22, x + 10, y, "#8a5a30", 2), line(x + 1, y - 22, x + 1, y - 2, "#a87038", 2), box(x - 7, y - 36, 9, 14, "#8a5030", 0.35), [0, 1, 2, 3].forEach((i) => p(x + 2 + i * 2, y - 35 + (i >> 1), 2, 12 - (i >> 1) * 2, i % 2 ? "#3a2c34" : "#15121c")), box(x + 10, y - 34, 3, 10, "#8a5030", 0.3), p(x + 13, y - 31, 3, 5, "#c0a060"), p(x + 16, y - 30, 1, 3, "#8ac8ff"), p(x - 12, y - 38, 7, 11, "#22202a"), p(x - 13, y - 34, 4, 12, "#22202a"), p(x - 12, y - 38, 7, 1, "#4a4658");
  });
  // ogni tanto, un lampo
  if (lit) live.push((t) => { const q = t % 5200; if (q < 150) for (let y = 10; y < k.H; y += 1) for (let x = m - 74; x < m + 74; x += 1) s.beam(x, y, "#ffffff", (q < 60 ? 0.5 : 0.22) * Math.max(0, 1 - Math.hypot((x - m) / 74, (y - 60) / 74))); });
  sides(66, 60, (x, i) => {
    if (i % 4 === 0) { // la camera oscura, con la lampada rossa e le stampe appese
      at(F + 1, () => { box(x + 6, 24, 46, F - 23, "#22182a", 0.3), p(x + 9, 27, 40, F - 27, "#1a0a10"); s.self = lit ? 130 : 0, s.fade(x + 9, 27, 40, F - 27, "#6a1420", "#2a0810", 5), s.self = 0; p(x + 9, 38, 40, 1, "#c8a088"); [0, 1, 2, 3].forEach((q) => (p(x + 11 + q * 10, 39, 8, 9, "#e8a090"), p(x + 12 + q * 10, 40, 6, 6, q % 2 ? "#5a1a20" : "#8a3a34"), p(x + 14 + q * 10, 37, 1, 3, "#c89458"))); p(x + 11, 74, 36, 3, "#4a1c22"), [["#c84a3a", 0], ["#a83a34", 12], ["#d86a4a", 24]].forEach(([c, d]) => (p(x + 12 + Number(d), 70, 10, 4, "#2a0c12"), p(x + 13 + Number(d), 70, 8, 2, String(c)))); });
      g(x + 27, 17, 5, 4, "#ff2a3a", lit ? 255 : 0), p(x + 26, 21, 7, 2, "#5a5e6c"), lit && (s.lamp(x + 29, 22, 26, "#ff3a3a", 0.8), s.lamp(x + 29, 54, 34, "#ff2a30", 0.6)), k.spot(x + 40, F + 6, "read", -1);
    } else if (i % 4 === 1) { // il banco degli apparecchi
      k.counter(x + 4, F + 14, 52, { c: "#5a3a2c", top: "#a87848", h: 20, kind: "glass" });
      at(F + 14, () => { for (let q = 0; q < 6; q += 1) { const X = x + 7 + q * 8; const y = F + 8; p(X, y - 5, 7, 5, q % 2 ? "#22242e" : "#c8ccd8"), p(X, y - 4, 7, 2, q % 2 ? "#5a3a2c" : "#22242e"), disc(X + 3, y - 2, 1, 1, "#7ab0e0"), p(X + 1, y - 6, 2, 1, "#8a8e9c"); } box(x + 36, F - 18, 15, 12, "#8a8478", 0.3), p(x + 38, F - 16, 11, 4, "#22242e"), p(x + 10, F - 9, 12, 3, "#ffd23d"), p(x + 12, F - 11, 9, 2, "#e84a3a"); });
      for (let r = 0; r < 3; r += 1) for (let q = 0; q < 3; q += 1) k.frame(x + 6 + q * 17, 14 + r * 17, 14, 13, i * 3 + r * 5 + q + (v.seed % 11), ["#22202a", "#c0a060", "#e8e4d8"][(r + q) % 3]!);
    } else k.sofa(x + 8, F + 14, 38, "#6a4a5a"), [0, 1].forEach((q) => k.frame(x + 8 + q * 22, 22, 18, 24, i + q * 3 + 2)), k.spot(x + 20, F + 15, "sit", 1), k.plant(x + 54, F + 12, 1);
  });
  // un filo di stampe ad asciugare
  p(m + 40, 20, 26, 1, "#c8c0a8"), [0, 1, 2].forEach((i) => (p(m + 41 + i * 8, 21, 7, 8, "#f4f0e8"), p(m + 42 + i * 8, 22, 5, 5, ["#5a7a9a", "#9a6a5a", "#5a8a6a"][i]!), p(m + 44 + i * 8, 19, 1, 3, "#c89458"))), k.dust(m - 50, 20, 100, 90, 18);
  k.spot(m - 58, F + 34, "stand", 1), k.spot(m, F + 13, "sit", 1, {}, 8), k.spot(m + 34, F + 34, "stand", -1), k.spot(m + 62, F + 36, "phone", -1);
};
