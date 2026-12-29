// Le scene delle sedi: trenta mestieri di notte e di giorno, le ronde, i collaudi, gli allarmi, i nascondigli, la pianta
// azzurra, ogni arredo, le persone viste dall'alto, le icone e la bacheca. Tutto si disegna e sta in 256 colori.
// Uso: scripts/test-all.sh
import { GH, GW, OBJ, SITES, at, buildLevel, type ObjKind } from "../shared/site-plan.ts";
import { DRESS_IDS, TOOL_IDS } from "../shared/site.ts";
import { BLUE_H, BLUE_W, OY, SITE_H, SITE_W, cellAt, drawBlank, drawBlue, drawProp, drawSite, footX, footY, type SceneIn } from "../client/src/site-art.ts";
import { mini, type MiniPose, type Uniform } from "../client/src/site-figure.ts";
import { SHELF_H, SHELF_W, SIC, SITE_ICON, drawSIcon, drawShelf } from "../client/src/site-icons.ts";
import { Pix } from "../client/src/pix.ts";
import { sede } from "./site-scene.ts";

let bad = 0;
const check = (name: string, l: string[] | boolean) => {
  const ok = l === true || (Array.isArray(l) && !l.length);
  if (!ok) bad += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !Array.isArray(l) ? "" : ` · ${l.length}: ${l.slice(0, 4).join(" | ")}`}`);
};
type G = Parameters<typeof drawSite>[0];
/** Una tela che ricorda l'ultima immagine. */
function tela() {
  let d: Uint8ClampedArray = new Uint8ClampedArray(0);
  let w = 0;
  const g = { createImageData: (W: number, H: number) => ({ width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }), putImageData: (im: { data: Uint8ClampedArray; width: number }) => { d = im.data; w = im.width; } } as unknown as G;
  return {
    g, size: () => `${w}×${w ? d.length / 4 / w : 0}`,
    colors: () => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!); return s.size; },
    sum: () => { let h = 7; for (let i = 0; i < d.length; i += 1) h = (Math.imul(h, 31) + d[i]!) | 0; return h; },
    /** Quanto è chiara la scena, da 0 a 255. */
    light: () => { let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i]! + d[i + 1]! + d[i + 2]!; return n / (d.length / 4) / 3; },
  };
}
const c = tela();
const tooMany: string[] = [];
const tries = (l: string[], name: string, f: () => string | void) => {
  try { const r = f(); if (r) l.push(`${name}: ${r}`); const n = c.colors(); if (n > 256) tooMany.push(`${name}: ${n}`); if (n < 3) l.push(`${name}: ${n} colori`); } catch (e) { l.push(`${name}: ${(e as Error).message}`); }
};

// ---------------------------------------------------------------- le sedi
{
  const night: string[] = [], day: string[] = [], same: string[] = [];
  const seen = new Set<number>();
  let none = 0;
  for (const dept of Object.keys(SITES)) {
    const lum: number[] = [];
    for (const when of ["notte", "giorno"]) tries(when === "notte" ? night : day, dept, () => {
      let s: ReturnType<typeof sede>;
      try { s = sede([dept, when, "9", "tutto"]); } catch (e) { if (/nessuna sede/.test((e as Error).message)) return void (none += 1); throw e; }
      drawSite(c.g, s.v, s.q), seen.add(c.sum()), lum.push(c.light());
      // un attimo dopo qualcosa si è mosso, ma non la grandezza
      drawSite(c.g, s.v, { ...s.q, t: 700, sel: at(5, 5), route: [at(5, 5), at(6, 5)] });
      return c.size() === `${SITE_W}×${SITE_H}` ? undefined : c.size();
    });
    if (lum.length === 2 && lum[0]! > lum[1]! * 0.85) same.push(`${dept} ${lum.map(Math.round).join(">")}`);
  }
  check(`le sedi di notte, ${SITE_W} × ${SITE_H}`, night);
  check("le stesse sedi di giorno", day);
  check("di notte è più buio che di giorno", same);
  check(`ogni sede è diversa (${seen.size})`, none === 0 && seen.size === Object.keys(SITES).length * 2);
}
// ---------------------------------------------------------------- quello che succede
{
  const l: string[] = [];
  const looks = new Set<number>();
  const cases = ["casino,ronda,9,poco", "hotel,collaudo,9,tutto", ...["insegue", "cerca", "dorme", "telefona", "giro"].map((s) => `cassette,notte,9,tutto,0,corridoio,${s}`), ...["allarme", "buio", "nascosto", "rumore", "torcia", "cammina"].map((s) => `borsa,notte,9,poco,0,corridoio,giro,${s}`), "radar,notte,60,tutto", "pegni,notte,30,tutto"];
  for (const q of cases) tries(l, q, () => { const s = sede(q.split(",")); drawSite(c.g, s.v, s.q), looks.add(c.sum()); });
  check(`${cases.length} momenti di una notte, tutti diversi`, l.length ? l : looks.size === cases.length);
  // la mira della moneta
  const s = sede(["casino", "notte"]);
  const q: SceneIn = { ...s.q, aim: true, sel: at(s.v.x, s.v.y) };
  drawSite(c.g, s.v, s.q);
  const plain = c.sum();
  drawSite(c.g, s.v, q);
  check("la mira si vede", c.sum() !== plain);
}
// ---------------------------------------------------------------- dove si tocca
{
  let ok = true;
  for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) ok &&= cellAt(footX(x), footY(y)) === at(x, y);
  check("ogni quadretto si tocca, e fuori non c'è niente", ok && cellAt(-1, 40) === null && cellAt(10, OY - 4) === null && cellAt(SITE_W + 1, 100) === null);
}
// ---------------------------------------------------------------- la pianta azzurra
{
  const l: string[] = [];
  const all = new Set<number>();
  for (const [i, dept] of (Object.keys(SITES) as (keyof typeof SITES)[]).entries()) tries(l, dept, () => { const v = buildLevel(`pianta-${i}`, dept, 1 + (i % 5), i % 3); drawBlue(c.g, v, [v.entry.main, ...v.routes[0]!], [v.routes[0]![0]!], 0, { cams: i % 2 === 0, stars: i % 4 }); all.add(c.sum()); return c.size() === `${BLUE_W}×${BLUE_H}` ? undefined : c.size(); });
  check(`trenta piante azzurre, ${BLUE_W} × ${BLUE_H}`, l.length ? l : all.size === 30);
  drawBlank(c.g);
  check("la pianta che non si conosce", c.colors() > 2 && !all.has(c.sum()));
}
// ---------------------------------------------------------------- arredi, persone, icone
{
  const l: string[] = [];
  const all = new Set<number>();
  const kinds = Object.keys(OBJ) as ObjKind[];
  for (const k of kinds) tries(l, k, () => { drawProp(c.g, k, 64, 48, 0), all.add(c.sum()); });
  check(`${kinds.length} arredi, tutti diversi`, l.length ? l : all.size === kinds.length);
  const poses: MiniPose[] = ["walk", "stand", "work", "phone", "sleep", "hands", "run", "sneak"];
  const suits: Uniform[] = [null, ...DRESS_IDS, "agente", "ombra"];
  const folk = new Set<number>();
  const f: string[] = [];
  for (const pose of poses) for (const suit of suits) for (let a = 0; a < 4; a += 1) tries(f, `${pose}/${suit}/${a}`, () => { const s = new Pix(40, 48); s.live = true, s.self = 255; s.g(0, 0, 40, 48, "#404858"); mini(s, 20, 40, 40, { seed: 2007, a: (a * Math.PI) / 2, pose, frame: 1, suit }); s.flush(c.g); folk.add(c.sum()); });
  check(`${poses.length} pose per ${suits.length} vestiti, dalle quattro parti (${folk.size})`, f.length ? f : folk.size > poses.length * suits.length * 3);
  const want = [...Object.keys(SITES).map((d) => `t:${d}`), ...TOOL_IDS.map((t) => `u:${t}`), ...DRESS_IDS.map((d) => `v:${d}`), "v:base", "l:carte", "l:trofeo", "l:contanti", "l:impianto", "l:commissione"];
  const icons = new Set<number>();
  const miss = want.filter((x) => !SITE_ICON[x]);
  for (const x of want) if (SITE_ICON[x]) drawSIcon(c.g, x), icons.add(c.sum());
  check(`${want.length} icone, tutte diverse`, miss.length ? miss : icons.size === want.length && c.size() === `${SIC}×${SIC}`);
  const depts = Object.keys(SITES);
  let spots = drawShelf(c.g, [], null, 0);
  const empty = c.sum();
  spots = drawShelf(c.g, depts, depts[4]!, 0);
  check(`la bacheca: trenta posti, ${SHELF_W} × ${SHELF_H}`, spots.length === 30 && new Set(spots.map((q) => q.id)).size === 30 && depts.every((d) => spots.some((q) => q.id === d)) && c.sum() !== empty && c.colors() <= 256 && spots.every((q) => q.x >= 0 && q.y >= 0 && q.x + q.w <= SHELF_W && q.y + q.h <= SHELF_H));
}
check("tutto sta in 256 colori", tooMany);
console.log(bad ? `\n${bad} controlli falliti` : "\ntutto a posto");
process.exit(bad ? 1 : 0);
