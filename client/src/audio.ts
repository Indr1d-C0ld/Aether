// Motore audio di AETHER: tutto sintetizzato in tempo reale con il Web Audio API,
// in stile schede FM anni '90 (AdLib / Sound Blaster, chip OPL). Nessun file da scaricare.
//
// Bus: master → { musica, effetti }. Le impostazioni restano nel browser (localStorage).

import { EV, type CabId } from "../../shared/arcade.ts";

export type AudioSettings = { music: boolean; sfx: boolean; musicVol: number; sfxVol: number };

const KEY = "aether.audio.v2";
let settings: AudioSettings = { music: true, sfx: true, musicVol: 0.55, sfxVol: 0.8 };
try {
  const raw = localStorage.getItem(KEY);
  if (raw) settings = { ...settings, ...(JSON.parse(raw) as Partial<AudioSettings>) };
  else if (localStorage.getItem("aether.audio") === "off") settings = { ...settings, music: false, sfx: false };
} catch {
  /* modalità privata: valori di default */
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
let sfxBus: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
const listeners = new Set<() => void>();

function apply() {
  if (!ctx || !musicBus || !sfxBus) return;
  const t = ctx.currentTime;
  musicBus.gain.setTargetAtTime(settings.music ? settings.musicVol * 0.32 : 0, t, 0.08);
  sfxBus.gain.setTargetAtTime(settings.sfx ? settings.sfxVol * 0.9 : 0, t, 0.03);
}

/** La musica tace per un po', poi torna al volume scelto, qualunque sia diventato nel frattempo. */
export function hushMusic(sec: number) {
  if (!ctx || !musicBus) return;
  musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
  setTimeout(apply, sec * 1000);
}

export function getAudioSettings() {
  return settings;
}

export function setAudioSettings(patch: Partial<AudioSettings>) {
  settings = { ...settings, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* ignora */
  }
  apply();
  for (const l of listeners) l();
}

export function onAudioSettings(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// compatibilità con il vecchio interruttore unico
export function audioOn() {
  return settings.music || settings.sfx;
}
export function setAudio(on: boolean) {
  setAudioSettings({ music: on, sfx: on });
}

/** Crea il contesto audio (va fatto dopo un gesto dell'utente, per le regole dei browser). */
export function ensureAudio(): AudioContext | null {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.9;
      // un compressore morbido tiene insieme musica ed effetti senza clipping
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 3;
      master.connect(comp).connect(ctx.destination);
      musicBus = ctx.createGain();
      sfxBus = ctx.createGain();
      musicBus.connect(master);
      sfxBus.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
      apply();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

let unlocked = false;
const unlockWaiters: (() => void)[] = [];
/** Al primo clic o tasto il contesto audio si sblocca; poi parte quello che aspettava. */
export function whenUnlocked(fn: () => void) {
  if (unlocked) fn();
  else unlockWaiters.push(fn);
}
if (typeof window !== "undefined") {
  const unlock = () => {
    if (!ensureAudio()) return;
    unlocked = true;
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
    for (const fn of unlockWaiters.splice(0)) fn();
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
}

export function audioNow() {
  return ctx?.currentTime ?? 0;
}

export function buses() {
  return ctx && musicBus && sfxBus ? { ctx, music: musicBus, sfx: sfxBus } : null;
}

// ------------------------------------------------------------ primitive di sintesi

type Env = { attack?: number; decay?: number; sustain?: number; release?: number };

function envGain(c: AudioContext, t: number, dur: number, vol: number, e: Env) {
  const g = c.createGain();
  const a = e.attack ?? 0.005;
  const d = e.decay ?? 0.12;
  const s = e.sustain ?? 0.4;
  const r = e.release ?? 0.08;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.setTargetAtTime(vol * s, t + a, Math.max(0.001, d / 3));
  g.gain.setTargetAtTime(0, t + dur, Math.max(0.001, r / 3));
  return { g, end: t + dur + r * 2 + 0.02 };
}

/** Voce FM a due operatori, come un canale OPL2: portante + modulante. */
export function fm(
  bus: AudioNode,
  freq: number,
  t: number,
  dur: number,
  vol: number,
  o: Env & { ratio?: number; index?: number; indexEnd?: number; type?: OscillatorType; detune?: number } = {},
) {
  const c = ctx;
  if (!c) return;
  const car = c.createOscillator();
  car.type = o.type ?? "sine";
  car.frequency.value = freq;
  if (o.detune) car.detune.value = o.detune;
  const mod = c.createOscillator();
  mod.frequency.value = freq * (o.ratio ?? 1);
  const mg = c.createGain();
  const idx = o.index ?? 1;
  mg.gain.setValueAtTime(freq * idx, t);
  mg.gain.setTargetAtTime(freq * (o.indexEnd ?? idx * 0.25), t, Math.max(0.01, dur / 2));
  mod.connect(mg).connect(car.frequency);
  const { g, end } = envGain(c, t, dur, vol, o);
  car.connect(g).connect(bus);
  car.start(t);
  mod.start(t);
  car.stop(end);
  mod.stop(end);
}

/** Oscillatore semplice con eventuale glissando. */
export function tone(bus: AudioNode, freq: number, t: number, dur: number, vol: number, o: Env & { type?: OscillatorType; slideTo?: number; filter?: number } = {}) {
  const c = ctx;
  if (!c) return;
  const osc = c.createOscillator();
  osc.type = o.type ?? "square";
  osc.frequency.setValueAtTime(freq, t);
  if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, t + dur);
  const { g, end } = envGain(c, t, dur, vol, { decay: dur, sustain: 0.6, ...o });
  if (o.filter) {
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = o.filter;
    osc.connect(f).connect(g).connect(bus);
  } else osc.connect(g).connect(bus);
  osc.start(t);
  osc.stop(end);
}

/** Rumore bianco filtrato: batteria, statica, modem. */
export function noise(
  bus: AudioNode,
  t: number,
  dur: number,
  vol: number,
  o: Env & { type?: BiquadFilterType; freq?: number; q?: number; sweepTo?: number } = {},
) {
  const c = ctx;
  if (!c || !noiseBuf) return;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = o.type ?? "highpass";
  f.frequency.setValueAtTime(o.freq ?? 6000, t);
  if (o.sweepTo) f.frequency.exponentialRampToValueAtTime(o.sweepTo, t + dur);
  f.Q.value = o.q ?? 0.7;
  const { g, end } = envGain(c, t, dur, vol, { attack: 0.001, decay: dur * 0.6, sustain: 0.2, release: 0.03, ...o });
  src.connect(f).connect(g).connect(bus);
  src.start(t, Math.random() * 0.5);
  src.stop(end);
}

export function kick(bus: AudioNode, t: number, vol = 0.9) {
  const c = ctx;
  if (!c) return;
  const o = c.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + 0.35);
}

export function snare(bus: AudioNode, t: number, vol = 0.45) {
  noise(bus, t, 0.14, vol, { type: "bandpass", freq: 1900, q: 0.6, decay: 0.1, sustain: 0.05 });
  tone(bus, 190, t, 0.06, vol * 0.5, { type: "triangle", slideTo: 140 });
}

export function hat(bus: AudioNode, t: number, vol = 0.12, open = false) {
  noise(bus, t, open ? 0.12 : 0.025, vol, { type: "highpass", freq: 7500, decay: open ? 0.1 : 0.02, sustain: 0.05 });
}

export const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

// ------------------------------------------------------------ effetti sonori

/** Il canale degli effetti, per chi costruisce suoni suoi (numbers-voice.ts). */
export function sfxBusOrNull() {
  if (!settings.sfx) return null;
  const c = ensureAudio();
  return c && sfxBus ? { c, bus: sfxBus, t: c.currentTime + 0.005 } : null;
}

/** Il traffico ha un volume suo: i messaggi ticchettano di continuo, e qualcuno li vuole più piano del resto. */
const TF_KEY = "aether.traffic.vol"; let tfVol = 0.8, tfBus: GainNode | null = null; try { const n = Number(localStorage.getItem(TF_KEY) ?? 0.8); if (Number.isFinite(n)) tfVol = Math.max(0, Math.min(1, n)); } catch { /* senza memoria vale il solito */ }
export const trafficVol = () => tfVol;
export function setTrafficVol(n: number) { tfVol = Math.max(0, Math.min(1, n)); try { localStorage.setItem(TF_KEY, String(tfVol)); } catch { /* vale finché la pagina è aperta */ } if (tfBus && ctx) tfBus.gain.setTargetAtTime(tfVol, ctx.currentTime, 0.03); }
export function trafficBusOrNull() { const s = sfxBusOrNull(); if (!s || !tfVol) return null; if (!tfBus || tfBus.context !== s.c) (tfBus = s.c.createGain()), (tfBus.gain.value = tfVol), tfBus.connect(s.bus); return { c: s.c, bus: tfBus as AudioNode, t: s.t }; }
/** La Sala ha un volume suo: il fruscio, la telescrivente, le puntine. */
const LS_KEY = "aether.sala.vol"; let lsVol = 0.8, lsBus: GainNode | null = null; try { const n = Number(localStorage.getItem(LS_KEY) ?? 0.8); if (Number.isFinite(n)) lsVol = Math.max(0, Math.min(1, n)); } catch { /* senza memoria vale il solito */ }
export const salaVol = () => lsVol;
export function setSalaVol(n: number) { lsVol = Math.max(0, Math.min(1, n)); try { localStorage.setItem(LS_KEY, String(lsVol)); } catch { /* vale finché la pagina è aperta */ } if (lsBus && ctx) lsBus.gain.setTargetAtTime(lsVol, ctx.currentTime, 0.03); }
export function salaBusOrNull() { const s = sfxBusOrNull(); if (!s || !lsVol) return null; if (!lsBus || lsBus.context !== s.c) (lsBus = s.c.createGain()), (lsBus.gain.value = lsVol), lsBus.connect(s.bus); return { c: s.c, bus: lsBus as AudioNode, t: s.t }; }

/** Compatibilità: il vecchio bip. */
export function blip(freq = 660, dur = 0.05, type: OscillatorType = "square", vol = 0.04) {
  const s = sfxBusOrNull();
  if (s) tone(s.bus, freq, s.t, dur, vol * 4, { type });
}

let lastKey = 0;

export const sfx = {
  /** Un tasto del telefono: la coppia di frequenze DTMF vera. */
  dtmf: (lo: number, hi: number, dur = 0.16) => {
    const s = sfxBusOrNull();
    if (!s) return;
    tone(s.bus, lo, s.t, dur, 0.09, { type: "sine" });
    tone(s.bus, hi, s.t, dur, 0.09, { type: "sine" });
  },
  /** Il gettone che cade: due rimbalzi di metallo, poi il cabinato che si sveglia. */
  coin: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    for (const [i, f] of [2100, 2650, 2380].entries()) fm(s.bus, f, s.t + i * 0.06, 0.09, 0.07, { ratio: 3.4, index: 1.6, decay: 0.07, sustain: 0.1, release: 0.05 });
    for (const [i, f] of [392, 523, 659, 784].entries()) tone(s.bus, f, s.t + 0.26 + i * 0.07, 0.07, 0.035, { type: "square" });
  },
  /** I suoni dei cabinati: un chip a tre voci, con un timbro diverso per ogni gioco. ev: quello che è successo in questo passo. */
  cab: (id: CabId, ev: number, score: number) => {
    const s = sfxBusOrNull();
    if (!s) return;
    const w: OscillatorType = id === "coax" || id === "ringroad" ? "square" : id === "nightline" || id === "swarm" ? "sawtooth" : "triangle";
    const n = (f: number, at: number, d: number, v: number, to?: number, type: OscillatorType = w) => tone(s.bus, f, s.t + at, d, type === "sawtooth" ? v * 0.7 : v, { type, ...(to ? { slideTo: to } : {}) });
    const run = (l: number[], step: number, v: number, type: OscillatorType = "square") => l.forEach((f, i) => n(f, i * step, step * 1.1, v, undefined, type));
    if (ev & EV.die) noise(s.bus, s.t, 0.4, 0.09, { type: "lowpass", freq: 1800, sweepTo: 160 }), n(420, 0, 0.5, 0.05, 60);
    else if (ev & EV.level) run([523, 659, 784, 1047, 1319], 0.075, 0.04);
    else if (ev & EV.perfect) run([784 + (score % 5) * 40, 1175 + (score % 5) * 40, 1568 + (score % 5) * 40], 0.05, 0.045, "triangle");
    else if (ev & EV.gold) run([988, 1319, 1760], 0.05, 0.04);
    else if (ev & EV.boom) noise(s.bus, s.t, 0.22, 0.07, { type: "lowpass", freq: 2600, sweepTo: 240 }), n(200, 0, 0.2, 0.05, 50, "triangle");
    else if (ev & EV.eat) n(id === "firewall" ? 520 + (score % 7) * 60 : 660, 0, 0.07, 0.05, id === "firewall" ? undefined : 1180);
    else if (ev & EV.shot) n(id === "nightline" ? 160 : 1250, 0, id === "nightline" ? 0.5 : 0.09, 0.035, id === "nightline" ? 700 : 240);
    else if (ev & EV.drop) id === "antenna" ? (n(150, 0, 0.12, 0.09, 70, "triangle"), noise(s.bus, s.t, 0.07, 0.04, { type: "lowpass", freq: 900 })) : n(980, 0, 0.32, 0.022, 220);
    else if (ev & EV.hit) n(300, 0, 0.05, 0.05, 220);
    else if (ev & EV.bip) n(id === "ringroad" ? 440 : id === "nightline" ? 240 : 210, 0, 0.04, 0.03, id === "ringroad" ? 640 : undefined);
  },
  /** Quello che esce dalla cuffia: fruscio, e sotto il segnale, che cambia voce secondo il modo di trasmettere. k: quanto è centrato, 0-1. */
  radio: (mode: "am" | "fm" | "impulsi" | "dati", k: number, seed: number) => {
    const s = sfxBusOrNull();
    if (!s) return;
    noise(s.bus, s.t, 0.5, 0.03 * (1.15 - k), { type: "bandpass", freq: 1500 + (seed % 700) });
    if (k < 0.12) return;
    const r = (i: number) => ((seed * (i + 3) * 7919) % 997) / 997;
    if (mode === "am") for (let i = 0; i < 4; i += 1) fm(s.bus, 150 + r(i) * 130, s.t + i * 0.12, 0.13, 0.05 * k, { ratio: 1.5, index: 2 + r(i + 5) * 3, decay: 0.09, sustain: 0.4, release: 0.04 });
    if (mode === "fm") for (let i = 0; i < 4; i += 1) tone(s.bus, [262, 330, 392, 494, 587][Math.floor(r(i) * 5)]!, s.t + i * 0.12, 0.14, 0.04 * k, { type: "triangle" });
    if (mode === "impulsi") for (let i = 0; i < 7; i += 1) r(i) < 0.62 && tone(s.bus, 880, s.t + i * 0.068, 0.045, 0.045 * k, { type: "square" });
    if (mode === "dati") for (let i = 0; i < 12; i += 1) tone(s.bus, r(i) < 0.5 ? 1200 : 2200, s.t + i * 0.04, 0.036, 0.026 * k, { type: "square" });
  },
  /** I canali del salto di frequenza: otto note, una per colore. */
  hop: (i: number, dur = 0.2) => {
    const s = sfxBusOrNull();
    if (s) tone(s.bus, [262, 311, 349, 392, 466, 523, 622, 698][i % 8]!, s.t, dur, 0.09, { type: "triangle" });
  },
  /** Dentro una sede: tutto piano, perché chi gioca sta trattenendo il fiato. */
  site: (what: "passo" | "corsa" | "porta" | "tasto" | "sospetto" | "visto" | "camera" | "sirena" | "moneta" | "tempo" | "sera") => {
    const s = sfxBusOrNull();
    if (!s) return;
    const r = Math.random();
    if (what === "passo") noise(s.bus, s.t, 0.035, 0.028, { type: "lowpass", freq: 420 + r * 160 });
    if (what === "corsa") noise(s.bus, s.t, 0.05, 0.06, { type: "lowpass", freq: 640 + r * 200 }), noise(s.bus, s.t + 0.06, 0.05, 0.05, { type: "lowpass", freq: 560 });
    if (what === "porta") noise(s.bus, s.t, 0.05, 0.05, { type: "bandpass", freq: 900 }), tone(s.bus, 170, s.t + 0.03, 0.16, 0.03, { type: "sawtooth", slideTo: 240, filter: 700 }), noise(s.bus, s.t + 0.2, 0.04, 0.05, { type: "lowpass", freq: 500 });
    if (what === "tasto") tone(s.bus, 1240, s.t, 0.05, 0.05, { type: "square", filter: 2400 });
    if (what === "sospetto") tone(s.bus, 392, s.t, 0.09, 0.07, { type: "triangle" }), tone(s.bus, 554, s.t + 0.1, 0.14, 0.07, { type: "triangle" });
    if (what === "visto") for (const [i, f] of [880, 932, 880, 932].entries()) tone(s.bus, f, s.t + i * 0.055, 0.05, 0.075, { type: "square", filter: 3200 });
    if (what === "camera") tone(s.bus, 1480, s.t, 0.05, 0.05, { type: "sine" }), tone(s.bus, 1480, s.t + 0.09, 0.05, 0.05, { type: "sine" });
    if (what === "sirena") tone(s.bus, 620, s.t, 0.3, 0.06, { type: "sawtooth", slideTo: 940, filter: 1800 }), tone(s.bus, 940, s.t + 0.3, 0.3, 0.06, { type: "sawtooth", slideTo: 620, filter: 1800 });
    if (what === "moneta") for (let i = 0; i < 4; i += 1) fm(s.bus, 2300 + (i % 2) * 340, s.t + i * (0.11 - i * 0.018), 0.05, 0.05, { ratio: 3.4, index: 1.4, decay: 0.05, sustain: 0.1, release: 0.04 });
    if (what === "tempo") tone(s.bus, 660, s.t, 0.02, 0.025, { type: "square", filter: 1600 });
    if (what === "sera") for (const [i, f] of [196, 233, 294, 349].entries()) tone(s.bus, f, s.t + i * 0.13, 0.4, 0.045, { type: "triangle" });
  },
  /** La macchina fotografica: le tendine, la leva che riavvolge; e i rumori piccoli di Davanzale. */
  photo: (what: "scatto" | "leva" | "cuore" | "lente" | "trovato" | "arriva") => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "scatto") noise(s.bus, s.t, 0.018, 0.16, { type: "highpass", freq: 2200 }), noise(s.bus, s.t + 0.05, 0.03, 0.12, { type: "bandpass", freq: 1500 }), tone(s.bus, 140, s.t, 0.05, 0.08, { type: "square", slideTo: 70, filter: 900 });
    if (what === "leva") for (let i = 0; i < 6; i += 1) noise(s.bus, s.t + i * 0.032, 0.014, 0.05, { type: "bandpass", freq: 1900 + i * 160 });
    if (what === "cuore") tone(s.bus, 784, s.t, 0.07, 0.06, { type: "triangle" }), tone(s.bus, 1175, s.t + 0.07, 0.12, 0.06, { type: "triangle" });
    if (what === "lente") tone(s.bus, 1480, s.t, 0.05, 0.035, { type: "sine", slideTo: 1760 });
    if (what === "trovato") for (const [i, f] of [523, 659, 784, 1047].entries()) tone(s.bus, f, s.t + i * 0.06, 0.14, 0.055, { type: "triangle" });
    if (what === "arriva") fm(s.bus, 1047, s.t, 0.14, 0.07, { ratio: 2, index: 1.1, decay: 0.1, sustain: 0.1, release: 0.08 }), fm(s.bus, 1319, s.t + 0.1, 0.18, 0.07, { ratio: 2, index: 1.1, decay: 0.12, sustain: 0.1, release: 0.1 });
  },
  /** Il banco: le viti, i puntali, lo stagno che frigge, l'apparecchio che si sveglia (o no). */
  bench: (what: "vite" | "lente" | "punta" | "pezzo" | "stagno" | "perfetta" | "bruciata" | "acceso" | "storto" | "corto" | "scossa" | "scarica" | "chiuso" | "trovato") => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "vite") for (let i = 0; i < 5; i += 1) noise(s.bus, s.t + i * 0.045, 0.02, 0.035, { type: "bandpass", freq: 2600 - i * 180 });
    if (what === "lente") tone(s.bus, 1320, s.t, 0.05, 0.03, { type: "sine", slideTo: 1580 });
    if (what === "punta") noise(s.bus, s.t, 0.012, 0.08, { type: "highpass", freq: 3600 }), tone(s.bus, 1960, s.t + 0.05, 0.08, 0.035, { type: "sine" });
    if (what === "pezzo") noise(s.bus, s.t, 0.03, 0.09, { type: "bandpass", freq: 1100 }), noise(s.bus, s.t + 0.13, 0.025, 0.11, { type: "bandpass", freq: 1700 }), tone(s.bus, 240, s.t + 0.13, 0.05, 0.05, { type: "triangle" });
    if (what === "stagno") noise(s.bus, s.t, 0.5, 0.035, { type: "highpass", freq: 3200, sweepTo: 5200, attack: 0.02, decay: 0.4, sustain: 0.2 });
    if (what === "perfetta") for (const [i, n] of [88, 92, 95].entries()) fm(s.bus, midi(n), s.t + i * 0.05, 0.12, 0.06, { ratio: 3, index: 0.8, decay: 0.1, sustain: 0.15 });
    if (what === "bruciata") noise(s.bus, s.t, 0.45, 0.09, { type: "bandpass", freq: 3400, sweepTo: 700 }), tone(s.bus, 160, s.t + 0.1, 0.25, 0.06, { type: "sawtooth", filter: 700 });
    if (what === "acceso") noise(s.bus, s.t, 0.02, 0.09, { type: "bandpass", freq: 1200 }), tone(s.bus, 100, s.t + 0.02, 0.5, 0.03, { type: "sawtooth", filter: 420 }), [64, 71, 76, 83].forEach((n, i) => tone(s.bus, midi(n), s.t + 0.12 + i * 0.07, 0.16, 0.045, { type: "triangle" }));
    if (what === "storto") noise(s.bus, s.t, 0.02, 0.09, { type: "bandpass", freq: 1200 }), tone(s.bus, 100, s.t + 0.02, 0.42, 0.04, { type: "sawtooth", filter: 380, slideTo: 68 });
    if (what === "corto") noise(s.bus, s.t, 0.09, 0.16, { type: "highpass", freq: 1800 }), tone(s.bus, 90, s.t, 0.2, 0.09, { type: "square", filter: 600, slideTo: 40 });
    if (what === "scossa") for (let i = 0; i < 6; i += 1) noise(s.bus, s.t + i * 0.03, 0.018, 0.16, { type: "highpass", freq: 2400 + (i % 2) * 1600 }), tone(s.bus, 60 + (i % 2) * 30, s.t + i * 0.03, 0.025, 0.1, { type: "square" });
    if (what === "scarica") tone(s.bus, 1400, s.t, 0.35, 0.04, { type: "sine", slideTo: 90 });
    if (what === "chiuso") for (let i = 0; i < 4; i += 1) noise(s.bus, s.t + i * 0.11, 0.05, 0.04, { type: "bandpass", freq: 1900 + (i % 2) * 260 }), i === 3 && tone(s.bus, 180, s.t + 0.46, 0.07, 0.08, { type: "triangle" });
    if (what === "trovato") for (const [i, n] of [76, 81, 85, 88].entries()) fm(s.bus, midi(n), s.t + i * 0.07, 0.2, 0.06, { ratio: 2, index: 1, decay: 0.14, sustain: 0.1 });
  },
  /** L'agenzia: passi sul marciapiede, chi si volta, l'otturatore, il filo che si tende, il timbro sul rapporto. */
  /** Il tribunale: carte, martelletto, il brusio dell'aula, la giuria che rientra. */
  court: (what: "carta" | "martello" | "brusio" | "colpo" | "sbaglio" | "voce" | "passi" | "timbro" | "porta" | "vinta" | "persa" | "firma" | "tasto") => {
    const s = sfxBusOrNull();
    if (!s) return;
    const knock = (t: number, k = 1) => (noise(s.bus, t, 0.03, 0.26 * k, { type: "bandpass", freq: 900 }), tone(s.bus, 210, t, 0.12, 0.2 * k, { type: "triangle", slideTo: 120 }), tone(s.bus, 520, t, 0.05, 0.07 * k, { type: "sine", slideTo: 380 }));
    const hum = (t: number, d: number, k: number) => { for (let i = 0; i < 9; i += 1) noise(s.bus, t + (i * d) / 9, d / 5, 0.03 * k, { type: "bandpass", freq: 320 + ((i * 137) % 5) * 90, sweepTo: 260 + ((i * 71) % 4) * 110 }); };
    if (what === "tasto") noise(s.bus, s.t, 0.014, 0.08, { type: "bandpass", freq: 1700 });
    if (what === "carta") noise(s.bus, s.t, 0.09, 0.07, { type: "highpass", freq: 2600, sweepTo: 5200 }), noise(s.bus, s.t + 0.08, 0.05, 0.05, { type: "bandpass", freq: 3400 });
    if (what === "martello") knock(s.t);
    if (what === "sbaglio") for (const i of [0, 0.36, 0.72]) knock(s.t + i, 0.8);
    if (what === "brusio") hum(s.t, 1.1, 1);
    if (what === "colpo") noise(s.bus, s.t, 0.05, 0.16, { type: "highpass", freq: 2400 }), tone(s.bus, 330, s.t, 0.4, 0.09, { type: "sawtooth", filter: 1400 }), tone(s.bus, 392, s.t + 0.02, 0.4, 0.08, { type: "sawtooth", filter: 1400 }), tone(s.bus, 494, s.t + 0.04, 0.5, 0.08, { type: "sawtooth", filter: 1700 }), hum(s.t + 0.3, 1.4, 1.7);
    if (what === "voce") for (let i = 0; i < 7; i += 1) tone(s.bus, 170 + ((i * 53) % 4) * 22, s.t + i * 0.085, 0.07, 0.05, { type: "sawtooth", filter: 760 });
    if (what === "passi") for (const i of [0, 1, 2, 3]) noise(s.bus, s.t + i * 0.24, 0.03, 0.08, { type: "bandpass", freq: 520 + (i % 2) * 120 });
    if (what === "timbro") noise(s.bus, s.t, 0.05, 0.2, { type: "lowpass", freq: 700 }), tone(s.bus, 110, s.t, 0.1, 0.14, { type: "square", filter: 420 });
    if (what === "porta") noise(s.bus, s.t, 0.34, 0.07, { type: "bandpass", freq: 420, sweepTo: 240 }), noise(s.bus, s.t + 0.4, 0.07, 0.2, { type: "lowpass", freq: 500 });
    if (what === "firma") for (let i = 0; i < 6; i += 1) noise(s.bus, s.t + i * 0.055, 0.04, 0.05, { type: "bandpass", freq: 2900 + (i % 3) * 500 });
    if (what === "vinta") { knock(s.t); for (const [i, n] of [60, 64, 67, 72, 76].entries()) fm(s.bus, midi(n), s.t + 0.3 + i * 0.09, 0.5, 0.075, { ratio: 2, index: 1.1, decay: 0.3, sustain: 0.2 }); hum(s.t + 0.5, 1.6, 1.6); }
    if (what === "persa") { knock(s.t), knock(s.t + 0.4, 0.8); for (const [i, n] of [55, 51, 48].entries()) tone(s.bus, midi(n), s.t + 0.6 + i * 0.26, 0.5, 0.075, { type: "triangle" }); }
  },
  /** Le identità: stoffa, ante, carta, un cucchiaino, chi ti riconosce, un nome che brucia. */
  alias: (what: "tasto" | "carta" | "stoffa" | "anta" | "timbro" | "rito" | "porta" | "voce" | "bene" | "male" | "riconosce" | "festa" | "brucia") => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "tasto") noise(s.bus, s.t, 0.014, 0.08, { type: "bandpass", freq: 2100 });
    if (what === "carta") noise(s.bus, s.t, 0.1, 0.06, { type: "highpass", freq: 3000, sweepTo: 5600 });
    if (what === "stoffa") for (const i of [0, 1, 2]) noise(s.bus, s.t + i * 0.07, 0.09, 0.06, { type: "bandpass", freq: 1200 + i * 420, sweepTo: 800 });
    if (what === "anta") noise(s.bus, s.t, 0.3, 0.05, { type: "bandpass", freq: 620, sweepTo: 980 }), noise(s.bus, s.t + 0.32, 0.04, 0.14, { type: "lowpass", freq: 600 });
    if (what === "timbro") noise(s.bus, s.t, 0.05, 0.2, { type: "lowpass", freq: 760 }), tone(s.bus, 120, s.t, 0.1, 0.13, { type: "square", filter: 440 }), noise(s.bus, s.t + 0.2, 0.08, 0.05, { type: "highpass", freq: 3000 });
    if (what === "rito") for (const [i, f] of [2300, 2650, 2300, 3000].entries()) tone(s.bus, f, s.t + i * 0.13, 0.12, 0.03, { type: "sine" });
    if (what === "porta") noise(s.bus, s.t, 0.26, 0.06, { type: "bandpass", freq: 380, sweepTo: 240 }), noise(s.bus, s.t + 0.3, 0.06, 0.18, { type: "lowpass", freq: 520 }), tone(s.bus, 1480, s.t + 0.42, 0.3, 0.03, { type: "sine" });
    if (what === "voce") for (let i = 0; i < 6; i += 1) tone(s.bus, 190 + ((i * 47) % 5) * 20, s.t + i * 0.08, 0.06, 0.045, { type: "sawtooth", filter: 820 });
    if (what === "bene") for (const [i, n] of [67, 71, 74].entries()) fm(s.bus, midi(n), s.t + i * 0.07, 0.3, 0.06, { ratio: 2, index: 0.9, decay: 0.2, sustain: 0.1 });
    if (what === "male") for (const [i, n] of [58, 57].entries()) tone(s.bus, midi(n), s.t + i * 0.16, 0.24, 0.07, { type: "triangle" });
    if (what === "riconosce") tone(s.bus, 392, s.t, 0.5, 0.06, { type: "sawtooth", filter: 1300 }), tone(s.bus, 415, s.t, 0.5, 0.055, { type: "sawtooth", filter: 1300 }), noise(s.bus, s.t, 0.05, 0.1, { type: "highpass", freq: 2600 });
    if (what === "festa") for (const [i, n] of [60, 64, 67, 71, 74, 79].entries()) fm(s.bus, midi(n), s.t + i * 0.075, 0.5, 0.06, { ratio: 2, index: 1.1, decay: 0.3, sustain: 0.2 });
    if (what === "brucia") { for (let i = 0; i < 9; i += 1) noise(s.bus, s.t + i * 0.09 + (i % 3) * 0.02, 0.03, 0.1, { type: "highpass", freq: 1800 + (i % 4) * 700 }); for (const [i, n] of [55, 54, 50].entries()) tone(s.bus, midi(n), s.t + 0.1 + i * 0.24, 0.5, 0.065, { type: "triangle" }); }
  },
  /** Il meteo: vento, tuoni, grandine sulla lamiera, il gas che riempie un pallone, l'otturatore. */
  sky: (what: "tasto" | "vite" | "bene" | "male" | "scoperta" | "vento" | "lancio" | "tuono" | "grandine" | "motore" | "scatto" | "sonda") => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "tasto") noise(s.bus, s.t, 0.014, 0.07, { type: "bandpass", freq: 1900 });
    if (what === "vite") for (const i of [0, 1, 2]) noise(s.bus, s.t + i * 0.1, 0.05, 0.08, { type: "bandpass", freq: 1300 + i * 300 });
    if (what === "bene") for (const [i, n] of [67, 72, 76].entries()) fm(s.bus, midi(n), s.t + i * 0.09, 0.45, 0.055, { ratio: 2, index: 0.8, decay: 0.3, sustain: 0.1 });
    if (what === "male") for (const [i, n] of [56, 53].entries()) tone(s.bus, midi(n), s.t + i * 0.18, 0.26, 0.065, { type: "triangle" });
    if (what === "scoperta") for (const [i, n] of [64, 71, 76, 80, 83].entries()) fm(s.bus, midi(n), s.t + i * 0.1, 0.8, 0.05, { ratio: 3, index: 1.2, decay: 0.5, sustain: 0.2 });
    if (what === "vento") noise(s.bus, s.t, 1.1, 0.06, { type: "bandpass", freq: 300, sweepTo: 900 });
    if (what === "lancio") noise(s.bus, s.t, 0.7, 0.07, { type: "highpass", freq: 2400 }), tone(s.bus, 330, s.t + 0.6, 0.5, 0.04, { type: "sine" }), tone(s.bus, 495, s.t + 0.8, 0.6, 0.04, { type: "sine" });
    if (what === "tuono") noise(s.bus, s.t, 1.3, 0.13, { type: "lowpass", freq: 260, sweepTo: 70 }), noise(s.bus, s.t + 0.22, 0.9, 0.08, { type: "lowpass", freq: 160 });
    if (what === "grandine") for (let i = 0; i < 18; i += 1) noise(s.bus, s.t + i * 0.035 + (i % 3) * 0.012, 0.014, 0.05 + (i % 4) * 0.018, { type: "bandpass", freq: 2100 + (i % 5) * 480 });
    if (what === "motore") tone(s.bus, 62, s.t, 0.5, 0.09, { type: "sawtooth", filter: 260 }), tone(s.bus, 78, s.t + 0.14, 0.44, 0.07, { type: "sawtooth", filter: 320 });
    if (what === "scatto") noise(s.bus, s.t, 0.018, 0.13, { type: "highpass", freq: 2600 }), noise(s.bus, s.t + 0.07, 0.024, 0.1, { type: "bandpass", freq: 1500 });
    if (what === "sonda") noise(s.bus, s.t, 0.06, 0.12, { type: "lowpass", freq: 420 }), tone(s.bus, 1180, s.t + 0.16, 0.07, 0.04, { type: "sine" }), tone(s.bus, 1180, s.t + 0.32, 0.07, 0.04, { type: "sine" });
  },
  /** Le stazioni di numeri: manopola, matita, nastro, timbro, fruscio. Le voci sono in numbers-voice.ts. */
  numbers: (what: "tasto" | "manopola" | "matita" | "timbro" | "nastro" | "bene" | "male" | "spillo" | "foglio" | "fruscio" | "trovato" | "chiave", n = 0) => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "tasto") noise(s.bus, s.t, 0.014, 0.08, { type: "bandpass", freq: 1700 });
    if (what === "manopola") tone(s.bus, 500 + n * 1400, s.t, 0.07, 0.022, { type: "sine", slideTo: 420 + n * 1400 }), noise(s.bus, s.t, 0.06, 0.03, { type: "bandpass", freq: 900 + n * 1600 });
    if (what === "matita") for (let i = 0; i < 3; i += 1) noise(s.bus, s.t + i * 0.05, 0.035, 0.05, { type: "bandpass", freq: 3000 + (i % 2) * 700 });
    if (what === "timbro") noise(s.bus, s.t, 0.05, 0.2, { type: "lowpass", freq: 520 }), noise(s.bus, s.t + 0.12, 0.03, 0.05, { type: "bandpass", freq: 1500 });
    if (what === "nastro") noise(s.bus, s.t, 0.45, 0.06, { type: "bandpass", freq: 500, sweepTo: 3200 }), noise(s.bus, s.t + 0.46, 0.03, 0.14, { type: "bandpass", freq: 1100 });
    if (what === "bene") for (const [i, m] of [62, 69, 74].entries()) fm(s.bus, midi(m), s.t + i * 0.11, 0.6, 0.05, { ratio: 2, index: 0.8, decay: 0.4, sustain: 0.15 });
    if (what === "male") for (const [i, m] of [57, 51].entries()) tone(s.bus, midi(m), s.t + i * 0.2, 0.3, 0.055, { type: "triangle" });
    if (what === "spillo") fm(s.bus, 1900, s.t, 0.12, 0.05, { ratio: 2.4, index: 1, decay: 0.08, sustain: 0 }), noise(s.bus, s.t, 0.03, 0.1, { type: "lowpass", freq: 900 });
    if (what === "foglio") noise(s.bus, s.t, 0.16, 0.05, { type: "highpass", freq: 2400, sweepTo: 5200 });
    if (what === "fruscio") noise(s.bus, s.t, 0.2 + n * 0.3, 0.03 + n * 0.06, { type: "bandpass", freq: 1500 });
    if (what === "trovato") for (const [i, m] of [50, 57, 62, 65, 69, 74].entries()) fm(s.bus, midi(m), s.t + i * 0.13, 1.3, 0.045, { ratio: 1, index: 1.1, decay: 0.9, sustain: 0.2 });
    if (what === "chiave") for (const [i, m] of [69, 68, 69, 76, 74, 81].entries()) fm(s.bus, midi(m), s.t + i * 0.16, 0.9, 0.045, { ratio: 3.5, index: 0.7, decay: 0.6, sustain: 0.1 });
  },
  /** Il traffico: i messaggi che ticchettano, l'antenna, la matita, l'otturatore, il timbro. Il rombo di chi passa è in traffic-sound.ts. */
  traffic: (what: "tasto" | "scala" | "eco" | "messaggio" | "preso" | "perso" | "foglio" | "spillo" | "scatto" | "fuoco" | "bene" | "male" | "timbro" | "serie" | "busta" | "gesso" | "aiuto" | "guardia" | "raro", n = 0) => {
    const s = trafficBusOrNull();
    if (!s) return;
    if (what === "tasto") noise(s.bus, s.t, 0.012, 0.09, { type: "bandpass", freq: 1700 });
    if (what === "scala") noise(s.bus, s.t, 0.02, 0.1, { type: "bandpass", freq: 900 + n * 300 }), tone(s.bus, 260 + n * 90, s.t, 0.07, 0.03, { type: "triangle" });
    if (what === "eco") fm(s.bus, 740, s.t, 0.7, 0.045, { ratio: 1.41, index: 0.5, decay: 0.5, sustain: 0.05 });
    if (what === "messaggio") for (let i = 0; i < 5; i += 1) if ((n >> i) & 1 || i % 2 === 0) noise(s.bus, s.t + i * 0.016, 0.007, 0.055, { type: "bandpass", freq: 2100 + (n % 5) * 420 });
    if (what === "preso") tone(s.bus, midi(72 + [0, 2, 4, 7, 9][n % 5]!), s.t, 0.12, 0.05, { type: "triangle" }), noise(s.bus, s.t, 0.014, 0.08, { type: "highpass", freq: 3000 });
    if (what === "perso") noise(s.bus, s.t, 0.08, 0.05, { type: "lowpass", freq: 700 });
    if (what === "foglio") noise(s.bus, s.t, 0.15, 0.05, { type: "highpass", freq: 2000, sweepTo: 4600 });
    if (what === "spillo") noise(s.bus, s.t, 0.018, 0.14, { type: "lowpass", freq: 1000 }), tone(s.bus, 1900, s.t, 0.04, 0.02, { type: "sine" });
    if (what === "scatto") noise(s.bus, s.t, 0.02, 0.18, { type: "bandpass", freq: 1500 }), noise(s.bus, s.t + 0.07, 0.03, 0.13, { type: "bandpass", freq: 900 }), tone(s.bus, 220, s.t + 0.12, 0.22, 0.018, { type: "sawtooth", slideTo: 320 });
    if (what === "fuoco") tone(s.bus, 1200 + n * 500, s.t, 0.03, 0.02, { type: "sine" });
    if (what === "bene") for (const [i, m] of [67, 72, 76].entries()) fm(s.bus, midi(m), s.t + i * 0.09, 0.6, 0.05, { ratio: 2, index: 0.6, decay: 0.4, sustain: 0.15 });
    if (what === "male") for (const [i, m] of [57, 50].entries()) tone(s.bus, midi(m), s.t + i * 0.18, 0.28, 0.05, { type: "triangle" });
    if (what === "timbro") noise(s.bus, s.t, 0.05, 0.2, { type: "lowpass", freq: 420 }), noise(s.bus, s.t + 0.02, 0.03, 0.08, { type: "bandpass", freq: 1600 });
    if (what === "serie") for (const [i, m] of [60, 64, 67, 72, 74, 79, 84].entries()) fm(s.bus, midi(m), s.t + i * 0.1, 1.1, 0.045, { ratio: 2, index: 0.9, decay: 0.8, sustain: 0.2 });
    if (what === "busta") noise(s.bus, s.t, 0.2, 0.07, { type: "bandpass", freq: 1400, sweepTo: 2600 });
    if (what === "gesso") for (let i = 0; i < 3; i += 1) noise(s.bus, s.t + i * 0.08, 0.05, 0.05, { type: "bandpass", freq: 3200 + i * 300 });
    if (what === "aiuto") for (const [i, m] of [76, 71, 76, 71].entries()) tone(s.bus, midi(m), s.t + i * 0.16, 0.13, 0.05, { type: "square", filter: 1800 });
    if (what === "guardia") for (let i = 0; i < 12; i += 1) noise(s.bus, s.t + i * 0.085, 0.05, 0.11, { type: "lowpass", freq: 260 + (i % 2) * 60 });
    if (what === "raro") for (const [i, m] of [69, 73, 76, 81, 85].entries()) fm(s.bus, midi(m), s.t + i * 0.12, 1.2, 0.042, { ratio: 3, index: 0.5, decay: 0.9, sustain: 0.2 });
  },
  /** La Sala d'ascolto: la busta, il rotolo che gira, gli spilli, il tasto, lo spago, il disco che scatta, la macchina da scrivere, il gatto. */
  sala: (what: "tasto" | "busta" | "rotolo" | "spillo" | "togli" | "mano" | "spago" | "ago" | "scatto" | "aperto" | "pezzo" | "voce" | "esca" | "scrivi" | "bene" | "male" | "esito" | "serie" | "caffe" | "gatto" | "bianco", n = 0) => {
    const s = salaBusOrNull();
    if (!s) return;
    if (what === "tasto") noise(s.bus, s.t, 0.012, 0.09, { type: "bandpass", freq: 1400 });
    if (what === "busta") noise(s.bus, s.t, 0.22, 0.07, { type: "bandpass", freq: 1300, sweepTo: 2900 }), noise(s.bus, s.t + 0.2, 0.03, 0.1, { type: "lowpass", freq: 700 });
    if (what === "rotolo") for (let i = 0; i < 14; i += 1) noise(s.bus, s.t + i * 0.06, 0.03, 0.05 + (i % 3) * 0.012, { type: "bandpass", freq: 900 + (i % 4) * 260 }), i % 4 === 0 && noise(s.bus, s.t + i * 0.06, 0.01, 0.08, { type: "highpass", freq: 3200 });
    if (what === "spillo") noise(s.bus, s.t, 0.018, 0.15, { type: "lowpass", freq: 1000 }), tone(s.bus, 1700 + n * 90, s.t, 0.05, 0.025, { type: "sine" });
    if (what === "togli") noise(s.bus, s.t, 0.04, 0.07, { type: "highpass", freq: 2400 });
    if (what === "mano") for (let i = 0, u = 0; i < Math.min(8, n || 6); i += 1) { const d = i % 3 === 1 ? 0.13 : 0.05; tone(s.bus, 640, s.t + u, d, 0.04, { type: "sine" }), (u += d + 0.06); }
    if (what === "spago") noise(s.bus, s.t, 0.12, 0.05, { type: "bandpass", freq: 700, sweepTo: 1700 }), tone(s.bus, 196, s.t + 0.1, 0.16, 0.03, { type: "triangle", slideTo: 247 });
    if (what === "ago") for (let i = 0; i < 9; i += 1) tone(s.bus, 420 + Math.abs(4 - i) * -40, s.t + i * 0.05, 0.05, 0.012 + (4 - Math.abs(4 - i)) * 0.009, { type: "triangle" });
    if (what === "scatto") noise(s.bus, s.t, 0.01, 0.13, { type: "bandpass", freq: 2300 }), tone(s.bus, 300 + n * 24, s.t, 0.03, 0.03, { type: "square", filter: 1200 });
    if (what === "aperto") for (const [i, m] of [55, 62, 67, 71, 74].entries()) fm(s.bus, midi(m), s.t + i * 0.07, 0.8, 0.045, { ratio: 2, index: 0.7, decay: 0.5, sustain: 0.15 });
    if (what === "pezzo") noise(s.bus, s.t, 0.03, 0.16, { type: "lowpass", freq: 600 }), noise(s.bus, s.t + 0.09, 0.02, 0.13, { type: "bandpass", freq: 1800 }), tone(s.bus, 110, s.t + 0.1, 0.4, 0.02, { type: "sawtooth", filter: 500 });
    if (what === "voce") for (let i = 0; i < 4; i += 1) fm(s.bus, 150 + ((n * 7 + i * 5) % 9) * 11, s.t + i * 0.09, 0.09, 0.045, { ratio: 1, index: 2, decay: 0.07, sustain: 0.1 });
    if (what === "esca") tone(s.bus, 880, s.t, 0.09, 0.03, { type: "sine" }), tone(s.bus, 660, s.t + 0.14, 0.09, 0.022, { type: "sine" }), tone(s.bus, 660, s.t + 0.42, 0.09, 0.01, { type: "sine" });
    if (what === "scrivi") { for (let i = 0; i < 9; i += 1) noise(s.bus, s.t + i * 0.055, 0.014, 0.1, { type: "bandpass", freq: 1500 + (i % 3) * 400 }); fm(s.bus, 2100, s.t + 0.54, 0.6, 0.03, { ratio: 1.5, index: 0.4, decay: 0.4, sustain: 0.05 }); }
    if (what === "bene") for (const [i, m] of [64, 69, 73].entries()) fm(s.bus, midi(m), s.t + i * 0.09, 0.6, 0.05, { ratio: 2, index: 0.6, decay: 0.4, sustain: 0.15 });
    if (what === "male") for (const [i, m] of [55, 49].entries()) tone(s.bus, midi(m), s.t + i * 0.18, 0.28, 0.05, { type: "triangle" });
    if (what === "esito") for (let i = 0; i <= Math.max(1, n); i += 1) fm(s.bus, midi([57, 61, 64, 69, 73, 76][i % 6]!), s.t + i * 0.13, 0.9, 0.045, { ratio: 2, index: 0.8, decay: 0.6, sustain: 0.2 });
    if (what === "serie") for (const [i, m] of [57, 61, 64, 69, 73, 76, 81].entries()) fm(s.bus, midi(m), s.t + i * 0.1, 1.1, 0.045, { ratio: 2, index: 0.9, decay: 0.8, sustain: 0.2 });
    if (what === "caffe") for (let i = 0; i < 16; i += 1) noise(s.bus, s.t + i * 0.07 + (i % 3) * 0.02, 0.05, 0.025 + i * 0.003, { type: "bandpass", freq: 420 + ((i * 7) % 5) * 90 });
    if (what === "gatto") tone(s.bus, 520, s.t, 0.16, 0.035, { type: "triangle", slideTo: 760 }), tone(s.bus, 760, s.t + 0.16, 0.24, 0.03, { type: "triangle", slideTo: 460 });
    if (what === "bianco") noise(s.bus, s.t, 1.6, 0.02, { type: "lowpass", freq: 260 });
  },
  /** Le immagini a scansione lenta: manopola, tavolo di luce, puntine, forbici, la telecamera che si accende. Il canto delle righe è in slow-sound.ts. */
  slow: (what: "tasto" | "manopola" | "luce" | "foglio" | "puntina" | "filtro" | "camera" | "onda" | "bene" | "male" | "dritta" | "serie" | "busta" | "timbro", n = 0) => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "tasto") noise(s.bus, s.t, 0.012, 0.08, { type: "bandpass", freq: 2100 });
    if (what === "manopola") tone(s.bus, 620 + n * 900, s.t, 0.06, 0.02, { type: "sine", slideTo: 560 + n * 900 }), noise(s.bus, s.t, 0.05, 0.025, { type: "bandpass", freq: 1200 + n * 1400 });
    if (what === "luce") tone(s.bus, 100, s.t, 0.5, 0.03, { type: "triangle" }), noise(s.bus, s.t, 0.03, 0.09, { type: "highpass", freq: 3200 }), noise(s.bus, s.t + 0.14, 0.02, 0.06, { type: "highpass", freq: 3600 });
    if (what === "foglio") noise(s.bus, s.t, 0.14, 0.05, { type: "highpass", freq: 2200, sweepTo: 4800 });
    if (what === "puntina") noise(s.bus, s.t, 0.02, 0.12, { type: "lowpass", freq: 1100 }), fm(s.bus, 2300, s.t, 0.08, 0.03, { ratio: 2.7, index: 0.8, decay: 0.05, sustain: 0 });
    if (what === "filtro") noise(s.bus, s.t, 0.18, 0.05, { type: "bandpass", freq: n ? 3000 : 800, sweepTo: n ? 800 : 3000 }), noise(s.bus, s.t, 0.014, 0.1, { type: "bandpass", freq: 1500 });
    if (what === "camera") tone(s.bus, 180, s.t, 0.6, 0.03, { type: "sawtooth", slideTo: 620 }), noise(s.bus, s.t + 0.55, 0.03, 0.12, { type: "bandpass", freq: 1900 });
    if (what === "onda") for (const [i, m] of [81, 76, 81].entries()) tone(s.bus, midi(m), s.t + i * 0.13, 0.11, 0.035, { type: "sine" });
    if (what === "bene") for (const [i, m] of [64, 71, 76].entries()) fm(s.bus, midi(m), s.t + i * 0.1, 0.6, 0.05, { ratio: 2, index: 0.7, decay: 0.4, sustain: 0.15 });
    if (what === "male") for (const [i, m] of [58, 52].entries()) tone(s.bus, midi(m), s.t + i * 0.18, 0.28, 0.05, { type: "triangle" });
    if (what === "dritta") noise(s.bus, s.t, 0.05, 0.12, { type: "lowpass", freq: 700 }), [57, 64, 69, 73, 76].forEach((m, i) => fm(s.bus, midi(m), s.t + 0.06 + i * 0.09, 1, 0.042, { ratio: 1, index: 0.9, decay: 0.7, sustain: 0.2 }));
    if (what === "serie") for (const [i, m] of [60, 64, 67, 72, 76, 79, 84].entries()) fm(s.bus, midi(m), s.t + i * 0.1, 1.1, 0.045, { ratio: 2, index: 0.9, decay: 0.8, sustain: 0.2 });
    if (what === "busta") noise(s.bus, s.t, 0.1, 0.06, { type: "bandpass", freq: 2600 }), noise(s.bus, s.t + 0.14, 0.2, 0.05, { type: "highpass", freq: 3000, sweepTo: 1600 });
    if (what === "timbro") noise(s.bus, s.t, 0.05, 0.2, { type: "lowpass", freq: 480 });
  },
  /** Il robot: passi di latta, servi, inciampi, il ring e la sua voce (una frase di bip, diversa per ogni umore). */
  robot: (what: "tasto" | "vite" | "passo" | "gira" | "muro" | "preso" | "zap" | "acqua" | "visto" | "fischio" | "leva" | "salto" | "sveglio" | "via" | "gong" | "colpo" | "vuoto" | "vinto" | "perso" | "voce" | "olio" | "ricordo", n = 0) => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "tasto") noise(s.bus, s.t, 0.016, 0.09, { type: "bandpass", freq: 1250 });
    if (what === "vite") for (const i of [0, 1, 2]) noise(s.bus, s.t + i * 0.11, 0.06, 0.09, { type: "bandpass", freq: 1000 + i * 260 });
    if (what === "passo") noise(s.bus, s.t, 0.03, 0.11, { type: "bandpass", freq: n % 2 ? 620 : 780 }), tone(s.bus, n % 2 ? 180 : 210, s.t, 0.05, 0.03, { type: "square", filter: 700 });
    if (what === "gira") tone(s.bus, 320, s.t, 0.12, 0.03, { type: "sawtooth", slideTo: 440, filter: 1200 });
    if (what === "muro") noise(s.bus, s.t, 0.1, 0.16, { type: "lowpass", freq: 700 }), fm(s.bus, 190, s.t, 0.3, 0.06, { ratio: 2.7, index: 2, decay: 0.2, sustain: 0 });
    if (what === "preso") for (const [i, m] of [72, 76, 84].entries()) fm(s.bus, midi(m), s.t + i * 0.07, 0.35, 0.06, { ratio: 3, index: 0.8, decay: 0.2, sustain: 0.1 });
    if (what === "zap") for (let i = 0; i < 6; i += 1) noise(s.bus, s.t + i * 0.03, 0.02, 0.14, { type: "highpass", freq: 2400 + (i % 3) * 900 });
    if (what === "acqua") noise(s.bus, s.t, 0.3, 0.1, { type: "lowpass", freq: 900, sweepTo: 300 });
    if (what === "visto") tone(s.bus, 660, s.t, 0.12, 0.06, { type: "square", filter: 1800 }), tone(s.bus, 880, s.t + 0.13, 0.2, 0.06, { type: "square", filter: 1800 });
    if (what === "fischio") tone(s.bus, 1200, s.t, 0.22, 0.05, { type: "sine", slideTo: 1700 }), tone(s.bus, 1700, s.t + 0.25, 0.25, 0.05, { type: "sine", slideTo: 1300 });
    if (what === "leva") noise(s.bus, s.t, 0.05, 0.14, { type: "bandpass", freq: 900 }), noise(s.bus, s.t + 0.18, 0.4, 0.1, { type: "lowpass", freq: 420 });
    if (what === "salto") tone(s.bus, 200, s.t, 0.2, 0.06, { type: "triangle", slideTo: 620 }), noise(s.bus, s.t + 0.26, 0.05, 0.13, { type: "bandpass", freq: 600 });
    if (what === "sveglio") { noise(s.bus, s.t, 0.5, 0.04, { type: "bandpass", freq: 400, sweepTo: 1800 }); for (const [i, m] of [60, 64, 67, 72, 76, 74, 79].entries()) fm(s.bus, midi(m), s.t + 0.5 + i * 0.11, 0.5, 0.055, { ratio: 2, index: 1, decay: 0.35, sustain: 0.2 }); }
    if (what === "via") for (let i = 0; i < 5; i += 1) noise(s.bus, s.t + i * 0.16, 0.03, 0.1 - i * 0.017, { type: "bandpass", freq: i % 2 ? 620 : 780 });
    if (what === "gong") fm(s.bus, 160, s.t, 1.6, 0.13, { ratio: 1.41, index: 3.4, decay: 1.2, sustain: 0 });
    if (what === "colpo") noise(s.bus, s.t, 0.12, 0.2, { type: "lowpass", freq: 1200, sweepTo: 300 }), fm(s.bus, 240 + n * 40, s.t, 0.4, 0.08, { ratio: 2.76, index: 2.6, decay: 0.3, sustain: 0 });
    if (what === "vuoto") noise(s.bus, s.t, 0.22, 0.07, { type: "bandpass", freq: 700, sweepTo: 2200 });
    if (what === "vinto") for (const [i, m] of [67, 72, 76, 79, 76, 79, 84].entries()) tone(s.bus, midi(m), s.t + i * 0.12, 0.2, 0.05, { type: "square", filter: 2200 });
    if (what === "perso") for (const [i, m] of [64, 63, 62, 57].entries()) tone(s.bus, midi(m), s.t + i * 0.22, 0.3, 0.05, { type: "triangle" });
    if (what === "olio") tone(s.bus, 900, s.t, 0.05, 0.05, { type: "sine", slideTo: 1300 }), tone(s.bus, 700, s.t + 0.14, 0.05, 0.05, { type: "sine", slideTo: 1100 });
    if (what === "ricordo") for (const [i, m] of [76, 72, 69, 74, 71, 67].entries()) fm(s.bus, midi(m), s.t + i * 0.28, 1.1, 0.04, { ratio: 4, index: 0.6, decay: 0.8, sustain: 0 });
    if (what === "voce") for (let i = 0; i < 5 + (n % 4); i += 1) { const f = 420 + ((n * 37 + i * 53) % 9) * 62; tone(s.bus, f, s.t + i * 0.085, 0.07, 0.035, { type: i % 2 ? "triangle" : "square", slideTo: f * (((n >> i) & 1) ? 1.2 : 0.86), filter: 1700 }); }
  },
  /** Le orbite: manopole, il satellite che sorge, il fruscio, e le voci che leggono numeri (ogni cifra ha la sua nota). */
  orbit: (what: "tasto" | "vite" | "bene" | "male" | "sorge" | "preso" | "neve" | "bip" | "striscia" | "sveglio" | "matita" | "turno" | "sigla" | "cifra", n = 0) => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "tasto") noise(s.bus, s.t, 0.016, 0.08, { type: "bandpass", freq: 1500 });
    if (what === "vite") for (const i of [0, 1, 2]) noise(s.bus, s.t + i * 0.1, 0.05, 0.08, { type: "bandpass", freq: 1200 + i * 280 });
    if (what === "bene") for (const [i, m] of [64, 71, 76].entries()) fm(s.bus, midi(m), s.t + i * 0.09, 0.5, 0.055, { ratio: 3, index: 0.7, decay: 0.3, sustain: 0.15 });
    if (what === "male") for (const [i, m] of [55, 52].entries()) tone(s.bus, midi(m), s.t + i * 0.18, 0.28, 0.065, { type: "triangle" });
    if (what === "sorge") tone(s.bus, 1300, s.t, 1.1, 0.045, { type: "sine", slideTo: 1180 }), noise(s.bus, s.t, 1.1, 0.035, { type: "bandpass", freq: 1700 });
    if (what === "preso") for (const [i, m] of [69, 73, 76, 81, 85].entries()) fm(s.bus, midi(m), s.t + i * 0.1, 0.9, 0.05, { ratio: 2, index: 1.2, decay: 0.6, sustain: 0.2 });
    if (what === "neve") noise(s.bus, s.t, 0.9, 0.07, { type: "highpass", freq: 1800 });
    if (what === "bip") tone(s.bus, 700 + n * 900, s.t, 0.045, 0.022 + n * 0.02, { type: "sine" });
    if (what === "striscia") noise(s.bus, s.t, 0.09, 0.07, { type: "highpass", freq: 2600, sweepTo: 4200 });
    if (what === "sveglio") { for (const i of [0, 1, 2]) tone(s.bus, 220, s.t + i * 0.34, 0.12, 0.05, { type: "square", filter: 900 }); for (const [i, m] of [60, 67, 72, 76, 79].entries()) fm(s.bus, midi(m), s.t + 1.1 + i * 0.12, 0.9, 0.055, { ratio: 2, index: 1, decay: 0.6, sustain: 0.2 }); }
    if (what === "matita") for (let i = 0; i < 4; i += 1) noise(s.bus, s.t + i * 0.05, 0.035, 0.05, { type: "bandpass", freq: 3200 + (i % 2) * 500 });
    if (what === "turno") for (const [i, m] of [57, 64, 69, 72, 76].entries()) fm(s.bus, midi(m), s.t + i * 0.42, 1.5, 0.045, { ratio: 1, index: 0.8, decay: 1, sustain: 0.2 });
    if (what === "sigla") {
      if (n === 0) for (const [i, m] of [76, 79, 81, 79, 76, 72, 74, 73].entries()) fm(s.bus, midi(m + 12), s.t + i * 0.22, 0.6, 0.045, { ratio: 4, index: 0.5, decay: 0.4, sustain: 0 });
      if (n === 1) fm(s.bus, midi(88), s.t, 0.9, 0.07, { ratio: 3.4, index: 1.4, decay: 0.7, sustain: 0 }), fm(s.bus, midi(88), s.t + 0.5, 0.9, 0.05, { ratio: 3.4, index: 1.4, decay: 0.7, sustain: 0 });
      if (n === 2) for (const i of [0, 1, 2, 3]) noise(s.bus, s.t + i * 0.5, 0.03, 0.16, { type: "bandpass", freq: i % 2 ? 1500 : 2100 });
      if (n === 3) for (const i of [0, 1, 2]) fm(s.bus, midi(60 - i * 2), s.t + i * 0.62, 1.9, 0.075 - i * 0.02, { ratio: 2.76, index: 2.2, decay: 1.5, sustain: 0 });
      if (n === 4) tone(s.bus, 233, s.t, 1.6, 0.04, { type: "sawtooth", slideTo: 262, filter: 900 }), tone(s.bus, 236, s.t, 1.6, 0.035, { type: "sawtooth", slideTo: 251, filter: 800 });
      if (n === 5) noise(s.bus, s.t, 1.1, 0.08, { type: "lowpass", freq: 340, sweepTo: 1100 }), noise(s.bus, s.t + 0.9, 1, 0.07, { type: "lowpass", freq: 1000, sweepTo: 260 });
      if (n === 6) for (let i = 0; i < 7; i += 1) noise(s.bus, s.t + i * 0.25, 0.012, 0.12, { type: "bandpass", freq: 3400 }), noise(s.bus, s.t + i * 0.27 + 0.1, 0.012, 0.08, { type: "bandpass", freq: 2500 });
      if (n === 7) noise(s.bus, s.t + 0.6, 0.02, 0.14, { type: "bandpass", freq: 1500 }), tone(s.bus, midi(57), s.t + 0.75, 1.1, 0.025, { type: "sine" });
    }
    if (what === "cifra") tone(s.bus, 300 + n * 38, s.t, 0.16, 0.028, { type: "sawtooth", filter: 1300 });
  },
  /** Il registro: viti, pennini, nastro che si riavvolge, la stampante del lunedì. */
  ledger: (what: "tasto" | "vite" | "palette" | "nastro" | "stampa" | "allarme" | "fine" | "bene" | "male" | "vinta") => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "tasto") noise(s.bus, s.t, 0.012, 0.08, { type: "bandpass", freq: 2400 });
    if (what === "vite") for (const i of [0, 1, 2]) noise(s.bus, s.t + i * 0.09, 0.04, 0.09, { type: "bandpass", freq: 1500 + i * 260 }); if (what === "vite") tone(s.bus, 180, s.t + 0.3, 0.07, 0.1, { type: "square", filter: 600 });
    if (what === "palette") for (let i = 0; i < 7; i += 1) noise(s.bus, s.t + i * 0.032, 0.012, 0.07, { type: "bandpass", freq: 2600 - i * 130 });
    if (what === "nastro") noise(s.bus, s.t, 0.3, 0.05, { type: "bandpass", freq: 800, sweepTo: 3600 }), noise(s.bus, s.t + 0.32, 0.02, 0.13, { type: "bandpass", freq: 1200 });
    if (what === "stampa") for (let i = 0; i < 16; i += 1) noise(s.bus, s.t + i * 0.034, 0.02, i % 5 === 4 ? 0.02 : 0.055, { type: "bandpass", freq: 3100 + (i % 3) * 340 });
    if (what === "allarme") tone(s.bus, 988, s.t, 0.07, 0.04, { type: "square", filter: 2400 }), tone(s.bus, 740, s.t + 0.09, 0.07, 0.035, { type: "square", filter: 2000 });
    if (what === "fine") tone(s.bus, 523, s.t, 0.1, 0.04, { type: "triangle" }), tone(s.bus, 392, s.t + 0.1, 0.16, 0.04, { type: "triangle" });
    if (what === "bene") for (const [i, n] of [69, 73, 76].entries()) fm(s.bus, midi(n), s.t + i * 0.08, 0.4, 0.055, { ratio: 3, index: 0.7, decay: 0.3, sustain: 0.1 });
    if (what === "male") for (const [i, n] of [57, 56].entries()) tone(s.bus, midi(n), s.t + i * 0.17, 0.24, 0.065, { type: "triangle" });
    if (what === "vinta") for (const [i, n] of [62, 66, 69, 74, 78].entries()) fm(s.bus, midi(n), s.t + i * 0.08, 0.5, 0.06, { ratio: 2, index: 1, decay: 0.3, sustain: 0.2 });
  },
  /** Il diapason e lo strumento insieme: la differenza fra i due suoni si sente davvero, come un tremolio. */
  beat: (n: number) => {
    const s = sfxBusOrNull();
    if (!s) return;
    tone(s.bus, 440, s.t, 1.7, 0.07, { type: "sine" }), tone(s.bus, 440 + n, s.t, 1.7, 0.07, { type: "sine" });
  },
  /** Il centralino: spine, spie, rulli del nastro, una linea che cade. */
  calls: (what: "tasto" | "spina" | "sbagliata" | "spia" | "urgente" | "compone" | "vuoto" | "nastro" | "cade" | "giu" | "scoperto" | "bene" | "accende" | "fine") => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "tasto") noise(s.bus, s.t, 0.014, 0.09, { type: "bandpass", freq: 1900 });
    if (what === "spina") noise(s.bus, s.t, 0.02, 0.12, { type: "bandpass", freq: 1100 }), noise(s.bus, s.t + 0.05, 0.012, 0.1, { type: "highpass", freq: 3000 }), tone(s.bus, 660, s.t + 0.06, 0.08, 0.05, { type: "sine" }), tone(s.bus, 880, s.t + 0.13, 0.1, 0.045, { type: "sine" });
    if (what === "sbagliata") noise(s.bus, s.t, 0.02, 0.12, { type: "bandpass", freq: 900 }), tone(s.bus, 196, s.t + 0.05, 0.2, 0.07, { type: "square", filter: 800 }), tone(s.bus, 185, s.t + 0.05, 0.2, 0.06, { type: "square", filter: 800 });
    if (what === "spia") for (let i = 0; i < 4; i += 1) tone(s.bus, i % 2 ? 1320 : 1100, s.t + i * 0.045, 0.04, 0.028, { type: "sine" });
    if (what === "urgente") for (let i = 0; i < 8; i += 1) tone(s.bus, i % 2 ? 1760 : 1397, s.t + i * 0.04, 0.036, 0.038, { type: "triangle" });
    if (what === "compone") for (let k = 0; k < 4; k += 1) for (let i = 0; i < 3 + k; i += 1) noise(s.bus, s.t + k * 0.28 + i * 0.045, 0.012, 0.07, { type: "bandpass", freq: 2300 }); if (what === "compone") tone(s.bus, 425, s.t + 1.3, 0.5, 0.05, { type: "sine" });
    if (what === "vuoto") for (const i of [0, 1, 2]) tone(s.bus, 425, s.t + i * 0.42, 0.22, 0.05, { type: "sine" });
    if (what === "nastro") noise(s.bus, s.t, 0.4, 0.06, { type: "bandpass", freq: 900, sweepTo: 4200 }), tone(s.bus, 300, s.t, 0.4, 0.05, { type: "sawtooth", filter: 1800, slideTo: 1500 });
    if (what === "cade") tone(s.bus, 425, s.t, 0.12, 0.05, { type: "sine" }), tone(s.bus, 425, s.t + 0.2, 0.12, 0.045, { type: "sine" });
    if (what === "giu") noise(s.bus, s.t, 0.05, 0.13, { type: "lowpass", freq: 900 }), tone(s.bus, 1480, s.t + 0.03, 0.16, 0.025, { type: "sine" });
    if (what === "scoperto") tone(s.bus, 330, s.t, 0.16, 0.07, { type: "sawtooth", filter: 1100 }), tone(s.bus, 311, s.t + 0.17, 0.16, 0.07, { type: "sawtooth", filter: 1000 }), tone(s.bus, 233, s.t + 0.34, 0.5, 0.08, { type: "sawtooth", filter: 800, slideTo: 196 });
    if (what === "bene") for (const [i, n] of [67, 71, 74, 79].entries()) fm(s.bus, midi(n), s.t + i * 0.07, 0.2, 0.05, { ratio: 2, index: 0.9, decay: 0.12, sustain: 0.2 });
    if (what === "accende") tone(s.bus, 60, s.t, 0.8, 0.08, { type: "triangle", slideTo: 120 }), [0.1, 0.22, 0.3, 0.42, 0.47, 0.56].forEach((d) => noise(s.bus, s.t + d, 0.012, 0.09, { type: "bandpass", freq: 1500 + d * 2000 }));
    if (what === "fine") tone(s.bus, 988, s.t, 0.5, 0.06, { type: "sine" }), tone(s.bus, 1319, s.t + 0.02, 0.6, 0.045, { type: "sine" }), tone(s.bus, 988, s.t + 0.35, 0.6, 0.05, { type: "sine" });
  },
  /** Il furgone: la chiave, il clacson di ognuno, gli urti, le cose della veglia. */
  van: (what: "avvia" | "fermo" | "clacson" | "peppe" | "sirena" | "carillon" | "urto" | "sfiora" | "cartolina" | "multa" | "arrivo" | "scatto" | "guarda" | "ascolta" | "bussa" | "buio" | "tasto" | "scoperti" | "spruzzo" | "chiave" | "monta" | "pompa" | "stampa" | "alieno") => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "tasto") noise(s.bus, s.t, 0.014, 0.09, { type: "bandpass", freq: 1500 });
    if (what === "avvia") { for (let i = 0; i < 4; i += 1) tone(s.bus, 52 + i * 3, s.t + i * 0.13, 0.09, 0.1, { type: "sawtooth", filter: 420 }), noise(s.bus, s.t + i * 0.13, 0.05, 0.07, { type: "bandpass", freq: 700 }); tone(s.bus, 48, s.t + 0.56, 0.7, 0.12, { type: "sawtooth", filter: 520, slideTo: 82 }); }
    if (what === "fermo") tone(s.bus, 70, s.t, 0.5, 0.09, { type: "sawtooth", filter: 420, slideTo: 32 }), noise(s.bus, s.t + 0.42, 0.09, 0.07, { type: "lowpass", freq: 700 });
    if (what === "clacson") for (const f of [349, 440]) tone(s.bus, f, s.t, 0.32, 0.06, { type: "sawtooth", filter: 1700 });
    if (what === "peppe") for (const i of [0, 0.16]) tone(s.bus, 620, s.t + i, 0.1, 0.07, { type: "square", filter: 2200 });
    if (what === "sirena") for (let i = 0; i < 4; i += 1) tone(s.bus, i % 2 ? 466 : 622, s.t + i * 0.22, 0.21, 0.06, { type: "triangle" });
    if (what === "carillon") for (const [i, n] of [76, 79, 84, 83, 79, 81, 76].entries()) fm(s.bus, midi(n), s.t + i * 0.13, 0.24, 0.055, { ratio: 3, index: 1.2, decay: 0.12, sustain: 0.1 });
    if (what === "urto") noise(s.bus, s.t, 0.2, 0.22, { type: "lowpass", freq: 1100 }), tone(s.bus, 90, s.t, 0.2, 0.16, { type: "square", filter: 500, slideTo: 40 }), noise(s.bus, s.t + 0.1, 0.12, 0.05, { type: "highpass", freq: 3600 });
    if (what === "sfiora") noise(s.bus, s.t, 0.3, 0.09, { type: "bandpass", freq: 2200, sweepTo: 500 });
    if (what === "cartolina") for (const [i, n] of [84, 91].entries()) fm(s.bus, midi(n), s.t + i * 0.07, 0.2, 0.06, { ratio: 2, index: 0.8, decay: 0.12, sustain: 0.1 });
    if (what === "multa") noise(s.bus, s.t, 0.04, 0.16, { type: "highpass", freq: 3000 }), tone(s.bus, 1900, s.t + 0.02, 0.18, 0.05, { type: "sine" }), tone(s.bus, 220, s.t + 0.22, 0.25, 0.06, { type: "square", filter: 900 });
    if (what === "arrivo") for (const [i, n] of [60, 64, 67, 72, 76].entries()) fm(s.bus, midi(n), s.t + i * 0.09, 0.32, 0.055, { ratio: 2, index: 1, decay: 0.16, sustain: 0.2 });
    if (what === "scatto") noise(s.bus, s.t, 0.012, 0.16, { type: "highpass", freq: 2600 }), noise(s.bus, s.t + 0.07, 0.016, 0.12, { type: "bandpass", freq: 1700 });
    if (what === "guarda") noise(s.bus, s.t, 0.12, 0.05, { type: "bandpass", freq: 1200, sweepTo: 2600 }), tone(s.bus, 740, s.t + 0.1, 0.09, 0.03, { type: "sine" });
    if (what === "ascolta") noise(s.bus, s.t, 0.34, 0.06, { type: "bandpass", freq: 2600, sweepTo: 1100 }), tone(s.bus, 520, s.t + 0.2, 0.16, 0.025, { type: "sine", slideTo: 460 });
    if (what === "bussa") for (const i of [0, 0.17, 0.34]) noise(s.bus, s.t + i, 0.04, 0.2, { type: "bandpass", freq: 420 }), tone(s.bus, 170, s.t + i, 0.06, 0.1, { type: "triangle" });
    if (what === "buio") noise(s.bus, s.t, 0.02, 0.1, { type: "bandpass", freq: 1500 }), tone(s.bus, 160, s.t + 0.03, 0.4, 0.05, { type: "sine", slideTo: 70 });
    if (what === "scoperti") tone(s.bus, 330, s.t, 0.2, 0.08, { type: "sawtooth", filter: 1100 }), tone(s.bus, 311, s.t + 0.2, 0.2, 0.08, { type: "sawtooth", filter: 1000 }), tone(s.bus, 208, s.t + 0.42, 0.6, 0.09, { type: "sawtooth", filter: 800, slideTo: 150 });
    if (what === "spruzzo") noise(s.bus, s.t, 0.5, 0.11, { type: "highpass", freq: 4200 }), noise(s.bus, s.t + 0.6, 0.02, 0.08, { type: "bandpass", freq: 1900 });
    if (what === "chiave") for (let i = 0; i < 6; i += 1) noise(s.bus, s.t + i * 0.055, 0.012, 0.13, { type: "bandpass", freq: 2100 + (i % 2) * 400 });
    if (what === "monta") noise(s.bus, s.t, 0.05, 0.15, { type: "lowpass", freq: 900 }), tone(s.bus, 196, s.t, 0.09, 0.07, { type: "triangle" }), noise(s.bus, s.t + 0.13, 0.015, 0.12, { type: "bandpass", freq: 2400 });
    if (what === "pompa") noise(s.bus, s.t, 0.9, 0.06, { type: "bandpass", freq: 480, sweepTo: 1300 }), tone(s.bus, 1175, s.t + 0.95, 0.14, 0.05, { type: "sine" });
    if (what === "stampa") for (let i = 0; i < 9; i += 1) noise(s.bus, s.t + i * 0.1, 0.05, 0.11, { type: "bandpass", freq: i % 2 ? 520 : 860 }), tone(s.bus, 98, s.t + i * 0.1, 0.05, 0.05, { type: "square", filter: 400 });
    if (what === "alieno") for (const [i, n] of [69, 76, 74, 76, 79, 76].entries()) fm(s.bus, midi(n), s.t + i * 0.19, 0.4, 0.05, { ratio: 1.5, index: 1.4, decay: 0.3, sustain: 0.3 });
  },
  /** Il motore mentre si guida: un colpo basso ogni quarto di secondo, più alto quando si corre. */
  engine: (v: number, soft: boolean) => {
    const s = sfxBusOrNull();
    if (!s) return;
    const f = 34 + v * 0.42;
    if (soft) tone(s.bus, f * 6, s.t, 0.27, 0.012, { type: "sine" });
    else tone(s.bus, f, s.t, 0.27, 0.045, { type: "sawtooth", filter: 240 + v * 2 }), tone(s.bus, f * 1.5, s.t + 0.02, 0.22, 0.018, { type: "square", filter: 300 });
  },
  /** Chi risponde ha una voce sua: sillabe sintetiche dentro la banda stretta di un telefono, alte o basse, svelte o lente. */
  voice: (seed: number, mood: "sereno" | "curioso" | "teso" | "brusco", len: number) => {
    const s = sfxBusOrNull();
    if (!s) return;
    const r = (k: number) => { const x = Math.sin(seed * 0.0137 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
    const base = 105 + r(1) * 150;
    const step = (0.085 + r(2) * 0.05) * (mood === "teso" ? 0.86 : mood === "brusco" ? 0.76 : 1);
    const wave = (["triangle", "sawtooth", "square"] as const)[Math.floor(r(3) * 3)]!;
    const n = Math.min(22, 3 + Math.round(len / 7));
    for (let i = 0; i < n; i += 1) {
      if (r(i + 50 + len) < 0.17) continue; // un respiro
      const lift = mood === "curioso" ? (i / n) * 0.28 : mood === "brusco" ? -(i / n) * 0.2 : 0;
      const f = base * (1 + (r(i + 9 + len) - 0.5) * 0.34 + lift);
      tone(s.bus, f * 2, s.t + i * step, step * 0.72, mood === "brusco" ? 0.05 : 0.036, { type: wave, filter: 900 + r(i + 20 + len) * 1500, slideTo: f * (1.9 + r(i + 33) * 0.3) });
    }
    noise(s.bus, s.t, Math.min(2.4, n * step), 0.006, { type: "bandpass", freq: 1500 });
  },
  onair: (what: "disco" | "voce" | "linea" | "sigla" | "pieno" | "manca" | "guaio" | "onda" | "spenta" | "tasto" | "monete" | "carta" | "puntina" | "furgone" | "fine") => {
    const s = sfxBusOrNull();
    if (!s) return;
    if (what === "disco") noise(s.bus, s.t, 0.05, 0.08, { type: "bandpass", freq: 900, sweepTo: 2600 }), tone(s.bus, 220, s.t + 0.03, 0.12, 0.07, { type: "triangle", slideTo: 440 });
    if (what === "voce") noise(s.bus, s.t, 0.02, 0.09, { type: "bandpass", freq: 1800 }), tone(s.bus, 330, s.t + 0.02, 0.09, 0.07, { type: "triangle" }), tone(s.bus, 392, s.t + 0.1, 0.1, 0.06, { type: "triangle" });
    if (what === "linea") for (const i of [0, 1]) tone(s.bus, 880, s.t + i * 0.07, 0.05, 0.05, { type: "square", filter: 2200 }), tone(s.bus, 1108, s.t + i * 0.07, 0.05, 0.04, { type: "square", filter: 2200 });
    if (what === "sigla") for (const [i, n] of [72, 76, 79].entries()) fm(s.bus, midi(n), s.t + i * 0.06, 0.14, 0.06, { ratio: 2, index: 1, decay: 0.1, sustain: 0.2 });
    if (what === "pieno") tone(s.bus, 1568, s.t + 0.05, 0.12, 0.045, { type: "sine" });
    if (what === "manca") tone(s.bus, 150, s.t, 0.12, 0.09, { type: "sawtooth", filter: 700 }), noise(s.bus, s.t, 0.08, 0.05, { type: "lowpass", freq: 500 });
    if (what === "guaio") for (const i of [0, 1, 2]) tone(s.bus, i % 2 ? 740 : 988, s.t + i * 0.08, 0.06, 0.07, { type: "square", filter: 2400 });
    if (what === "onda") noise(s.bus, s.t, 0.5, 0.05, { type: "bandpass", freq: 700, sweepTo: 3400 }), tone(s.bus, 110, s.t, 0.5, 0.07, { type: "triangle", slideTo: 220 }), tone(s.bus, 880, s.t + 0.46, 0.22, 0.05, { type: "sine" });
    if (what === "spenta") tone(s.bus, 220, s.t, 0.45, 0.07, { type: "triangle", slideTo: 60 }), noise(s.bus, s.t + 0.1, 0.4, 0.04, { type: "bandpass", freq: 2600, sweepTo: 400 });
    if (what === "tasto") noise(s.bus, s.t, 0.016, 0.1, { type: "bandpass", freq: 1500 }), tone(s.bus, 520, s.t, 0.02, 0.03, { type: "triangle" });
    if (what === "monete") for (let i = 0; i < 6; i += 1) tone(s.bus, 1800 + Math.random() * 1400, s.t + i * 0.05, 0.06, 0.035, { type: "sine" }), noise(s.bus, s.t + i * 0.05, 0.02, 0.03, { type: "highpass", freq: 5200 });
    if (what === "carta") noise(s.bus, s.t, 0.09, 0.06, { type: "bandpass", freq: 3000, sweepTo: 1500 }), noise(s.bus, s.t + 0.12, 0.06, 0.05, { type: "bandpass", freq: 2200 });
    if (what === "puntina") noise(s.bus, s.t, 0.03, 0.1, { type: "lowpass", freq: 900 }), [0.1, 0.19, 0.31].forEach((d) => noise(s.bus, s.t + d, 0.008, 0.05, { type: "highpass", freq: 3200 }));
    if (what === "furgone") tone(s.bus, 78, s.t, 0.7, 0.08, { type: "sawtooth", filter: 320, slideTo: 58 }), noise(s.bus, s.t + 0.6, 0.12, 0.07, { type: "bandpass", freq: 480 });
    if (what === "fine") for (const [i, n] of [60, 64, 67, 72, 76].entries()) fm(s.bus, midi(n), s.t + i * 0.1, 0.4, 0.06, { ratio: 2, index: 1.2, decay: 0.2, sustain: 0.3, release: 0.2 });
  },
  agency: (what: "passo" | "svelto" | "copri" | "nota" | "bada" | "volta" | "gesto" | "visto" | "perso" | "arrivo" | "scatto" | "trovato" | "vuoto" | "pila" | "filo" | "strappo" | "timbro" | "porta" | "caffe" | "tic" | "chiuso") => {
    const s = sfxBusOrNull();
    if (!s) return;
    const r = Math.random();
    if (what === "passo") noise(s.bus, s.t, 0.03, 0.03, { type: "lowpass", freq: 520 + r * 200 }), noise(s.bus, s.t + 0.02, 0.012, 0.018, { type: "bandpass", freq: 2100 });
    if (what === "svelto") noise(s.bus, s.t, 0.035, 0.05, { type: "lowpass", freq: 760 + r * 260 }), noise(s.bus, s.t + 0.018, 0.012, 0.03, { type: "bandpass", freq: 2500 });
    if (what === "copri") noise(s.bus, s.t, 0.16, 0.05, { type: "bandpass", freq: 1500, sweepTo: 520 });
    if (what === "nota") for (let i = 0; i < 4; i += 1) noise(s.bus, s.t + i * 0.055, 0.035, 0.045, { type: "bandpass", freq: 3200 + (i % 2) * 700 });
    if (what === "bada") tone(s.bus, 466, s.t, 0.07, 0.06, { type: "triangle" });
    if (what === "volta") tone(s.bus, 311, s.t, 0.1, 0.075, { type: "triangle" }), tone(s.bus, 294, s.t + 0.09, 0.2, 0.07, { type: "triangle" });
    if (what === "gesto") tone(s.bus, 1175, s.t, 0.05, 0.05, { type: "sine" }), tone(s.bus, 1568, s.t + 0.06, 0.09, 0.05, { type: "sine" });
    if (what === "visto") for (const [i, f] of [523, 494, 466, 440].entries()) tone(s.bus, f, s.t + i * 0.09, 0.16, 0.075, { type: "sawtooth", filter: 1500 });
    if (what === "perso") for (const [i, f] of [392, 330, 262].entries()) tone(s.bus, f, s.t + i * 0.16, 0.26, 0.055, { type: "triangle" });
    if (what === "arrivo") for (const [i, f] of [294, 370, 440, 587].entries()) tone(s.bus, f, s.t + i * 0.1, 0.26, 0.05, { type: "triangle" });
    if (what === "scatto") noise(s.bus, s.t, 0.016, 0.16, { type: "highpass", freq: 2400 }), noise(s.bus, s.t + 0.06, 0.03, 0.11, { type: "bandpass", freq: 1300 }), noise(s.bus, s.t + 0.2, 0.16, 0.03, { type: "bandpass", freq: 2200, sweepTo: 3400 });
    if (what === "trovato") for (const [i, n] of [69, 76, 81].entries()) fm(s.bus, midi(n), s.t + i * 0.08, 0.2, 0.055, { ratio: 2, index: 0.9, decay: 0.14, sustain: 0.1 });
    if (what === "vuoto") noise(s.bus, s.t, 0.07, 0.05, { type: "lowpass", freq: 360 }), tone(s.bus, 175, s.t, 0.07, 0.035, { type: "triangle" });
    if (what === "pila") noise(s.bus, s.t, 0.014, 0.11, { type: "bandpass", freq: 2700 }), tone(s.bus, 1800, s.t, 0.02, 0.03, { type: "square", filter: 2600 });
    if (what === "filo") tone(s.bus, 330, s.t, 0.05, 0.05, { type: "triangle", slideTo: 495 }), noise(s.bus, s.t + 0.05, 0.02, 0.09, { type: "bandpass", freq: 1500 }), tone(s.bus, 660, s.t + 0.09, 0.16, 0.05, { type: "sine" });
    if (what === "strappo") noise(s.bus, s.t, 0.12, 0.07, { type: "bandpass", freq: 2600, sweepTo: 900 }), tone(s.bus, 196, s.t + 0.05, 0.16, 0.05, { type: "triangle", slideTo: 140 });
    if (what === "timbro") noise(s.bus, s.t, 0.05, 0.2, { type: "lowpass", freq: 420 }), tone(s.bus, 82, s.t, 0.13, 0.14, { type: "sine", slideTo: 52 }), noise(s.bus, s.t + 0.22, 0.05, 0.03, { type: "bandpass", freq: 1900 });
    if (what === "porta") noise(s.bus, s.t, 0.03, 0.12, { type: "bandpass", freq: 480 }), noise(s.bus, s.t + 0.17, 0.03, 0.12, { type: "bandpass", freq: 500 }), noise(s.bus, s.t + 0.34, 0.03, 0.09, { type: "bandpass", freq: 460 });
    if (what === "caffe") for (let i = 0; i < 9; i += 1) tone(s.bus, 340 + i * 34, s.t + i * 0.05, 0.05, 0.035, { type: "sine" });
    if (what === "tic") tone(s.bus, 880, s.t, 0.02, 0.03, { type: "square", filter: 1800 });
    if (what === "chiuso") for (const [i, n] of [50, 57, 62, 66, 69, 74].entries()) tone(s.bus, midi(n), s.t + i * 0.11, 0.5, 0.05, { type: "triangle" });
  },
  /** Uno scatto della manopola. */
  dial: () => {
    const s = sfxBusOrNull();
    if (!s || s.t - lastKey < 0.045) return;
    lastKey = s.t;
    noise(s.bus, s.t, 0.018, 0.025, { type: "bandpass", freq: 2400 });
  },
  /** Il fischio a 2600 Hz che apre la linea. */
  whistle: () => {
    const s = sfxBusOrNull();
    if (s) tone(s.bus, 2600, s.t, 0.5, 0.06, { type: "sine" });
  },
  click: () => {
    const s = sfxBusOrNull();
    if (s) fm(s.bus, 1320, s.t, 0.025, 0.12, { ratio: 2, index: 0.8, decay: 0.02, sustain: 0.1, release: 0.02 });
  },
  /** Tasto della tastiera meccanica: rumore secco più un'ombra di tono. */
  key: () => {
    const s = sfxBusOrNull();
    if (!s || s.t - lastKey < 0.02) return;
    lastKey = s.t;
    noise(s.bus, s.t, 0.012, 0.09, { type: "highpass", freq: 3200 + Math.random() * 1500 });
    tone(s.bus, 1700 + Math.random() * 700, s.t, 0.008, 0.02, { type: "square" });
  },
  ok: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    fm(s.bus, midi(88), s.t, 0.07, 0.14, { ratio: 2, index: 1.2, decay: 0.06, sustain: 0.2 });
    fm(s.bus, midi(95), s.t + 0.07, 0.12, 0.14, { ratio: 2, index: 1.2, decay: 0.1, sustain: 0.2 });
  },
  bad: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    tone(s.bus, 110, s.t, 0.22, 0.16, { type: "sawtooth", filter: 1400 });
    tone(s.bus, 116.5, s.t, 0.22, 0.16, { type: "square", filter: 1100 });
  },
  alarm: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    tone(s.bus, 880, s.t, 0.09, 0.09, { type: "square", filter: 3000 });
    tone(s.bus, 660, s.t + 0.1, 0.09, 0.09, { type: "square", filter: 3000 });
  },
  /** Handshake del modem: toni DTMF, portante, poi lo stridio della negoziazione. */
  connect: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    const dtmf: [number, number][] = [
      [697, 1209],
      [770, 1336],
      [852, 1477],
      [941, 1336],
    ];
    dtmf.forEach(([a, b], i) => {
      const t = s.t + i * 0.09;
      tone(s.bus, a, t, 0.06, 0.06, { type: "sine" });
      tone(s.bus, b, t, 0.06, 0.06, { type: "sine" });
    });
    const t1 = s.t + 0.42;
    tone(s.bus, 2100, t1, 0.28, 0.05, { type: "sine" });
    tone(s.bus, 1300, t1 + 0.3, 0.12, 0.05, { type: "sine" });
    fm(s.bus, 980, t1 + 0.44, 0.4, 0.05, { ratio: 1.51, index: 6, indexEnd: 2, type: "square", sustain: 0.7 });
    noise(s.bus, t1 + 0.44, 0.45, 0.07, { type: "bandpass", freq: 900, sweepTo: 2600, q: 1.2, sustain: 0.8 });
  },
  hangup: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    tone(s.bus, 620, s.t, 0.22, 0.12, { type: "square", slideTo: 110, filter: 2000 });
    noise(s.bus, s.t + 0.22, 0.03, 0.12, { type: "lowpass", freq: 1500 });
  },
  taskDone: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    fm(s.bus, midi(84), s.t, 0.06, 0.1, { ratio: 3, index: 1, decay: 0.05, sustain: 0.2 });
    fm(s.bus, midi(91), s.t + 0.06, 0.16, 0.1, { ratio: 3, index: 1, decay: 0.12, sustain: 0.2 });
  },
  copy: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    for (let i = 0; i < 6; i += 1) tone(s.bus, 1900 + Math.random() * 1600, s.t + i * 0.035, 0.02, 0.05, { type: "square" });
  },
  mail: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    fm(s.bus, midi(81), s.t, 0.9, 0.16, { ratio: 3.5, index: 3, indexEnd: 0.3, decay: 0.7, sustain: 0.05, release: 0.3 });
  },
  cash: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    [76, 83, 88].forEach((n, i) => fm(s.bus, midi(n), s.t + i * 0.055, 0.08, 0.11, { ratio: 4, index: 1.5, decay: 0.06, sustain: 0.3 }));
  },
  caught: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    noise(s.bus, s.t, 1.2, 0.3, { type: "lowpass", freq: 5000, sweepTo: 120, attack: 0.002, decay: 0.9, sustain: 0.1 });
    tone(s.bus, 110, s.t, 0.9, 0.25, { type: "sawtooth", slideTo: 36, filter: 900 });
  },
  siren: () => {
    const s = sfxBusOrNull();
    if (!s) return;
    tone(s.bus, 600, s.t, 0.45, 0.08, { type: "sawtooth", slideTo: 1200, filter: 2500 });
    tone(s.bus, 1200, s.t + 0.45, 0.45, 0.08, { type: "sawtooth", slideTo: 600, filter: 2500 });
  },
};
