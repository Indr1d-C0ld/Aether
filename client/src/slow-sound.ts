// Il canto di un'immagine: una battuta all'inizio di ogni riga, poi la luce che diventa altezza. Piano, perché dura mezzo minuto.
import { SH, SW, type ModeId, MODES } from "../../shared/slow.ts";
import { sfxBusOrNull } from "./audio.ts";

const KEY = "aether.slow.sound";
export const singing = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
export const setSinging = (on: boolean) => { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* senza memoria vale finché la pagina è aperta */ } };

/** Una voce sola per tutta l'immagine: le si dice quale riga sta passando, e quanto è chiara. */
export class Song {
  private o: OscillatorNode | null = null; private v: GainNode | null = null; private n: AudioBufferSourceNode | null = null; private nv: GainNode | null = null; private c: AudioContext | null = null;
  start() {
    const s = sfxBusOrNull(); if (!s) return; const c = (this.c = s.c as AudioContext), f = c.createBiquadFilter(); f.type = "lowpass", (f.frequency.value = 2600);
    this.o = c.createOscillator(), (this.o.type = "sine"), (this.o.frequency.value = 1200), (this.v = c.createGain()), (this.v.gain.value = 0), this.o.connect(f), f.connect(this.v), this.v.connect(s.bus), this.o.start();
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    this.n = c.createBufferSource(), (this.n.buffer = b), (this.n.loop = true), (this.nv = c.createGain()), (this.nv.gain.value = 0); const g = c.createBiquadFilter(); g.type = "bandpass", (g.frequency.value = 1500), (g.Q.value = 0.8), this.n.connect(g), g.connect(this.nv), this.nv.connect(s.bus), this.n.start();
  }
  /** clear: quanto si sente bene; secs: quanto dura la riga. */
  row(src: Uint32Array, y: number, mode: ModeId, clear: number, secs: number) {
    if (!this.c || !this.o || !this.v || !this.nv) return; const t = this.c.currentTime, q = Math.min(1, Math.max(0, clear)), vol = 0.012 + q * 0.034, N = 8, len = secs * 0.9;
    this.v.gain.setTargetAtTime(vol, t, 0.02), this.nv.gain.setTargetAtTime(0.03 * (1 - q) + 0.003, t, 0.05), this.o.frequency.cancelScheduledValues(t);
    if (y % Math.max(1, Math.round(MODES[mode].beat / 3)) === 0) this.o.frequency.setValueAtTime(880, t);
    for (let i = 0; i < N; i += 1) { const c = src[Math.min(SH - 1, y) * SW + Math.floor(((i + 0.5) / N) * SW)]!, l = ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255; this.o.frequency.setTargetAtTime(1040 + l * 720 + (1 - q) * (Math.random() - 0.5) * 160, t + 0.016 + (i / N) * len, 0.006); }
  }
  stop() { if (!this.c) return; const t = this.c.currentTime; this.v?.gain.cancelScheduledValues(t), this.v?.gain.setTargetAtTime(0, t, 0.03), this.nv?.gain.setTargetAtTime(0, t, 0.05), this.o?.stop(t + 0.3), this.n?.stop(t + 0.4), (this.c = this.o = this.v = this.n = this.nv = null); }
}
