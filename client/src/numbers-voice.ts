// Le voci delle stazioni, costruite qui: una corda vocale (un'onda a sega), due risonanze che fanno le vocali, soffi e colpetti per le consonanti.
// Ogni lingua ha le sue dieci parole, ogni voce la sua altezza, il suo passo e quanto è di metallo.
import { VOICES, type LangId, type ToolId, type VoiceId } from "../../shared/numbers.ts";
import { sfxBusOrNull } from "./audio.ts";

const WORDS: Record<Exclude<LangId, "nessuna">, string> = {
  inglese: "ziro wan tu tri foa faiv siks seven eit nain", tedesco: "nul ains zvai drai fir funf seks siben akt noin", russo: "nol adin dva tri cetire piat sest sem vosem deviat", polacco: "sero ieden dva tsi steri pienc sesc sedem osem devienc", ceco: "nula iedna dva trzi ctiri piet sest sedum osum deviet",
  spagnolo: "sero uno dos tres kuatro sinko seis siete oco nueve", francese: "zero an do trua katr sank sis set uit nof", italiano: "zero uno due tre kuatro cinkue sei sette otto nove", portoghese: "seru um dois tres kuatru sinku seis sete oitu nove", arabo: "sifr uahid itnan talata arba hamsa sita saba tamania tisa", cinese: "lin ii ar san se uu liu ci ba giu",
};
const F: Record<string, [number, number]> = { a: [780, 1250], e: [470, 1900], i: [300, 2250], o: [470, 860], u: [320, 700], m: [260, 1000], n: [280, 1300], l: [360, 1100], r: [420, 1250], v: [260, 900] };
const HISS: Record<string, [number, number]> = { s: [5200, 0.07], z: [4200, 0.05], f: [3000, 0.05], c: [2900, 0.07], h: [1400, 0.04], t: [3400, 0.05], k: [1900, 0.05], p: [900, 0.04], d: [2300, 0.03], b: [600, 0.03], g: [1300, 0.03] };
let hiss: AudioBuffer | null = null;
const noiseOf = (c: BaseAudioContext) => { if (hiss && hiss.sampleRate === c.sampleRate) return hiss; hiss = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1; return hiss; };
const MORSE = ["-----", ".----", "..---", "...--", "....-", ".....", "-....", "--...", "---..", "----."];
/** Dice una cifra. `vol` va da 0 (coperta dal fruscio) a 1; `room` è quanto tempo c'è, in secondi. */
export function sayDigit(d: number, lang: LangId, voice: VoiceId, vol: number, room: number) {
  const s = sfxBusOrNull(); if (!s || vol <= 0.03) return; const { c, bus } = s, v = VOICES[voice]; let t = s.t;
  const out = c.createGain(); out.gain.value = 0.42 * vol; const band = c.createBiquadFilter(); band.type = "bandpass", (band.frequency.value = 1300), (band.Q.value = 0.45), band.connect(out).connect(bus);
  if (lang === "nessuna" || voice === "mano") { const u = Math.min(0.055, room / 21), o = c.createOscillator(), g = c.createGain(); o.frequency.value = v.hz, (g.gain.value = 0), o.connect(g).connect(out); for (const q of MORSE[d]!) { const l = q === "." ? u : u * 3; g.gain.setTargetAtTime(0.4, t, 0.003), g.gain.setTargetAtTime(0, t + l, 0.004), (t += l + u); } o.start(s.t), o.stop(t + 0.05); return; }
  const w = WORDS[lang].split(" ")[d]!, step = Math.min(0.1, (room * 0.86) / w.length), end = t + step * w.length;
  for (const k of voice === "doppia" || voice === "coro" ? [1, 1.26] : [1]) {
    const o = c.createOscillator(), g = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g2 = c.createGain(); o.type = v.robot > 0.6 ? "square" : "sawtooth", (f1.type = f2.type = "bandpass"), (f1.Q.value = 7), (f2.Q.value = 9), (g2.gain.value = 0.6), (g.gain.value = 0);
    // le macchine tengono la nota, le persone la fanno cadere alla fine
    const hz = v.hz * k, up = voice === "cantilena" ? 1 + ((d * 7) % 5) * 0.05 : 1; o.frequency.setValueAtTime(hz * up * (1 + 0.1 * (1 - v.robot)), t), o.frequency.linearRampToValueAtTime(hz * up * (1 - 0.14 * (1 - v.robot)), end);
    o.connect(g), g.connect(f1).connect(band), g.connect(f2).connect(g2).connect(band);
    [...w].forEach((q, i) => { const at = t + i * step, f = F[q]; if (f) f1.frequency.setTargetAtTime(f[0], at, 0.012), f2.frequency.setTargetAtTime(f[1], at, 0.012), g.gain.setTargetAtTime("aeiou".includes(q) ? 0.75 : 0.34, at, 0.01); else g.gain.setTargetAtTime("dbgz".includes(q) ? 0.12 : 0, at, 0.006); }); g.gain.setTargetAtTime(0, end, 0.02); o.start(t), o.stop(end + 0.12);
  }
  [...w].forEach((q, i) => { const h = HISS[q]; if (!h) return; const b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), at = t + i * step; b.buffer = noiseOf(c), (f.type = "bandpass"), (f.frequency.value = Math.min(3200, h[0])), (f.Q.value = 0.8), g.gain.setValueAtTime(0, at), g.gain.linearRampToValueAtTime(voice === "sussurro" ? 0.5 : 0.28, at + 0.008), g.gain.linearRampToValueAtTime(0, at + h[1]), b.connect(f).connect(g).connect(band), b.start(at), b.stop(at + h[1] + 0.02); });
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
/** La sigla: le note vengono dal seme della rete, il timbro dallo strumento. Dura poco più di due secondi. */
export function playTune(tool: ToolId, seed: number) {
  const s = sfxBusOrNull(); if (!s) return; const { c, bus } = s, n = 6 + (seed % 4), base = { carillon: 84, organetto: 64, flauto: 76, campana: 60, chitarra: 52, sega: 67, telefono: 74, cicalino: 57, pianola: 62, fischio: 81 }[tool];
  for (let i = 0; i < n; i += 1) {
    const m = base + SCALE[(seed >> (i * 3)) & 7]! - (tool === "chitarra" && i % 3 === 2 ? 0.4 : 0), hz = 440 * 2 ** ((m - 69) / 12), at = s.t + i * 0.27, o = c.createOscillator(), g = c.createGain(), long = tool === "campana" ? 0.9 : tool === "carillon" ? 0.5 : 0.24;
    o.type = tool === "organetto" || tool === "pianola" ? "square" : tool === "chitarra" ? "triangle" : tool === "cicalino" ? "sawtooth" : "sine"; o.frequency.setValueAtTime(hz * (tool === "sega" ? 0.94 : 1), at); if (tool === "sega" || tool === "fischio") o.frequency.linearRampToValueAtTime(hz, at + 0.09);
    g.gain.setValueAtTime(0, at), g.gain.linearRampToValueAtTime(o.type === "sine" ? 0.09 : 0.035, at + 0.012), g.gain.exponentialRampToValueAtTime(0.0008, at + long); o.connect(g).connect(bus), o.start(at), o.stop(at + long + 0.03);
    if (tool === "telefono" || tool === "campana") { const p = c.createOscillator(), q = c.createGain(); p.frequency.value = tool === "telefono" ? 1336 : hz * 2.76, q.gain.setValueAtTime(0.04, at), q.gain.exponentialRampToValueAtTime(0.0008, at + long * 0.7), p.connect(q).connect(bus), p.start(at), p.stop(at + long); }
  }
}
