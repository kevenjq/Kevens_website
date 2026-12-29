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

`main` is what is live. `legacy-code` keeps the first homepage as it was live until December 2026.

## What is where

| Path              | What it holds                                                                                             |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| `index.html`      | the words of the site, complete and readable without any script                                           |
| `src/app.js`      | wires the words to the machines: scrolling, keys, touch, cards                                            |
| `src/data.js`     | the words that the script needs, and the list of songs                                                    |
| `src/style.css`   | the look of the machine pages. `src/plan.css` is the look of the blueprints                               |
| `src/cv.js`       | the window with the CV: size, turning, a pen, saving, printing. It comes with the first click             |
| `src/stage.js`    | the canvas, the shaft, the camera, and the wave of paint when the gear changes                            |
| `src/ink.js`      | the drawing style: flat colours, hatching and ink lines, as shaders for three.js                          |
| `src/kit.js`      | the building kit. `src/parts.js` holds the shapes, `src/rigs/` one file for each machine                  |
| `src/music.js`    | plays the hour of music piece by piece, without a gap                                                     |
| `original/`       | the first homepage, in React, TypeScript and Tailwind. It still runs, behind reverse gear                 |
| `music/`          | the music as source: twelve song sheets and the band that plays them                                      |
| `public/`         | files that are served as they are: music, fonts, icons, drawings of the machines, the 404 page            |

## The CV

It lives in one place only: `public/cv.pdf`. The build reads that file (`cv.plugin.ts`) and draws the page from it that visitors see under `/#cv`, with its
words and links. So a new CV is a new file under the same name, and nothing else has to change. The file is public: no address and no telephone number in it.

## How it behaves

- The new page needs no framework: plain JavaScript modules and three.js. The first machine starts with the first code, the others are fetched while you look at it.
- After a press on Blueprints a wave takes the paint off the machine, and everything stands on five sheets with line drawings. The same sheets are there without WebGL or JavaScript, and on paper. `/#blueprints` leads straight to them.
- Whoever has asked their system for less motion gets machines that stand still.
- Nothing is loaded from other companies, and there are no cookies and no trackers. A content security policy, added by the build, makes the browser insist on it.

What the site is made with, and under which licences, is in [`public/credits.txt`](public/credits.txt).
