# Human Core

The website for **A Voice Came from Yesterday**, the album by Human Core: https://humancore.band

It is a static site with no build step and no framework. The `site` folder is the whole website.

| Path | What it is |
| --- | --- |
| `site/tracks.js` | All the text: release date, store links, story, steps, tools, collaborators, and the track list with song stories |
| `site/app.js`, `site/audio.js` | The page, the player, and the time dial that makes a song sound like an old cassette |
| `site/visuals.js`, `site/intro.js` | The live voice wave, the cassette, and the opening animation |
| `build-media.sh`, `tools/` | Prepare the artwork, songs, and demos in `site/media` |

## Songs and artwork

The songs, original demos, and artwork are in `site/media`, so the site publishes straight from this repo. Every push to `main` that changes `site` publishes it to GitHub Pages (`.github/workflows/pages.yml`).

To update them after a master or the artwork changes, run `zsh build-media.sh` on a computer that has the masters, then commit the changes. It needs macOS, [uv](https://docs.astral.sh/uv/), and [FFmpeg](https://ffmpeg.org/). To use other folders, set `MP3` (the numbered masters) and `ART` (the source artwork). Git keeps every old version of a song, so commit a song only when it is final.

## Run it

```sh
npx http-server@14 site -a 127.0.0.1 -p 4873 -c-1
```

Then open http://127.0.0.1:4873. Do not open `index.html` as a file, because the browser blocks the scripts and the audio.

The link preview tags in `site/index.html` use https://humancore.band. Change them if the address changes.

## Rights

The music, lyrics, recordings, artwork, and text are © Dan Wahlin and the credited writers. All rights reserved. The fonts in `site/fonts` (Figtree, Barlow Condensed, and Cutive) use the SIL Open Font License.
