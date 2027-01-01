// Playback, the "time dial" tape effect, and the analyser that drives the visuals.
// Dial at 0: source -> out, so the song plays exactly as mastered.
//
// Phones stop Web Audio when the screen turns off, so there the song plays straight from its audio element, and the
// pictures use loudness data made in advance (tools/levels.py). Web Audio joins only while the dial is above 0.
//
// Dial above 0: source -> stereo width -> filters -> tape wobble -> clean/saturated blend, plus hiss -> out.

// The recordings are on Cloudflare R2, not with the site. In the site's text they are media/audio/... and media/demos/...
const RECORDINGS = "https://media.humancore.band/";
export const recordingUrl = (path) => path.replace(/^media\//, RECORDINGS);

const HISS_LEVEL = 0.018;
const WOW_DEPTH = 0.0016;
const FLUTTER_DEPTH = 0.00022;
const PHONE = matchMedia("(pointer: coarse)").matches;
// The layout of the loudness data. These match tools/levels.py.
const LEVELS = { fps: 12, bands: 12, topBin: 182 };

export class Deck extends EventTarget {
  constructor(tracks, start = 0) {
    super();
    this.tracks = tracks;
    this.index = 0;
    this.recording = null; // { src, label } while an old recording of the track plays instead of the album version
    this.age = 0;
    this.audio = this.makeAudio();
    this.load(start, false);
  }

  makeAudio() {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.crossOrigin = "anonymous";
    // Only the element in use reports. On a phone, moving the dial back to 0 replaces it.
    const on = (type, fn) => audio.addEventListener(type, () => audio === this.audio && fn());
    on("ended", () => (this.recording ? this.dispatch("recordingended") : this.next(true)));
    for (const type of ["play", "pause", "timeupdate", "loadedmetadata", "error"]) on(type, () => this.dispatch(type));
    // A failed load leaves the element "playing", so stop it, or the buttons would keep showing Pause.
    on("error", () => audio.pause());
    // Hiss follows playback, so a paused tape is silent.
    for (const type of ["play", "pause"]) on(type, () => this.setAge(this.age));
    return audio;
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
    this.audio.src = recordingUrl(this.track.src);
    this.dispatch("track");
    if (play) this.play();
  }

  playRecording(src, label) {
    this.recording = { src, label };
    this.audio.src = recordingUrl(src);
    this.dispatch("track");
    this.play();
  }

  async play() {
    if (!PHONE || this.age > 0) this.ensureGraph();
    else if (this.routed) this.audio = this.copyAudio();
    if (PHONE) this.loadLevels();
    // Start both inside the click. Waiting for resume() first can lose Safari's user-gesture permission.
    if (this.routed && this.ctx.state !== "running") this.ctx.resume();
    if (this.audio.error) this.audio.load();
    try {
      await this.audio.play();
    } catch (error) {
      // NotAllowedError means the browser wants a click first, so the button goes back to Play.
      if (error.name === "NotAllowedError") this.dispatch("pause");
      else if (error.name !== "AbortError") this.dispatch("error");
    }
  }

  // An element stays in Web Audio for good, so leaving it needs a new element at the same place in the song.
  copyAudio() {
    const old = this.audio;
    const audio = this.makeAudio();
    const time = old.currentTime;
    audio.src = old.src;
    if (time) audio.addEventListener("loadedmetadata", () => (audio.currentTime = time), { once: true });
    old.pause();
    return audio;
  }

  // On a phone, called when the finger leaves the dial, because only a tap may start Web Audio or a new element.
  async applyAge() {
    if (!PHONE) return;
    if (this.age > 0 && !this.routed) {
      // The song must not enter Web Audio before that runs, or it would go silent.
      this.ctx ??= new AudioContext();
      await Promise.race([this.ctx.resume(), new Promise((done) => setTimeout(done, 800))]).catch(() => {});
      if (this.ctx.state === "running" && this.age > 0) this.ensureGraph();
    } else if (this.age === 0 && this.routed && this.playing) {
      this.audio = this.copyAudio();
      this.play();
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

  // True when the current element plays through Web Audio.
  get routed() {
    return this.routedAudio === this.audio;
  }

  // Created on the first play, because browsers allow audio only after a user gesture.
  ensureGraph() {
    if (this.routed) return;
    const ctx = (this.ctx ??= new AudioContext());
    if (!this.analyser) this.buildGraph(ctx);
    this.source?.disconnect();
    this.source = ctx.createMediaElementSource(this.audio);
    this.routedAudio = this.audio;
    this.source.connect(this.direct);
    this.source.connect(this.split);
    this.setAge(this.age);
  }

  buildGraph(ctx) {
    // A new gain is at 1, so a tape effect that starts there would sound until its first fade ends.
    const silent = () => {
      const g = ctx.createGain();
      g.gain.value = 0;
      return g;
    };

    // Stereo width: 1 = full stereo, 0 = mono.
    const split = (this.split = ctx.createChannelSplitter(2));
    const merge = ctx.createChannelMerger(2);
    this.width = {};
    for (const [from, to, key] of [[0, 0, "same"], [1, 1, "same"], [0, 1, "cross"], [1, 0, "cross"]]) {
      const g = ctx.createGain();
      g.gain.value = key === "same" ? 1 : 0;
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
    this.wow = silent();
    this.flutter = silent();
    for (const [freq, depth] of [[0.55, this.wow], [6.3, this.flutter]]) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = freq;
      lfo.connect(depth).connect(wobble.delayTime);
      lfo.start();
    }

    // Clean and saturated copies with the same latency, blended by the dial.
    this.clean = ctx.createGain();
    this.dirty = silent();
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
    this.hiss = silent();
    hissSource.connect(hissShape).connect(this.hiss);
    hissSource.start();

    this.tape = silent();
    this.direct = ctx.createGain();
    this.analyser = Object.assign(ctx.createAnalyser(), { fftSize: 2048, smoothingTimeConstant: 0.8 });

    this.direct.connect(this.analyser);
    merge.connect(this.highpass).connect(this.lowpass).connect(wobble);
    wobble.connect(this.clean).connect(this.tape);
    wobble.connect(shaper).connect(this.dirty).connect(this.tape);
    this.hiss.connect(this.tape);
    this.tape.connect(this.analyser).connect(ctx.destination);

    this.time = new Uint8Array(this.analyser.fftSize);
    this.freq = new Uint8Array(this.analyser.frequencyBinCount);
  }

  // 0 = the new master, 1 = a worn cassette.
  setAge(t) {
    this.age = t;
    if (!this.analyser) return;
    const now = this.ctx.currentTime;
    const ramp = (param, value) => param.setTargetAtTime(value, now, 0.04);
    ramp(this.direct.gain, t === 0 ? 1 : 0);
    ramp(this.tape.gain, t === 0 ? 0 : 1);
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

  // Loudness of the current signal, 0 to 1, and the waveform/spectrum for drawing.
  levels() {
    if (!this.playing) return null;
    if (!this.routed) return this.storedLevels();
    this.analyser.getByteTimeDomainData(this.time);
    this.analyser.getByteFrequencyData(this.freq);
    let sum = 0;
    for (const v of this.time) sum += ((v - 128) / 128) ** 2;
    let bass = 0;
    for (let i = 1; i < 12; i++) bass += this.freq[i];
    return { rms: Math.sqrt(sum / this.time.length), bass: bass / (11 * 255), time: this.time, freq: this.freq };
  }

  // Fetched when a recording plays. Without the data the pictures only rest, so a failure is not reported.
  async loadLevels() {
    const src = this.recording?.src ?? this.track.src;
    if (this.stored?.src === src) return;
    const stored = (this.stored = { src, data: null });
    try {
      const response = await fetch(src.replace("media/", "media/levels/").replace(".mp3", ".bin"));
      if (response.ok) stored.data = new Uint8Array(await response.arrayBuffer());
    } catch {
      // Offline. The song itself still plays.
    }
  }

  // The same shape as levels(), from the stored data.
  storedLevels() {
    const data = this.stored?.data;
    if (!data) return null;
    const size = 2 + LEVELS.bands;
    const at = Math.min(this.audio.currentTime * LEVELS.fps, data.length / size - 1);
    const i = Math.floor(at);
    const value = (k) => {
      const a = data[i * size + k];
      return a + ((data[(i + 1) * size + k] ?? a) - a) * (at - i);
    };
    const out = (this.drawn ??= { time: new Uint8Array(512), freq: new Uint8Array(1024) });
    const perBand = (LEVELS.topBin - 2) / LEVELS.bands;
    for (let bin = 2; bin <= LEVELS.topBin; bin++) out.freq[bin] = value(2 + Math.min(LEVELS.bands - 1, Math.floor((bin - 2) / perBand)));
    const rms = value(0) / 255;
    // A wave of the right size for the tape. Its shape is only for show.
    const t = this.audio.currentTime;
    for (let n = 0; n < out.time.length; n++) {
      const x = n / out.time.length;
      out.time[n] = 128 + 127 * rms * (Math.sin(x * 41 + t * 23) + 0.6 * Math.sin(x * 97 - t * 31) + 0.4 * Math.sin(x * 173 + t * 47)) * 0.8;
    }
    return { rms, bass: value(1) / 255, time: out.time, freq: out.freq };
  }
}
