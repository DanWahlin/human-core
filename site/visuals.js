// The two moving pictures: the voice signal on the cover, and the cassette.

const AMBER = "255, 169, 77";
const BLUE = "91, 155, 255";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// Where things are in the square cover art, as fractions of its width and height (measured from the image).
const MOUTH = { u: 0.322, v: 0.49 };
const WAVE_START = 0.115;
const HEAD = { u: 0.5, v: 0.4 };
// The open space inside the head outline, where the name goes.
const CORE = { u: 0.535, v: 0.375 };
// The part that must always show: from the start of the voice wave to the back of the head,
// and from the top of the head to the bottom of the cassette. Below it is only the floor.
const CONTENT = { u0: 0.1, u1: 0.74, v0: 0.21, v1: 0.89 };
const HEAD_CENTER_U = 0.51;
// The wide backdrop, in the same units: the art's wall and table, continued past its edges (tools/wide-scene.py).
const SCENE = { u0: -1.7, u1: 2.7, v0: -0.3, v1: 1.6 };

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
    this.level = 0;
    this.bass = 0;
    this.sparks = [];
    this.visible = true;
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(canvas);
    ro.observe(text);
    new IntersectionObserver(([entry]) => (this.visible = entry.isIntersecting)).observe(canvas);
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.layoutArt();
  }

  // Size the art so the head and cassette fill the space above the title, with the head on the
  // page's centre line. On narrow screens the art is limited by the width and moves right just
  // enough to keep the start of the voice wave on screen.
  layoutArt() {
    const { w, h } = this;
    const c = CONTENT;
    const top = h * 0.03;
    const room = Math.max(0, this.text.offsetTop - top - h * 0.02);
    const s = Math.min(room / (c.v1 - c.v0), (w * 0.96) / (c.u1 - c.u0));
    const ox = Math.min(Math.max(w / 2 - HEAD_CENTER_U * s, w * 0.02 - c.u0 * s), w * 0.98 - c.u1 * s);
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

  frame(dt, t, lv) {
    if (!this.visible || !this.s) return;
    const ease = 1 - Math.exp(-dt * 10);
    this.level += ((lv ? Math.min(1, lv.rms * 3.2) : 0) - this.level) * ease;
    this.bass += ((lv ? lv.bass : 0) - this.bass) * ease;

    const c = this.ctx;
    c.clearRect(0, 0, this.w, this.h);
    c.globalCompositeOperation = "lighter";

    // The head breathes with the low end.
    const [hx, hy] = this.at(HEAD.u, HEAD.v);
    const glow = c.createRadialGradient(hx, hy, 0, hx, hy, this.s * 0.32);
    glow.addColorStop(0, `rgba(${BLUE}, ${0.16 * this.bass ** 1.5})`);
    glow.addColorStop(1, `rgba(${BLUE}, 0)`);
    c.fillStyle = glow;
    c.fillRect(0, 0, this.w, this.h);

    // The voice wave from the mouth.
    const [mx, my] = this.at(MOUTH.u, MOUTH.v);
    const [sx] = this.at(WAVE_START, MOUTH.v);
    const bars = 64;
    const idle = reducedMotion.matches ? 0 : 0.12 + 0.06 * Math.sin(t * 1.7);
    c.shadowColor = `rgba(${AMBER}, 0.9)`;
    c.shadowBlur = 10;
    c.lineCap = "round";
    for (let i = 0; i < bars; i++) {
      const f = i / (bars - 1);
      const x = sx + (mx - sx) * f;
      const envelope = Math.sin(Math.PI * Math.min(1, f * 1.08)) ** 1.4;
      const bin = lv ? lv.freq[2 + Math.floor((1 - f) ** 1.6 * 180)] / 255 : 0;
      const jitter = reducedMotion.matches ? 1 : 0.75 + 0.25 * Math.sin(t * 9 + i * 1.7);
      const amp = this.s * 0.045 * envelope * (idle * jitter + bin * this.level * 1.6);
      if (amp < 0.4) continue;
      c.strokeStyle = `rgba(${AMBER}, ${0.25 + 0.6 * Math.min(1, amp / (this.s * 0.02))})`;
      c.lineWidth = Math.max(1, this.s * 0.0016);
      c.beginPath();
      c.moveTo(x, my - amp);
      c.lineTo(x, my + amp);
      c.stroke();
    }

    // Sparks leave the mouth and drift into yesterday.
    if (!reducedMotion.matches) {
      if (lv && Math.random() < this.level * 1.4) {
        this.sparks.push({ x: mx - 6, y: my + (Math.random() - 0.5) * this.s * 0.02, vx: -(40 + Math.random() * 120), vy: (Math.random() - 0.5) * 18, life: 1 });
      }
      c.shadowBlur = 8;
      for (const p of this.sparks) {
        p.x += p.vx * dt;
        p.y += p.vy * dt + Math.sin(t * 3 + p.x * 0.05) * 0.3;
        p.life -= dt * 0.55;
        c.fillStyle = `rgba(${AMBER}, ${Math.max(0, p.life) * 0.9})`;
        c.beginPath();
        c.arc(p.x, p.y, 1.4 + p.life, 0, Math.PI * 2);
        c.fill();
      }
      this.sparks = this.sparks.filter((p) => p.life > 0 && p.x > -10);
    }
    c.shadowBlur = 0;
    c.globalCompositeOperation = "source-over";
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
    this.signal = this.q("[data-tape-signal]");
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

  frame(dt, t, lv) {
    const p = this.sideProgress();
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
    this.signal.setAttribute("points", pts.join(" "));
    this.signal.style.opacity = lv ? 1 : 0.35;
    return p;
  }
}
