// Le notifiche su questo dispositivo: permesso del browser, sottoscrizione, e il server che la ricorda.
import type { PushView } from "../../shared/away.ts";
import { net } from "./net.ts";

export const pushSupported = () => import.meta.env.PROD && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** Aperto dall'app Android: la prima pagina arriva con il suo nome come provenienza. */
const fromApp = document.referrer.startsWith("android-app://");
/**
 * Perché il permesso è negato, e dove si cambia. Dentro l'app Android conta il permesso dell'app, ma il browser che la fa
 * girare lo rilegge solo quando la riapre; e se l'ha aperta come una pagina qualsiasi (con la barra dell'indirizzo) non lo
 * guarda nemmeno.
 */
export function deniedText(): string {
  if (!fromApp) return "Il browser ha il permesso negato: si cambia dalle impostazioni del sito.";
  return matchMedia("(display-mode: browser)").matches
    ? "AETHER si è aperto come una pagina del browser, e così gli avvisi non passano. Chiudilo e riaprilo dalla sua icona: la barra con l'indirizzo deve sparire."
    : "Gli avvisi sono spenti per l'app. Nelle impostazioni del telefono apri App, AETHER, Notifiche e consentile; poi chiudi AETHER e riaprilo dalla sua icona.";
}

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const b64 = (b: ArrayBuffer | null) => (b ? btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : "");
const reg = () => navigator.serviceWorker.ready;

export async function pushHere(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  // «ready» non si risolve mai se il service worker non parte
  return Promise.race([reg().then((r) => r.pushManager.getSubscription()), new Promise<null>((r) => setTimeout(() => r(null), 3000))]).catch(() => null);
}

/** Il servizio push del browser può non rispondere mai: dopo un po' si dice che non è riuscito. */
const within = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("tempo scaduto")), ms))]);

export type PushTry = { r: "ok" | "denied" | "fail"; why?: string };

/** Da chiamare solo dopo un tocco: il browser chiede il permesso. Se non riesce dice a che passo si è fermato. */
export async function pushOn(): Promise<PushTry> {
  let step = "permesso";
  try {
    const p = await within(Notification.requestPermission(), 120_000);
    if (p !== "granted") return { r: "denied", why: p };
    step = "server";
    const v = (await net.do("push", { cmd: "view" }, true)).data as PushView | undefined;
    if (!v) return { r: "fail", why: step };
    step = "service worker";
    const r = await within(reg(), 8000);
    // una sottoscrizione fatta con un'altra chiave non vale più
    step = "iscrizione precedente";
    await (await within(r.pushManager.getSubscription(), 8000))?.unsubscribe();
    step = "iscrizione";
    const s = await within(r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(v.key) }), 30_000);
    step = "registrazione";
    const res = await net.do("push", { cmd: "on", endpoint: s.endpoint, p256dh: b64(s.getKey("p256dh")), auth: b64(s.getKey("auth")), tz: new Date().getTimezoneOffset() }, true);
    if (res.ok) return { r: "ok" };
    await s.unsubscribe();
    return { r: "fail", why: `${step}: ${res.error ?? "?"}` };
  } catch (err) {
    return { r: "fail", why: `${step}: ${err instanceof Error ? `${err.name} ${err.message}` : String(err)}` };
  }
}

export async function pushOff(quiet = false) {
  const s = await pushHere();
  if (!s) return;
  await net.do("push", { cmd: "off", endpoint: s.endpoint }, quiet);
  await s.unsubscribe().catch(() => false);
}
