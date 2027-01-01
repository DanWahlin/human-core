import { ALBUM, STORY, MADE, TOOLS, PEOPLE, PEOPLE_INTRO, DEMO_NOTE, TRACKS } from "./tracks.js";
import { Deck, recordingUrl } from "./audio.js";
import { HeroSignal, Cassette } from "./visuals.js";
import { playTapeIntro, splitName, splitTitle } from "./intro.js";

const SEEK_STEP = 15;
const END_MARGIN = 5; // Seconds. A song saved this close to its end starts again from the beginning.
const LABEL_WIDTH = 330;
const STORY_PLACEHOLDER = "The story behind this song is coming soon.";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const pad = (n) => String(n).padStart(2, "0");
const clock = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}` : "0:00");
const songTitle = (t) => (t.feat ? `${t.title} (feat. ${t.feat})` : t.title);
const fullTitle = (t) => (t.mix ? `${songTitle(t)} (${t.mix})` : songTitle(t));
const setText = (sel, text) => $$(sel).forEach((el) => (el.textContent = text));

// Remembers the song and the position in this browser, so a refresh or a later visit continues from there.
const PLACE_KEY = "human-core-place";
const trackId = (t) => `${t.title}|${t.mix}`;
function readPlace() {
  try {
    const { id, time } = JSON.parse(localStorage.getItem(PLACE_KEY)) ?? {};
    const index = TRACKS.findIndex((t) => trackId(t) === id);
    return index < 0 ? { index: 0, time: 0 } : { index, time: Number(time) || 0 };
  } catch {
    return { index: 0, time: 0 }; // Storage is blocked or damaged.
  }
}
const place = readPlace();

const deck = new Deck(TRACKS, place.index);
const hero = new HeroSignal($(".hero-signal"), deck, { art: $(".hero-art"), scene: $(".hero-scene"), text: $(".hero-bottom") });
splitName($(".wordmark"));
splitTitle($(".hero h1"));
playTapeIntro($(".hero-art"), () => hero.speak());
const cassette = new Cassette($(".cassette"), deck);
const seek = $("[data-seek]");
let seeking = false;
let storyShown = -1;

// Turns [text](https://address) into a link, and [text](media/demos/file.mp3) into a link that plays in the deck.
// Everything else stays plain text.
function withLinks(line) {
  return line.split(/(\[[^\]]+\]\((?:https:\/\/|media\/)[^)\s]+\))/).filter(Boolean).map((part) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (!m) return part;
    const a = Object.assign(document.createElement("a"), { href: recordingUrl(m[2]), textContent: m[1] });
    if (m[2].startsWith("media/")) a.dataset.recording = m[2];
    else Object.assign(a, { target: "_blank", rel: "noopener" });
    return a;
  });
}

function trackItem(t) {
  const li = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.track = t.number - 1;
  button.innerHTML = `<span class="t-num">${pad(t.number)}</span><span class="t-name"></span><span class="t-len">${clock(t.seconds)}</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>`;
  $(".t-name", button).textContent = songTitle(t);
  if (t.mix) $(".t-name", button).append(Object.assign(document.createElement("small"), { textContent: t.mix }));
  li.append(button);
  return li;
}

function renderStatic() {
  const release = ALBUM.releaseDate
    ? `Out ${new Date(`${ALBUM.releaseDate}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`
    : "Coming soon";
  setText("[data-release]", release);
  Object.assign($("[data-follow]"), { href: ALBUM.follow.url, textContent: ALBUM.follow.text });
  setText("[data-demo-note]", DEMO_NOTE);
  $("[data-links]").replaceChildren(...ALBUM.links.map(({ name, url }) => {
    const li = document.createElement("li");
    li.append(Object.assign(document.createElement("a"), { href: url, textContent: name, rel: "noopener" }));
    return li;
  }));

  // The track list and the picker in the deck.
  for (const list of $$("[data-tracks]")) {
    list.replaceChildren(...TRACKS.filter((t) => t.side === list.dataset.tracks).map(trackItem));
  }

  $("[data-beats]").replaceChildren(...STORY.map((line, i) => {
    const p = Object.assign(document.createElement("p"), { className: `beat${i === STORY.length - 1 ? " beat-last" : ""}` });
    p.append(...withLinks(line));
    return p;
  }));

  $("[data-made]").replaceChildren(...MADE.map(({ step, text }, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="made-num">${pad(i + 1)}</span><h3></h3><p></p>`;
    $("h3", li).textContent = step;
    $("p", li).textContent = text;
    return li;
  }));

  $("[data-tools]").replaceChildren(...TOOLS.map(({ name, url, use }) => {
    const row = document.createElement("div");
    row.innerHTML = `<dt><a target="_blank" rel="noopener"></a></dt><dd></dd>`;
    Object.assign($("a", row), { href: url, textContent: name });
    $("dd", row).textContent = use;
    return row;
  }));

  setText("[data-people-intro]", PEOPLE_INTRO);
  $("[data-people]").replaceChildren(...PEOPLE.map(({ name, did }) => {
    const li = document.createElement("li");
    li.append(Object.assign(document.createElement("h3"), { textContent: name }));
    for (const { song, role } of did) {
      const p = document.createElement("p");
      if (song) {
        const button = Object.assign(document.createElement("button"), { type: "button", textContent: song });
        button.dataset.track = TRACKS.findIndex((t) => t.title === song);
        button.setAttribute("aria-label", `Play ${song}`);
        p.append(button);
      }
      p.append(role);
      li.append(p);
    }
    return li;
  }));
}

// Shrinks the title so long names stay on the label's ruled line.
function fitLabel(el) {
  el.style.fontSize = "";
  const width = el.getComputedTextLength();
  if (width > LABEL_WIDTH) el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * LABEL_WIDTH) / width}px`;
}

function renderTrack() {
  const t = deck.track;
  setText("[data-now-number]", pad(t.number));
  setText("[data-now-title]", deck.recording ? `${fullTitle(t)} · ${deck.recording.label}` : fullTitle(t));
  setText("[data-duration]", clock(t.seconds));
  setText("[data-label-title]", t.mix ? `${songTitle(t)} · ${t.mix}` : songTitle(t));
  fitLabel($("[data-label-title]"));
  setText("[data-side-letter]", t.side);
  setText("[data-label-track]", pad(t.number));
  const other = t.side === "A" ? "B" : "A";
  setText("[data-flip-text]", `Side ${other}`);
  $('[data-action="flip"]').setAttribute("aria-label", `Flip to side ${other}`);

  setText("[data-liner-kicker]", `Side ${t.side} · Track ${pad(t.number)}`);
  setText("[data-liner-title]", songTitle(t));
  const mix = $("[data-liner-mix]");
  mix.hidden = !t.mix;
  mix.textContent = t.mix;
  setText("[data-liner-music]", t.music.join(" & "));
  setText("[data-liner-lyrics]", t.lyrics.join(" & "));
  $("[data-liner-demo-row]").hidden = !t.demoWith;
  setText("[data-liner-demo-with]", t.demoWith);
  $("[data-liner-written-row]").hidden = !t.written;
  setText("[data-liner-written]", t.written);
  // A blank line in the story starts a new paragraph. Songs without a story yet show a placeholder.
  // Kept as it is while the track stays the same, so a recording link does not lose the keyboard focus.
  if (storyShown !== deck.index) {
    storyShown = deck.index;
    const story = t.story.trim();
    $("[data-liner-story-text]").replaceChildren(...(story ? story.split(/\n\s*\n/) : [STORY_PLACEHOLDER]).map((text) => {
      const p = Object.assign(document.createElement("p"), { className: story ? "" : "is-placeholder" });
      p.append(...withLinks(text.trim()));
      return p;
    }));
  }
  const demo = $('[data-action="demo"]');
  demo.hidden = !t.demo && !deck.recording;
  $("[data-demo-note]").hidden = !t.demo;
  demo.textContent = deck.recording ? "Back to the new version" : `Hear the ${t.demoName}`;

  $$("[data-track]").forEach((b) => (Number(b.dataset.track) === deck.index ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
  setText("[data-mini-title]", `${pad(t.number)} · ${fullTitle(t)}`);
  setStatus("");

  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: fullTitle(t),
      artist: ALBUM.artist,
      album: ALBUM.title,
      artwork: [{ src: new URL("media/cover-small.jpg", location.href).href, sizes: "600x600", type: "image/jpeg" }],
    });
  }
}

function renderPlayState() {
  const playing = deck.playing;
  $$("[data-play-icon]").forEach((el) => (el.dataset.state = playing ? "pause" : "play"));
  $$('[data-action="toggle"]').forEach((b) => b.setAttribute("aria-label", playing ? "Pause" : "Play"));
  setText("[data-hero-label]", playing ? "Pause" : deck.audio.currentTime > 0 ? "Resume" : "Press play");
  document.body.classList.toggle("is-playing", playing);
  updateMini();
}

function setStatus(text) {
  const el = $("[data-status]");
  el.textContent = text;
  el.hidden = !text;
}

// The hero and the deck have their own play buttons, so the mini player shows only when neither is on screen.
const controlsInView = new Set();
function updateMini() {
  $("[data-mini]").hidden = !(deck.playing || deck.audio.currentTime > 0) || controlsInView.size > 0;
}

// The song picker, opened from the title on the cassette or in the readout.
const picker = $("[data-picker]");
const pickButton = $(".now");
function showPicker(open) {
  if (open === !picker.hidden) return;
  picker.hidden = !open;
  pickButton.setAttribute("aria-expanded", open);
  if (open) {
    $('[aria-current="true"]', picker).focus({ preventScroll: true });
    $('[aria-current="true"]', picker).scrollIntoView({ block: "nearest" });
  } else if (picker.contains(document.activeElement) || document.activeElement === document.body) {
    pickButton.focus({ preventScroll: true });
  }
}
picker.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !picker.contains(event.relatedTarget) && !event.relatedTarget.closest('[data-action="pick"]')) showPicker(false);
});
picker.addEventListener("keydown", (event) => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (event.key === "Escape") showPicker(false);
  else if (step) {
    event.preventDefault();
    const songs = $$("[data-track]", picker);
    songs[(songs.indexOf(document.activeElement) + step + songs.length) % songs.length].focus();
  }
});

const actions = {
  pick: () => showPicker(picker.hidden),
  "hero-play": () => deck.toggle(),
  toggle: () => deck.toggle(),
  prev: () => deck.prev(),
  next: () => deck.next(),
  rewind: () => deck.seekBy(-SEEK_STEP),
  forward: () => deck.seekBy(SEEK_STEP),
  flip: () => deck.load(TRACKS.findIndex((t) => t.side !== deck.track.side), deck.playing),
  demo: () => (deck.recording ? deck.load(deck.index, true) : deck.playRecording(deck.track.demo, deck.track.demoName)),
};

document.addEventListener("click", (event) => {
  if (!event.target.closest('[data-picker], [data-action="pick"]')) showPicker(false);
  const action = event.target.closest("[data-action]");
  if (action) {
    actions[action.dataset.action]();
    return;
  }
  const recording = event.target.closest("[data-recording]");
  if (recording && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
    event.preventDefault();
    deck.playRecording(recording.dataset.recording, recording.textContent);
    return;
  }
  const track = event.target.closest("[data-track]");
  if (!track) return;
  deck.load(Number(track.dataset.track), true);
  showPicker(false);
});

document.addEventListener("keydown", (event) => {
  if (event.target.closest("input, button, a, textarea, select") || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === " ") {
    event.preventDefault();
    deck.toggle();
  } else if (event.key === "ArrowRight") deck.seekBy(SEEK_STEP);
  else if (event.key === "ArrowLeft") deck.seekBy(-SEEK_STEP);
});

seek.addEventListener("input", () => {
  seeking = true;
  deck.seekTo(seek.value / 1000);
  setText("[data-time]", clock((seek.value / 1000) * (deck.audio.duration || deck.track.seconds)));
});
seek.addEventListener("change", () => (seeking = false));

const age = $("[data-age]");
const ageLabel = (v) => (v === 0 ? "New master" : v < 35 ? "Dubbed copy" : v < 70 ? "Worn cassette" : "Found in a shoebox");
age.addEventListener("input", () => {
  const v = Number(age.value);
  deck.setAge(v / 100);
  $("[data-age-label]").textContent = ageLabel(v);
  age.setAttribute("aria-valuetext", ageLabel(v));
  document.body.style.setProperty("--age", v / 100);
  document.body.classList.toggle("is-aged", v > 0);
});
age.addEventListener("change", () => deck.applyAge());
age.setAttribute("aria-valuetext", ageLabel(0));

// The saved position waits here until the song's length is known.
let resumeAt = place.time;
function savePlace() {
  if (deck.recording) return;
  try {
    localStorage.setItem(PLACE_KEY, JSON.stringify({ id: trackId(deck.track), time: Math.floor(resumeAt || deck.audio.currentTime) }));
  } catch {
    // Storage is blocked or full. The player works without it.
  }
}
deck.addEventListener("loadedmetadata", () => {
  if (!resumeAt) return;
  if (resumeAt < deck.audio.duration - END_MARGIN) deck.audio.currentTime = resumeAt;
  resumeAt = 0;
  renderPlayState();
});
deck.addEventListener("track", () => {
  resumeAt = 0;
  savePlace();
});
deck.addEventListener("pause", savePlace);
addEventListener("pagehide", savePlace);
document.addEventListener("visibilitychange", () => document.hidden && savePlace());

deck.addEventListener("track", renderTrack);
for (const type of ["play", "pause"]) deck.addEventListener(type, renderPlayState);
deck.addEventListener("timeupdate", () => {
  const d = deck.audio.duration || deck.track.seconds;
  setText("[data-time]", clock(deck.audio.currentTime));
  if (!seeking) seek.value = Math.round((deck.audio.currentTime / d) * 1000);
  seek.setAttribute("aria-valuetext", `${clock(deck.audio.currentTime)} of ${clock(d)}`);
  updateMini();
});
deck.addEventListener("loadedmetadata", () => {
  setText("[data-duration]", clock(deck.audio.duration));
  setStatus("");
});
deck.addEventListener("error", () => setStatus("This song could not be loaded. Check your connection, then press play to try again."));
deck.addEventListener("recordingended", () => deck.load(deck.index, false));
deck.addEventListener("albumended", () => {
  deck.load(0, false);
  renderPlayState();
});

if ("mediaSession" in navigator) {
  for (const [name, fn] of Object.entries({ play: () => deck.play(), pause: () => deck.audio.pause(), previoustrack: () => deck.prev(), nexttrack: () => deck.next() })) {
    navigator.mediaSession.setActionHandler(name, fn);
  }
}

const controlsObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) entry.isIntersecting ? controlsInView.add(entry.target) : controlsInView.delete(entry.target);
  updateMini();
}, { threshold: 0.25 });
[$(".hero"), $(".deck")].forEach((el) => controlsObserver.observe(el));

// Story: each line appears as it reaches the reader, and the tape draws itself down the page.
const reveal = new IntersectionObserver((entries) => {
  for (const entry of entries) if (entry.isIntersecting) entry.target.classList.add("is-visible");
}, { rootMargin: "0px 0px -15% 0px" });
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const story = $(".story");
const storyTape = $(".story-tape");
const storySvg = $(".story-tape svg");
// A meandering strip of tape, sized in pixels so the line keeps an even width.
function layoutStory() {
  const style = getComputedStyle(storySvg);
  const w = storySvg.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const h = storySvg.clientHeight;
  if (!(w > 0) || !h) return;
  storySvg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  $("[data-story-gradient]").setAttribute("y2", h);
  const cx = w / 2;
  const swing = w * 0.4;
  const turns = Math.max(3, Math.round(h / 420));
  const seg = h / turns;
  let d = `M${cx} 0`;
  for (let i = 0; i < turns; i++) {
    const x = cx + (i % 2 ? -swing : swing);
    d += ` C${x} ${i * seg + seg / 3} ${x} ${i * seg + (2 * seg) / 3} ${cx} ${(i + 1) * seg}`;
  }
  $$("[data-story-path]").forEach((path) => path.setAttribute("d", d));
  drawStory();
}
// Uncovers the tape as the reader scrolls. See .story-tape in styles.css.
function drawStory() {
  const box = story.getBoundingClientRect();
  const p = reduceMotion.matches ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.65 - box.top) / box.height));
  const covered = Math.round(storyTape.offsetHeight * (1 - p));
  storyTape.style.transform = `translateY(${-covered}px)`;
  storySvg.style.transform = `translateY(${covered}px)`;
}
new ResizeObserver(layoutStory).observe(storySvg);
let storyDue = false;
addEventListener("scroll", () => (storyDue = true), { passive: true });

// Touch screens draw at most 30 times a second, which looks the same here and halves the work. Scrolling is not limited.
const FRAME_MS = matchMedia("(pointer: coarse)").matches ? 1000 / 30 : 0;
const counter = $("[data-counter]");
const miniProgress = $("[data-mini-progress]");
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  if (storyDue) {
    storyDue = false;
    drawStory();
  }
  if (now - last < FRAME_MS - 4) return;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  // The opening animation has the screen to itself until the head speaks.
  if (document.documentElement.classList.contains("before-voice")) return;
  const lv = hero.visible || cassette.visible ? deck.levels() : null;
  hero.frame(dt, now / 1000, lv);
  const sideP = cassette.frame(dt, lv);
  if (sideP !== null) {
    const count = String(Math.floor(sideP * 999)).padStart(3, "0");
    if (counter.textContent !== count) counter.textContent = count;
  }
  if (!$("[data-mini]").hidden) {
    const d = deck.audio.duration || deck.track.seconds;
    miniProgress.style.transform = `scaleX(${(deck.audio.currentTime / d || 0).toFixed(4)})`;
  }
}

// The label is measured, so fit it again when its font arrives.
document.fonts.ready.then(() => fitLabel($("[data-label-title]")));

renderStatic();
// After renderStatic, because it creates the story lines and the steps.
$$(".beat, .remained, .people li, .made-steps li").forEach((el) => reveal.observe(el));
if (!reduceMotion.matches) document.documentElement.classList.add("reveal-ready");
renderTrack();
renderPlayState();
requestAnimationFrame(loop);
