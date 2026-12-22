// Le notifiche su questo dispositivo: permesso del browser, sottoscrizione, e il server che la ricorda.
import type { PushView } from "../../shared/away.ts";
import { net } from "./net.ts";

export const pushSupported = () => import.meta.env.PROD && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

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

/** Da chiamare solo dopo un tocco: il browser chiede il permesso. */
export async function pushOn(): Promise<"ok" | "denied" | "fail"> {
  try {
    if ((await Notification.requestPermission()) !== "granted") return "denied";
    const v = (await net.do("push", { cmd: "view" }, true)).data as PushView | undefined;
    if (!v) return "fail";
    const r = await within(reg(), 5000);
    // una sottoscrizione fatta con un'altra chiave non vale più
    await (await r.pushManager.getSubscription())?.unsubscribe();
    const s = await within(r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(v.key) }), 20_000);
    const res = await net.do("push", { cmd: "on", endpoint: s.endpoint, p256dh: b64(s.getKey("p256dh")), auth: b64(s.getKey("auth")), tz: new Date().getTimezoneOffset() });
    if (res.ok) return "ok";
    await s.unsubscribe();
    return "fail";
  } catch (err) {
    console.warn("notifiche:", err);
    return "fail";
  }
}

export async function pushOff(quiet = false) {
  const s = await pushHere();
  if (!s) return;
  await net.do("push", { cmd: "off", endpoint: s.endpoint }, quiet);
  await s.unsubscribe().catch(() => false);
}
