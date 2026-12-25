// Colonna sonora generativa, alla maniera dei tracker anni '90: pattern a 16 step per battuta,
// voci FM per basso, arpeggi e melodia, pad di onde a dente di sega filtrate, batteria sintetica.
// Tre brani: "title" (schermata d'accesso), "deck" (calma tesa), "trace" (inseguimento),
// e l'intensità del trace accelera e infittisce il brano d'inseguimento.

import type { Genre } from "../../shared/onair.ts";
import { buses, fm, getAudioSettings, hat, kick, midi, noise, snare, tone, whenUnlocked } from "./audio.ts";

export type Mood = "off" | "title" | "deck" | "trace";

type Chord = { root: number; minor: boolean };
type Song = {
  bpm: number;
  chords: Chord[];
  kick: number[];
  snare: number[];
  hat: "8" | "16" | "off";
  bass: number[]; // step su cui suona il basso
  bassOct: boolean; // alterna ottave (pompa da inseguimento)
  arp: boolean;
  pad: boolean;
  lead: number; // probabilità di nota per ottavo
  leadOct: number;
};

const SONGS: Record<Exclude<Mood, "off">, Song> = {
  // La minore, synthwave lento: Am F C G
  title: {
    bpm: 86,
    chords: [
      { root: 57, minor: true },
      { root: 53, minor: false },
      { root: 48, minor: false },
      { root: 55, minor: false },
    ],
    kick: [0, 8],
    snare: [4, 12],
    hat: "8",
    bass: [0, 6, 8, 14],
    bassOct: false,
    arp: true,
    pad: true,
    lead: 0.35,
    leadOct: 72,
  },
  // Re minore, ambient teso: Dm Bb Gm A
  deck: {
    bpm: 100,
    chords: [
      { root: 50, minor: true },
      { root: 46, minor: false },
      { root: 43, minor: true },
      { root: 45, minor: false },
    ],
    kick: [0, 10],
    snare: [12],
    hat: "8",
    bass: [0, 3, 6, 8, 11, 14],
    bassOct: false,
    arp: true,
    pad: true,
    lead: 0.18,
    leadOct: 74,
  },
  // Mi minore, inseguimento: Em C D B
  trace: {
    bpm: 128,
    chords: [
      { root: 52, minor: true },
      { root: 48, minor: false },
      { root: 50, minor: false },
      { root: 47, minor: false },
    ],
    kick: [0, 4, 8, 12],
    snare: [4, 12],
    hat: "16",
    bass: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    bassOct: true,
    arp: false,
    pad: false,
    lead: 0.45,
    leadOct: 76,
  },
};

/** I dieci generi della radio pirata: stessa macchina, dieci mani diverse. */
type Air = {
  bpm: number; key: number; major: boolean; swing: number; prog: [semi: number, minor: boolean][]; kick: number[]; snare: number[]; hat: number[]; ride?: boolean;
  bass: number[]; walk?: boolean; stab?: { at: number[]; type: "sine" | "square" | "sawtooth" | "triangle"; v: number; cut: number; len: number }; pad?: number; arp?: number;
  lead: { p: number; oct: number; ratio: number; index: number; type: "sine" | "square" | "sawtooth" | "triangle"; v: number; len: number };
};
const AIR: Record<Genre, Air> = {
  sintetica: { bpm: 118, key: 57, major: false, swing: 0, prog: [[0, true], [-4, false], [3, false], [-2, false]], kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], bass: [0, 2, 3, 6, 8, 10, 11, 14], pad: 0.03, arp: 0.05, lead: { p: 0.3, oct: 72, ratio: 2, index: 1.6, type: "sine", v: 0.08, len: 2 } },
  notturna: { bpm: 62, key: 53, major: false, swing: 0, prog: [[0, true], [5, true], [-4, false], [-2, false]], kick: [], snare: [], hat: [], bass: [0], pad: 0.045, arp: 0.022, lead: { p: 0.16, oct: 77, ratio: 3.01, index: 0.9, type: "sine", v: 0.07, len: 5 } },
  ballata: { bpm: 74, key: 55, major: true, swing: 0, prog: [[0, false], [-3, true], [5, false], [7, false]], kick: [0, 10], snare: [8], hat: [0, 4, 8, 12], bass: [0, 6, 8], pad: 0.03, arp: 0.045, lead: { p: 0.34, oct: 72, ratio: 1, index: 0.9, type: "sine", v: 0.1, len: 3.4 } },
  punk: { bpm: 176, key: 52, major: true, swing: 0, prog: [[0, false], [5, false], [7, false], [5, false]], kick: [0, 6, 8, 14], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], bass: [0, 2, 4, 6, 8, 10, 12, 14], stab: { at: [0, 2, 4, 6, 8, 10, 12, 14], type: "sawtooth", v: 0.05, cut: 2300, len: 1.7 }, lead: { p: 0.22, oct: 76, ratio: 1, index: 3, type: "square", v: 0.05, len: 1.5 } },
  jazz: { bpm: 132, key: 50, major: false, swing: 0.32, prog: [[0, true], [5, false], [-2, false], [-5, false]], kick: [0], snare: [], hat: [4, 12], ride: true, bass: [0, 4, 8, 12], walk: true, stab: { at: [6, 14], type: "triangle", v: 0.05, cut: 1700, len: 1.6 }, lead: { p: 0.5, oct: 74, ratio: 1, index: 2.2, type: "sine", v: 0.085, len: 1.5 } },
  disco: { bpm: 122, key: 57, major: false, swing: 0, prog: [[0, true], [5, true], [-2, false], [3, false]], kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], bass: [0, 2, 4, 6, 8, 10, 12, 14], stab: { at: [2, 3, 6, 10, 11, 14], type: "sawtooth", v: 0.03, cut: 2600, len: 0.7 }, pad: 0.022, lead: { p: 0.24, oct: 76, ratio: 1, index: 1.2, type: "sine", v: 0.075, len: 2.5 } },
  orchestra: { bpm: 66, key: 48, major: true, swing: 0, prog: [[0, false], [7, false], [-3, true], [5, false]], kick: [], snare: [], hat: [], bass: [0, 8], pad: 0.055, stab: { at: [0, 4, 8, 12], type: "triangle", v: 0.035, cut: 1300, len: 2.6 }, lead: { p: 0.46, oct: 72, ratio: 1, index: 0.5, type: "sawtooth", v: 0.05, len: 3 } },
  popolare: { bpm: 112, key: 55, major: true, swing: 0, prog: [[0, false], [0, false], [7, false], [0, false]], kick: [0, 8], snare: [], hat: [4, 12], bass: [0, 8], stab: { at: [4, 12], type: "square", v: 0.032, cut: 1900, len: 1.5 }, lead: { p: 0.62, oct: 74, ratio: 2, index: 1.8, type: "square", v: 0.055, len: 1.5 } },
  rap: { bpm: 92, key: 53, major: false, swing: 0.2, prog: [[0, true], [0, true], [-4, false], [-5, false]], kick: [0, 3, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], bass: [0, 3, 10], stab: { at: [2, 11], type: "triangle", v: 0.05, cut: 1200, len: 1.8 }, lead: { p: 0.14, oct: 72, ratio: 3, index: 1, type: "sine", v: 0.07, len: 2 } },
  industriale: { bpm: 126, key: 46, major: false, swing: 0, prog: [[0, true], [0, true], [1, false], [0, true]], kick: [0, 4, 8, 12], snare: [4, 7, 12, 15], hat: [1, 3, 5, 7, 9, 11, 13, 15], bass: [0, 1, 3, 4, 6, 8, 9, 11, 12, 14], stab: { at: [0, 7], type: "square", v: 0.035, cut: 900, len: 1 }, lead: { p: 0.1, oct: 70, ratio: 1.41, index: 5, type: "square", v: 0.045, len: 1 } },
};
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];

// generatore pseudocasuale con seme: la melodia cambia ogni 8 battute ma resta coerente
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10];

class Music {
  private mood: Mood = "off";
  private next: Mood = "off";
  private intensity = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private step = 0;
  private bar = 0;
  private leadDegree = 0;
  private rand = rng(2039);
  private air: Genre | null = null;
  private airNext: Genre | null = null;

  /** Sintonizza la musica di fondo su un genere; l'inseguimento ha sempre la precedenza. */
  tune(g: Genre | null) {
    this.airNext = g;
  }
  /** La sigla di una stazione: otto note, sempre le stesse per lo stesso numero. */
  jingle(g: Genre, seed: number) {
    const b = buses();
    if (!b || !getAudioSettings().sfx) return;
    const a = AIR[g];
    const r = rng(seed * 7919 + 17);
    const six = Math.min(0.13, 60 / a.bpm / 4 + 0.02);
    const scale = a.major ? MAJOR_SCALE : MINOR_SCALE;
    let d = [0, 2, 4][Math.floor(r() * 3)]!;
    let at = b.ctx.currentTime + 0.04;
    for (let i = 0; i < 8; i += 1) {
      const last = i === 7;
      if (last) d = 7;
      const f = midi(a.lead.oct + (a.key % 12) + scale[((d % 7) + 7) % 7]! + Math.floor(d / 7) * 12 - 12);
      fm(b.sfx, f, at, last ? 0.5 : six * 1.6, 0.09, { ratio: a.lead.ratio, index: a.lead.index, type: a.lead.type, decay: 0.16, sustain: 0.4, release: 0.14 });
      if (i % 4 === 0 || last) tone(b.sfx, midi(a.key + (last ? 0 : a.prog[(i / 4) % 4]![0])), at, last ? 0.5 : six * 3, 0.06, { type: "triangle" });
      at += six * (r() < 0.35 ? 2 : 1);
      d += Math.round((r() - 0.45) * 5);
      d = Math.max(-2, Math.min(9, d));
    }
  }

  setMood(m: Mood) {
    if (m === this.next) return;
    this.next = m;
    if (m === "off") return;
    whenUnlocked(() => this.start());
  }

  setIntensity(x: number) {
    this.intensity = Math.max(0, Math.min(1, x));
  }

  private start() {
    if (this.timer) return;
    const b = buses();
    if (!b) return;
    this.nextTime = b.ctx.currentTime + 0.1;
    this.step = 0;
    this.mood = this.next;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  private stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private schedule() {
    const b = buses();
    if (!b) return;
    // in background il browser rallenta i timer: non accumulare note arretrate
    if (this.nextTime < b.ctx.currentTime - 0.2) this.nextTime = b.ctx.currentTime + 0.05;
    while (this.nextTime < b.ctx.currentTime + 0.12) {
      if (this.step === 0) {
        // i cambi di brano avvengono a inizio battuta, come un ordine di pattern
        if (this.next !== this.mood) {
          this.mood = this.next;
          this.bar = 0;
        }
        if (this.airNext !== this.air) (this.air = this.airNext), (this.bar = 0), (this.leadDegree = 0);
        if (this.mood === "off") {
          this.stop();
          return;
        }
        if (this.bar % 8 === 0) this.rand = rng(2039 + this.bar * 31 + this.mood.length * 977 + Math.floor(Math.random() * 1000));
      }
      const song = SONGS[this.mood as Exclude<Mood, "off">];
      const on = this.mood === "deck" && this.air ? AIR[this.air] : null;
      if (getAudioSettings().music) on ? this.playAir(b.music, on, this.nextTime + (this.step % 4 === 2 ? (on.swing * 60) / on.bpm / 4 : 0)) : this.playStep(b.music, song, this.nextTime);
      const bpm = on ? on.bpm : this.mood === "trace" ? song.bpm + 28 * this.intensity : song.bpm;
      this.nextTime += 60 / bpm / 4;
      this.step = (this.step + 1) % 16;
      if (this.step === 0) this.bar += 1;
    }
  }

  private playAir(bus: AudioNode, a: Air, t: number) {
    const s = this.step;
    const [semi, minor] = a.prog[this.bar % a.prog.length]!;
    const six = 60 / a.bpm / 4;
    const root = a.key + semi;
    const tones = [0, minor ? 3 : 4, 7];
    // ogni otto battute una resta quasi vuota: respira anche la radio
    const rest = this.bar % 8 === 7;
    if (a.kick.includes(s)) kick(bus, t, rest && s > 0 ? 0.35 : 0.7);
    if (a.snare.includes(s) && !rest) snare(bus, t, a.bpm > 150 ? 0.4 : 0.3);
    if (a.hat.includes(s)) hat(bus, t, s % 4 === 2 ? 0.09 : 0.055, a.hat.length === 4 && s === 14);
    if (a.ride && [0, 4, 6, 8, 12, 14].includes(s)) noise(bus, t, 0.09, s % 8 === 4 ? 0.045 : 0.03, { type: "highpass", freq: 7600 });
    if (a.bass.includes(s)) {
      const up = a.walk ? [0, tones[1]!, 7, s === 12 ? (minor ? 10 : 9) : 5][s / 4]! : a.bpm > 115 && s % 4 === 2 ? 12 : 0;
      fm(bus, midi((root > 54 ? root - 24 : root - 12) + up), t, six * (a.walk ? 3.2 : 1.6), 0.28, { ratio: 1, index: a.walk ? 0.9 : 2, indexEnd: 0.3, decay: 0.14, sustain: 0.35, release: 0.06 });
    }
    if (a.pad && s === 0) for (const iv of tones) for (const d of [1, 1.004]) tone(bus, midi(root + 12 + iv) * d, t, six * 15, a.pad, { type: "sawtooth", filter: 1000, attack: 0.3, decay: 0.5, sustain: 0.8, release: 0.6 });
    if (a.arp && s % 2 === 0) fm(bus, midi(root + 24 + [...tones, 12][(s / 2) % 4]!), t, six * 1.6, a.arp, { ratio: 2, index: 1, decay: 0.12, sustain: 0.2, release: 0.1 });
    if (a.stab?.at.includes(s)) for (const iv of tones) tone(bus, midi(root + (root > 54 ? 0 : 12) + iv), t, six * a.stab.len, a.stab.v, { type: a.stab.type, filter: a.stab.cut, attack: 0.005, decay: 0.12, sustain: 0.6, release: 0.05 });
    if (s % 2 === 0 && !rest && this.rand() < a.lead.p) {
      this.leadDegree = s % 8 === 0 ? [0, 2, 4][Math.floor(this.rand() * 3)]! : Math.max(-3, Math.min(9, this.leadDegree + Math.round((this.rand() - 0.5) * 4)));
      const deg = ((this.leadDegree % 7) + 7) % 7;
      const note = a.lead.oct - 12 + (a.key % 12) + (a.major ? MAJOR_SCALE : MINOR_SCALE)[deg]! + Math.floor(this.leadDegree / 7) * 12;
      fm(bus, midi(note), t, six * a.lead.len, a.lead.v, { ratio: a.lead.ratio, index: a.lead.index, indexEnd: 0.4, type: a.lead.type, attack: 0.01, decay: 0.18, sustain: 0.5, release: 0.12 });
    }
  }

  private playStep(bus: AudioNode, song: Song, t: number) {
    const s = this.step;
    const chord = song.chords[this.bar % song.chords.length]!;
    const third = chord.minor ? 3 : 4;
    const tones = [0, third, 7];
    const sixteenth = 60 / song.bpm / 4;
    const hot = this.mood === "trace" ? this.intensity : 0;

    // batteria
    if (song.kick.includes(s)) kick(bus, t, 0.8);
    if (song.snare.includes(s)) snare(bus, t, 0.35 + hot * 0.15);
    if (song.hat === "16" || (song.hat === "8" && s % 2 === 0)) hat(bus, t, s % 4 === 2 ? 0.1 : 0.06, s === 14 && this.mood !== "trace");
    if (hot > 0.75 && s % 2 === 1) hat(bus, t, 0.05);
    // rullata di fine giro
    if (this.bar % 4 === 3 && s >= 12 && this.mood !== "title") snare(bus, t, 0.18 + (s - 12) * 0.05);

    // basso FM
    if (song.bass.includes(s)) {
      const oct = song.bassOct && s % 2 === 1 ? 12 : 0;
      fm(bus, midi(chord.root - 12 + oct), t, sixteenth * (song.bassOct ? 0.9 : 1.6), 0.32, {
        ratio: 1,
        index: 2.2 + hot * 1.5,
        indexEnd: 0.4,
        decay: 0.12,
        sustain: 0.35,
        release: 0.05,
      });
    }

    // pad: accordo lungo a inizio battuta
    if (song.pad && s === 0) {
      for (const iv of tones) {
        const f = midi(chord.root + 12 + iv);
        tone(bus, f, t, sixteenth * 15, 0.035, { type: "sawtooth", filter: 1100, attack: 0.35, decay: 0.5, sustain: 0.8, release: 0.6 });
        tone(bus, f * 1.004, t, sixteenth * 15, 0.03, { type: "sawtooth", filter: 900, attack: 0.4, decay: 0.5, sustain: 0.8, release: 0.6 });
      }
    }

    // arpeggio a campanella (sedicesimi), più rado sul deck
    if (song.arp && (this.mood === "title" || s % 2 === 0)) {
      const iv = [...tones, 12][s % 4]!;
      fm(bus, midi(chord.root + 24 + iv), t, sixteenth * 0.8, 0.05, { ratio: 3.01, index: 1.4, decay: 0.08, sustain: 0.15, release: 0.06 });
    }

    // nell'inseguimento, uno stab d'allarme sugli accenti quando il trace è vicino
    if (this.mood === "trace" && hot > 0.6 && (s === 0 || s === 6 || s === 12)) {
      fm(bus, midi(chord.root + 24), t, sixteenth * 1.5, 0.06 + hot * 0.04, { ratio: 1.5, index: 3, type: "square", decay: 0.1, sustain: 0.3 });
    }

    // melodia: passeggiata sulla scala minore, a ottavi
    if (s % 2 === 0 && this.rand() < song.lead + hot * 0.25) {
      this.leadDegree += Math.round((this.rand() - 0.5) * 4);
      this.leadDegree = Math.max(-3, Math.min(9, this.leadDegree));
      // sugli accenti forti torna verso una nota dell'accordo
      if (s % 8 === 0) this.leadDegree = [0, 2, 4][Math.floor(this.rand() * 3)]!;
      const deg = ((this.leadDegree % 7) + 7) % 7;
      const oct = Math.floor(this.leadDegree / 7) * 12;
      const key = this.mood === "title" ? 57 : this.mood === "deck" ? 50 : 52;
      const note = song.leadOct - 12 + ((key % 12) + MINOR_SCALE[deg]! + oct);
      const len = this.mood === "trace" ? sixteenth * 1.2 : sixteenth * (this.rand() < 0.4 ? 3.5 : 1.8);
      fm(bus, midi(note), t, len, this.mood === "trace" ? 0.07 : 0.08, {
        ratio: this.mood === "trace" ? 1 : 2,
        index: this.mood === "trace" ? 2.5 : 1.6,
        indexEnd: 0.6,
        type: this.mood === "trace" ? "square" : "sine",
        attack: 0.01,
        decay: 0.2,
        sustain: 0.5,
        release: 0.12,
      });
    }

    // statica di fondo sul deck: il carrier che fruscia
    if (this.mood === "deck" && s === 0 && this.bar % 2 === 0) noise(bus, t, sixteenth * 16, 0.012, { type: "bandpass", freq: 2400, q: 0.4, attack: 0.5, sustain: 1, release: 0.5 });
  }
}

export const music = new Music();
