import { useEffect, useState, useSyncExternalStore } from "react";
import { net } from "./net.ts";

export function useNet() {
  return useSyncExternalStore(net.subscribe, net.getSnapshot);
}

/** Ridisegna a ~frame rate finché `active`; restituisce performance.now(). */
export function useFrame(active: boolean, fps = 20) {
  const [t, setT] = useState(() => performance.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setT(performance.now()), 1000 / fps);
    return () => clearInterval(id);
  }, [active, fps]);
  return t;
}

/** Chi ha chiesto al sistema meno movimento: scene ferme, niente scorrimenti animati. */
export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Come si scorre fino a un punto: dolcemente, o di colpo per chi ha chiesto meno movimento. */
export const glide = (): ScrollBehavior => (calm() ? "auto" : "smooth");

const CAN = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';
/** Una finestra sopra la pagina (`ref={dialogRef}`): prende il fuoco, Tab non ne esce, e chiudendola si torna dov'eri. */
export const dialogRef = (el: HTMLElement | null) => {
  if (!el) return;
  const back = document.activeElement;
  el.tabIndex = -1;
  el.setAttribute("aria-modal", "true");
  el.focus({ preventScroll: true });
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const l = [...el.querySelectorAll<HTMLElement>(CAN)].filter((x) => x.offsetParent);
    const to = !l.length ? el : e.shiftKey && (document.activeElement === l[0] || document.activeElement === el) ? l.at(-1)! : !e.shiftKey && document.activeElement === l.at(-1) ? l[0]! : null;
    if (to) e.preventDefault(), to.focus();
  };
  el.addEventListener("keydown", key);
  return () => {
    el.removeEventListener("keydown", key);
    if (back instanceof HTMLElement && back.isConnected) back.focus({ preventScroll: true });
  };
};
