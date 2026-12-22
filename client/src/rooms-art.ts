// Le stanze del gateway in pixel art, 48×36, disegnate una volta sola e riusate come immagini.
// Sul telefono si vedono quadrate: quello che conta sta fra la colonna 6 e la 42.
import type { RoomModule, Signal } from "../../shared/rooms.ts";

const W = 48;
const H = 36;
export type RoomPic = RoomModule | "empty" | `shut-${Signal}` | "door" | "vault" | "brick" | "thief" | "thief-red";
type P = (x: number, y: number, w: number, h: number, c: string) => void;

const hash = (x: number, y: number) => {
  const h = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

/** La stanza vuota: muro di fondo, pareti in prospettiva, pavimento a lastre, una lampada. */
function shell(p: P, light = "#2ef2ff") {
  p(0, 0, W, H, "#0a0d18");
  // muro di fondo a pannelli
  for (let x = 9; x < 39; x += 1) for (let y = 6; y < 23; y += 1) p(x, y, 1, 1, (x - 9) % 10 === 0 || y === 14 ? "#141d38" : hash(x, y) > 0.86 ? "#1f2c4d" : "#1a2544");
  p(9, 6, 30, 1, "#2f4472");
  p(9, 22, 30, 1, "#0d1222");
  // soffitto e pareti
  for (let i = 0; i < 9; i += 1) {
    const top = Math.floor((i * 6) / 9);
    const low = H - 1 - Math.floor((i * 13) / 9);
    p(i, top, 1, low - top, i % 4 === 3 ? "#10182f" : "#141d38");
    p(W - 1 - i, top, 1, low - top, i % 4 === 3 ? "#0d1428" : "#111930");
    p(i, top, W - 2 * i, 1, "#0d1222");
  }
  // pavimento: lastre che si allargano verso chi guarda
  for (let y = 23; y < H; y += 1) {
    const d = (y - 22) / 13;
    const x0 = Math.round(9 - d * 9);
    p(x0, y, W - 2 * x0, 1, y === 25 || y === 29 ? "#141d38" : "#202b4a");
    for (let k = 1; k < 6; k += 1) p(Math.round(x0 + ((W - 2 * x0) * k) / 6), y, 1, 1, "#141d38");
  }
  // lampada e il suo riflesso
  p(20, 5, 8, 1, light);
  p(21, 6, 6, 1, "#3d5a8f");
  p(18, 27, 12, 1, "#2b3a63");
  p(20, 31, 8, 1, "#26345a");
}

const PICS: Record<RoomPic, (p: P) => void> = {
  empty: (p) => shell(p),
  sensor: (p) => {
    shell(p, "#ffb000");
    // due colonnine e tre fasci
    for (const x of [7, 38]) {
      p(x, 9, 3, 21, "#45557d");
      p(x, 9, 1, 21, "#7487b3");
      p(x - 1, 30, 5, 2, "#2f4472");
    }
    for (const y of [13, 19, 25]) {
      p(10, y, 28, 1, "#ff3355");
      p(10, y + 1, 28, 1, "#5c1a35");
      p(9, y - 1, 1, 3, "#ff8aa0");
      p(38, y - 1, 1, 3, "#ff8aa0");
    }
  },
  grate: (p) => {
    shell(p, "#ff3355");
    // sbarre piene, traverse, serratura
    for (let x = 6; x < 43; x += 6) {
      p(x, 4, 3, 28, "#5b6b95");
      p(x, 4, 1, 28, "#9fb2dc");
      p(x + 2, 4, 1, 28, "#2f3b60");
    }
    for (const y of [8, 26]) {
      p(4, y, 40, 3, "#45557d");
      p(4, y, 40, 1, "#8ea2d0");
      for (let x = 7; x < 43; x += 6) p(x, y + 1, 1, 1, "#d6e4ff");
    }
    p(19, 14, 10, 9, "#2a1420");
    p(20, 15, 8, 7, "#ffb000");
    p(20, 15, 8, 1, "#ffe08a");
    p(23, 17, 2, 2, "#2a1420");
    p(23, 19, 2, 2, "#2a1420");
  },
  decoy: (p) => {
    shell(p, "#7487b3");
    // una grata di cartone: piatta, storta, retta da due puntelli
    p(9, 8, 28, 20, "#6b5a45");
    p(9, 8, 28, 1, "#a08a68");
    p(9, 27, 28, 1, "#45392b");
    for (let x = 12; x < 36; x += 5) {
      p(x, 10, 2, 16, "#c9b48a");
      p(x + 2, 10, 1, 16, "#45392b");
    }
    p(20, 15, 7, 6, "#c98f2a");
    p(22, 17, 2, 2, "#45392b");
    // l'angolo piegato e il nastro
    p(33, 8, 4, 1, "#0a0d18");
    p(35, 9, 2, 1, "#0a0d18");
    p(7, 7, 6, 2, "#d6e4ff");
    p(38, 26, 2, 6, "#6b5a45");
    p(39, 24, 2, 4, "#6b5a45");
    p(37, 32, 6, 1, "#45392b");
  },
  mirror: (p) => {
    shell(p, "#9d5cff");
    // specchio a figura intera, cornice, riflessi obliqui
    p(14, 4, 20, 27, "#4a2f7d");
    p(15, 5, 18, 25, "#9d5cff");
    p(16, 6, 16, 23, "#123a55");
    for (let y = 6; y < 29; y += 1) for (let x = 16; x < 32; x += 1) {
      const d = (x + y) % 19;
      if (d < 4) p(x, y, 1, 1, "#2ef2ff");
      else if (d < 6) p(x, y, 1, 1, "#1b86a3");
      else if (y > 21) p(x, y, 1, 1, "#0f2c42");
    }
    p(12, 31, 24, 2, "#4a2f7d");
    p(12, 31, 24, 1, "#c9a2ff");
    p(23, 4, 2, 1, "#ffffff");
  },
  camera: (p) => {
    shell(p, "#39ff88");
    // cono di luce, staffa, corpo con la spia
    for (let i = 0; i < 17; i += 1) p(21 + i, 12 + i, Math.min(24, 3 + Math.floor(i * 0.9)), 1, i % 2 ? "#1f4a45" : "#23594f");
    p(9, 3, 3, 9, "#45557d");
    p(11, 6, 5, 2, "#7487b3");
    p(14, 4, 12, 9, "#9fb2dc");
    p(14, 4, 12, 1, "#ffffff");
    p(14, 12, 12, 1, "#45557d");
    p(23, 6, 5, 5, "#0a0d18");
    p(24, 7, 3, 3, "#2ef2ff");
    p(16, 6, 3, 3, "#ff3355");
  },
  "shut-quiet": (p) => shut(p, "#2f4472", "#45557d", 0),
  "shut-hum": (p) => shut(p, "#8a5f00", "#ffb000", 1),
  "shut-hot": (p) => shut(p, "#8a1a30", "#ff3355", 2),
  door: (p) => {
    p(0, 0, W, H, "#0a0d18");
    steel(p, "#2f4472", "#5b6b95");
    // un punto interrogativo inciso
    p(20, 12, 8, 2, "#d6e4ff");
    p(26, 13, 2, 5, "#d6e4ff");
    p(23, 17, 4, 2, "#d6e4ff");
    p(23, 18, 2, 4, "#d6e4ff");
    p(23, 24, 2, 2, "#d6e4ff");
  },
  vault: (p) => {
    p(0, 0, W, H, "#0a0d18");
    steel(p, "#6b4a00", "#ffb000");
    // volante della cassaforte
    for (let y = -10; y <= 10; y += 1) for (let x = -10; x <= 10; x += 1) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= 10.2) p(24 + x, 18 + y, 1, 1, d > 8.6 ? "#ffe08a" : d > 7 ? "#8a5f00" : (x === 0 || y === 0) && d > 2 ? "#ffe08a" : d <= 2.6 ? "#ffffff" : x + y < 0 ? "#4a3a18" : "#33270f");
    }
    for (const [x, y] of [[9, 5], [37, 5], [9, 29], [37, 29]] as const) p(x, y, 2, 2, "#ffe08a");
  },
  brick: (p) => {
    p(0, 0, W, H, "#0a0d18");
    steel(p, "#1f2c4d", "#2f4472");
    for (let y = 5; y < 32; y += 4) for (let x = 8; x < 40; x += 8) {
      const o = (y - 5) % 8 ? 4 : 0;
      p(x + o, y, Math.min(7, 40 - x - o), 3, hash(x, y) > 0.5 ? "#5b3040" : "#6e3a4a");
      p(x + o, y, Math.min(7, 40 - x - o), 1, "#8a5060");
    }
  },
  thief: (p) => thief(p, "#2ef2ff"),
  "thief-red": (p) => thief(p, "#ff3355"),
};

function steel(p: P, edge: string, hi: string) {
  p(6, 1, 36, 34, edge);
  p(6, 1, 36, 1, hi);
  p(6, 1, 1, 34, hi);
  p(8, 3, 32, 30, "#121a30");
  p(8, 3, 32, 1, "#1f2c4d");
}

/** Una porta chiusa: quello che si sente da fuori la colora. */
function shut(p: P, edge: string, hi: string, heat: number) {
  p(0, 0, W, H, "#070a12");
  steel(p, edge, hi);
  p(23, 5, 2, 27, "#0a0d18");
  for (const x of [9, 28]) {
    p(x, 8, 11, 9, "#0d1428");
    p(x, 20, 11, 9, "#0d1428");
    p(x, 8, 11, 1, "#1f2c4d");
    p(x, 20, 11, 1, "#1f2c4d");
  }
  p(20, 17, 2, 4, hi);
  p(26, 17, 2, 4, hi);
  if (heat === 1)
    // vibrazioni
    for (const x of [11, 30]) for (let k = 0; k < 8; k += 1) p(x + k, 12 + [0, -1, -2, -1, 0, 1, 2, 1][k]!, 1, 2, "#ffb000"), p(x + k, 24 + [0, 1, 2, 1, 0, -1, -2, -1][k]!, 1, 1, "#8a5f00");
  if (heat === 2) {
    // luce rossa da sotto e fra le ante
    p(23, 5, 2, 27, "#ff3355");
    p(8, 31, 32, 2, "#ff3355");
    p(8, 29, 32, 2, "#8a1a30");
    for (const x of [12, 17, 30, 35]) p(x, 22, 1, 5, "#c22a48"), p(x + 1, 24, 1, 3, "#8a1a30");
  }
}

/** L'intruso: cappuccio, zaino, la luce del palmare. Sta su sfondo trasparente. */
function thief(p: P, glow: string) {
  p(18, 32, 13, 2, "rgba(0,0,0,.55)");
  p(18, 6, 13, 12, "#05060b");
  p(14, 16, 20, 12, "#05060b");
  p(18, 26, 14, 7, "#05060b");
  p(20, 7, 9, 3, "#4d5a96");
  p(19, 9, 11, 8, "#6c7cc0");
  p(19, 9, 2, 8, "#b9c6f2");
  p(22, 11, 7, 5, "#0a0d18");
  p(24, 13, 1, 1, glow);
  p(27, 13, 1, 1, glow);
  p(18, 17, 13, 10, "#4d5a96");
  p(18, 17, 2, 10, "#b9c6f2");
  p(15, 18, 3, 8, "#a0603c");
  p(15, 18, 3, 1, "#d08a58");
  p(30, 19, 3, 5, "#6c7cc0");
  p(32, 21, 4, 4, "#0a0d18");
  p(33, 22, 2, 2, glow);
  p(20, 27, 4, 6, "#38427a");
  p(26, 27, 4, 6, "#38427a");
  p(19, 32, 5, 1, "#d6e4ff");
  p(26, 32, 5, 1, "#d6e4ff");
}

const cache = new Map<RoomPic, string>();
export function roomPic(name: RoomPic): string {
  let url = cache.get(name);
  if (!url) {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d")!;
    PICS[name]((x, y, w, h, col) => ((g.fillStyle = col), g.fillRect(x, y, w, h)));
    cache.set(name, (url = c.toDataURL()));
  }
  return url;
}
