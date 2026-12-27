// Suoni piccoli, una volta ogni tanto. Mai più forti degli altri, e soltanto se i suoni sono accesi.
import { hushMusic, noise, sfxBusOrNull, tone } from "./audio.ts";

type Play = (b: AudioNode, t: number, c: AudioContext) => number;
const soft = (b: AudioNode, t: number, dur: number, vol: number, f: number, q = 0.9) => noise(b, t, dur, vol, { type: "bandpass", freq: f, q });
const PLAY: Record<string, Play> = {
  fiato: (b, t) => (soft(b, t, 1.5, 0.05, 900), soft(b, t + 0.2, 1.1, 0.03, 1900), 2),
  clic: (b, t) => (tone(b, 520, t, 0.04, 0.03, { type: "square" }), 0.3),
  passi: (b, t) => { for (let i = 0; i < 6; i += 1) soft(b, t + i * 0.74 + (i % 2) * 0.06, 0.13, 0.09 - i * 0.004, 130, 1.4); return 5; },
  bussa: (b, t) => { for (const d of [0, 0.42, 0.84]) soft(b, t + d, 0.09, 0.12, 210, 2.4); return 1.4; },
  sedia: (b, t) => (tone(b, 190, t, 0.5, 0.018, { type: "sawtooth", slideTo: 260, filter: 700 }), tone(b, 240, t + 0.62, 0.25, 0.014, { type: "sawtooth", slideTo: 180, filter: 700 }), 1.2),
  tazza: (b, t) => (tone(b, 2100, t, 0.16, 0.022), tone(b, 3150, t, 0.1, 0.012), soft(b, t + 0.02, 0.05, 0.04, 500), 0.5),
  chiave: (b, t) => { for (let i = 0; i < 4; i += 1) soft(b, t + i * 0.17, 0.04, 0.05, 2600 + i * 200, 5); soft(b, t + 1.1, 0.1, 0.09, 330, 2); return 1.6; },
  scale: (b, t) => { for (let i = 0; i < 9; i += 1) soft(b, t + i * 0.55, 0.12, 0.025 + i * 0.006, 170 + i * 8, 1.6); return 6; },
  nastro: (b, t) => (tone(b, 300, t, 0.7, 0.014, { type: "triangle", slideTo: 1300, filter: 1800 }), soft(b, t + 0.7, 0.05, 0.06, 900, 2), 1.1),
  cornetta: (b, t) => (soft(b, t, 0.05, 0.06, 1200, 2), tone(b, 425, t + 0.3, 0.9, 0.018), 1.5),
  matita: (b, t) => { for (let i = 0; i < 11; i += 1) soft(b, t + i * 0.13 + (i > 6 ? 0.3 : 0), 0.08, 0.03, 3200 + (i % 3) * 500, 1.8); return 2.2; },
  foglio: (b, t) => (soft(b, t, 0.3, 0.04, 2800, 0.7), soft(b, t + 0.34, 0.2, 0.03, 3900, 0.7), 0.8),
  goccia: (b, t) => { for (const d of [0, 1.9, 3.8]) tone(b, 900, t + d, 0.09, 0.024, { slideTo: 1500 }); return 4.2; },
  canto: (b, t) => { [62, 65, 64, 60].forEach((n, i) => tone(b, 440 * 2 ** ((n - 69) / 12), t + i * 0.62, 0.6, 0.02, { type: "triangle", filter: 620 })); return 3; },
  voce: (b, t) => { for (let i = 0; i < 5; i += 1) { tone(b, 118 + (i % 2) * 9, t + i * 0.27, 0.2, 0.03, { type: "sawtooth", filter: 480 }); soft(b, t + i * 0.27, 0.16, 0.014, 1100 + i * 160, 4); } return 1.8; },
  muro: (b, t) => (soft(b, t, 0.7, 0.06, 90, 1), 1),
  unghie: (b, t) => { for (let i = 0; i < 4; i += 1) soft(b, t + i * 0.09, 0.05, 0.035, 2100, 6); return 0.8; },
  interruttore: (b, t) => (soft(b, t, 0.03, 0.08, 1700, 3), soft(b, t + 0.09, 0.03, 0.05, 900, 3), 0.3),
  riso: (b, t) => { for (let i = 0; i < 4; i += 1) tone(b, 210 - i * 14, t + i * 0.19, 0.11, 0.02, { type: "sawtooth", filter: 800 }); return 1; },
  sussurro: (b, t) => { for (let i = 0; i < 7; i += 1) soft(b, t + i * 0.16 + (i > 3 ? 0.2 : 0), 0.12, 0.028, [1500, 2600, 900, 3100, 1800, 700, 2300][i]!, 3); return 1.6; },
  // diciannove secondi senza la musica della stanza
  vuoto: () => (hushMusic(19), 21),
};
export const HUSH_SOUNDS = Object.keys(PLAY);
/** Torna falso se i suoni sono spenti: allora non è successo niente, e non conta. */
export function hushPlay(k: string): boolean { const s = sfxBusOrNull(), p = PLAY[k]; if (!s || !p) return false; p(s.bus, s.c.currentTime + 0.05, s.c); return true; }
