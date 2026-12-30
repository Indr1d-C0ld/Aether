// Le porte fra una pagina e l'altra. Stanno qui e non dentro le pagine: chi manda da un'altra parte non deve scaricarla.
import type { ShopKind } from "../../shared/shops.ts";
import type { DeckCtx, ViewId } from "./views/Deck.tsx";

/** La scheda chiesta a una pagina che forse non è ancora arrivata: la legge lei, quando si apre. */
const asked = new Map<ViewId, string>();
export const openAt = (ctx: DeckCtx, view: ViewId, tab: string) => (asked.set(view, tab), ctx.go(view));
export const askedOf = (view: ViewId) => { const t = asked.get(view) ?? null; asked.delete(view); return t; };

/** Apre la scheda di una persona, da qualunque schermata. */
export const openPerson = (id: string) => window.dispatchEvent(new CustomEvent("aether:who", { detail: id }));
/** La città che un'altra schermata ha chiesto di vedere: la legge «Persone» quando si apre. */
let wanted: string | null = null;
export const openStreet = (ctx: DeckCtx, city: string) => ((wanted = city), ctx.go("people"));
export const streetWanted = () => wanted;
/** Dalla riga in alto si torna a bordo, da qualunque schermata. */
let board = false;
export const openTravel = (ctx: DeckCtx) => ((board = true), window.dispatchEvent(new CustomEvent("aether:travel")), ctx.go("people"));
export const travelWanted = () => { const b = board; board = false; return b; };
/** L'etere, sulla scheda che serve. */
let band: string | null = null;
export const openRadio = (ctx: DeckCtx, tab: string) => ((band = tab), window.dispatchEvent(new CustomEvent("aether:radio", { detail: tab })), ctx.go("radio"));
export const radioWanted = () => { const b = band; band = null; return b; };
/** Le sedi vere, sulla scheda che serve, e magari su un palazzo preciso. */
let door: { tab: string; node?: string } | null = null;
export const openSite = (ctx: DeckCtx, tab: string, node?: string) => ((door = { tab, node }), window.dispatchEvent(new CustomEvent("aether:site", { detail: door })), ctx.go("site"));
export const siteWanted = () => { const b = door; door = null; return b; };
/** Il telefono, sulla scheda che serve, e magari sul davanzale di una persona. */
let pocket: { tab: string; who?: string } | null = null;
export const openPhoto = (ctx: DeckCtx, tab: string, who?: string) => ((pocket = { tab, who }), window.dispatchEvent(new CustomEvent("aether:photo")), ctx.go("photo"));
export const photoWanted = () => { const b = pocket; pocket = null; return b; };
/** Il centralino, con un numero già scelto. */
let dialed: string | null = null;
export const callThem = (ctx: DeckCtx, pid: string) => ((dialed = pid), window.dispatchEvent(new CustomEvent("aether:calls")), ctx.go("calls"));
export const phoneWanted = () => { const b = dialed; dialed = null; return b; };
export const wantStreet = (city: string | null) => void (wanted = city);
/** Chi guarda una strada può entrare nel palazzo della stessa città. */
let hall: string | null = null;
export const openBlock = (city: string) => window.dispatchEvent(new CustomEvent("aether:block", { detail: city }));
/** Il palazzo da un'altra pagina: la scheda Persone non è ancora aperta, e se lo ricorda. */
export const goBlock = (ctx: DeckCtx, city: string) => ((hall = city), openBlock(city), ctx.go("people"));
export const blockWanted = () => { const b = hall; hall = null; return b; };
let folk: string | null = null;
/** Una sotto-scheda di Persone («stories», «gather», «book»). */
export const openPeople = (ctx: DeckCtx, tab: string) => ((folk = tab), ctx.go("people"));
export const peopleWanted = () => { const b = folk; folk = null; return b; };
/** Entra in una bottega, da qualunque schermata. */
export const openShop = (city: string, kind: ShopKind) => window.dispatchEvent(new CustomEvent("aether:shop", { detail: { city, kind } }));
