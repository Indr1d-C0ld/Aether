// Il laboratorio: sviluppa le foto una alla volta, quando il browser non ha altro da fare, e tiene le ultime già pronte.
import { useEffect, useState } from "react";
import type { Pic } from "../../shared/photo.ts";
import { developPhoto, type Faces, type Photo } from "./photo-art.ts";
import { art } from "./art.tsx";

const KEEP = 48;
const done = new Map<string, Photo>();
const line: { key: string; pic: Pic; covered: number | null; tell: Set<(p: Photo) => void> }[] = [];
let busy = false;

/** I ritratti si leggono dai file del gioco, una volta sola. */
const portraits = new Map<string, Promise<Uint8ClampedArray | null>>();
export const portrait = (id: string) => {
  let p = portraits.get(id);
  if (!p) {
    p = new Promise((ok) => {
      const im = new Image();
      im.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d", { willReadFrequently: true })!; g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, 64, 64); ok(g.getImageData(0, 0, 64, 64).data); };
      im.onerror = () => (portraits.delete(id), ok(null));
      im.src = art.crowd(id);
    });
    portraits.set(id, p);
  }
  return p;
};
async function next() {
  const j = line.shift();
  if (!j) return void (busy = false);
  busy = true;
  if (j.tell.size) {
    const faces: Faces = new Map();
    if (j.pic.k === "tessere") for (const x of j.pic.who) { const f = await portrait(x.id); if (f) faces.set(x.id, f); }
    try {
      const p = developPhoto(j.pic, { covered: j.covered, faces });
      done.set(j.key, p);
      while (done.size > KEEP) done.delete(done.keys().next().value!);
      for (const f of j.tell) f(p);
    } catch (e) {
      console.error("foto non sviluppata", e);
    }
  }
  const later = (window as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => void }).requestIdleCallback;
  if (later) later(() => void next(), { timeout: 220 });
  else window.setTimeout(() => void next(), 24);
}
export const keyOf = (p: Pic, covered: number | null) => `${JSON.stringify(p)}|${covered ?? ""}`;

/** La foto sviluppata, oppure niente finché non è pronta. `on` si accende quando la foto entra nello schermo. */
export function useDeveloped(pic: Pic, covered: number | null, on: boolean): Photo | null {
  const key = keyOf(pic, covered);
  const [got, setGot] = useState<{ key: string; p: Photo } | null>(() => { const p = done.get(key); return p ? { key, p } : null; });
  useEffect(() => {
    const p = done.get(key);
    if (p) return done.delete(key), done.set(key, p), setGot({ key, p });
    if (!on) return;
    const tell = (q: Photo) => setGot({ key, p: q });
    let j = line.find((x) => x.key === key);
    if (!j) line.push((j = { key, pic, covered, tell: new Set() }));
    j.tell.add(tell);
    if (!busy) (busy = true), window.setTimeout(() => void next(), 0);
    return () => void j!.tell.delete(tell);
    // la foto è tutta nella sua chiave
  }, [key, on]);
  return got?.key === key ? got.p : null;
}
