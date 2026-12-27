// Quello che c'è nell'aria di una scheda, quando c'è: il server lo decide, il client lo mostra (server/margin.ts, client/src/hush.ts).
export type Mood = "piena" | "lieve";
/** i: quale; v: la scheda; k: che cosa si vede; h: che cosa si sente; z: quanto; s: seme; t: testo; o: risposte. */
export type Air = { i: string; v: string; k: string; h?: string; z: number; s: number; t?: string; o?: [string, string][] };
