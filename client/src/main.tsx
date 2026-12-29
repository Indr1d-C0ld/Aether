import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { App } from "./App.tsx";
import { startI18n } from "./i18n.ts";
import { Root } from "./views/Safe.tsx";
import { DEVLOG } from "../../shared/devlog.ts";

// in inglese prima si carica il catalogo, poi si disegna: niente lampo di italiano all'avvio
void startI18n()
  .catch(() => undefined)
  .then(() =>
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <Root>
          <App />
        </Root>
      </StrictMode>,
    ),
  );

// la versione nell'indirizzo: a ogni versione nuova la memoria di quella vecchia si svuota
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js?v=${DEVLOG[0]!.v}`).catch(() => undefined);
}
