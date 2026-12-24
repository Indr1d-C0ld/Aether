// Il registro dei difetti: che cosa si è rotto, dove, quante volte. Lo tiene il server (server/faults.ts), lo leggono il
// pannello dell'amministratore e il bot di Balthasar. Non contiene mai handle, indirizzi o parametri delle azioni.
export type Fault = {
  id: string;
  /** «azione agency/close», «battito», «salvataggio di radio», «schermo agency» */
  where: string;
  text: string;
  /** la prima riga del nostro codice nella pila: «server/agency.ts:412» */
  at: string;
  n: number;
  first: number;
  last: number;
  version: string;
  /** visto e chiuso dall'amministratore; se ricapita si riapre */
  done?: boolean;
};
export type FaultReport = { version: string; since: number; open: number; day: number; rows: Fault[] };
