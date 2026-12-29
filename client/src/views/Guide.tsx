// La guida alla prima missione: il passo da fare adesso (shared/guide.ts) e un anello luminoso sul comando da toccare.
import { useEffect, useRef, useState } from "react";
import { TAB_HINT, closedTabs, guideStep, type GuideAct } from "../../../shared/guide.ts";
import { net } from "../net.ts";
import { useNotes } from "../notes.ts";
import { sfx } from "../audio.ts";
import type { DeckCtx, ViewId } from "./Deck.tsx";

export function Guide({ ctx, view }: { ctx: DeckCtx; view: ViewId }) {
  const notes = useNotes(ctx.state.me.id);
  const step = guideStep(ctx.state, { view, route: ctx.route, selected: ctx.selected, notes });
  if (!step) return null;
  const act = (a: GuideAct) => {
    sfx.click();
    if (a.kind === "go") ctx.go(a.view as ViewId);
    else if (a.kind === "select") (ctx.setSelected(a.node), ctx.state.me.guide?.stage === "hunt" && ctx.setRoute([]));
    else void net.do("guide", { cmd: a.kind });
  };
  return (
    <>
      <section className="guide" aria-live="polite" aria-label="Guida alla prima missione">
        <div className="guide-dots" aria-hidden>
          {Array.from({ length: step.of }, (_, i) => (
            <i key={i} className={i < step.n ? "done" : i === step.n ? "now" : ""} />
          ))}
        </div>
        <div className="guide-text">
          <b className="px">{step.title}</b>
          <span>{step.text}</span>
        </div>
        <div className="guide-act">
          {step.act ? (
            <button className="btn small primary" onClick={() => act(step.act!)}>
              {step.actLabel}
            </button>
          ) : null}
          {step.act?.kind !== "off" ? (
            <button className="btn small" onClick={() => act({ kind: "off" })} title="Puoi riaprirla dalla Bacheca finché non consegni il lavoro di prova">
              Faccio da me
            </button>
          ) : null}
        </div>
      </section>
      <Ring selector={step.hot ?? null} step={step.id} />
    </>
  );
}

/** Gli avvisi non devono coprire il comando illuminato: se ci finiscono sopra, salgono quanto basta. */
let lift = 0;
function clearToasts(hot: DOMRect | null) {
  const box = document.querySelector<HTMLElement>(".toasts");
  if (!box) return;
  const r = box.getBoundingClientRect();
  const over = hot && r.height && r.left < hot.right + 8 && r.right > hot.left - 8 && r.top + lift < hot.bottom + 8 && r.bottom + lift > hot.top - 8;
  const next = over ? Math.round(r.bottom + lift - hot.top + 14) : 0;
  if (Math.abs(next - lift) < 2) return;
  lift = next;
  box.style.transform = next ? `translateY(${-next}px)` : "";
}

/** L'anello: segue l'elemento anche se la pagina scorre o si ridisegna, e non intercetta i tocchi. */
function Ring({ selector, step }: { selector: string | null; step: string }) {
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    let hot: HTMLElement | null = null; // sulla mappa i nodi si accavallano: quello illuminato sta davanti (styles.css)
    let shown = false; // l'elemento si porta in vista una volta sola per passo: poi comanda chi gioca
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const box = ring.current;
      if (!box) return;
      const el = selector ? [...document.querySelectorAll<HTMLElement>(selector)].at(-1) : null;
      if (hot !== el) {
        hot?.removeAttribute("data-hot");
        el?.setAttribute("data-hot", "");
        // nello stesso passo il comando può cambiare (prima l'indirizzo, poi «Consegna»): anche il secondo va portato in vista
        if (hot && el && hot.dataset.guide !== el.dataset.guide) shown = false;
        hot = el ?? null;
      }
      // i log scorrono in un riquadro loro: la riga da leggere si porta in mezzo a quello, prima che alla pagina
      const logs = el?.closest<HTMLElement>(".logs");
      if (el && logs && !shown) logs.scrollTop += el.getBoundingClientRect().top - logs.getBoundingClientRect().top - logs.clientHeight / 2;
      const r = el?.getBoundingClientRect();
      if (!el || !r || !r.width) {
        box.style.opacity = "0";
        clearToasts(null);
        return;
      }
      const box0 = el.closest<HTMLElement>(".main, .nav");
      const pane = box0?.getBoundingClientRect();
      const top = el.closest(".main") ? (document.querySelector(".guide")?.getBoundingClientRect().bottom ?? 0) : (pane?.top ?? 0);
      const box1 = logs?.getBoundingClientRect();
      const inside = !(box1 && r.top + r.height / 2 < box1.top) && !(box1 && r.top + r.height / 2 > box1.bottom) && (!pane || (r.bottom <= pane.bottom + 2 && r.top >= top - 2 && r.left >= pane.left - 2 && r.right <= pane.right + 2));
      // solo il riquadro che lo contiene: scrollIntoView sposterebbe anche la pagina, sul telefono
      if (!inside && !shown && box0 && pane) {
        box0.scrollTop += r.top + r.height / 2 - (top + pane.bottom) / 2;
        if (box0.matches(".nav")) box0.scrollLeft += r.left + r.width / 2 - (pane.left + pane.right) / 2;
      }
      shown = true;
      const pad = r.width < 24 ? 8 : 4;
      box.style.opacity = inside ? "1" : "0";
      clearToasts(inside ? r : null);
      box.style.transform = `translate(${Math.round(r.left - pad)}px, ${Math.round(r.top - pad)}px)`;
      box.style.width = `${Math.round(r.width + pad * 2)}px`;
      box.style.height = `${Math.round(r.height + pad * 2)}px`;
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      clearToasts(null);
      hot?.removeAttribute("data-hot");
    };
  }, [selector, step]);
  return <div ref={ring} className="guide-ring" aria-hidden />;
}

/** Riapre la guida, finché il lavoro di prova è lì. */
export function GuideResume({ ctx, missionId }: { ctx: DeckCtx; missionId: string }) {
  const g = ctx.state.me.guide;
  if (g?.stage !== "off" || g.mission !== missionId) return null;
  return (
    <button className="btn small" onClick={() => void net.do("guide", { cmd: "on" })}>
      Riapri la guida
    </button>
  );
}

// ---------------------------------------------------------------- schede che si aprono man mano
// una voce sua: «aether.tabs» è delle schede scelte (tabs.ts), e fino alla 0.62.5 ognuna cancellava l'altra
const key = (id: string) => `aether.seen.${id}`;
type Seen = { all: boolean; seen: string[] };
const read = (id: string): Seen => {
  try {
    return { all: false, seen: [], ...(JSON.parse(localStorage.getItem(key(id)) ?? localStorage.getItem(`aether.tabs.${id}`) ?? "{}") as Partial<Seen>) };
  } catch {
    return { all: false, seen: [] };
  }
};

/** Quali schede sono chiuse, quali nuove, e la riga che spiega quella appena aperta per la prima volta. */
export function useTabs(ctx: DeckCtx, view: ViewId) {
  const me = ctx.state.me;
  const [mem, setMem] = useState(() => read(me.id));
  const save = (m: Seen) => {
    setMem(m);
    try {
      localStorage.setItem(key(me.id), JSON.stringify(m));
    } catch {
      /* senza memoria si ricomincia a ogni visita */
    }
  };
  const guided = Boolean(me.guide);
  const closed = mem.all ? [] : closedTabs(ctx.state);
  // la spiegazione resta finché si guarda quella scheda; cambiandola, la scheda è vista
  const last = useRef(view);
  useEffect(() => {
    const was = last.current;
    last.current = view;
    if (guided && was !== view && TAB_HINT[was] && !mem.seen.includes(was)) save({ ...mem, seen: [...mem.seen, was] });
  });
  return {
    closed,
    fresh: (id: string) => guided && Boolean(TAB_HINT[id]) && !closed.includes(id) && !mem.seen.includes(id) && view !== id,
    hint: guided && !mem.seen.includes(view) ? TAB_HINT[view] : undefined,
    openAll: () => save({ ...mem, all: true }),
  };
}
