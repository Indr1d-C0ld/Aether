// Il rombo di chi passa: undici voci diverse, una per famiglia di motori. Cresce, cala di tono quando ti supera, e si spegne lontano.
import { trafficBusOrNull } from "./audio.ts";

/** [nota di base, seconda voce, fruscio, battito al secondo, quanto pesa il battito] */
const HUMS: [number, number, number, number, number][] = [[92, 184, 0.9, 0, 0], [118, 236, 0.75, 0, 0], [66, 132, 1, 0.8, 0.15], [98, 147, 0.25, 11, 0.4], [84, 126, 0.3, 8, 0.45], [150, 301, 0.7, 0, 0], [58, 87, 0.3, 6, 0.6], [0, 0, 0.35, 0.3, 0.3], [52, 104, 0.5, 5.5, 0.9], [44, 66, 0.2, 2, 0.3], [330, 494, 0.12, 24, 0.3]];
/** Lo stesso rombo, per chi non lo sente. */
export const HUM_SAYS = ["un rombo largo, come una tenda che si strappa piano", "un soffio più acuto, che va di fretta", "un brontolio basso, pesante", "un ronzio con dentro un battito", "un ronzio grosso, un po' bagnato", "un fischio sottile, lontanissimo", "un borbottio di stelle: colpi lenti, larghi, vecchi", "aria, e nient'altro", "uno schiaffo regolare, cinque o sei al secondo", "un mormorio basso che non passa mai", "una zanzara con un lavoro"];
export class Flyby {
  private stops: (() => void)[] = []; private g: GainNode | null = null; private tunes: { p: AudioParam; f: number }[] = []; private c: BaseAudioContext | null = null;
  start(hum: number) {
    const s = trafficBusOrNull(); if (!s || !HUMS[hum] || hum === 7) return; const [a, b, air, beat, deep] = HUMS[hum] ?? HUMS[0]!, c = (this.c = s.c), g = (this.g = c.createGain()), low = c.createBiquadFilter(); g.gain.value = 0, low.type = "lowpass", (low.frequency.value = 900), low.connect(g), g.connect(s.bus);
    for (const [f, v, kind] of [[a, 0.5, "sawtooth"], [a * 1.007, 0.4, "sawtooth"], [b, 0.22, "triangle"]] as const) { if (!f) continue; const o = c.createOscillator(), q = c.createGain(); (o.type = kind), (o.frequency.value = f), (q.gain.value = v), o.connect(q), q.connect(low), o.start(), this.tunes.push({ p: o.frequency, f }), this.stops.push(() => o.stop()); }
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i += 1) (l = l * 0.94 + (Math.random() * 2 - 1) * 0.3), (d[i] = l); const n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(); (n.buffer = buf), (n.loop = true), (nf.type = "bandpass"), (nf.frequency.value = 420 + a * 2), (nf.Q.value = 0.5), (ng.gain.value = air), n.connect(nf), nf.connect(ng), ng.connect(g), n.start(), this.tunes.push({ p: nf.frequency, f: 420 + a * 2 }), this.stops.push(() => n.stop());
    if (beat) { const o = c.createOscillator(), q = c.createGain(); (o.type = "sine"), (o.frequency.value = beat), (q.gain.value = deep * 0.5), o.connect(q); const m = c.createGain(); (m.gain.value = 1 - deep * 0.5), low.disconnect(), low.connect(m), q.connect(m.gain), m.connect(g), o.start(), this.stops.push(() => o.stop()); }
  }
  /** u da 0 a 1: dov'è nel cielo. near: quanto è vicino. */
  at(u: number, near: number) { if (!this.c || !this.g) return; const t = this.c.currentTime, x = (u - 0.5) * 2, v = Math.exp(-x * x * 3.2) * (0.05 + near * 0.12), bend = 1 - Math.tanh(x * 2.4) * 0.055; this.g.gain.setTargetAtTime(Math.max(0, v), t, 0.12); for (const q of this.tunes) q.p.setTargetAtTime(q.f * bend, t, 0.12); }
  stop() { if (!this.c || !this.g) return; this.g.gain.setTargetAtTime(0, this.c.currentTime, 0.2); const l = this.stops; this.stops = [], (this.tunes = []); window.setTimeout(() => l.forEach((f) => { try { f(); } catch { /* già fermo */ } }), 900), (this.g = null); }
}
