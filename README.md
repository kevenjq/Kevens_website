# kevenquevedo.com

The portfolio of Keven Quevedo, full-stack developer in Berlin. Every page is a machine built from beams, pins, gears and motors, all of them turned by
one shaft. Scroll through it, or drive it with the gear stick: four gears for projects, experience, skills and contact, and reverse for the first homepage.

**[kevenquevedo.com](https://kevenquevedo.com)**

## Run it

```bash
npm install
npm run dev
```

| Command           | What it does                                                     |
| ----------------- | ---------------------------------------------------------------- |
| `npm run dev`     | starts the site locally and reloads it when a file changes       |
| `npm run build`   | checks the types and writes the finished site to `dist/`         |
| `npm run preview` | shows what is in `dist/`                                         |
| `npm run lint`    | looks for mistakes in the code                                   |

`main` is what is live.

## What is where

| Path              | What it holds                                                                                             |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| `index.html`      | the words of the site, complete and readable without any script                                           |
| `src/app.js`      | wires the words to the machines: scrolling, keys, touch, cards                                            |
| `src/data.js`     | the words that the script needs, and the list of songs                                                    |
| `src/stage.js`    | the canvas, the shaft, the camera, and the wave of paint when the gear changes                            |
| `src/ink.js`      | the drawing style: flat colours, hatching and ink lines, as shaders for three.js                          |
| `src/kit.js`      | the building kit. `src/parts.js` holds the shapes, `src/rigs/` one file for each machine                  |
| `src/music.js`    | plays the hour of music piece by piece, without a gap                                                     |
| `original/`       | the first homepage, in React, TypeScript and Tailwind. It still runs, behind reverse gear                 |
| `music/`          | the music as source: twelve song sheets and the band that plays them                                      |
| `public/`         | files that are served as they are: music, fonts, icons, the 404 page                                      |

## How it behaves

- The new page needs no framework: plain JavaScript modules and three.js. The first machine starts with the first code, the others are fetched while you look at it.
- Without WebGL or JavaScript, on paper, or after a press on Blueprints, everything stands on one plain page.
- Whoever has asked their system for less motion gets machines that stand still.
- Nothing is loaded from other companies, and there are no cookies and no trackers. A content security policy, added by the build, makes the browser insist on it.

What the site is made with, and under which licences, is in [`public/credits.txt`](public/credits.txt).
