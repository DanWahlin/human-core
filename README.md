# Human Core

The website for **A Voice Came from Yesterday**, the album by Human Core: https://humancore.band

It is a static site with no build step and no framework. The `site` folder is the whole website.

| Path | What it is |
| --- | --- |
| `site/tracks.js` | All the text: release date, store links, story, steps, tools, people, and the track list with song stories |
| `site/app.js`, `site/audio.js` | The page, the player, and the time dial that makes a song sound like an old cassette |
| `site/visuals.js`, `site/intro.js` | The live voice wave, the cassette, and the opening animation |
| `build-media.sh`, `tools/` | Prepare the artwork, loudness data, and recordings |
| `upload-recordings.sh` | Sends new and changed recordings to Cloudflare R2 |

## Recordings and artwork

There is no audio in this repo. The songs, original demos, and interviews are on Cloudflare R2, in the `human-core-media` bucket, which serves them at https://media.humancore.band. R2 does not charge for downloads. The bucket's CORS rules let only https://humancore.band and the local address below use them in the player.

The artwork and the loudness data are in `site/media`. Every push to `main` that changes `site` publishes the site to GitHub Pages (`.github/workflows/pages.yml`).

After a master or the artwork changes, on a computer that has the masters:

1. Run `zsh build-media.sh`. It needs macOS, [uv](https://docs.astral.sh/uv/), and [FFmpeg](https://ffmpeg.org/). To use other folders, set `MP3` (the numbered masters) and `ART` (the source artwork). It puts the recordings in `recordings`, which Git ignores.
2. Run `zsh upload-recordings.sh`. It sends only the recordings that changed.
3. Commit the changes in `site/media`.

## Phones

Phones stop Web Audio when the screen turns off. So on touch devices the songs play straight from an audio element, and they keep playing with the screen off. The moving pictures use loudness data that `tools/levels.py` makes in advance. The time dial needs Web Audio, so a song can stop with the screen off while the dial is above zero.

## Slow screens

The page must stay smooth on slow devices, such as a car screen. Keep these rules when you change it:

- Move things with `transform` and `opacity` only. Do not animate a blur, a shadow, a mask, or a size.
- Keep canvases small. The voice wave's canvas covers only the wave, and its glow is drawn once and then copied.
- Draw nothing that is off screen or has not changed. Touch screens draw at most 30 times a second.
- Touch screens get the `-small` pictures in `site/media`.

## Run it

```sh
npx http-server@14 site -a 127.0.0.1 -p 4873 -c-1
```

Then open http://127.0.0.1:4873. Do not open `index.html` as a file, because the browser blocks the scripts and the audio.

The link preview tags in `site/index.html` use https://humancore.band. Change them if the address changes.

## Rights

The music, lyrics, recordings, artwork, and text are © Dan Wahlin and the credited writers. All rights reserved. The fonts in `site/fonts` (Figtree, Barlow Condensed, and Cutive) use the SIL Open Font License.
