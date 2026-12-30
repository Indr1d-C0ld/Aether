// La rete sotto ogni pagina: se una si rompe, il resto del deck continua a funzionare e il server lo viene a sapere.
import { Component, type ReactNode } from "react";
import { Missing, reloadTo } from "../later.ts";
import { net } from "../net.ts";

const told = new Set<string>();
/** Racconta al server che cosa si è rotto: una volta per errore, senza dati di chi gioca. */
export function oops(view: string, err: unknown) {
  const text = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  if (told.size >= 5 || told.has(`${view}${text}`)) return;
  told.add(`${view}${text}`);
  void net.do("oops", { view, text }, true);
}

/** L'ultima rete, intorno a tutto: senza, un errore nell'intestazione lascerebbe lo schermo vuoto. */
export class Root extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  override componentDidCatch(err: unknown) {
    oops("deck", err);
  }
  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="panel safe" style={{ maxWidth: 560, margin: "12vh auto" }}>
        <div className="panel-body list">
          <b className="px t-red" style={{ fontSize: 24 }}>
            SEGNALE PERSO
          </b>
          <p className="dim" style={{ margin: 0 }}>Il deck si è inceppato. La tua partita è al sicuro sul server, e il difetto è già stato segnalato.</p>
          <div className="row">
            <button className="btn" onClick={() => location.reload()}>
              Riaccendi il deck
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export class Safe extends Component<{ view: string; home: () => void; children: ReactNode }, { broken: boolean; missing: boolean }> {
  override state = { broken: false, missing: false };
  static getDerivedStateFromError(err: unknown) {
    return { broken: true, missing: err instanceof Missing };
  }
  override componentDidCatch(err: unknown) {
    // un pezzo che non arriva non è un difetto della pagina: di solito è uscita una versione nuova, e basta ricaricare
    if (err instanceof Missing) return void reloadTo(this.props.view);
    oops(this.props.view, err);
  }
  override componentDidUpdate(old: { view: string }) {
    if (this.state.broken && old.view !== this.props.view) this.setState({ broken: false });
  }
  override render() {
    if (!this.state.broken) return this.props.children;
    if (this.state.missing)
      return (
        <div className="panel safe" role="alert">
          <div className="panel-body list">
            <b className="px t-amber" style={{ fontSize: 24 }}>
              PAGINA NON ARRIVATA
            </b>
            <p className="dim" style={{ margin: 0 }}>Il deck non è riuscito a scaricarla: può essere la rete, o una versione nuova uscita adesso. La tua partita è al sicuro sul server.</p>
            <div className="row">
              <button className="btn" onClick={() => location.reload()}>
                Riaccendi il deck
              </button>
            </div>
          </div>
        </div>
      );
    return (
      <div className="panel safe" role="alert">
        <div className="panel-body list">
          <b className="px t-red" style={{ fontSize: 24 }}>
            SEGNALE PERSO
          </b>
          <p className="dim" style={{ margin: 0 }}>
            Questa pagina si è inceppata. Il resto del deck funziona, la tua partita è al sicuro sul server, e il difetto è già stato segnalato.
          </p>
          <div className="row">
            <button className="btn" onClick={() => this.setState({ broken: false })}>
              Riprova
            </button>
            {this.props.view !== "today" ? (
              <button className="btn" onClick={this.props.home}>
                Torna a Oggi
              </button>
            ) : null}
          </div>
        </div>
      </div>
    );
  }
}
