// The two moving pictures: the voice signal on the cover, and the cassette.

const AMBER = "255, 169, 77";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// Where things are in the square cover art, as fractions of its width and height (measured from the image).
export const MOUTH = { u: 0.322, v: 0.4985 };
const WAVE_START = 0.115;
// The first words, in the rhythm of "A voice came from yes-ter-day": [seconds, strength] of each syllable.
export const SYLLABLES = [[0, 0.55], [0.2, 1], [0.48, 0.75], [0.7, 0.5], [0.92, 1], [1.12, 0.6], [1.3, 0.9]];
// After the first words, the live wave comes up between these times (seconds).
const LIVE_FROM = 1.8;
const LIVE_FULL = 3;
const HEAD = { u: 0.5, v: 0.4 };
// The open space inside the head outline, where the name goes.
const CORE = { u: 0.535, v: 0.375 };
// The part that must always show: from the start of the voice wave to the back of the head,
// and from the top of the head to the bottom of the cassette. Below it is only the floor.
const CONTENT = { u0: 0.1, u1: 0.74, v0: 0.21, v1: 0.89 };
const HEAD_CENTER_U = 0.51;
// On wide screens the head and the title go side by side, which also fits a phone on its side. The same test is in styles.css.
const sideBySide = matchMedia("(min-width: 560px) and (min-aspect-ratio: 5/4)");
const MAX_GAP = 0.4; // between the head and the title, as a share of the picture's width
// The wide backdrop, in the same units: the art's wall and table, continued past its edges (tools/wide-scene.py).
const SCENE = { u0: -1.7, u1: 2.7, v0: -0.3, v1: 1.6 };

// The voice wave's canvas covers only the wave: this far above and below the mouth, as a share of the art,
// and this many pixels to the left of the mouth for the sparks.
const WAVE_REACH = 0.1;
const SPARK_REACH = 300;
const BARS = 64;
const TRAVEL = 0.9; // seconds for a sound to go from the mouth to the end of the wave
// Each bar has its own height, so that the wave looks like a voice and not like a fence.
const BAR_SHAPE = Array.from({ length: BARS }, (_, i) => 0.3 + 0.7 * Math.abs(Math.sin(i * 12.9898) * Math.cos(i * 4.1)));
const GLOW = 18; // room around a drawn shape for its glow, in CSS pixels

// A shape with its glow, drawn once and then copied. Blurring every bar in every frame is far too slow on a tablet.
function glowing(width, height, scale, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((width + 2 * GLOW) * scale);
  canvas.height = Math.ceil((height + 2 * GLOW) * scale);
  const c = canvas.getContext("2d");
  c.scale(scale, scale);
  c.translate(GLOW, GLOW);
  c.fillStyle = `rgb(${AMBER})`;
  c.shadowColor = `rgba(${AMBER}, 0.9)`;
  c.shadowBlur = 10; // in real pixels, as on the canvas before
  draw(c);
  return canvas;
}

export class HeroSignal {
  constructor(canvas, deck, { art, scene, text }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.deck = deck;
    this.art = art;
    this.scene = scene;
    // Shown when it has loaded, so it fades in and never appears in pieces.
    const loaded = () => scene.classList.add("is-loaded");
    scene.decode().then(loaded, () => {});
    this.text = text;
    this.hero = canvas.parentElement;
    this.glow = this.hero.querySelector(".hero-glow");
    this.level = 0;
    this.bass = 0;
    this.average = 0;
    this.sound = new Float32Array(BARS + 1); // the last sounds, from the mouth outward
    this.moved = 0;
    this.spoken = Infinity; // seconds since the first words started
    this.sparks = [];
    this.visible = true;
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(text);
    ro.observe(this.hero);
    // A section that only touches the edge of the screen counts as intersecting, so check the visible part.
    new IntersectionObserver((entries) => (this.visible = entries.at(-1).intersectionRatio > 0), { threshold: [0, 0.01] }).observe(this.hero);
  }

  resize() {
    this.w = this.hero.clientWidth;
    this.h = this.hero.clientHeight;
    this.layoutArt();
    this.layoutSignal();
  }

  layoutSignal() {
    const scale = Math.min(devicePixelRatio || 1, 2);
    const [mx, my] = this.at(MOUTH.u, MOUTH.v);
    const [sx] = this.at(WAVE_START, MOUTH.v);
    const left = Math.floor(Math.max(0, Math.min(sx - GLOW, mx - SPARK_REACH)));
    const reach = this.s * WAVE_REACH + GLOW;
    const top = Math.floor(my - reach);
    const width = Math.ceil(mx + GLOW - left);
    const height = Math.ceil(reach * 2);
    Object.assign(this.canvas, { width: Math.round(width * scale), height: Math.round(height * scale) });
    Object.assign(this.canvas.style, { width: `${width}px`, height: `${height}px`, transform: `translate(${left}px, ${top}px)` });
    this.ctx.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
    this.area = { left, top, width, height };

    const r = this.s * 0.32;
    const [hx, hy] = this.at(HEAD.u, HEAD.v);
    Object.assign(this.glow.style, { width: `${2 * r}px`, height: `${2 * r}px`, transform: `translate(${hx - r}px, ${hy - r}px)` });

    this.barWidth = Math.max(1, this.s * 0.0016);
    this.barHeight = this.s * 0.06;
    this.bar = glowing(this.barWidth, this.barHeight, scale, (c) => c.fillRect(0, 0, this.barWidth, this.barHeight));
    this.spark = glowing(4, 4, scale, (c) => {
      c.beginPath();
      c.arc(2, 2, 2, 0, Math.PI * 2);
      c.fill();
    });
  }

  // Size the art so the head and cassette fill the space above the title, with the head on the
  // page's centre line. On narrow screens the art is limited by the width and moves right just
  // enough to keep the start of the voice wave on screen. Side by side, the margin to the left of the wave, the gap
  // to the title, and the margin to the right of the title are equal. Very wide screens keep the pair together.
  layoutArt() {
    const { w, h } = this;
    const c = CONTENT;
    const top = h * 0.03;
    const beside = sideBySide.matches;
    const room = beside ? h * 0.9 : Math.max(0, this.text.offsetTop - top - h * 0.02);
    const width = beside ? w / 2 : w;
    const s = Math.min(room / (c.v1 - c.v0), (width * 0.96) / (c.u1 - c.u0));
    let ox;
    if (beside) {
      const picture = (c.u1 - c.u0) * s;
      const title = this.text.offsetWidth;
      const free = Math.max(0, w - picture - title);
      const gap = Math.min(free / 3, picture * MAX_GAP);
      const margin = (free - gap) / 2;
      ox = margin - c.u0 * s;
      this.hero.style.setProperty("--title-x", `${margin + picture + gap}px`);
    } else {
      ox = Math.min(Math.max(w / 2 - HEAD_CENTER_U * s, w * 0.02 - c.u0 * s), w * 0.98 - c.u1 * s);
    }
    const oy = top + (room - (c.v1 - c.v0) * s) / 2 - c.v0 * s;
    Object.assign(this, { s, ox, oy });
    Object.assign(this.art.style, { width: `${s}px`, height: `${s}px`, translate: `${ox}px ${oy}px` });
    const b = SCENE;
    Object.assign(this.scene.style, {
      width: `${(b.u1 - b.u0) * s}px`,
      height: `${(b.v1 - b.v0) * s}px`,
      translate: `${ox + b.u0 * s}px ${oy + b.v0 * s}px`,
    });
    this.hero.style.setProperty("--art-s", `${s}px`);
    this.hero.style.setProperty("--core-x", `${ox + CORE.u * s}px`);
    this.hero.style.setProperty("--core-y", `${oy + CORE.v * s}px`);
    this.art.classList.add("is-ready");
    this.scene.classList.add("is-ready");
    this.hero.querySelector(".wordmark")?.classList.add("is-ready");
  }

  at(u, v) {
    return [this.ox + u * this.s, this.oy + v * this.s];
  }

  // Called when the first words start (see intro.js), which draw their own wave. This adds the sparks.
  speak() {
    this.spoken = 0;
  }

  // Loudness now, or a quiet murmur in phrases while nothing plays.
  voiceNow(t, lv) {
    if (reducedMotion.matches) return lv ? this.level : 0;
    if (!lv) return 0.36 * (0.4 + 0.6 * Math.max(0, Math.sin(t * 1.3))) * (0.55 + 0.45 * Math.sin(t * 8.3)) * (0.75 + 0.25 * Math.sin(t * 3.1));
    return this.level * Math.min(1.7, (lv.rms / Math.max(this.average, 0.02)) ** 2);
  }

  addSpark(speed) {
    const [mx, my] = this.at(MOUTH.u, MOUTH.v);
    this.sparks.push({ x: mx - 6, y: my + (Math.random() - 0.5) * this.s * 0.02, vx: -(40 + Math.random() * 120) * speed, vy: (Math.random() - 0.5) * 18 * speed, life: 1 });
  }

  frame(dt, t, lv) {
    if (!this.visible || !this.s) return;
    const ease = 1 - Math.exp(-dt * 10);
    this.level += ((lv ? Math.min(1, lv.rms * 3.2) : 0) - this.level) * ease;
    this.bass += ((lv ? lv.bass : 0) - this.bass) * ease;
    this.average += ((lv ? lv.rms : 0) - this.average) * (1 - Math.exp(-dt * 1.5));

    // Each sound starts at the mouth and moves away from it.
    this.moved += (dt * BARS) / TRAVEL;
    const steps = Math.min(BARS, Math.floor(this.moved));
    this.moved %= 1;
    if (steps) {
      this.sound.copyWithin(steps, 0);
      this.sound.fill(this.voiceNow(t, lv), 0, steps);
    }
    const before = this.spoken;
    this.spoken += dt;
    const live = Math.min(1, Math.max(0, (this.spoken - LIVE_FROM) / (LIVE_FULL - LIVE_FROM)));

    // The head breathes with the low end.
    const breath = (0.16 * this.bass ** 1.5).toFixed(3);
    if (breath !== this.breath) this.glow.style.opacity = this.breath = breath;

    const c = this.ctx;
    const { left, top, width, height } = this.area;
    c.clearRect(left, top, width, height);
    c.globalCompositeOperation = "lighter";

    // The voice wave from the mouth.
    const [mx, my] = this.at(MOUTH.u, MOUTH.v);
    const [sx] = this.at(WAVE_START, MOUTH.v);
    for (let i = 0; i < BARS; i++) {
      const f = i / (BARS - 1);
      const x = sx + (mx - sx) * f;
      const envelope = Math.sin(Math.PI * Math.min(1, f * 1.08)) ** 1.4;
      const bin = lv ? lv.freq[2 + Math.floor((1 - f) ** 1.6 * 180)] / 255 : 0;
      const age = BARS - 1 - i; // steps since this sound left the mouth
      const said = this.sound[age + 1] + (this.sound[age] - this.sound[age + 1]) * this.moved;
      const amp = this.s * 0.045 * envelope * live * said * BAR_SHAPE[i] * (lv ? 2.2 * bin : 1);
      if (!(amp >= 0.4)) continue;
      c.globalAlpha = 0.25 + 0.6 * Math.min(1, amp / (this.s * 0.02));
      this.drawBar(x, my, amp);
    }

    // Sparks leave the mouth and drift into yesterday.
    if (!reducedMotion.matches) {
      if (lv && Math.random() < this.level * 1.4 * Math.min(2, dt * 60)) this.addSpark(1);
      for (const [when, strength] of SYLLABLES) {
        if (before <= when && this.spoken > when) for (let n = 0; n < strength * 7; n++) this.addSpark(1 + Math.random() * 1.4);
      }
      for (const p of this.sparks) {
        p.x += p.vx * dt;
        p.y += p.vy * dt + Math.sin(t * 3 + p.x * 0.05) * 18 * dt;
        p.life -= dt * 0.55;
        const size = (4 + 2 * GLOW) * ((1.4 + p.life) / 2);
        c.globalAlpha = Math.max(0, p.life) * 0.9;
        c.drawImage(this.spark, p.x - size / 2, p.y - size / 2, size, size);
      }
      this.sparks = this.sparks.filter((p) => p.life > 0 && p.x > -10);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }

  // The ends of the ready-made bar keep their shape, and only the middle stretches to the height needed.
  drawBar(x, y, amp) {
    const c = this.ctx;
    const k = this.bar.height / (this.barHeight + 2 * GLOW);
    const w = this.bar.width / k;
    const end = GLOW + Math.min(amp, this.barHeight / 2);
    const middle = 2 * (GLOW + amp) - 2 * end;
    const px = x - w / 2;
    const py = y - amp - GLOW;
    c.drawImage(this.bar, 0, 0, this.bar.width, end * k, px, py, w, end);
    if (middle > 0) c.drawImage(this.bar, 0, this.bar.height / 2, this.bar.width, 1, px, py + end, w, middle);
    c.drawImage(this.bar, 0, this.bar.height - end * k, this.bar.width, end * k, px, py + end + middle, w, end);
  }
}

// Cassette geometry in SVG units, matching index.html. A full reel (max) still fits the 104-unit window.
const REEL = { left: [232, 174], right: [408, 174], min: 26, max: 50 };
// The tape runs along the bottom of the shell, seen through the openings in the lower plate.
const GUIDE_Y = 350;
const GUIDE_X = [150, 490];
const WAVE_HEIGHT = 10;
const TAPE_SPEED = 46;

export class Cassette {
  constructor(svg, deck) {
    this.deck = deck;
    this.q = (sel) => svg.querySelector(sel);
    this.packs = { left: this.q('[data-pack="left"]'), right: this.q('[data-pack="right"]') };
    this.hubs = { left: this.q('[data-hub="left"]'), right: this.q('[data-hub="right"]') };
    this.tape = this.q("[data-tape]");
    this.signals = [...svg.querySelectorAll("[data-tape-signal]")]; // the glow and the line
    this.visible = true;
    new IntersectionObserver((entries) => (this.visible = entries.at(-1).isIntersecting)).observe(svg);
    this.angle = { left: 0, right: 0 };
    // Running total of each side, so the tape moves from reel to reel across a whole side.
    this.sides = {};
    for (const track of deck.tracks) {
      const side = (this.sides[track.side] ??= { total: 0 });
      track.sideStart = side.total;
      side.total += track.seconds;
    }
  }

  sideProgress() {
    const track = this.deck.track;
    if (this.deck.recording) return 0.5;
    const now = Math.min(this.deck.audio.currentTime || 0, track.seconds);
    return (track.sideStart + now) / this.sides[track.side].total;
  }

  // Draws only what can have changed: every frame while it plays, and otherwise only when the place on the tape moves.
  frame(dt, lv) {
    if (!this.visible) return null;
    const p = this.sideProgress();
    const still = !lv && p === this.drawn;
    this.drawn = lv ? -1 : p;
    if (still) return p;
    const area = (share) => Math.sqrt(REEL.min ** 2 + (REEL.max ** 2 - REEL.min ** 2) * share);
    const r = { left: area(1 - p), right: area(p) };
    const spinning = this.deck.playing && !reducedMotion.matches;
    for (const side of ["left", "right"]) {
      this.packs[side].setAttribute("r", r[side].toFixed(2));
      if (spinning) this.angle[side] = (this.angle[side] + (TAPE_SPEED * dt * 180) / (Math.PI * r[side])) % 360;
      const [cx, cy] = REEL[side];
      this.hubs[side].setAttribute("transform", `translate(${cx} ${cy}) rotate(${this.angle[side].toFixed(1)})`);
    }

    const [lx, ly] = REEL.left;
    const [rx, ry] = REEL.right;
    this.tape.setAttribute("d",
      `M${(lx - r.left * 0.9).toFixed(1)} ${(ly + r.left * 0.44).toFixed(1)} L${GUIDE_X[0]} ${GUIDE_Y} ` +
      `M${GUIDE_X[1]} ${GUIDE_Y} L${(rx + r.right * 0.9).toFixed(1)} ${(ry + r.right * 0.44).toFixed(1)}`);

    // The stretch of tape across the head carries the live waveform.
    const n = 90;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const x = GUIDE_X[0] + (GUIDE_X[1] - GUIDE_X[0]) * f;
      const taper = Math.sin(Math.PI * f);
      const v = lv ? (lv.time[Math.floor(f * (lv.time.length - 1))] - 128) / 128 : 0;
      const y = GUIDE_Y + v * WAVE_HEIGHT * taper;
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    const line = pts.join(" ");
    for (const signal of this.signals) {
      signal.setAttribute("points", line);
      signal.style.opacity = lv ? 1 : 0.35;
    }
    return p;
  }
}
