// Lo schermo tondo: gli anelli, la lancetta, chi parla e chi no. Le forme dicono quello che dicono i colori, così si legge anche senza.
import { FAMS, GRADES, modelById, type Blip, type EchoDot, type Field, type Pt } from "../../shared/traffic.ts";
import { bayer, grain, mix, Pix, tone, type C } from "./pix.ts";
import { cl, TAU, type G } from "./orbit-art.ts";
import { wordW, write } from "./slow-words.ts";
import { t as tr } from "./i18n.ts";
import { blitPlane, planSprite } from "./traffic-plane.ts";

export const SC = 360, SR = 168, MID = 180;
export const ZOOMS = [420, 200, 90, 35] as const;
export type ScopeView = { blips: Blip[]; echoes: EchoDot[]; fields: Field[]; mask: number[]; wind: [number, number]; range: number; sel: string | null; at: number; jam: boolean; echo: boolean; storm: boolean; names: boolean; only: ((b: Blip) => boolean) | null };
export const toPx = (range: number, x: number, y: number): Pt => [MID + (x / range) * SR, MID - (y / range) * SR];
export const toKm = (range: number, px: number, py: number): Pt => [((px - MID) / SR) * range, ((MID - py) / SR) * range];
/** Dove si trova adesso, un po' più in là dell'ultima volta che l'ha detto. */
export const whereNow = (b: Blip, at: number): Pt => { const h = Math.min(120_000, Math.max(0, Date.now() - at)) / 3_600_000, v = b.silent || b.car || b.kmh > 5000 ? 0 : b.kmh > 0 ? b.kmh : 0, r = (b.hdg * Math.PI) / 180; return [b.x + Math.sin(r) * v * h, b.y + Math.cos(r) * v * h]; };
export function nearest(v: ScopeView, px: number, py: number, reach = 16): Blip | null { let best: Blip | null = null, d = reach; for (const b of v.blips) { if (v.only && !v.only(b)) continue; const [x, y] = toPx(v.range, ...whereNow(b, v.at)), q = Math.hypot(px - x, py - y) - (b.sos || b.watch ? 2 : 0); if (q < d) (d = q), (best = b); } return best; }

const ANG = new Float32Array(SC * SC), RAD = new Float32Array(SC * SC);
for (let y = 0; y < SC; y += 1) for (let x = 0; x < SC; x += 1) { ANG[y * SC + x] = (Math.atan2(x - MID, MID - y) + TAU) % TAU, (RAD[y * SC + x] = Math.hypot(x - MID, y - MID)); }
/** Fin dove si sente, da questo tetto, un mezzo a undicimila metri in quella direzione. */
const reachOf = (deg: number) => { for (let d = 420; d > 20; d -= 8) if ((Math.atan2(10.8 - (d * d) / 17_000, d) * 180) / Math.PI > deg - 0.2) return d; return 20; };
let memo: { key: string; s: Pix } | null = null;
function base(v: ScopeView): Pix {
  const s = new Pix(SC, SC); s.self = 255; const reach = v.mask.map(reachOf);
  for (let y = 0; y < SC; y += 1) for (let x = 0; x < SC; x += 1) {
    const i = y * SC + x, r = RAD[i]!, a = (ANG[i]! / TAU) * 72, k = Math.floor(a), far = reach[k % 72]! * (1 - (a - k)) + reach[(k + 1) % 72]! * (a - k), km = (r / SR) * v.range;
    if (r > SR + 9) { const u = cl((r - SR - 9) / 60), rim = r < SR + 11; s.dot(x, y, rim ? "#1a1c22" : tone("#5a6672", (0.2 - (x + y) / (SC * 2) * 0.5) - u * 0.1 + (grain(x, y, 4) - 0.5) * 0.06)); continue; }
    if (r > SR) { const m = v.mask[Math.floor(a) % 72]!, h = SR + 1 + Math.min(7.5, m * 2.6); s.dot(x, y, r < h ? tone("#3a5a4c", (grain(k, 1, 8) - 0.5) * 0.3) : "#0a1412"); continue; }
    const blind = km > far, z = 0.1 + (1 - r / SR) * 0.1 + (grain(x, y, 9) - 0.5) * 0.05 + bayer(x, y) * 0.03; s.dot(x, y, blind ? ((x + y) % 5 === 0 ? "#1c4038" : "#061412") : mix("#081a18", "#1c5a4c", z));
  }
  for (let i = 1; i <= 4; i += 1) { const r = (SR / 4) * i; for (let q = 0; q < r * 7; q += 1) { const a = (q / (r * 7)) * TAU; if (i < 4 && Math.floor(a * r * 0.25) % 2) continue; s.dot(MID + Math.sin(a) * r, MID - Math.cos(a) * r, i === 4 ? "#4ac0a0" : "#26705e"); } if (i < 4) { const l = String(Math.round((v.range / 4) * i)); s.p(MID + 3, MID - r - 4, wordW(l) + 2, 7, "#0a1c1a"), write(s, MID + 4, MID - r - 3, l, "#4a9a86"); } }
  for (let d = 0; d < 72; d += 1) { const a = (d / 72) * TAU, l = d % 6 ? 3 : 7; s.line(MID + Math.sin(a) * (SR - l), MID - Math.cos(a) * (SR - l), MID + Math.sin(a) * SR, MID - Math.cos(a) * SR, d % 6 ? "#2f8470" : "#6ae0c0"); }
  for (let q = 6; q < SR - 8; q += 5) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) s.dot(MID + q * i, MID + q * j, "#1f5a4e");
  for (const [q, x, y] of [["N", MID - 2, MID - SR + 10], ["S", MID - 2, MID + SR - 16], ["E", MID + SR - 16, MID - 3], [tr("ovest") === "west" ? "W" : "O", MID - SR + 11, MID - 3]] as const) write(s, x, y, q, "#8af0d4");
  for (const f of v.fields) { const [x, y] = toPx(v.range, f.x, f.y); if (Math.hypot(x - MID, y - MID) > SR - 5) continue; const l = v.range < 100 ? 6 : 3, a = (f.id * 1.7) % 3.14; s.line(x - Math.sin(a) * l, y + Math.cos(a) * l, x + Math.sin(a) * l, y - Math.cos(a) * l, f.run > 2100 ? "#d8c890" : "#8a8a68", v.range < 100 ? 3 : 2); if (v.range < 100) { const w = wordW(f.name.toUpperCase()); if (x + 9 + w < MID + SR - 10) write(s, x + 9, y - 3, f.name.toUpperCase(), "#a8b890"); } }
  // casa: un tetto con l'antenna
  s.art(MID - 5, MID - 7, [".....a.....", ".....a.....", "....aaa....", "...ttttt...", "..ttttttt..", ".ttttttttt.", "..wwwwwww..", "..wwwdwww..", "..wwwdwww.."], { a: "#e8fff4", t: "#ff8a5a", w: "#ffe8c0", d: "#7a4a2a" });
  // il riflesso del vetro
  for (let i = 0; i < 90; i += 1) { const a = 3.9 + i * 0.011; s.dot(MID + Math.cos(a) * (SR - 13), MID + Math.sin(a) * (SR - 13), "#3f8f7e"); if (i % 3) s.dot(MID + Math.cos(a) * (SR - 14), MID + Math.sin(a) * (SR - 14), "#2a6a5c"); }
  for (const [x, y] of [[14, 14], [SC - 15, 14], [14, SC - 15], [SC - 15, SC - 15]] as const) s.disc(x, y, 5, 5, "#2e3640"), s.disc(x - 1, y - 1, 4, 4, "#a8b4c0"), s.line(x - 3, y + 1, x + 2, y - 3, "#4a5460"); s.develop(0); return s;
}

const COL = { chi: "#7ad0b8", meta: "#b8f0c8", noto: "#ffffff" } as const;
export const toneOf = (b: Blip): string => (b.sos ? "#ff6a5a" : b.fast ? "#ffd23d" : b.silent ? "#8a98a4" : b.grade && b.grade > 1 ? GRADES[b.grade].color : b.known.length >= 3 ? COL.noto : b.known.length ? COL.meta : COL.chi);
export function drawScope(g: G, v: ScopeView, t: number) {
  const key = JSON.stringify([v.range, v.mask, v.fields.length, v.fields[0]?.x]), s = memo?.key === key ? memo.s : (memo = { key, s: base(v) }).s; s.begin(), (s.self = 255); const now = t / 1000, sweep = (now * 0.9) % TAU;
  // la scia della lancetta
  for (let i = 0; i < ANG.length; i += 1) { const r = RAD[i]!; if (r >= SR || r < 8) continue; const d = (sweep - ANG[i]! + TAU) % TAU; if (d < 0.95) { const k = (1 - d / 0.95) ** 2 * 0.34; if (k > bayer(i % SC, Math.floor(i / SC)) * 0.13) s.veil(i % SC, Math.floor(i / SC), 1, 1, "#5affc8", k); } } s.line(MID, MID, MID + Math.sin(sweep) * (SR - 1), MID - Math.cos(sweep) * (SR - 1), "#a8ffe0"); s.art(MID - 2, MID - 4, ["..t..", ".ttt.", "ttttt"], { t: "#ff8a5a" });
  if (v.storm) for (let i = 0; i < 46; i += 1) { const a = grain(i, Math.floor(now * 3), 5) * TAU, r = grain(i, 2, Math.floor(now * 3)) * SR; s.dot(MID + Math.sin(a) * r, MID - Math.cos(a) * r, "#c8ffe8"); }
  for (const e of v.echoes) { const [x, y] = toPx(v.range, e.x, e.y), r = RAD[Math.round(y) * SC + Math.round(x)] ?? 999; if (!(r < SR - 3)) continue; const age = ((sweep - Math.atan2(e.x, e.y) + TAU * 2) % TAU) / TAU, c = mix("#ffb84a", "#4a3a20", age * 0.8), n = 1 + Math.round(e.s * 2); for (let j = -n; j <= n; j += 1) for (let i = -n; i <= n; i += 1) if (i * i + j * j <= n * n + 0.6 && grain(x + i, y + j, Math.floor(now)) < 0.55 + e.s * 0.45) s.dot(x + i, y + j, c); }
  const l = v.blips.filter((b) => !v.only || v.only(b)), used: [number, number, number, number][] = [], labels: { b: Blip; x: number; y: number }[] = [];
  for (const b of l) {
    const [kx, ky] = whereNow(b, v.at), [x, y] = toPx(v.range, kx, ky), c = toneOf(b), sel = b.bid === v.sel; const r = Math.hypot(x - MID, y - MID);
    // la traccia: punti sempre più radi
    b.trail.forEach(([tx, ty], i) => { const [px, py] = toPx(v.range, tx, ty); if (Math.hypot(px - MID, py - MID) < SR - 2) s.dot(px, py, mix("#123a34", sel ? "#ffffff" : c, 0.25 + (i / b.trail.length) * 0.5)); });
    if (r > SR - 4) { if (r < SR * 1.6 && (sel || b.watch || b.sos)) { const a = Math.atan2(x - MID, MID - y); s.disc(MID + Math.sin(a) * (SR + 4), MID - Math.cos(a) * (SR + 4), 2, 2, c); } continue; }
    const X = Math.round(x), Y = Math.round(y), a = (b.hdg * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a), jit = b.prec < 7 && Math.floor(now * 4) % 2 ? 1 : 0;
    if (b.prec < 10) for (let i = 0; i < 22; i += 1) { const q = (i / 22) * TAU; if (i % 3) s.dot(X + Math.cos(q) * (13 - b.prec), Y + Math.sin(q) * (13 - b.prec), "#ff9a4a"); }
    if (b.kmh > 0 && !b.car) { const n = cl(b.kmh / 90, 3, 12) + (sel ? 6 : 0); for (let i = 4; i < 4 + n; i += 1) if (i % 2) s.dot(X + dx * i, Y + dy * i, mix("#1c5a4c", c, 0.7)); }
    if (v.range <= 90 && b.model) blitPlane(s, planTurn(b.model, b.hdg), X, Y, true, t, { shade: c });
    else if (b.silent) s.line(X - 3, Y - 3, X + 3, Y + 3, c), s.line(X + 3, Y - 3, X - 3, Y + 3, c); else if (b.car) s.p(X - 2, Y - 1, 5, 3, "#ffd23d"), s.dot(X - 1, Y + 2, "#ffffff"), s.dot(X + 1, Y + 2, "#ffffff");
    else if (!b.known.length || (b.known.length <= 2 && !b.known.includes("codice"))) { for (let i = 0; i <= 3; i += 1) for (const [q, w] of [[i, 3 - i], [-i, 3 - i], [i, i - 3], [-i, i - 3]] as const) s.dot(X + q, Y + w, c); if (b.known.length) s.dot(X, Y, c); if (b.q < 0.3 && Math.floor(now * 2 + b.x) % 2) s.dot(X, Y, "#0a1c1a"); }
    else { for (let i = -3; i <= 4; i += 1) { const w = Math.round((4 - i) * 0.45); for (let j = -w; j <= w; j += 1) s.dot(X + jit + dx * i - dy * j, Y + dy * i + dx * j, i < -1 && Math.abs(j) < 1 ? "#0a1c1a" : c); } }
    if (b.watch) s.ring(X, Y, 7, 7, "#ffd23d"); if (b.caseId) s.p(X + 5, Y - 7, 4, 3, "#ffb84a"), s.p(X + 5, Y - 8, 2, 1, "#ffb84a"); if (b.sos && Math.floor(now * 2) % 2) { const q = 9 + (Math.floor(now * 4) % 3) * 2; s.line(X - q, Y - q, X + q, Y - q, c), s.line(X + q, Y - q, X + q, Y + q, c), s.line(X + q, Y + q, X - q, Y + q, c), s.line(X - q, Y + q, X - q, Y - q, c); }
    if (sel) for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) s.line(X + i * 11, Y + j * 11, X + i * 6, Y + j * 11, "#ffffff"), s.line(X + i * 11, Y + j * 11, X + i * 11, Y + j * 6, "#ffffff"); used.push([X - 5, Y - 5, 11, 11]); labels.push({ b, x: X, y: Y });
  }
  const rank = (b: Blip) => (b.bid === v.sel ? 9 : b.sos ? 8 : b.fast ? 6 : b.watch ? 5 : (b.grade ?? 0) > 2 ? 4 : v.range <= 90 ? 2 : v.names ? 1 : 0);
  for (const { b, x, y } of labels.sort((p, q) => rank(q.b) - rank(p.b))) { if (!rank(b)) continue; const w1 = (b.fast ?? (b.name || (b.code ? b.code.toUpperCase() : ""))).toUpperCase(); if (!w1) continue; const w = wordW(w1), pos = ([[x + 9, y - 9], [x + 9, y + 4], [x - 10 - w, y - 9], [x - 10 - w, y + 4]] as const).find(([a, d]) => Math.hypot(a - MID, d - MID) < SR - 2 && Math.hypot(a + w - MID, d - MID) < SR - 2 && !used.some(([q, e, m, n]) => a < q + m && a + w > q && d - 1 < e + n && d + 7 > e)); if (!pos) continue; s.veil(pos[0] - 1, pos[1] - 1, w + 2, 7, "#061412", 0.75), write(s, pos[0], pos[1], w1, b.bid === v.sel ? "#ffffff" : toneOf(b)); used.push([pos[0] - 1, pos[1] - 1, w + 2, 8]); }
  // il vento in quota, nell'angolo
  const wa = ((v.wind[0] + 180) * Math.PI) / 180, X = SC - 34, Y = 36; s.disc(X, Y, 13, 13, "#10201e"), s.ring(X, Y, 13, 13, "#8a98a4"); s.line(X - Math.sin(wa) * 9, Y + Math.cos(wa) * 9, X + Math.sin(wa) * 9, Y - Math.cos(wa) * 9, "#8ae0ff", 2); s.disc(X + Math.sin(wa) * 9, Y - Math.cos(wa) * 9, 2, 2, "#ffffff"); void FAMS, void modelById; s.self = 0, s.flush(g);
}
/** La sagoma vista da sopra, girata sulla rotta. */
const turned = new Map<string, ReturnType<typeof planSprite>>();
function planTurn(id: string, hdg: number) { const h = Math.round(hdg / 15) * 15, key = `${id}:${h}`; let r = turned.get(key); if (r) return r; const m = modelById.get(id)!, s = planSprite(id, null, Math.min(0.5, 19 / m.len)), a = (h * Math.PI) / 180, n = s.w, out = new Int32Array(n * n).fill(-1), c = n / 2; for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { const dx = x - c, dy = y - c, u = Math.round(c + dx * Math.cos(a) + dy * Math.sin(a)), w = Math.round(c - dx * Math.sin(a) + dy * Math.cos(a)); if (u >= 0 && w >= 0 && u < n && w < n) out[y * n + x] = s.a[w * n + u]!; } r = { ...s, a: out }; if (turned.size > 400) turned.clear(); turned.set(key, r); return r; }

// ------------------------------------------------------------------ agganciare: l'antenna segue, i messaggi passano
import { driftOf, PIECES, PIECE_IDS, pulsesOf, STEPS } from "../../shared/traffic.ts";
export const HK_W = 480, HK_H = 190;
export type HookView = { seed: string; q: number; hand: readonly number[]; picks: readonly number[]; now: number; pick: number; pos: number; wide: number; night: boolean; had: number[] };
const HEAD = 96, LANE = 17, TOP = 92;
const HS = Array.from({ length: 32 }, (_, i) => mix(i > 15 ? "#0c1230" : "#4a86c0", i > 15 ? "#2a3060" : "#d8e4e0", (i % 16) / 15));
let hp: Pix | null = null;
export function drawHook(g: G, v: HookView, t: number) {
  const s = (hp ??= new Pix(HK_W, HK_H)), d = driftOf(v.seed), pu = pulsesOf(v.seed), at = (n: number) => { const a = cl(Math.floor(n), 0, STEPS - 1), b = Math.min(STEPS - 1, a + 1), k = cl(n - a), e = k * k * (3 - 2 * k); return d[a]! * (1 - e) + d[b]! * e; }; s.live = true, (s.self = 255), (s.near = 255);
  // il cielo sopra il tetto, e il mezzo che ci scivola dentro
  for (let y = 0; y < 86; y += 1) for (let x = 0; x < HK_W; x += 1) s.dot(x, y, HS[(v.night ? 16 : 0) + Math.max(0, Math.min(15, Math.floor((y / 90 + (bayer(x, y) - 0.5) * 0.09) * 16)))]!); if (v.night) for (let i = 0; i < 60; i += 1) s.dot(grain(i, 1, 2) * HK_W, grain(i, 2, 2) * 70, i % 5 ? "#8a98c8" : "#ffffff"); else for (let i = 0; i < 4; i += 1) { const x = ((i * 137 + t / 160) % 560) - 40, y = 14 + i * 13; for (let j = 0; j < 7; j += 1) s.fogDisc(x + j * 9, y + Math.sin(j * 2 + i) * 3, 8, "#ffffff", 0.24); }
  for (let i = 0; i < 40; i += 1) { const h = 5 + grain(i, 7, 3) * 13; s.p(i * 12, 86 - h, 12, h, v.night ? "#0a0e20" : "#4a5470"); if (v.night && grain(i, 8, 3) > 0.5) s.p(i * 12 + 4, 86 - h + 4, 2, 2, "#ffd070"); }
  const px = 240 + at(v.pos - 0.35) * 150, py = 30 + Math.sin(v.pos * 0.6) * 5, hx = 240 + v.now * 150, half = (0.6 + v.wide) * 75, off = Math.abs(px - hx), good = off < half * 0.62;
  for (let y = 0; y < 80; y += 1) { const k = 1 - y / 80, w = half * k + 2, x = 240 + (hx - 240) * k; for (let i = -Math.round(w); i <= w; i += 1) { const e = 1 - Math.abs(i / w); if (bayer(Math.round(x + i), y) < 0.25 + e * 0.35) s.veil(x + i, y, 1, 1, good ? "#7affc0" : "#ffd070", 0.3); } } s.line(236, 86, 240 + (hx - 240) * 0.24, 66, "#e8ecf4", 3); for (let i = 0; i < 5; i += 1) { const k = 0.06 + i * 0.045, x = 240 + (hx - 240) * k, y = 84 - k * 84; s.p(x - 8 + i, y, 17 - i * 2, 2, "#c8d0dc"); }
  s.p(px - 7, py, 15, 3, v.night ? "#c8d0e8" : "#ffffff"), s.p(px - 2, py - 3, 5, 9, v.night ? "#8a94b8" : "#c8d0dc"), s.p(px - 7, py - 3, 3, 4, "#ff7a5a"); if (Math.floor(t / 400) % 2) s.disc(px + 7, py + 1, 2, 2, "#ff4a3a"); for (let i = 1; i < 26; i += 1) if (i % 3) s.veil(px - 8 - i * 2, py + 1, 2, 1, "#ffffff", 0.6 - i * 0.02); s.line(hx, 6, hx, 12, "#ffffff", 3); if (!good) { const q = px > hx ? 1 : -1; for (let i = 0; i < 3; i += 1) s.line(hx + q * (10 + i * 7), 6, hx + q * (13 + i * 7), 9, "#ffd070", 2), s.line(hx + q * (13 + i * 7), 9, hx + q * (10 + i * 7), 12, "#ffd070", 2); }
  // le cinque piste
  s.p(0, 86, HK_W, HK_H - 86, "#0c1418"); PIECE_IDS.forEach((id, k) => { const y = TOP + k * (LANE + 2), on = v.pick === k, c = PIECES[id].color; s.p(0, y, HK_W, LANE, on ? mix("#16242a", c, 0.2) : "#111c22"); s.p(0, y, 72, LANE, on ? c : mix("#1c2a32", c, 0.18)); write(s, 7, y + 6, PIECES[id].label.toUpperCase(), on ? "#0a1014" : c); if (on) s.art(62, y + 5, ["t...", "tt..", "ttt.", "tttt", "ttt.", "tt..", "t..."], { t: "#0a1014" }); if (v.had.includes(k)) s.line(52, y + 9, 54, y + 12, "#7af0a0", 2), s.line(54, y + 12, 59, y + 5, "#7af0a0", 2); });
  const beat = 46; for (let i = 0; i < STEPS; i += 1) { const x = HEAD + (i - v.pos) * beat; if (x < 70 || x > HK_W + 40) continue; for (const id of pu[i]!) { const k = PIECE_IDS.indexOf(id), y = TOP + k * (LANE + 2), c = PIECES[id].color, past = i < v.hand.length, hit = past && v.picks[i] === k, ok = hit && Math.abs((v.hand[i] ?? 9) - d[i]!) < 0.5; for (let q = 0; q < 34; q += 1) { const h = grain(i * 34 + q, k, 6) > 0.45 ? 5 : 2, X = x + q; if (X < 74) continue; s.p(X, y + 8 - h, 1, h * 2, past ? (hit ? (ok ? c : "#ff6a4a") : "#26343c") : mix("#1c2a32", c, 0.4 + v.q * 0.6)); } if (hit) ok ? (s.line(x + 12, y + 8, x + 16, y + 12, "#ffffff", 2), s.line(x + 16, y + 12, x + 23, y + 3, "#ffffff", 2)) : (s.line(x + 12, y + 4, x + 21, y + 13, "#ffffff", 2), s.line(x + 21, y + 4, x + 12, y + 13, "#ffffff", 2)); } }
  s.p(HEAD - 1, TOP - 4, 2, 100, "#ffffff"), s.art(HEAD - 4, TOP - 6, ["ttttttttt", ".ttttttt.", "..ttttt..", "...ttt..."], { t: "#ffffff" }); s.self = 0, s.flush(g);
}
export type { C };
