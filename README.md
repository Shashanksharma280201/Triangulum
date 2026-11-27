# Triangulum Embedded — website

Marketing site for Triangulum Embedded Innovative Solutions (Bengaluru). A single scroll-driven page built around a real-time 3D model of the RCO-3000-RPL rugged edge computer.

## Stack

- [Vite](https://vite.dev) — dev server and build
- [three.js](https://threejs.org) — the procedural RCO-3000-RPL model (`src/rco.js`) and the section-synced backdrop shader
- [GSAP](https://gsap.com) + ScrollTrigger — scroll choreography
- [Lenis](https://lenis.darkroom.engineering) — smooth scrolling

## Run it

Requires Node 20+.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the production build
```

## Where things live

| Path | What it does |
| --- | --- |
| `index.html` | Page structure and copy |
| `src/main.js` | Scene, pose engine (model position per scroll range), section animations, gallery, viewer |
| `src/rco.js` | RCO-3000-RPL model built from the manufacturer's mechanical drawing; exploded-view rig and callout anchors |
| `src/products.js` | Product gallery data (families, specs, Sketchfab model IDs) |
| `src/style.css` | Design tokens and layout (desktop, tablet, mobile) |
| `public/media/` | Product cut-outs and Triangulum photography |

### Moving the 3D model

Poses are declared per section in `DESKTOP` / `MOBILE` inside `src/main.js`. Each section has an arrival pose (and optionally an `…End` pose for motion while the section holds the screen). The pose engine derives the model's state from the scroll position every frame, so jumps and scrolling back up always land correctly. `aProd` / `aStage` pin the model to an element on the page (the gallery intro slot and the contact stage).

## Credits

- Product images and interactive 3D models © Premio Inc. / C&T Solution Inc. (embedded from their official Sketchfab account). Confirm usage rights under your reseller agreement before publishing.
- Client logos (BEL, Alstom, TSTS) and partner logo (AAEON) as shown on triangulumembedded.com.
- Industry photography from triangulumembedded.com.
