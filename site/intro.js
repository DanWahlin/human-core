// The opening: at first there is only the cassette. Then the tape flies out of both reels and forms
// the head, and the head speaks: the voice wave leaves the mouth in syllables, and the same voice becomes the name.
// The art behind shows only the cassette, and a canvas draws the tape and the voice over it, using a map that says
// when each pixel of tape appears; see tools/tape-intro.py.
// Without WebGL, or with reduced motion, the full art simply shows.

import { MOUTH, SYLLABLES } from "./visuals.js";

// Small screens and touch screens get the smaller art, as in styles.css.
const small = matchMedia("(pointer: coarse), (max-width: 700px)").matches;
const FILES = { full: `media/hero-full${small ? "-small" : ""}.webp`, order: "media/tape-map.png" };
// The part of the art that the tape and the wave use, as fractions of it. The canvas covers only this part.
const AREA = { u: 0.05, v: 0.17, w: 0.71, h: 0.65 };
const MAX_SCALE = small ? 1.25 : 2; // canvas pixels per CSS pixel
// The tape starts this long after the cassette has fully faded in. The fade length itself is read
// from the .hero-art opacity transition in styles.css, so the two cannot drift apart.
const PAUSE_AFTER_FADE = 0.15;
// The map puts the tape at 0.02 to 0.84 and the wave at 0.87 to 1, so at TAPE_END the head is complete and silent.
const TAPE_SECONDS = 2.5;
const TAPE_END = 0.865;
const VOICE_SECONDS = 2.3; // from the first syllable until the wave rests in its place
const FADE_OUT = 600;
const LOAD_LIMIT = 4000;

const VERTEX = `
attribute vec2 pos;
varying vec2 uv;
uniform vec4 area;
void main() { uv = area.xy + (vec2(pos.x, -pos.y) * 0.5 + 0.5) * area.zw; gl_Position = vec4(pos, 0.0, 1.0); }`;

// Colours are multiplied by their alpha, which is what the page expects from a canvas.
const FRAGMENT = `
precision mediump float;
varying vec2 uv;
uniform sampler2D full, order;
uniform float t;
uniform float voice; // seconds since the first syllable; negative while the light gathers at the lips
uniform vec2 mouth;
uniform vec2 beats[BEATS]; // time and strength of each syllable
const float REACH = 0.235; // from the mouth to the far end of the wave

// How strong the voice is at a place the sound needs "delay" seconds to reach.
float said(float delay) {
  float sum = 0.0;
  for (int i = 0; i < BEATS; i++) {
    float x = (voice - delay - beats[i].x - 0.06) / 0.075;
    sum += beats[i].y * exp(-x * x);
  }
  return sum;
}

vec3 speech(vec2 p, float rest) {
  vec3 light = vec3(0.0);
  float r = length(p);
  // The lips glow with each syllable, and a little just before the first.
  float breath = smoothstep(-0.35, 0.0, voice) * (1.0 - smoothstep(0.0, 0.3, voice));
  light += vec3(1.0, 0.66, 0.3) * exp(-r * r / 0.00022) * (0.8 * breath + 0.9 * said(0.0));
  if (p.x > 0.0 || voice < 0.0) return light;

  // The wave slides out of the mouth, its far end first. Each syllable makes it swell as it passes.
  float d = -p.x / REACH;
  float sent = 1.0 - pow(1.0 - clamp(voice / 1.35, 0.0, 1.0), 2.0);
  float from = d + 1.0 - sent;
  if (from < 1.0 && abs(p.y) < 0.12) {
    float swell = said(d * 0.5);
    float tall = mix(0.3 + 3.0 * swell, 1.0, rest);
    vec3 wave = texture2D(full, mouth + vec2(-from * REACH, p.y / tall)).rgb;
    wave = max(wave - vec3(0.07, 0.09, 0.15), 0.0) * (1.0 + 1.1 * swell * (1.0 - rest));
    light += wave * smoothstep(0.0, 0.05, d) * step(abs(p.y / tall), 0.05);
  }

  // Each syllable also sends out a thin ring of sound, which fades as it grows.
  if (r < 0.27) {
    float fan = pow(max(-p.x / max(r, 0.0001), 0.0), 2.5);
    for (int i = 0; i < BEATS; i++) {
      float age = voice - beats[i].x;
      if (age > 0.0 && age < 0.95) {
        float x = (r - 0.012 - age * 0.27) / (0.0014 + 0.003 * age);
        float fade = 1.0 - age / 0.95;
        light += vec3(1.0, 0.62, 0.26) * exp(-x * x) * fade * fade * fan * beats[i].y * 0.8;
      }
    }
  }
  return light;
}

void main() {
  vec4 a = texture2D(full, uv);
  float d = texture2D(order, uv).r;
  float shown = step(0.006, d) * (1.0 - smoothstep(t - 0.025, t, d));
  // A hot spot at the leading end of each strand, only on the tape itself, gone as the strands meet.
  float tape = clamp((dot(a.rgb, vec3(0.3, 0.5, 0.2)) - 0.06) * 6.0, 0.0, 1.0) * step(0.006, d);
  float tip = exp(-pow((d - t + 0.01) / 0.012, 2.0)) * tape * (1.0 - smoothstep(0.8, 0.86, t));
  // At rest, the wave is exactly the one in the art.
  float rest = smoothstep(1.5, 2.2, voice);
  shown = max(shown, step(0.867, d) * rest);
  vec3 light = voice > -0.35 ? speech(uv - mouth, rest) * (1.0 - rest) : vec3(0.0);
  // Safari does not draw light that has no opacity of its own.
  light = min(light, 1.0);
  float glow = max(light.r, max(light.g, light.b));
  gl_FragColor = vec4(a.rgb * shown + tip * 0.9 * vec3(1.0, 0.62, 0.25) + light, max(max(a.a * shown, tip * 0.9), glow));
}`;

// How far along the map the tape is: fast out of the reels, slowing as it arrives.
function progress(seconds) {
  const x = Math.min(1, Math.max(0, seconds / TAPE_SECONDS));
  return TAPE_END * (1 - (1 - x) ** 2);
}

// Decoded away from the main thread, so the page does not stop while it happens.
async function load(src, options) {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`${src}: ${response.status}`);
  return createImageBitmap(await response.blob(), options);
}

// On a slow connection, skip the intro rather than keep the title waiting.
const tooSlow = () => new Promise((_, reject) => setTimeout(() => reject(new Error("intro images too slow")), LOAD_LIMIT));

function shader(gl, type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function texture(gl, unit, img) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
}

// One letter in its own box, with a bar of sound that opens into it. The animations are in styles.css.
function letterBox(letter, vars) {
  const box = Object.assign(document.createElement("span"), { className: "letter" });
  for (const [name, value] of Object.entries(vars)) box.style.setProperty(name, value);
  box.append(document.createElement("i"), Object.assign(document.createElement("b"), { textContent: letter }));
  return box;
}

// Shows the letters in place of the text. Screen readers still get the whole words.
function showLetters(element, nodes) {
  const letters = document.createElement("span");
  letters.setAttribute("aria-hidden", "true");
  letters.append(...nodes);
  element.replaceChildren(Object.assign(document.createElement("span"), { className: "visually-hidden", textContent: element.textContent }), letters);
}

// The name: the voice enters the head at the mouth, and its bars become the letters.
export function splitName(wordmark) {
  let order = 0;
  for (const word of wordmark.querySelectorAll(".human, .core")) {
    const text = [...word.textContent];
    showLetters(word, text.map((letter, i) => letterBox(letter, { "--order": order++, "--from-middle": i - (text.length - 1) / 2 })));
  }
}

// The title: these are the words that the head says, so each syllable appears when it is spoken.
export function splitTitle(title) {
  let syllable = 0;
  for (const line of [...title.children]) {
    const nodes = line.textContent.replace("Yesterday", "Yes|ter|day").split(/([ |])/).flatMap((part) => {
      if (part === "|") return [];
      if (part === " ") return [" "];
      const [when] = SYLLABLES[syllable++];
      return [...part].map((letter, i) => letterBox(letter, { "--said": `${when}s`, "--order": i }));
    });
    showLetters(line, nodes);
  }
}

// index.html sets both classes before the first paint. "before-voice" hides the name and the title until the head speaks, and
// "tape-intro" keeps the art behind without its tape. Both go at once when the intro is skipped.
const { classList } = document.documentElement;
const startVoice = () => classList.remove("before-voice");
const endIntro = () => classList.remove("tape-intro", "before-voice");

// Waits until the art starts to fade in, and returns that time.
const artShown = (art) => new Promise((done) => {
  const check = (now) => (art.classList.contains("is-ready") ? done(now) : requestAnimationFrame(check));
  requestAnimationFrame(check);
});

// Seconds the art takes to fade in, from its CSS opacity transition (0 if it has none).
function fadeSeconds(art) {
  const style = getComputedStyle(art);
  const props = style.transitionProperty.split(",").map((x) => x.trim());
  const times = (list) => list.split(",").map((x) => parseFloat(x) * (x.trim().endsWith("ms") ? 0.001 : 1));
  const durations = times(style.transitionDuration);
  const delays = times(style.transitionDelay);
  const i = props.findIndex((x) => x === "opacity" || x === "all");
  return i < 0 ? 0 : durations[i % durations.length] + delays[i % delays.length];
}

// Calls onVoice when the head starts to speak (not when the intro is skipped).
export async function playTapeIntro(art, onVoice) {
  if (!classList.contains("tape-intro")) return;
  const canvas = Object.assign(document.createElement("canvas"), { className: "hero-intro" });
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return endIntro();
  let images;
  try {
    // The map holds numbers, not colours, so it must not be colour-corrected.
    images = await Promise.race([tooSlow(), Promise.all([load(FILES.full, { premultiplyAlpha: "premultiply" }), load(FILES.order, { colorSpaceConversion: "none" })])]);
    if (Math.max(...images.map((i) => i.width)) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw new Error("art too large");
  } catch {
    return endIntro();
  }

  const program = gl.createProgram();
  gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, `#define BEATS ${SYLLABLES.length}\n${FRAGMENT}`));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, "pos");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  ["full", "order"].forEach((name, i) => {
    texture(gl, i, images[i]);
    images[i].close();
    gl.uniform1i(gl.getUniformLocation(program, name), i);
  });
  gl.uniform4f(gl.getUniformLocation(program, "area"), AREA.u, AREA.v, AREA.w, AREA.h);
  Object.assign(canvas.style, { left: `${AREA.u * 100}%`, top: `${AREA.v * 100}%`, width: `${AREA.w * 100}%`, height: `${AREA.h * 100}%` });
  gl.uniform2f(gl.getUniformLocation(program, "mouth"), MOUTH.u, MOUTH.v);
  gl.uniform2fv(gl.getUniformLocation(program, "beats"), SYLLABLES.flat());
  const tLoc = gl.getUniformLocation(program, "t");
  const voiceLoc = gl.getUniformLocation(program, "voice");
  art.append(canvas);

  const start = Math.max(performance.now(), (await artShown(art)) + (fadeSeconds(art) + PAUSE_AFTER_FADE) * 1000);
  await new Promise((done) => {
    const frame = (now) => {
      const scale = Math.min(devicePixelRatio || 1, MAX_SCALE);
      const width = Math.round(canvas.clientWidth * scale);
      if (width && canvas.width !== width) {
        canvas.width = width;
        canvas.height = Math.round(canvas.clientHeight * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      const seconds = (now - start) / 1000;
      const voice = seconds - TAPE_SECONDS;
      if (voice >= 0 && classList.contains("before-voice")) {
        startVoice();
        onVoice?.();
      }
      gl.uniform1f(tLoc, progress(seconds));
      gl.uniform1f(voiceLoc, voice);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (voice < VOICE_SECONDS) requestAnimationFrame(frame);
      else done();
    };
    requestAnimationFrame(frame);
  });

  // The finished frame matches the art behind it; fade the canvas out in case colours differ slightly.
  endIntro();
  canvas.classList.add("is-done");
  setTimeout(() => {
    canvas.remove();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }, FADE_OUT);
}
