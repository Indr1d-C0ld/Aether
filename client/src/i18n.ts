// La lingua del gioco. Il codice è scritto in italiano; per l'inglese c'è un catalogo (client/src/i18n/en.json)
// che va dalla frase italiana a quella inglese. Un traduttore guarda il DOM e sostituisce i testi mentre React li scrive:
// testi, e gli attributi title, placeholder, aria-label e alt. Le frasi con parti variabili («Calore +12») sono modelli
// con segnaposto {0}, {1}… Quello che non è nel catalogo resta in italiano. Per i testi che non passano dal DOM
// (canvas, finestre di conferma, titolo della pagina) c'è t().
// La scelta sta nel browser (localStorage) e arriva al server con l'accesso, per i messaggi del server (fase 2).

import { setNumLocale } from "../../shared/rules.ts";

export type Lang = "it" | "en";
const KEY = "aether.lang";

export const lang: Lang = (() => {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "it" || v === "en") return v;
  } catch {
    /* niente memoria: si decide dal browser */
  }
  return (navigator.language || "it").toLowerCase().startsWith("it") ? "it" : "en";
})();

/** Cambia lingua: si ricarica la pagina, così ogni testo riparte dalla lingua giusta. */
export function setLang(l: Lang) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* ignora */
  }
  location.reload();
}

type Catalog = { exact: Record<string, string>; patterns: [string, string][] };
let exact = new Map<string, string>();
/** Un modello: l'espressione, la traduzione e la parte fissa più lunga (per scartare in fretta chi non c'entra). */
type Pat = { re: RegExp; to: string; lit: string; size: number };
let byPrefix = new Map<string, Pat[]>();
let loose: Pat[] = [];
const PREFIX = 4;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Carica un catalogo (anche per le prove, senza DOM). */
export function load(c: Catalog) {
  exact = new Map(Object.entries(c.exact));
  byPrefix = new Map();
  loose = [];
  memo.clear();
  for (const [from, to] of c.patterns) {
    const parts = from.split(/\{\d+\}/);
    const re = new RegExp(`^${parts.map(esc).join("(.*?)")}$`, "s");
    const lit = parts.reduce((a, b) => (b.trim().length > a.length ? b.trim() : a), "");
    const fixed = parts.join("").trim();
    // i modelli di soli segni («{0} · {1}») vengono per ultimi, e prima quelli che spezzano meno
    const p: Pat = { re, to, lit, size: /[A-Za-zÀ-ÿ]/.test(fixed) ? fixed.length : -parts.length };
    const head = parts[0]!;
    if (head.length >= PREFIX) {
      const k = head.slice(0, PREFIX);
      (byPrefix.get(k) ?? byPrefix.set(k, []).get(k)!).push(p);
    } else loose.push(p);
  }
  // prima i modelli più precisi: «{0}: tutto un reparto in elenco» deve vincere su «Clinica {0}»
  for (const l of [loose, ...byPrefix.values()]) l.sort((a, b) => b.size - a.size);
}

/** Le frasi italiane che a schermo non hanno trovato una traduzione (per completare il catalogo). */
export const missing = new Set<string>();
const ITALIAN = /[a-zàèéìòù]{3,}/i;

// fine di un periodo, ma non dopo un'abbreviazione («prof. Lightman»)
const ABBR = "(?:[Pp]rof|[Dd]ott|[Dd]r|[Ss]ig|[Ii]ng|[Aa]vv|Mr|Mrs|Ms|St)";
const SENTENCE = new RegExp(`(?<!\\b${ABBR})[.!?…]\\s+["«(]?[A-ZÀ-Ý]`);
/** Come si spezza un testo che non si trova intero: a righe, poi a periodi, poi ai due punti. */
const SPLITS = [/(\n+)/, new RegExp(`(?<=[.!?…»])(?<!\\b${ABBR}\\.)(\\s+)(?=[«"(A-ZÀ-Ý0-9])`), /(?<=[:;])(\s+)(?=[«"(A-ZÀ-Ý0-9])/];

/** I modelli che vanno bene per una frase (senza spazi ai lati), dal più preciso al più vago. */
function* patternsFor(s: string): Generator<{ p: Pat; m: RegExpExecArray }> {
  const a = byPrefix.get(s.slice(0, PREFIX)) ?? [];
  for (let i = 0, j = 0; i < a.length || j < loose.length; ) {
    const p = j >= loose.length || (i < a.length && a[i]!.size >= loose[j]!.size) ? a[i++]! : loose[j++]!;
    if (p.lit && !s.includes(p.lit)) continue;
    const m = p.re.exec(s);
    // una parte variabile non scavalca un a capo o la fine di un periodo: quel testo è fatto di più frasi
    if (m && !m.slice(1).some((v) => v.includes("\n") || SENTENCE.test(v))) yield { p, m };
  }
}

// I numeri che scrive il server sono all'italiana (1.500 CR): in inglese 1,500. Non gli indirizzi IP (tre punti).
const IT_NUM = /(?<![\d.,])\d{1,3}(?:\.\d{3})+(?:,\d+)?(?![\d.,]*\d)/g;
const enNum = (v: string) => v.replace(IT_NUM, (n) => ((n.match(/\./g) ?? []).length === 3 ? n : n.replace(/\./g, "\u0000").replace(",", ".").replace(/\u0000/g, ",")));

/** La traduzione con i modelli, e il modello usato. `words`: false se di diverso ci sono solo i numeri. */
function byPattern(s: string): { p: Pat; out: string; words: boolean } | null {
  let numbers: { p: Pat; out: string; words: boolean } | null = null;
  for (const { p, m } of patternsFor(s)) {
    // le parti variabili possono essere a loro volta frasi da tradurre («in allerta», «Banca»), o numeri
    const out = p.to.replace(/\{(\d+)\}/g, (_, i: string) => {
      const v = m[Number(i) + 1] ?? "";
      const core = v.trim();
      if (!core) return v;
      return /[A-Za-zÀ-ÿ]/.test(core) ? v.replace(core, () => part(core) ?? enNum(core)) : enNum(v);
    });
    // un modello «di servizio» («{0} · {1}») che non ha tradotto niente, o solo i numeri, non conta: si prova il prossimo
    if (out === s) continue;
    if (out !== enNum(s)) return { p, out, words: true };
    numbers ??= { p, out, words: false };
  }
  return numbers;
}

/** La traduzione di una frase intera, senza spazi ai lati; null se non c'è. */
function lookup(s: string): string | null {
  const hit = exact.get(s);
  if (hit !== undefined) return hit;
  // una frase scelta da un elenco e messa in maiuscolo dal server («Un ex dipendente»), o in minuscolo
  // («Commissione: portare via un file»)
  const c0 = s.charAt(0);
  if (c0 !== c0.toLowerCase()) {
    const low = exact.get(c0.toLowerCase() + s.slice(1));
    if (low !== undefined) return low.charAt(0).toUpperCase() + low.slice(1);
  } else if (c0 !== c0.toUpperCase()) {
    const up = exact.get(c0.toUpperCase() + s.slice(1));
    if (up !== undefined && !/^[A-Z]{2}/.test(up)) return up.charAt(0).toLowerCase() + up.slice(1);
  }
  // il punto in fondo lo mette il server: la frase intera senza punto vince su qualunque modello
  if (s.length > 12 && s.endsWith(".") && !s.endsWith("..")) {
    const bare = exact.get(s.slice(0, -1));
    if (bare !== undefined) return `${bare}.`;
  }
  const found = byPattern(s);
  if (found?.words) return found.out;
  // una frase nota con in fondo un importo («la linea canta di nuovo: 540 CR») o il punto messo dal server
  const tail = /^(.{8,}?)(: [\d.]+ CR|\.)$/s.exec(s);
  if (tail) {
    const head = lookup(tail[1]!);
    if (head !== null) return head + enNum(tail[2]!);
  }
  return found?.out ?? null;
}

/** Un elenco messo insieme dal server («è una donna; di mestiere fa: musicista; è nata a Orsini»): se ogni voce è nota. */
function list(s: string): string | null {
  if (!s.includes("; ") || SENTENCE.test(s) || exact.has(s)) return null;
  const out: string[] = [];
  for (const x of s.split("; ")) {
    const tr = isName(x.trim()) ? x.trim() : lookup(x.trim());
    if (tr === null) return null;
    out.push(tr);
  }
  return out.join("; ");
}
/** Pezzi messi in fila («Il primo disco: Al mercato hanno visto l'oggetto. Per dieci minuti.»): se ognuno, o un gruppo di vicini, è una frase esatta. */
function row(s: string): string | null {
  const parts = s.split(/((?<=[.!?…»:])\s+)/); // pezzo, spazio, pezzo…
  if (parts.length < 3 || parts.length > 41 || exact.has(s)) return null;
  let out = "";
  for (let i = 0; i < parts.length; ) {
    let j = parts.length - 1;
    let hit: string | undefined;
    for (; j >= i; j -= 2) {
      const run = parts.slice(i, j + 1).join("");
      hit = (isName(run) ? run : exact.get(run)) ?? (run.endsWith(":") && exact.has(run.slice(0, -1)) ? `${exact.get(run.slice(0, -1))}:` : undefined);
      if (hit !== undefined) break;
    }
    if (hit === undefined) return null;
    out += hit + (parts[j + 1] ?? "");
    i = j + 2;
  }
  return out;
}

const memo = new Map<string, string | null>();

// I nomi dei giocatori non si traducono, nemmeno quando sono una parola italiana: «Pirata» non diventa «Pirate», che
// potrebbe essere un'altra persona. Dove il nome sta da solo lo si segna con RAW (o con <Handle>); dentro le frasi del
// server («Pirata ti ha mandato 100 CR») lo si riconosce da questo elenco, che si riempie con la classifica e la chat.
export const RAW = { translate: "no", "data-i18n": "off" } as const;
const names = new Set<string>();
export function knowNames(list: Iterable<string>) {
  const n = names.size;
  for (const x of list) names.add(x);
  if (names.size !== n) memo.clear();
}
export const isName = (s: string) => names.has(s);
/** Un pezzo di una frase più grande: se è il nome di qualcuno resta com'è. */
const part = (s: string) => (names.has(s) ? s : translate(s));
/** Tutta fra virgolette, dalla prima all'ultima lettera: «…», anche con altre virgolette dentro. */
const quoted = (s: string) => {
  if (s[0] !== "«" || !s.endsWith("»")) return false;
  let deep = 0;
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === "«") deep += 1;
    else if (s[i] === "»" && (deep -= 1) === 0) return i === s.length - 1;
  }
  return false;
};
/** Una frase nota detta a voce («…»), o in coda a un'altra («… Gemma Sospiri: «…»»): si traduce quello che sta fra le virgolette. */
function speech(s: string): string | null {
  if (!s.endsWith("»") || exact.has(s)) return null;
  if (quoted(s)) {
    for (const { p } of patternsFor(s)) if (/^[“"].*[”"]$/s.test(p.to) && p.to.replace(/\{\d+\}|[^a-z]/gi, "").length > 11) return null; // c'è un modello fatto apposta
    const inner = translate(s.slice(1, -1).trim());
    return inner === null ? null : `“${inner.replace(/“([^“”]*)”/g, "‘$1’")}”`;
  }
  const m = /^(.+[.!?…»]) (\p{Lu}[\p{L}']+(?: \p{Lu}[\p{L}']+)+): («.+»)$/su.exec(s);
  if (!m || !quoted(m[3]!)) return null;
  const a = translate(m[1]!), b = translate(m[3]!);
  return a === null || b === null ? null : `${a} ${m[2]}: ${b}`;
}

/**
 * Traduce una frase intera; se non c'è, un testo lungo si traduce a righe e poi a periodi (la posta e le notizie
 * del server sono fatte di pezzi messi insieme). null se non si traduce niente.
 */
function translate(s: string): string | null {
  const hit = memo.get(s);
  if (hit !== undefined) return hit;
  let out = speech(s) ?? list(s) ?? row(s) ?? lookup(s);
  // una riga d'elenco: «3. Prima di staccare…», «- …», «· …»
  const item = out === null ? /^(\d+[.)]|[-•·*])(\s+)(.+)$/s.exec(s) : null;
  if (item) {
    const rest = part(item[3]!);
    if (rest !== null) out = item[1]! + item[2]! + rest;
  }
  if (out === null && s.length > 24) {
    const pieces = SPLITS.map((re) => s.split(re)).find((x) => x.length > 1) ?? [];
    if (pieces.length > 1) {
      let any = false;
      // due periodi di un elenco sono una voce sola del catalogo: si ricuciono prima di tradurre
      for (let i = 0; i < pieces.length; i += 1)
        for (let j = pieces.length - 1; j > i; j -= 1) {
          if (!exact.has(pieces.slice(i, j + 1).join(""))) continue;
          pieces.splice(i, j - i + 1, pieces.slice(i, j + 1).join(""));
          break;
        }
      out = pieces
        .map((x) => {
          const core = x.trim();
          if (!core) return x;
          const tr = part(core);
          if (tr === null) {
            if (ITALIAN.test(core) && missing.size < 5000) missing.add(core);
            return x;
          }
          any = true;
          return x.replace(core, tr);
        })
        .join("");
      if (!any) out = null;
    }
  }
  if (memo.size > 20000) memo.clear();
  memo.set(s, out);
  return out;
}

// Due città hanno l'articolo nel nome: «a Il Cairo» diventa «al Cairo», «di L'Avana» diventa «dell'Avana».
// Si fa qui, all'ultimo momento, perché il catalogo inglese cerca le frasi con il nome intero.
const ARTICLE = /(?<![\p{L}\d])([Aa]|[Dd]a|[Dd]i|[Ii]n|[Ss]u|[Pp]er|[Vv]erso|[Cc]on|[Ff]ra|[Tt]ra) (Il Cairo|L'Avana)(?!\p{L})/gu;
const JOINED: Record<string, [string, string]> = { a: ["al", "all'"], da: ["dal", "dall'"], di: ["del", "dell'"], in: ["nel", "nell'"], su: ["sul", "sull'"] };
export function articles(s: string): string {
  if (!s.includes("Il Cairo") && !s.includes("L'Avana")) return s;
  return s.replace(ARTICLE, (_, p: string, city: string) => {
    const j = JOINED[p.toLowerCase()];
    const cairo = city === "Il Cairo";
    if (!j) return `${p} ${cairo ? "il Cairo" : "l'Avana"}`;
    const w = p[0] === p[0]!.toLowerCase() ? j[cairo ? 0 : 1] : j[cairo ? 0 : 1][0]!.toUpperCase() + j[cairo ? 0 : 1].slice(1);
    return cairo ? `${w} Cairo` : `${w}Avana`;
  });
}
/** In italiano si sistemano solo gli articoli: basta guardare i testi che nominano quelle due città. */
function italian() {
  const fix = (n: Node) => {
    const v = n.nodeValue ?? "";
    const w = articles(v);
    if (w !== v && !skipped(n.parentElement)) n.nodeValue = w;
  };
  const all = (root: Node) => {
    if (root.nodeType === Node.TEXT_NODE) return fix(root);
    const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (it.nextNode()) fix(it.currentNode);
  };
  all(document.body);
  new MutationObserver((recs) => {
    for (const r of recs) if (r.type === "characterData") fix(r.target); else for (const n of r.addedNodes) all(n);
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
}

/** Traduce un testo, conservando gli spazi ai lati. In italiano sistema solo gli articoli. */
export function t(s: string): string {
  if (lang === "it" || !s) return articles(s);
  const core = s.trim();
  if (!core) return s;
  const tr = translate(core);
  if (tr === null) {
    if (ITALIAN.test(core) && missing.size < 5000) missing.add(core);
    return s;
  }
  return s.replace(core, tr);
}

// ---------------------------------------------------------------- il traduttore del DOM
// React scrive le frasi con parti variabili in più nodi di testo («ancora » + «3 ore»): per un elemento che contiene
// solo testo si cerca prima la frase intera (un modello «ancora {0}»), e solo se manca si traducono i pezzi uno per uno.
// Di ogni nodo si ricorda l'originale scritto da React, perché quando React lo aggiorna la frase va ricomposta.
const ATTRS = ["title", "placeholder", "aria-label", "alt"];
const orig = new WeakMap<Text, string>(); // quello che ha scritto React
const written = new WeakMap<Text, string>(); // quello che abbiamo scritto noi
const attrWritten = new WeakMap<Element, Map<string, string>>();
// i campi di testo non si toccano (il loro testo è di chi scrive), ma il loro placeholder sì
const SKIP = '[data-i18n-skip], [data-i18n="off"], script, style';

function setText(n: Text, v: string) {
  written.set(n, v);
  if (n.nodeValue !== v) n.nodeValue = v;
}
/** Traduce i testi figli di un elemento: la frase intera se l'elemento ha solo testo, altrimenti pezzo per pezzo. */
function textsOf(el: Element) {
  const texts: Text[] = [];
  let onlyText = true;
  for (const c of el.childNodes) {
    if (c.nodeType === Node.TEXT_NODE) texts.push(c as Text);
    else if (c.nodeType !== Node.COMMENT_NODE) onlyText = false;
  }
  if (!texts.length || el.tagName === "TEXTAREA") return;
  for (const n of texts) if (written.get(n) !== n.nodeValue) orig.set(n, n.nodeValue ?? "");
  const src = texts.map((n) => orig.get(n) ?? "");
  if (onlyText && texts.length > 1) {
    const whole = src.join("");
    const core = whole.trim();
    // un modello che traduce già il primo pezzo da solo, con la parte variabile in fondo, inghiottirebbe gli altri
    const first = src[0]!.trim();
    const greedy = Boolean(first) && !exact.has(core) && byPattern(core)?.p.re.test(first) === true;
    const tr = core && !greedy ? lookup(core) : null;
    if (tr !== null) {
      setText(texts[0]!, whole.replace(core, tr));
      for (const n of texts.slice(1)) setText(n, "");
      return;
    }
  }
  // fra più pezzi, uno che è il nome di qualcuno resta com'è
  texts.forEach((n, i) => setText(n, texts.length > 1 && isName(src[i]!.trim()) ? src[i]! : t(src[i]!)));
}
function element(el: Element) {
  let done = attrWritten.get(el);
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v || done?.get(a) === v) continue;
    const tr = t(v);
    if (!done) attrWritten.set(el, (done = new Map()));
    done.set(a, tr);
    if (tr !== v) el.setAttribute(a, tr);
  }
}
const skipped = (el: Element | null) => !el || Boolean(el.closest(SKIP));
function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    const p = root.parentElement;
    if (!skipped(p)) textsOf(p!);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE || skipped(root as Element)) return;
  const it = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => ((n as Element).matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n: Node | null = root; n; n = it.nextNode()) {
    element(n as Element);
    textsOf(n as Element);
  }
}

/** Da chiamare all'avvio: carica il catalogo (solo se serve) e comincia a tradurre quello che compare. */
export async function startI18n() {
  document.documentElement.lang = lang;
  if (lang === "it") return italian();
  setNumLocale("en-GB");
  const c = (await import("./i18n/en.json")).default as unknown as Catalog;
  load(c);
  document.title = t(document.title);
  walk(document.body);
  new MutationObserver((recs) => {
    for (const r of recs) {
      if (r.type === "characterData") {
        const n = r.target as Text;
        if (written.get(n) !== n.nodeValue) walk(n);
      } else if (r.type === "attributes") {
        if (!skipped(r.target as Element)) element(r.target as Element);
      } else {
        for (const n of r.addedNodes) walk(n);
        // un pezzo di testo tolto o aggiunto cambia la frase intera dell'elemento
        if (r.removedNodes.length && r.target.nodeType === Node.ELEMENT_NODE && !skipped(r.target as Element)) textsOf(r.target as Element);
      }
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  // per completare il catalogo: dalla console, aetherMissing()
  (window as unknown as { aetherMissing: () => string[] }).aetherMissing = () => [...missing];
}
