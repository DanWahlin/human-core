// Album content for the Human Core site. Edit the text here; the page reads everything from this file.
// The song stories are in STORIES. Optional track fields: `written` (for example "1991"), hidden when empty, and `story`
// (only when a mix needs a different story), and `feat` (a featured artist, shown after the title). A song without a story shows a placeholder.
// build-media.sh adds every media/demos file named in this file.

export const ALBUM = {
  artist: "Human Core",
  title: "A Voice Came from Yesterday",
  // The link at the bottom of the page.
  follow: { text: "Follow Dan on X for the release", url: "https://x.com/danwahlin" },
  // Set to a date such as "2027-01-29" once the release date is final. Empty shows "Coming soon".
  releaseDate: "",
  // Add store links once the release is live, for example { name: "Spotify", url: "https://..." }.
  links: [],
};

// The artist bio, split into the beats that the story section reveals one at a time.
// Write a link as [text](https://address).
export const STORY = [
  "The songs existed long before the name. In fact, one of the songs on the album was written in 1985.",
  "[Dan Wahlin](https://x.com/danwahlin) wrote and recorded them across decades, some with friends. Then he got busy with life and left them alone.",
  "Years later he returned and ran them through AI and some custom processes he built.",
  "Not to replace what was already there, but to surface something that had been at the core all along.",
  "It took a lot of work, but AI is what made this album possible. It turns out it's a great producer and mixing engineer capable of taking ideas to a new level. But without [the songs](https://blog.codewithdan.com/trading-keyboards-for-keyboards/), melodies, and lyrics, AI would have had nothing personal to build on.",
  "Human Core is what remained.",
];

export const MADE = [
  { step: "Written and Recorded", text: "By humans across decades: the human core. AI didn't write the lyrics, and it kept the melodies." },
  { step: "Rebuilt", text: "AI worked as the producer, the band, and the mixing engineer. It gave me ideas for new arrangements and used instruments and vocals built on the original demo sounds and voices. There was still a lot of work on my part to get things to a state I was happy with, but it was a fun process that really brought out more creativity in me." },
  { step: "Finished", text: "I checked and adjusted every track, repaired the problems I found, and built a custom mastering process so the album has a consistent sound." },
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

// Dan's story of each song, by song title. Every mix of a song gets the same story, unless its entry in TRACKS has its
// own `story`. A blank line starts a new paragraph.
// Links: [text](https://address) opens a page, and [text](media/demos/<file>.mp3) plays a recording in the cassette player.
const STORIES = {
  "Turn Around": `I was a pretty anxious kid growing up. I was way too worried about what people thought of me, about not getting top grades in school, and not excelling in sports. I always found a way to push through it in social settings, sports, my band’s performances, recording studio gigs, and school exams, but I did it by burying what I was feeling deep inside. The downside of that was anxiety and fear acted like a wall in some cases and blocked me from taking chances on things I really wanted to do. As I got older, I got into meditation and mindfulness and finally got control of it (credit also goes to my wife who helped me push through it - she’s fearless). This song is all about learning to turn and face your fears, push past them, and ultimately conquer them.`,
  "No Shame in Crying": `Everyone hits tough times in life where you’re feeling down, depressed, and worried about something going on in life. I went through one of those times and this song was the result. It’s one of the few songs I’ve written where the lyrics and melody flowed without a lot of effort. I took a lot of time playing with different arrangements and instruments, but was happy with the result. This is one of my personal favorites because of what I was going through at the time I wrote it.`,
  "Dream of You": `I wrote the initial concept for this song when I was 15. There was a girl I was super interested in named Tracy, but she lived 4 hours away so I only saw her occasionally during the summers - could only “dream of her.” The song changed over the years into the version on the album.`,
  "Learning to Fall": `This song was written during the 2012 US elections. I’m not a big fan of politics but it was easy to see at the time how polarized people had become across political parties. Everyone thought they were right, to the point that you couldn’t even have a discussion with some of them. Sadly the lyrics in the song still apply to today’s political times.`,
  "Story of Your Life": `The album title comes from a line in this song actually. I wrote the melody and parts for this song but couldn’t come up with any lyrics I really liked. They either flow fairly quickly for me or don’t flow at all. In this case they didn’t flow at all. Fortunately, my good friend Spike Xavier had been working with me on some songs “just for fun” (give No More DLL Hell a listen) so I gave him a recording of the song concept and he wrote the lyrics and the song finally came to life. I’ve always liked the overall melody and arrangement for this one.`,
  "Reality": `My wife and I were dealing with someone who treated people really poorly - a very selfish individual. This song is the result of that situation. Anyone dealing with extremely challenging people can probably relate to the “fake reality” some people live in where they take and take but never give anything.`,
  "Love and Caring": `I wrote this song really quickly one day while I was away from a girlfriend and recorded a quick concept demo (not much work went into the demo). I never revisited it until I started work on this album concept and decided that with some additional work it had some promise. It’s really mellow compared to most of the songs I’ve written but I ended up liking it and decided to add it to the album.`,
  "Please Tell Me Why": `There’s a funny story behind this song. I was home after my freshman year in college (1989) and wrote it in my bedroom. It wasn’t about anyone or any particular situation. Just a song that came to mind so I wrote it and recorded a rough demo. After recording at a studio in Mesa, Arizona I headed straight to the airport to pick my girlfriend up. Being a stupid 18-year-old kid, I thought she’d really like it so I played it for her without any context or story behind it. She assumed I wrote it about her and was quiet the rest of the afternoon and night. The next morning I asked her what was wrong. Things were fine after that once I explained it wasn’t about her, but the song’s a living testament that lyrics have impact - not in a good way in this case.`,
  "Silent Tears": `This was a fun one to write. I was away from family for quite a while during this time period (around 1989) and hanging out with Michael Fox and some other friends. I had been working on a song concept in my spare time that was inspired by a-ha (always been a fan of them) and ended up working with Michael and some others to create what ultimately became Silent Tears. Michael sang on the initial demo.`,
  "Hard to Say Goodbye": `Freshman year at college was a blast and leaving to go home that summer was tough. I had a lot of great friends and we all had girlfriends - everyone lived far away from each other. I was taking a music studio class at the time (1989) and had access to a room with a lot of great keyboards. A few days before going home I said goodbye to my music professor in the keyboard room and decided to work on a song idea I had really quickly before heading back to the dorms. I recorded the melody and instruments (no lyrics) and took the tape back to my room. I played it for some friends and we decided to record it the next day as a gift to our girlfriends. That night we wrote the words and found a studio the next day. From writing to recording in less than 24 hours. Our girlfriends each got a tape and loved it.`,
  "The Shape You Left Behind": `I came up with this song concept back around 2018 but never did anything with it. I liked the overall flow and sounds used and as I started work on the album, I decided to experiment with it more. We’ve sadly had several people we know experience unexpected losses of loved ones so the song’s theme revolves around dealing with that type of loss.`,
  "No More DLL Hell": `I’ve had a chance to collaborate with a lot of great people on songs but this is one of the most memorable songwriting and recording experiences ever. Spike Xavier and I co-wrote this one and recorded the demo at my house. He was screaming into the mic to the point that I was worried the neighbors were going to call the cops on us (they didn’t). We both work in software so it’s a song about a technology that the vast majority of people won’t know anything about, but it has a cool punk rock edge to it. Spike toured for many years playing in some punk rock bands so it was fun mixing our writing styles together.`,
  "Family of Friends": `In 1987 I wrote a really mellow song on my home piano that ultimately became a high school graduation song. I teamed up with a friend of mine at school named Marla Renfro and she wrote the lyrics for it. We called it “Family of Friends” and I recorded it at a studio in Mesa, Arizona at the beginning of 1988. My little brother Todd who was around 14 or 15 at the time played drums on it (he’s still amazing at drums to this day). I got the bright idea to drop off a tape to one of the most popular radio stations at the time in the Phoenix, Arizona area (KKFR). The worst they could say was “no” right? I fully expected them to say no but had nothing to lose. A DJ named JJ McCay came out to meet me and took the tape. He was super nice given I was a 17-year-old kid (at the time) dropping off a tape and asking him to listen to it.

Fortunately, he and the station management loved it and decided to play it one night right before their #1 song of the night - “Parents Just Don’t Understand” by DJ Jazzy Jeff & The Fresh Prince. Since it was high school graduation time it got really popular and from there other stations started playing it too. It was my 15 minutes of fame with radio phone interviews (listen: [KKFR interview](media/demos/family-of-friends-kkfr.mp3), [Y95 interview](media/demos/family-of-friends-y95.mp3)) as well as relatives and friends telling me how excited they were to hear it while out shopping. A really fun time for a kid about to graduate from high school. I ended up playing it live at my high school graduation ceremony. This version is my attempt at making a more modern version of it.`,
};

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
  { title: "Turn Around", seconds: 300.25, music: [DAN], lyrics: [DAN] },
  { title: "No Shame in Crying", seconds: 303.6, music: [DAN], lyrics: [DAN] },
  { title: "Dream of You", seconds: 303.6, music: [DAN], lyrics: [DAN] },
  { title: "Learning to Fall", seconds: 273.2, music: [DAN], lyrics: [DAN] },
  { title: "Story of Your Life", seconds: 253.8, music: [DAN], lyrics: ["Spike Xavier"] },
  { title: "Reality", seconds: 265, music: [DAN, "Heedy Wahlin"], lyrics: [DAN, "Heedy Wahlin"] },
  { title: "Love and Caring", seconds: 241.3, music: [DAN], lyrics: [DAN] },
  { title: "Please Tell Me Why", seconds: 269.4, music: [DAN], lyrics: [DAN] },
  { title: "Silent Tears", seconds: 300.62, music: [DAN, "Michael Fox"], lyrics: [DAN, "Michael Fox"] },
  { title: "Hard to Say Goodbye", seconds: 235.53, music: [DAN], lyrics: [DAN, "college friends"] },
  { title: "The Shape You Left Behind", seconds: 328.8, music: [DAN], lyrics: [DAN] },
  { title: "No More DLL Hell", feat: "Spike Xavier", seconds: 197.6, music: [DAN, "Spike Xavier"], lyrics: ["Spike Xavier"] },
  { title: "Family of Friends", seconds: 302, music: [DAN], lyrics: ["Marla Renfro"] },
  { title: "Turn Around", mix: "Techno Mix", seconds: 319.6, music: [DAN], lyrics: [DAN] },
  { title: "The Shape You Left Behind", mix: "Techno Mix", seconds: 331.32, music: [DAN], lyrics: [DAN] },
  { title: "Family of Friends", mix: "Alternate Mix", seconds: 309.88, music: [DAN], lyrics: ["Marla Renfro"] },
  { title: "No More DLL Hell", feat: "Spike Xavier", mix: "Techno Mix", seconds: 206.59, music: [DAN, "Spike Xavier"], lyrics: ["Spike Xavier"] },
].map((track, i) => ({
  written: "", story: STORIES[track.title] ?? "", mix: "", feat: "", demo: DEMOS[track.title] ?? "",
  demoWith: DEMO_PLAYERS[track.title] ?? "",
  demoName: CONCEPTS.includes(track.title) ? "original song concept" : "original demo",
  ...track,
  number: i + 1,
  side: i < 8 ? "A" : "B",
  src: `media/audio/${String(i + 1).padStart(2, "0")}.mp3`,
}));
