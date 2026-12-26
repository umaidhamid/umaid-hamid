import { T, range } from "./story";
import { ui } from "./ui";
import { voice } from "./voice";

// Every sound is synthesized with the Web Audio API, so there are no audio files to download or license.
// Browsers only allow sound after a click, so it starts when the visitor presses the Sound button.

// Soft jazz chords for the ambient pad (Hz): Fmaj7, Em7, Dm9, Cmaj9
const CHORDS = [
  [174.61, 220.0, 261.63, 329.63],
  [164.81, 196.0, 246.94, 293.66],
  [146.83, 174.61, 220.0, 329.63],
  [130.81, 164.81, 196.0, 293.66],
];

class Sound {
  enabled = false;
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private dry!: GainNode;
  private wet!: GainNode;
  private noise!: AudioBuffer;
  private pad!: GainNode;
  private padFilter!: BiquadFilterNode;
  private voices: OscillatorNode[] = [];
  private chord = 0;
  private timer = 0;
  private last = -1;
  private nextKey = 0;
  private musicOn = false; // the visitor puts the music on (see ui.music)
  private waves!: GainNode; // ocean outside the window
  private fire!: GainNode; // the fireplace's soft roar
  private nextCrackle = 0;
  private strings: AudioBuffer[] = [];

  enable() {
    if (!this.ctx) this.setup();
    void this.ctx!.resume();
    this.enabled = true;
    this.master.gain.setTargetAtTime(0.9, this.ctx!.currentTime, 0.3);
    voice.unlock(); // the voiceover comes on with the sound (this always runs from a click)
  }

  disable() {
    this.enabled = false;
    if (this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
    voice.stop();
  }

  /** The record player: turns the ambient music on or off. */
  setMusic(on: boolean) {
    this.musicOn = on;
  }

  click() {
    if (!this.ready()) return;
    this.burst(3500, 6, 0.02, 0.18);
    this.thump(420, 300, 0.03, 0.05);
  }

  rustle() {
    if (!this.ready()) return;
    this.burst(3000, 0.5, 0.45, 0.07);
    this.burst(6000, 0.7, 0.3, 0.03, "highpass", 0.05);
  }

  /** Curtains gliding along their track: a long, soft swish of fabric that swells and settles. */
  curtain() {
    if (!this.ready()) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 0.7;
    f.frequency.setValueAtTime(1300, t);
    f.frequency.linearRampToValueAtTime(2500, t + 1.2);
    f.frequency.linearRampToValueAtTime(1500, t + 2.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.6);
    g.gain.setValueAtTime(0.045, t + 1.6);
    g.gain.linearRampToValueAtTime(0, t + 2.6);
    src.connect(f).connect(g);
    g.connect(this.dry);
    g.connect(this.wet);
    src.start(t);
    src.stop(t + 2.7);
  }

  /** A knock on the door (clicking it from the hallway). */
  tap() {
    if (this.ready()) this.knock();
  }

  /** The door swinging open: the latch, then the air moving. */
  doorOpen() {
    if (this.ready()) this.door();
  }

  /** The door coming to: a soft woody thud and the latch catching. */
  doorShut() {
    if (!this.ready()) return;
    this.thump(95, 55, 0.22, 0.32);
    this.burst(900, 1.2, 0.12, 0.09);
    this.burst(3200, 6, 0.03, 0.12, "bandpass", 0.035);
  }

  /** The smart lock: a short motor whirr, the bolt going home, and a beep (falling to lock, rising to unlock). */
  lock(on: boolean) {
    if (!this.ready()) return;
    this.burst(650, 3, 0.26, 0.05);
    this.thump(300, 120, 0.06, 0.12, 0.25);
    this.burst(2400, 5, 0.04, 0.09, "bandpass", 0.25);
    const [a, b] = on ? [1318.5, 987.8] : [987.8, 1318.5];
    this.tone(a, 0.36, 0.09, 0.06);
    this.tone(b, 0.47, 0.12, 0.06);
  }

  /** Trying a locked door: the handle rattles in the frame. */
  rattle() {
    if (!this.ready()) return;
    for (const d of [0, 0.09, 0.2]) this.burst(1900, 3, 0.05, 0.09, "bandpass", d);
  }

  pick() {
    if (!this.ready()) return;
    this.burst(1800, 1, 0.08, 0.08);
    this.thump(220, 160, 0.06, 0.06);
  }

  flip() {
    if (!this.ready()) return;
    this.burst(2300, 0.6, 0.28, 0.1);
    this.burst(5200, 0.8, 0.16, 0.04, "highpass", 0.06);
  }

  /** Two-tone door chime. */
  doorbell() {
    if (!this.ready()) return;
    for (const [f, delay] of [
      [659.25, 0],
      [523.25, 0.45],
    ] as const) {
      const ctx = this.ctx!;
      const t = ctx.currentTime + delay;
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      o.connect(g);
      g.connect(this.dry);
      g.connect(this.wet);
      o.start(t);
      o.stop(t + 1.5);
    }
  }

  /** Water pouring from the watering can. */
  pour() {
    if (!this.ready()) return;
    this.burst(1800, 0.7, 2.0, 0.09, "bandpass", 0.25);
    this.burst(900, 0.9, 1.8, 0.05, "bandpass", 0.35);
  }

  /** A ukulele strum (open C6: G C E A), plucked-string synthesis. */
  strum() {
    if (!this.ready()) return;
    const ctx = this.ctx!;
    if (!this.strings.length) this.strings = [392, 261.63, 329.63, 440].map((f) => this.pluck(f));
    this.strings.forEach((buf, i) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = 0.32;
      src.connect(g);
      g.connect(this.dry);
      g.connect(this.wet);
      src.start(ctx.currentTime + i * 0.028);
    });
  }

  private ready() {
    return this.enabled && !!this.ctx;
  }

  /** Karplus-Strong: a burst of noise fed through a short, slowly damped delay line sounds like a string. */
  private pluck(freq: number) {
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const n = Math.round(rate / freq);
    const buf = ctx.createBuffer(1, Math.round(rate * 1.6), rate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    for (let i = n + 1; i < d.length; i++) d[i] = 0.4985 * (d[i - n] + d[i - n - 1]);
    return buf;
  }

  /** Called every frame with the story progress: plays whatever the scroll just passed. */
  update(p: number) {
    const prev = this.last;
    this.last = p;
    if (!this.enabled || !this.ctx || prev < 0) return;
    const forward = p > prev;
    const passed = (x: number) => forward && prev < x && p >= x;

    const [k0, k1] = T.knocks;
    for (let i = 0; i < 3; i++) if (passed(k0 + ((i + 0.5) / 3) * (k1 - k0))) this.knock();
    if (passed(T.doorOpen[0] + 0.003)) this.door();
    for (const [a, b, steps] of T.walks) {
      if (forward && p < b && Math.floor(range(p, a, b) * steps) > Math.floor(range(prev, a, b) * steps)) this.step(a < 0.1);
    }
    // the music is muffled behind the closed door and opens up as it swings; it dips while someone talks
    const open = range(p, T.doorOpen[0], T.doorOpen[1]);
    const now = this.ctx.currentTime;
    const duck = voice.busy ? 0.4 : 1;
    this.pad.gain.setTargetAtTime((0.03 + 0.05 * open) * (this.musicOn ? 1 : 0) * duck, now, 0.4);
    this.padFilter.frequency.setTargetAtTime(380 + 1400 * open, now, 0.4);

    // inside: the sea through the open curtains, the fire crackling
    const { curtains, fire } = ui.get();
    const inside = p > T.doorOpen[0] + 0.01;
    this.waves.gain.setTargetAtTime((inside ? (curtains ? 0.05 : 0.018) : 0) * (voice.busy ? 0.6 : 1), now, 0.8);
    this.fire.gain.setTargetAtTime(inside && fire ? 0.05 : 0, now, 0.5);
    if (inside && fire && performance.now() > this.nextCrackle) {
      this.burst(2500 + Math.random() * 3000, 4, 0.012 + Math.random() * 0.02, 0.025 + Math.random() * 0.05);
      this.nextCrackle = performance.now() + 60 + Math.random() * (Math.random() < 0.2 ? 900 : 260);
    }

    // Umaid types until he turns around
    if (p > T.doorOpen[0] && p < T.turn[0] && performance.now() > this.nextKey) {
      this.burst(2800 + Math.random() * 1800, 3, 0.02, 0.05 * (0.3 + 0.7 * open));
      this.nextKey = performance.now() + 70 + Math.random() * 150;
    }
  }

  private setup() {
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    this.dry = ctx.createGain();
    this.dry.connect(this.master);
    // small-room reverb from a decaying noise impulse
    const reverb = ctx.createConvolver();
    const ir = ctx.createBuffer(2, ctx.sampleRate * 1.6, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    }
    reverb.buffer = ir;
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.22;
    this.wet.connect(reverb).connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;

    // room tone: a faint low hum of air
    const tone = ctx.createBufferSource();
    tone.buffer = this.noise;
    tone.loop = true;
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = "lowpass";
    toneFilter.frequency.value = 260;
    const toneGain = ctx.createGain();
    toneGain.gain.value = 0.035;
    tone.connect(toneFilter).connect(toneGain).connect(this.dry);
    tone.start();

    // the sea: low noise swelling and fading like waves (an LFO on its level)
    const sea = ctx.createBufferSource();
    sea.buffer = this.noise;
    sea.loop = true;
    sea.playbackRate.value = 0.7;
    const seaFilter = ctx.createBiquadFilter();
    seaFilter.type = "lowpass";
    seaFilter.frequency.value = 650;
    const swell = ctx.createGain();
    swell.gain.value = 0.55;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const depth = ctx.createGain();
    depth.gain.value = 0.45;
    lfo.connect(depth).connect(swell.gain);
    lfo.start();
    this.waves = ctx.createGain();
    this.waves.gain.value = 0;
    sea.connect(seaFilter).connect(swell).connect(this.waves).connect(this.dry);
    sea.start();

    // the fireplace: a soft, low roar (crackles are added in update)
    const roar = ctx.createBufferSource();
    roar.buffer = this.noise;
    roar.loop = true;
    roar.playbackRate.value = 0.5;
    const roarFilter = ctx.createBiquadFilter();
    roarFilter.type = "lowpass";
    roarFilter.frequency.value = 320;
    this.fire = ctx.createGain();
    this.fire.gain.value = 0;
    roar.connect(roarFilter).connect(this.fire).connect(this.dry);
    roar.start(0, 0.7);

    // ambient pad: two slightly detuned soft voices per chord note
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = "lowpass";
    this.padFilter.frequency.value = 380;
    this.pad = ctx.createGain();
    this.pad.gain.value = 0.03;
    this.padFilter.connect(this.pad);
    this.pad.connect(this.dry);
    this.pad.connect(this.wet);
    for (const f of CHORDS[0]) {
      for (const detune of [-5, 5]) {
        const o = ctx.createOscillator();
        o.type = "triangle";
        o.frequency.value = f;
        o.detune.value = detune;
        o.connect(this.padFilter);
        o.start();
        this.voices.push(o);
      }
    }
    this.timer = window.setInterval(() => {
      this.chord = (this.chord + 1) % CHORDS.length;
      this.voices.forEach((o, i) => o.frequency.setTargetAtTime(CHORDS[this.chord][i >> 1], ctx.currentTime, 0.9));
    }, 8000);
  }

  /** Filtered noise burst: the building block for knocks, steps, keys and paper. */
  private burst(freq: number, q: number, dur: number, gain: number, type: BiquadFilterType = "bandpass", delay = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g);
    g.connect(this.dry);
    g.connect(this.wet);
    src.start(t, Math.random(), dur + 0.05);
  }

  /** Short pitched thump with a falling pitch. */
  private thump(from: number, to: number, dur: number, gain: number, delay = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.dry);
    g.connect(this.wet);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** A short sine beep. */
  private tone(freq: number, delay: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.dry);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private knock() {
    this.thump(160, 85, 0.14, 0.6);
    this.burst(900, 1.2, 0.07, 0.35);
    this.burst(2600, 2, 0.03, 0.12);
  }

  private door() {
    this.burst(3200, 9, 0.03, 0.25); // latch
    this.burst(4800, 10, 0.025, 0.15, "bandpass", 0.05);
    this.burst(420, 0.6, 1.1, 0.06, "lowpass", 0.12); // soft swing of air
  }

  private step(stone: boolean) {
    this.burst(stone ? 1500 : 650, 0.8, 0.09, stone ? 0.16 : 0.13, "lowpass");
    this.thump(95, 60, 0.07, 0.1);
  }

}

const g = globalThis as { __sound?: Sound };
export const sound = (g.__sound ??= new Sound());
