// Il taccuino degli indirizzi (client/src/notes.ts): il pulsante sulle righe dei log, e la striscia da cui riprenderli.
import { sfx } from "../audio.ts";
import { addNote, dropNote, originIp, useNotes } from "../notes.ts";

export function NoteButton({ text, me }: { text: string; me: string }) {
  const notes = useNotes(me);
  const ip = originIp(text);
  if (!ip) return null;
  const on = notes.includes(ip);
  return (
    <button
      className={`btn small note-btn ${on ? "on" : ""}`}
      data-guide="note"
      title={on ? "Toglilo dal taccuino" : "Segna l'indirizzo sul taccuino: lo ritrovi sulla mappa e in bacheca"}
      onClick={(e) => {
        e.stopPropagation();
        sfx.click();
        if (on) dropNote(ip);
        else addNote(ip);
      }}
    >
      {on ? "segnato" : "segna"}
    </button>
  );
}

/** Gli indirizzi segnati, dal più recente. `name` dice di chi è un indirizzo, se si sa. */
export function NoteStrip({ me, onPick, name }: { me: string; onPick: (ip: string) => void; name?: (ip: string) => string | undefined }) {
  const notes = useNotes(me);
  if (!notes.length) return null;
  return (
    <div className="row notes">
      <span className="faint">Taccuino</span>
      {[...notes].reverse().map((ip) => (
        <span key={ip} className="note">
          <button type="button" className="btn small" data-note={ip} onClick={() => onPick(ip)}>
            {ip}
            {name?.(ip) ? <span className="faint" data-i18n-skip> {name(ip)}</span> : null}
          </button>
          <button type="button" className="btn small" aria-label="Togli dal taccuino" title="Togli dal taccuino" onClick={() => dropNote(ip)}>
            ×
          </button>
        </span>
      ))}
    </div>
  );
}
