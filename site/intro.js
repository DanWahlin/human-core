// The opening: at first there is only the cassette. Then the tape flies out of both reels and forms
// the head, and the voice wave leaves the mouth. Made with two copies of the cover art (with and
// without the tape) and a map that says when each pixel of tape appears; see tools/tape-intro.py.
// Without WebGL, or with reduced motion, the full art simply shows.

const FILES = { full: "media/cover-art.jpg", bare: "media/cover-art-notape.jpg", order: "media/tape-map.png" };
// The tape starts this long after the cassette has fully faded in. The fade length itself is read
// from the .hero-art opacity transition in styles.css, so the two cannot drift apart.
const PAUSE_AFTER_FADE = 0.15;
// [seconds from the start, how far along the map]. The map puts the tape at 0.02 to 0.84 and the wave at 0.87 to 1.
const KEYS = [[0, 0], [2.5, 0.85], [2.7, 0.865], [3.3, 1.04]];
const FADE_OUT = 600;

const VERTEX = `
attribute vec2 pos;
varying vec2 uv;
void main() { uv = vec2(pos.x, -pos.y) * 0.5 + 0.5; gl_Position = vec4(pos, 0.0, 1.0); }`;

const FRAGMENT = `
precision mediump float;
varying vec2 uv;
uniform sampler2D full, bare, order;
uniform float t;
void main() {
  vec3 a = texture2D(full, uv).rgb;
  vec3 b = texture2D(bare, uv).rgb;
  float d = texture2D(order, uv).r;
  float shown = 1.0 - smoothstep(t - 0.025, t, d);
  // A hot spot at the leading end of each strand, only on the tape itself, gone as the strands meet.
  float tape = clamp((dot(a, vec3(0.3, 0.5, 0.2)) - dot(b, vec3(0.3, 0.5, 0.2))) * 6.0, 0.0, 1.0);
  float tip = exp(-pow((d - t + 0.01) / 0.012, 2.0)) * tape * (1.0 - smoothstep(0.8, 0.86, t));
  gl_FragColor = vec4(mix(b, a, shown) + tip * 0.9 * vec3(1.0, 0.62, 0.25), 1.0);
}`;

function progress(seconds) {
  if (seconds <= KEYS[0][0]) return KEYS[0][1];
  for (let i = 1; i < KEYS.length; i++) {
    const [s0, v0] = KEYS[i - 1];
    const [s1, v1] = KEYS[i];
    if (seconds <= s1) {
      const x = (seconds - s0) / (s1 - s0);
      return v0 + (v1 - v0) * (1 - (1 - x) ** 2); // fast out of the reels, slowing as it arrives
    }
  }
  return KEYS.at(-1)[1];
}

const load = (src) => {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
};

function shader(gl, type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function texture(gl, unit, img, raw) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  // The map holds numbers, not colours, so it must not be colour-corrected.
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, raw ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
}

// The class is set in index.html before the first paint, and removed here when the intro ends or is skipped.
const endIntro = () => document.documentElement.classList.remove("tape-intro");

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

// Resolves when the head is complete (at once when the intro is skipped).
export async function playTapeIntro(art) {
  if (!document.documentElement.classList.contains("tape-intro")) return;
  const canvas = Object.assign(document.createElement("canvas"), { className: "hero-intro" });
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return endIntro();
  let images;
  try {
    images = await Promise.all([FILES.full, FILES.bare, FILES.order].map(load));
    if (Math.max(...images.map((i) => i.naturalWidth)) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw new Error("art too large");
  } catch {
    return endIntro();
  }

  const program = gl.createProgram();
  gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, "pos");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  ["full", "bare", "order"].forEach((name, i) => {
    texture(gl, i, images[i], name === "order");
    gl.uniform1i(gl.getUniformLocation(program, name), i);
  });
  const tLoc = gl.getUniformLocation(program, "t");
  art.append(canvas);

  const start = Math.max(performance.now(), (await artShown(art)) + (fadeSeconds(art) + PAUSE_AFTER_FADE) * 1000);
  await new Promise((done) => {
    const frame = (now) => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const size = Math.min(2048, Math.round(canvas.clientWidth * dpr));
      if (size && canvas.width !== size) canvas.width = canvas.height = size;
      gl.viewport(0, 0, canvas.width, canvas.height);
      const seconds = (now - start) / 1000;
      gl.uniform1f(tLoc, progress(seconds));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (seconds < KEYS.at(-1)[0]) requestAnimationFrame(frame);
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
