// Le icone dei traguardi: fogli da 48x48 punti, uno per categoria, una riga per serie e una colonna per grado.
// Le scene stanno in scripts/badges/plan.py; ach-data.ts dice dove trovarle ed è generato.
import { ACH_AT, ACH_ROWS, FEAT_AT } from "./ach-data.ts";

const DIR = `${import.meta.env.BASE_URL}art/ach`;

/** Foglio, colonna e riga di un traguardo («serie#grado») o di un'impresa. */
function spot(id: string): [string, number, number] | null {
  const cut = id.lastIndexOf("#");
  if (cut > 0) {
    const at = ACH_AT[id.slice(0, cut)];
    return at ? [at[0], Number(id.slice(cut + 1)), at[1]] : null;
  }
  const n = FEAT_AT[id];
  return n === undefined ? null : ["imprese", n % 4, Math.floor(n / 4)];
}

/**
 * L'icona di un traguardo. `x` è l'ingrandimento a punti interi (1 = 48 px, 2 = 96 px).
 * Se non è ancora ottenuta resta in ombra, e `fill` (0-1) ne colora dal basso la parte già fatta.
 */
export function Badge({ id, x = 1, got = true, fill = 0, title }: { id: string; x?: 1 | 2; got?: boolean; fill?: number; title?: string }) {
  const at = spot(id);
  if (!at) return null;
  const s = 48 * x;
  const style = { width: s, height: s, backgroundImage: `url(${DIR}/${at[0]}.png)`, backgroundSize: `${s * 4}px ${s * ACH_ROWS[at[0]]!}px`, backgroundPosition: `-${at[1] * s}px -${at[2] * s}px` };
  // la parte colorata sale a scatti di un punto, come tutto il resto
  const up = Math.round(Math.max(0, Math.min(1, fill)) * 48) * x;
  return (
    <span className="badge-ico" style={{ width: s, height: s }} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} title={title}>
      <i className={got ? "" : "off"} style={style} />
      {!got && up > 0 ? <i style={{ ...style, clipPath: `inset(${s - up}px 0 0 0)` }} /> : null}
    </span>
  );
}
