// Un palazzo da guardare senza server: gli abitanti veri di una città, un appartamento per chi gioca, il resto vuoto.
// Lo usano scripts/scenes.ts per le figure e scripts/smoke-art.ts per controllare il disegno.
import { RESIDENTS } from "../server/crowd-gen.ts";
import { DEFAULTS, FLATS, PIECES, SLOT_IDS, WORK_IDS, type BlockFlat, type BlockView, type WorkId } from "../shared/block.ts";
import { ACTS } from "../shared/crowd.ts";

/** Un palazzo con i suoi abitanti veri; quello che fanno dipende dall'ora e dalle loro passioni. */
export function palazzo(city: string, hour: number, weather: string, work: WorkId, mob: number): BlockView {
  const l = RESIDENTS.filter((r) => r.city === city).slice(0, 7);
  const casa = Object.keys(ACTS).filter((k) => ACTS[k]!.at === "casa");
  const mine = [4, 6, 2, 8, 0].find((x) => !l[(x * 3) % 10]);
  const flats = Array.from({ length: FLATS }, (_, slot): BlockFlat => {
    const r = l[(slot * 3) % 10];
    const base = { slot, who: null, handle: null, hob: [], trade: "", old: false, use: null, wall: false, heard: false, favor: null, vote: null, look: slot * 7 + 3 };
    if (!r) return slot !== mine ? { ...base, kind: "vuoto", act: "", home: false } : { ...base, kind: "tu", act: "irc", home: true, use: Object.fromEntries(SLOT_IDS.map((s, i) => [s, mob ? PIECES.filter((p) => p.slot === s)[(mob + i * (mob > 5 ? 2 : 0)) % PIECES.filter((p) => p.slot === s).length]!.id : DEFAULTS[s]])) };
    const z = (hour * 7 + slot * 11) % 24;
    const act = hour < 6 || hour > 23 ? (z < 17 ? "dorme" : "codice") : hour > 9 && hour < 17 && z < 14 ? "lavoro" : z < 12 ? (r.hobbies.find((h) => casa.includes(h)) ?? "tv") : casa[1 + ((slot * 5 + Math.floor(hour)) % (casa.length - 1))]!;
    return { ...base, kind: "gente", who: { id: r.id, name: r.name, handle: null, face: { id: r.id, sex: r.sex }, trade: "", act: ACTS[act]!.label } as unknown as BlockFlat["who"], act, home: ACTS[act]!.at === "casa", hob: r.hobbies, old: r.age >= 62, look: (r.age * 31 + slot * 97) % 997, favor: slot === 3 ? ({ id: "x", text: "", opts: [], why: null } as BlockFlat["favor"]) : null };
  });
  return { city, clock: "", hour, day: 1, weather: weather as BlockView["weather"], mine: true, work: WORK_IDS.includes(work) ? work : "caldaia", flats, ballot: [], until: 0, me: null };
}
