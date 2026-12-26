// Le immagini a scansione lenta si disegnano una alla volta, quando il browser non ha altro da fare. Chi guarda trova la stessa immagine su ogni schermo.
import { useEffect, useState } from "react";
import type { Shot, Subject } from "../../shared/slow.ts";
import { portrait } from "./develop.ts";
import type { Faces } from "./photo-art.ts";
import { developShot, shotKey, shotReady } from "./slow-pic.ts";

type Job = { key: string; shot: Shot; tell: Set<(a: Uint32Array) => void> };
const line: Job[] = []; let busy = false;
async function next() {
  const j = line.shift(); if (!j) return void (busy = false); busy = true;
  if (j.tell.size) { const faces: Faces = new Map(), s = j.shot.s; if (s.k === "foto" && s.pic.k === "tessere") for (const x of s.pic.who) { const f = await portrait(x.id); if (f) faces.set(x.id, f); } try { const a = developShot(j.shot, faces); for (const f of j.tell) f(a); } catch (e) { console.error("immagine non disegnata", e); } }
  const later = (window as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => void }).requestIdleCallback; if (later) later(() => void next(), { timeout: 200 }); else window.setTimeout(() => void next(), 20);
}
/** Chiede un'immagine: `tell` arriva appena è pronta. Rende la funzione che ci ripensa. */
export function askShot(shot: Shot, tell: (a: Uint32Array) => void, first = false): () => void {
  const got = shotReady(shot); if (got) return tell(got), () => {}; const key = shotKey(shot); let j = line.find((x) => x.key === key);
  if (!j) (j = { key, shot, tell: new Set() }), first ? line.unshift(j) : line.push(j); j.tell.add(tell); if (!busy) (busy = true), window.setTimeout(() => void next(), 0); return () => void j!.tell.delete(tell);
}
export function useShot(shot: Shot | null, on: boolean, first = false): Uint32Array | null {
  const key = shot ? shotKey(shot) : "", [got, setGot] = useState<{ key: string; a: Uint32Array } | null>(null);
  useEffect(() => { if (shot && on) return askShot(shot, (a) => setGot({ key, a }), first); }, [key, on]);
  return got?.key === key ? got.a : null;
}
export const plain = (s: Subject): Shot => ({ s, frame: "nuda", head: "", flaw: "niente", gen: 0, patch: null, under: null, seed: 1 });
