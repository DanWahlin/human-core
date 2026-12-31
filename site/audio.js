// Playback, the "time dial" tape effect, and the analyser that drives the visuals.
// One signal path: source -> stereo width -> filters -> tape wobble -> clean/saturated blend -> out.
// The dial only changes parameters, so the dry signal never mixes with a delayed copy.

const HISS_LEVEL = 0.018;
const WOW_DEPTH = 0.0016;
const FLUTTER_DEPTH = 0.00022;

export class Deck extends EventTarget {
  constructor(tracks) {
    super();
    this.tracks = tracks;
    this.index = 0;
    this.recording = null; // { src, label } while an old recording of the track plays instead of the album version
    this.age = 0;
    this.audio = new Audio();
    this.audio.preload = "metadata";
    this.audio.crossOrigin = "anonymous";
    this.audio.addEventListener("ended", () => (this.recording ? this.dispatch("recordingended") : this.next(true)));
    for (const type of ["play", "pause", "timeupdate", "loadedmetadata", "error"]) {
      this.audio.addEventListener(type, () => this.dispatch(type));
    }
    // A failed load leaves the element "playing", so stop it, or the buttons would keep showing Pause.
    this.audio.addEventListener("error", () => this.audio.pause());
    // Hiss follows playback, so a paused tape is silent.
    for (const type of ["play", "pause"]) this.audio.addEventListener(type, () => this.setAge(this.age));
    this.load(0, false);
  }

  dispatch(type) {
    this.dispatchEvent(new Event(type));
  }

  get track() {
    return this.tracks[this.index];
  }

  get playing() {
    return !this.audio.paused && !this.audio.ended;
  }

  load(index, play) {
    this.index = (index + this.tracks.length) % this.tracks.length;
    this.recording = null;
    this.audio.src = this.track.src;
    this.dispatch("track");
    if (play) this.play();
  }

  playRecording(src, label) {
    this.recording = { src, label };
    this.audio.src = src;
    this.dispatch("track");
    this.play();
  }

  async play() {
    this.ensureGraph();
    // Start both inside the click. Waiting for resume() first can lose Safari's user-gesture permission.
    if (this.ctx.state === "suspended") this.ctx.resume();
    if (this.audio.error) this.audio.load();
    try {
      await this.audio.play();
    } catch (error) {
      // NotAllowedError means the browser wants a click first; the button simply stays on Play.
      if (error.name !== "AbortError" && error.name !== "NotAllowedError") this.dispatch("error");
    }
  }

  toggle() {
    return this.playing ? this.audio.pause() : this.play();
  }

  next(play = this.playing) {
    if (this.index === this.tracks.length - 1 && play === true && this.audio.ended) {
      this.dispatch("albumended");
      return;
    }
    this.load(this.index + 1, play);
  }

  prev() {
    if (this.audio.currentTime > 3) {
      this.audio.currentTime = 0;
      return;
    }
    this.load(this.index - 1, this.playing);
  }

  seekBy(seconds) {
    const d = this.audio.duration || this.track.seconds;
    this.audio.currentTime = Math.min(Math.max(0, this.audio.currentTime + seconds), d - 0.05);
  }

  seekTo(fraction) {
    const d = this.audio.duration || this.track.seconds;
    this.audio.currentTime = fraction * d;
  }

  // Created on the first play, because browsers allow audio only after a user gesture.
  ensureGraph() {
    if (this.ctx) return;
    const ctx = (this.ctx = new AudioContext());
    const source = ctx.createMediaElementSource(this.audio);

    // Stereo width: 1 = full stereo, 0 = mono.
    const split = ctx.createChannelSplitter(2);
    const merge = ctx.createChannelMerger(2);
    this.width = {};
    for (const [from, to, key] of [[0, 0, "same"], [1, 1, "same"], [0, 1, "cross"], [1, 0, "cross"]]) {
      const g = ctx.createGain();
      split.connect(g, from);
      g.connect(merge, 0, to);
      (this.width[key] ??= []).push(g);
    }

    this.highpass = Object.assign(ctx.createBiquadFilter(), { type: "highpass" });
    this.highpass.Q.value = 0.6;
    this.lowpass = Object.assign(ctx.createBiquadFilter(), { type: "lowpass" });
    this.lowpass.Q.value = 0.55;

    // Wow and flutter: a short delay whose time drifts with two slow oscillators.
    const wobble = ctx.createDelay(0.05);
    wobble.delayTime.value = 0.01;
    this.wow = ctx.createGain();
    this.flutter = ctx.createGain();
    for (const [freq, depth] of [[0.55, this.wow], [6.3, this.flutter]]) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = freq;
      lfo.connect(depth).connect(wobble.delayTime);
      lfo.start();
    }

    // Clean and saturated copies with the same latency, blended by the dial.
    this.clean = ctx.createGain();
    this.dirty = ctx.createGain();
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2);
    }
    shaper.curve = curve;

    // Tape hiss: looped noise, shaped toward the upper mids.
    const noise = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = noise.getChannelData(c);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const hissSource = Object.assign(ctx.createBufferSource(), { buffer: noise, loop: true });
    const hissShape = Object.assign(ctx.createBiquadFilter(), { type: "bandpass" });
    hissShape.frequency.value = 5000;
    hissShape.Q.value = 0.4;
    this.hiss = ctx.createGain();
    hissSource.connect(hissShape).connect(this.hiss);
    hissSource.start();

    const mix = ctx.createGain();
    this.analyser = Object.assign(ctx.createAnalyser(), { fftSize: 2048, smoothingTimeConstant: 0.8 });

    source.connect(split);
    merge.connect(this.highpass).connect(this.lowpass).connect(wobble);
    wobble.connect(this.clean).connect(mix);
    wobble.connect(shaper).connect(this.dirty).connect(mix);
    this.hiss.connect(mix);
    mix.connect(this.analyser).connect(ctx.destination);

    this.time = new Uint8Array(this.analyser.fftSize);
    this.freq = new Uint8Array(this.analyser.frequencyBinCount);
    this.setAge(this.age);
  }

  // 0 = the new master, 1 = a worn cassette.
  setAge(t) {
    this.age = t;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const ramp = (param, value) => param.setTargetAtTime(value, now, 0.04);
    const w = 1 - 0.85 * t;
    this.width.same.forEach((g) => ramp(g.gain, (1 + w) / 2));
    this.width.cross.forEach((g) => ramp(g.gain, (1 - w) / 2));
    const nyquist = this.ctx.sampleRate / 2;
    ramp(this.lowpass.frequency, Math.min(nyquist * 0.98, 22000 * Math.pow(3000 / 22000, t)));
    ramp(this.highpass.frequency, 10 + 140 * t);
    ramp(this.wow.gain, WOW_DEPTH * t);
    ramp(this.flutter.gain, FLUTTER_DEPTH * t);
    // Peaks stay below full scale: 0.79 x 0.7 clean + 0.95 x 0.35 saturated is about 0.89.
    ramp(this.clean.gain, 1 - 0.3 * t);
    ramp(this.dirty.gain, 0.35 * t);
    ramp(this.hiss.gain, t === 0 ? 0 : HISS_LEVEL * (0.25 + 0.75 * t) * (this.playing ? 1 : 0));
  }

  // Short mechanical "clunk" for the deck keys. Silent until audio is unlocked.
  clunk() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.012));
    const src = Object.assign(ctx.createBufferSource(), { buffer: buf });
    const lp = Object.assign(ctx.createBiquadFilter(), { type: "lowpass" });
    lp.frequency.value = 1400;
    const g = ctx.createGain();
    g.gain.value = 0.22;
    src.connect(lp).connect(g).connect(ctx.destination);
    src.start();
  }

  // Loudness of the current signal, 0 to 1, and the waveform/spectrum for drawing.
  levels() {
    if (!this.analyser || !this.playing) return null;
    this.analyser.getByteTimeDomainData(this.time);
    this.analyser.getByteFrequencyData(this.freq);
    let sum = 0;
    for (const v of this.time) sum += ((v - 128) / 128) ** 2;
    let bass = 0;
    for (let i = 1; i < 12; i++) bass += this.freq[i];
    return { rms: Math.sqrt(sum / this.time.length), bass: bass / (11 * 255), time: this.time, freq: this.freq };
  }
}
