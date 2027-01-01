# Instructions for coding agents

This is the website for Human Core (https://humancore.band). Read `README.md` first. It explains the files, the recordings, the artwork, and how to run the site. This file has only the rules that are easy to break.

## Before you publish

- This repo is public. Do not commit audio, secrets, or private notes.
- A push to `main` that changes `site` goes live in about a minute. Show a change to Dan at http://127.0.0.1:4873 first, and push when he agrees.
- After a push, check that the `Publish site` workflow passed, and then check the live site. If GitHub Pages fails with "try again later", run the workflow again.

## Text

- All the text is in `site/tracks.js`, except the headings, the labels, and the link preview tags in `site/index.html`.
- The stories, credits, and facts are Dan's. Do not write or change them without his words. Fix only typing errors, and tell him what you fixed.
- `releaseDate` and `links` in `ALBUM` stay empty until Dan gives the final values.

## Code

- Use plain HTML, CSS, and JavaScript modules. Do not add a framework, a build step, or a package.
- Follow "Slow screens" and "Phones" in `README.md`. The site must stay smooth on a car screen, and songs must keep playing when a phone's screen turns off.
- Every animation needs a still version for `prefers-reduced-motion`.

Some values are in two places. Change them together:

| Value | Places |
| --- | --- |
| The test for the side-by-side layout (`min-aspect-ratio: 5/4`) | `sideBySide` in `visuals.js`, and the media query in `styles.css` |
| The test for small pictures (`pointer: coarse`, `max-width: 700px`) | `intro.js`, `styles.css`, and the `preload` and `source` tags in `index.html` |
| The place of the mouth in the art | the artwork in the audio-mastering repo, `MOUTH` in `visuals.js`, and `--y` and `--x` of `.letter` in `styles.css` |
| The words the head says | `SYLLABLES` in `visuals.js`, `splitTitle` in `intro.js`, and the `h1` in `index.html` |

The opening uses two classes on `<html>`. `before-voice` hides the name and the title until the head speaks. `tape-intro` stays until the head is complete and the wave is at rest. Every path that skips the opening must remove both, or the title stays hidden until a 9-second timer in `index.html` shows it.

## Check a change

There are no automated tests. Check the page in a real browser, in both Chromium and WebKit:

- Keep the sound off. Headless WebKit is not silent by default, so mute the audio elements.
- Sizes: 390×760, 859×335 (a phone on its side), 768×1024, 1280×800, 1440×900, and 2560×1300. Nothing may overlap, wrap, or go off the screen.
- Wait about 7 seconds for the opening to finish before you take a picture.
- Also check reduced motion, and that there are no errors in the console.

## Recordings

The songs are on Cloudflare R2, not in this repo. Use the three steps in `README.md` to change one, and ask Dan before you upload. A changed song can take up to 4 hours to reach people who played the old one.
