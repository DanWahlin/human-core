// Album content for the Human Core site. Edit the text here; the page reads everything from this file.
// Optional track fields: `written` (for example "1991"), hidden when empty, and `story` (a short story about the
// song, shown on the card; a blank line starts a new paragraph). A song without a story shows a placeholder. A story can have links:
// [text](https://address) opens a page, and [text](media/demos/<file>.mp3) plays a recording in the cassette player.
// build-media.sh adds every media/demos file named in this file.

export const ALBUM = {
  artist: "Human Core",
  title: "A Voice Came from Yesterday",
  domain: "humancore.band",
  // Set to a date such as "2027-01-29" once the release date is final. Empty shows "Coming soon".
  releaseDate: "",
  // Add store links once the release is live, for example { name: "Spotify", url: "https://..." }.
  links: [],
};

// The artist bio, split into the beats that the story section reveals one at a time.
// Write a link as [text](https://address).
export const STORY = [
  "The songs existed long before the name. In fact, one of the songs on the album was written in 1985.",
  "[Dan Wahlin](https://x.com/danwahlin) wrote and recorded them in the '80s, '90s, and 2000s, some with friends. Then he got busy with life and left them alone.",
  "Years later he returned and ran them through AI and some custom processes he built.",
  "Not to replace what was already there, but to surface something that had been at the core all along.",
  "It took a lot of work, but AI is what made this album possible. But without [the songs](https://blog.codewithdan.com/trading-keyboards-for-keyboards/), AI would have had nothing personal to build on.",
  "Human Core is what remained.",
];

export const MADE = [
  { step: "Written and Recorded", text: "By humans across three decades: the human core. AI didn't write the lyrics, and it kept the melodies." },
  { step: "Rebuilt", text: "The original songs were run through AI to produce them and enhance what was there." },
  { step: "Finished", text: "Every track was modified and checked by Dan. Issues discovered were repaired and a custom mastering process was written so the album had a consistent sound." },
];

export const TOOLS = [
  { name: "Suno", url: "https://suno.com/", use: "AI vocals built upon Dan's voice (and Spike Xavier's on No More DLL Hell), with instruments and production built from the original recordings" },
  { name: "Python", url: "https://www.python.org/", use: "The custom mastering process and the repairs to song endings" },
  { name: "Pedalboard", url: "https://github.com/spotify/pedalboard", use: "EQ and compression" },
  { name: "FFmpeg", url: "https://ffmpeg.org/", use: "Limiting, loudness checks, and audio formats" },
  { name: "GitHub Copilot", url: "https://github.com/features/copilot", use: "Help with audio analysis, audio repairs, mastering code, and this website" },
];

// Everyone who helped make the songs, and what each person did. Every song title plays that song.
// The song cards use the credits in TRACKS and DEMO_PLAYERS, so keep them in agreement with this list.
export const PEOPLE_INTRO = "AI rebuilt the sound. These are the people who made the songs.";
export const PEOPLE = [
  { name: "Dan Wahlin", did: [
    { role: "Wrote or co-wrote the music for every song, and the lyrics for most of them" },
    { role: "Sang on every original demo except No More DLL Hell and Silent Tears" },
  ] },
  { name: "Spike Xavier", did: [
    { song: "No More DLL Hell", role: "Wrote the lyrics, co-wrote the music, and sang and played guitar on the original demo" },
    { song: "Story of Your Life", role: "Wrote the lyrics" },
    { song: "No Shame in Crying", role: "Played rhythm guitar on the original demo" },
  ] },
  { name: "Heedy Wahlin", did: [{ song: "Reality", role: "Co-wrote the song" }] },
  { name: "Michael Fox", did: [{ song: "Silent Tears", role: "Co-wrote the song and sang on the original demo" }] },
  { name: "Marla Renfro", did: [{ song: "Family of Friends", role: "Wrote the lyrics" }] },
  { name: "Todd Wahlin", did: [{ song: "Family of Friends", role: "Played drums on the original recording" }] },
  { name: "Danny Wahlin", did: [{ song: "Learning to Fall", role: "Sang on part of the original demo" }] },
  { name: "Dave Wilbur", did: [{ song: "Dream of You", role: "Played guitar on the original demo" }] },
  { name: "College friends", did: [{ song: "Hard to Say Goodbye", role: "Helped write the lyrics, long ago" }] },
];

// Who else is on the original recording, by song title. Shown on the song card.
const DEMO_PLAYERS = {
  "No Shame in Crying": "Spike Xavier (rhythm guitar)",
  "No More DLL Hell": "Spike Xavier (vocals and guitar)",
  "Dream of You": "Dave Wilbur (guitar)",
  "Silent Tears": "Michael Fox (vocals)",
  "Learning to Fall": "Danny Wahlin (some vocals)",
  "Family of Friends": "Todd Wahlin (drums)",
};

// Shown under the demo button.
export const DEMO_NOTE = "Many of these early recordings were made at home, so there are plenty of rough edges.";

// The original recordings, by song title. Every mix of a song gets the same button.
// Most of the files come from https://blog.codewithdan.com/trading-keyboards-for-keyboards/ (see build-media.sh).
const DEMOS = {
  "Turn Around": "media/demos/turn-around-concept.mp3",
  "No Shame in Crying": "media/demos/no-shame-in-crying.mp3",
  "Dream of You": "media/demos/dream-of-you-first-version.mp3",
  "Learning to Fall": "media/demos/learning-to-fall.mp3",
  "Story of Your Life": "media/demos/story-of-your-life.mp3",
  "Reality": "media/demos/reality.mp3",
  "Love and Caring": "media/demos/love-and-caring.mp3",
  "Please Tell Me Why": "media/demos/please-tell-me-why.mp3",
  "Silent Tears": "media/demos/silent-tears-with-intro.mp3",
  "Hard to Say Goodbye": "media/demos/hard-to-say-goodbye.mp3",
  "No More DLL Hell": "media/demos/no-more-dll-hell.mp3",
  "Family of Friends": "media/demos/family-of-friends.mp3",
};

// Songs whose original recording is an early concept. Their button says "Hear the original song concept", and the
// others say "Hear the original demo".
const CONCEPTS = ["Turn Around", "Love and Caring", "Please Tell Me Why", "Hard to Say Goodbye"];

const DAN = "Dan Wahlin";

export const TRACKS = [
  { title: "Turn Around", seconds: 300.25, music: [DAN], lyrics: [DAN],
    story: "" },
  { title: "No Shame in Crying", seconds: 303.6, music: [DAN], lyrics: [DAN],
    story: "" },
  { title: "Dream of You", seconds: 303.6, music: [DAN], lyrics: [DAN],
    story: "" },
  { title: "Learning to Fall", seconds: 273.2, music: [DAN], lyrics: [DAN],
    story: "" },
  { title: "Story of Your Life", seconds: 253.8, music: [DAN], lyrics: ["Spike Xavier"],
    story: "The album title comes from a line in this song." },
  { title: "Reality", seconds: 265, music: [DAN, "Heedy Wahlin"], lyrics: [DAN, "Heedy Wahlin"],
    story: "" },
  { title: "Love and Caring", seconds: 241.3, music: [DAN], lyrics: [DAN],
    story: "" },
  { title: "Please Tell Me Why", seconds: 269.4, music: [DAN], lyrics: [DAN],
    story: "" },
  { title: "Silent Tears", seconds: 300.62, music: [DAN, "Michael Fox"], lyrics: [DAN, "Michael Fox"],
    story: "" },
  { title: "Hard to Say Goodbye", seconds: 235.53, music: [DAN], lyrics: [DAN, "college friends"],
    story: "" },
  { title: "The Shape You Left Behind", seconds: 328.8, music: [DAN], lyrics: [DAN],
    story: "" },
  { title: "No More DLL Hell", seconds: 197.6, music: [DAN, "Spike Xavier"], lyrics: ["Spike Xavier"],
    story: "" },
  // The 1988 radio interviews, ready to paste into this story. The links play in the cassette player:
  //   [KKFR interview](media/demos/family-of-friends-kkfr.mp3)
  //   [Y95 interview](media/demos/family-of-friends-y95.mp3)
  { title: "Family of Friends", seconds: 302, music: [DAN], lyrics: ["Marla Renfro"],
    story: "" },
  { title: "Turn Around", mix: "Techno Mix", seconds: 319.6, music: [DAN], lyrics: [DAN],
    story: "" },
  { title: "The Shape You Left Behind", mix: "Techno Mix", seconds: 331.32, music: [DAN], lyrics: [DAN],
    story: "" },
  { title: "Family of Friends", mix: "Alternate Mix", seconds: 309.88, music: [DAN], lyrics: ["Marla Renfro"],
    story: "" },
  { title: "No More DLL Hell", mix: "Techno Mix", seconds: 206.59, music: [DAN, "Spike Xavier"], lyrics: ["Spike Xavier"],
    story: "" },
].map((track, i) => ({
  written: "", story: "", mix: "", demo: DEMOS[track.title] ?? "",
  demoWith: DEMO_PLAYERS[track.title] ?? "",
  demoName: CONCEPTS.includes(track.title) ? "original song concept" : "original demo",
  ...track,
  number: i + 1,
  side: i < 8 ? "A" : "B",
  src: `media/audio/${String(i + 1).padStart(2, "0")}.mp3`,
}));
