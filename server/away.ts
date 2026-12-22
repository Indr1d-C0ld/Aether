// «Mentre non c'eri» (regole in shared/away.ts): una fotografia all'uscita, il riassunto al rientro, e le notifiche push a
// chi le ha chieste. Il riassunto resta finché non lo si chiude, così una pagina ricaricata non lo perde.
import type { AgentDoc, Game } from "./game.ts";
import { AWAY_MIN, PUSH_DAY, PUSH_DEFAULT, PUSH_GAP, PUSH_QUIET, awayKind, pushText, type AwayItem, type AwayReport, type PushPrefs, type PushTopic, type PushView } from "../shared/away.ts";
import { newVapid, pushSubOk, sendPush, type PushSub, type Vapid } from "./webpush.ts";

type Snap = { at: number; credits: number; heat: number; fame: number; held: string[] };
type Device = PushSub & { tz: number; since: number };
type PushDoc = { subs: Device[]; prefs: PushPrefs; last: Partial<Record<PushTopic, number>>; day: string; n: number };
type State = { snap: Record<string, Snap>; report: Record<string, AwayReport>; push: Record<string, PushDoc>; vapid: Vapid | null };
type Orgs = { newsSince: (t: number) => { at: number; kind: string; text: string }[] };

const now = () => Date.now();
const LISTED = 12;
const DEVICES = 5;
const RANK = { danger: 0, people: 1, money: 2, quiet: 3 };

export function installAway(game: Game, orgs: Orgs) {
  const state: State = game.store.get<State>("away", "state") ?? { snap: {}, report: {}, push: {}, vapid: null };
  let dirty = false;
  let minAway = AWAY_MIN;
  const vapid = () => {
    if (!state.vapid) (state.vapid = newVapid()), (dirty = true);
    return state.vapid;
  };
  const held = (a: AgentDoc) => ((game.socialAct?.(a, "turf", {})?.data as { held?: string[] } | undefined)?.held ?? []);

  // ---------------------------------------------------------------- uscita e rientro
  function leave(a: AgentDoc) {
    if (a.npc) return;
    state.snap[a.id] = { at: now(), credits: a.credits, heat: a.heat, fame: a.fame, held: held(a) };
    dirty = true;
  }
  function back(a: AgentDoc, lastSeen: number) {
    if (a.npc) return;
    const snap = state.snap[a.id] ?? null;
    const old = state.report[a.id]; // uno non ancora letto: si allunga, non si perde
    const from = old?.from ?? snap?.at ?? lastSeen;
    delete state.snap[a.id];
    dirty = true;
    if (!from || now() - (snap?.at ?? lastSeen) < minAway) return;
    const all = a.mail
      .filter((m) => m.at > from)
      .map((m): AwayItem => ({ kind: awayKind(m.from, m.subject), at: m.at, from: m.from, subject: m.subject, mail: m.id }))
      .filter((x) => x.kind !== "quiet")
      .sort((x, y) => RANK[x.kind] - RANK[y.kind] || y.at - x.at);
    const mine = held(a);
    const turf = snap ? { won: mine.filter((c) => !snap.held.includes(c)), lost: snap.held.filter((c) => !mine.includes(c)) } : { won: [], lost: [] };
    // prima le notizie che parlano di te, poi le più grosse e recenti
    const you = new RegExp(`(^|[^A-Za-z0-9_-])${a.handle}([^A-Za-z0-9_-]|$)`);
    const rows = orgs.newsSince(from).map((n) => ({ at: n.at, text: n.text, you: you.test(n.text), big: ["legge", "guerra", "virus"].includes(n.kind) }));
    const news = [...rows.filter((n) => n.you), ...rows.filter((n) => !n.you && n.big)].slice(0, 4).map(({ at, text, you }) => ({ at, text, you }));
    const d0 = old?.delta ?? { credits: 0, heat: 0, fame: 0 };
    const delta = snap ? { credits: d0.credits + a.credits - snap.credits, heat: d0.heat + a.heat - snap.heat, fame: d0.fame + Math.round(a.fame - snap.fame) } : null;
    if (!all.length && !news.length && !turf.won.length && !turf.lost.length && !delta?.credits) return;
    state.report[a.id] = { from, to: now(), delta, items: all.slice(0, LISTED), more: Math.max(0, all.length - LISTED), turf, news };
    game.dirty.add(a.id);
  }

  // ---------------------------------------------------------------- notifiche
  const doc = (a: AgentDoc): PushDoc => (state.push[a.id] ??= { subs: [], prefs: { ...PUSH_DEFAULT }, last: {}, day: "", n: 0 });
  const view = (a: AgentDoc): PushView => ({ key: vapid().pub, prefs: state.push[a.id]?.prefs ?? PUSH_DEFAULT, devices: state.push[a.id]?.subs.length ?? 0 });
  const asleep = (d: Device) => {
    const h = new Date(now() - d.tz * 60_000).getUTCHours();
    return h >= PUSH_QUIET.from || h < PUSH_QUIET.to;
  };
  async function deliver(a: AgentDoc, body: string, tag: string, urgent: boolean, subs: Device[]) {
    const doneFor = await Promise.all(subs.map((s) => sendPush(vapid(), s, { title: "AETHER", body, tag }, urgent)));
    const gone = subs.filter((_, i) => doneFor[i] === "gone").map((s) => s.endpoint);
    if (gone.length && state.push[a.id]) (state.push[a.id]!.subs = state.push[a.id]!.subs.filter((s) => !gone.includes(s.endpoint))), (dirty = true);
    return doneFor.filter((x) => x === "ok").length;
  }
  function notify(a: AgentDoc, from: string, topic: PushTopic) {
    const p = state.push[a.id];
    if (!p?.subs.length || !p.prefs[topic] || game.online.has(a.id)) return;
    const t = now();
    const day = new Date(t).toISOString().slice(0, 10);
    if (p.day !== day) (p.day = day), (p.n = 0);
    if (p.n >= PUSH_DAY || t - (p.last[topic] ?? 0) < PUSH_GAP[topic]) return;
    const awake = p.subs.filter((s) => !asleep(s));
    if (!awake.length) return;
    p.last[topic] = t;
    p.n += 1;
    dirty = true;
    void deliver(a, pushText(from, topic)[a.lang ?? "it"], topic, topic === "danger", awake);
  }
  const prevMail = game.mail.bind(game);
  game.mail = (agent, from, subject, body) => {
    prevMail(agent, from, subject, body);
    if (agent.npc) return;
    const k = awayKind(from, subject);
    if (k !== "quiet") notify(agent, from, k);
  };

  game.awayView = (a) => state.report[a.id] ?? null;
  const prev = game.socialAct;
  game.socialAct = (a, act, p) => {
    if (act === "away") {
      if (p.cmd === "seen") {
        delete state.report[a.id];
        dirty = true;
        return { ok: true };
      }
      if (p.cmd === "dev" && process.env.AETHER_DEV === "1") {
        if (typeof p.min === "number") minAway = p.min;
        return { ok: true };
      }
      return { ok: false, error: "comando sconosciuto" };
    }
    if (act !== "push") return prev?.(a, act, p) ?? null;
    if (p.cmd === "view") return { ok: true, data: view(a) };
    if (p.cmd === "on") {
      const s: PushSub = { endpoint: String(p.endpoint ?? ""), p256dh: String(p.p256dh ?? ""), auth: String(p.auth ?? "") };
      if (!pushSubOk(s)) {
        let host = "indirizzo illeggibile";
        try {
          host = new URL(s.endpoint).hostname.slice(0, 80);
        } catch {
          /* resta la frase di prima */
        }
        console.warn(`AETHER · iscrizione alle notifiche rifiutata: ${host}`);
        return { ok: false, error: `questo browser usa un servizio di notifiche che non conosco: ${host}` };
      }
      // un telefono è di un handle solo: chi lo registra lo toglie agli altri
      for (const d of Object.values(state.push)) d.subs = d.subs.filter((x) => x.endpoint !== s.endpoint);
      const d = doc(a);
      const tz = Number(p.tz);
      d.subs = [{ ...s, tz: Number.isFinite(tz) && Math.abs(tz) <= 14 * 60 ? tz : 0, since: now() }, ...d.subs].slice(0, DEVICES);
      dirty = true;
      return { ok: true, note: "notifiche attive su questo dispositivo", data: view(a) };
    }
    if (p.cmd === "off") {
      if (state.push[a.id]) state.push[a.id]!.subs = state.push[a.id]!.subs.filter((x) => x.endpoint !== p.endpoint);
      dirty = true;
      return { ok: true, note: "notifiche spente su questo dispositivo", data: view(a) };
    }
    if (p.cmd === "prefs") {
      const d = doc(a);
      for (const k of ["danger", "money", "people"] as const) if (typeof p[k] === "boolean") d.prefs[k] = p[k];
      dirty = true;
      return { ok: true, data: view(a) };
    }
    if (p.cmd === "test") {
      const d = state.push[a.id];
      if (!d?.subs.length) return { ok: false, error: "nessun dispositivo registrato" };
      if (now() - (tested.get(a.id) ?? 0) < 30_000) return { ok: false, error: "aspetta mezzo minuto" };
      tested.set(a.id, now());
      void deliver(a, a.lang === "en" ? "It works: this is how the Lattice will call you." : "Funziona: il Reticolo ti chiamerà così.", "test", true, d.subs).then((n) =>
        game.out.toast(a.id, n ? "Il servizio di notifiche l'ha accettata: se non compare, guarda i permessi del telefono." : "Il servizio di notifiche non l'ha accettata: spegni e riattiva su questo dispositivo.", n ? "info" : "warn"),
      );
      return { ok: true, note: "prova inviata" };
    }
    return { ok: false, error: "comando sconosciuto" };
  };
  const tested = new Map<string, number>();

  return {
    leave,
    back,
    save() {
      if (!dirty) return;
      dirty = false;
      for (const k of ["snap", "report", "push"] as const) for (const id of Object.keys(state[k])) if (!game.agents.has(id)) delete state[k][id];
      game.store.put("away", "state", state);
    },
  };
}
