import { RAW } from "../i18n.ts";

/** Il nome di un giocatore in mezzo a un testo: non si traduce mai, anche se è una parola italiana. */
export function Handle({ children }: { children: string }) {
  return <bdi {...RAW}>{children}</bdi>;
}
