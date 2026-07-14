# Sonara Pro — Scroll-Driven Product Landing Page

A premium, single-page **motion microsite** for *Sonara Pro* wireless noise-cancelling
headphones (BRAND Audio). The Higgsfield-generated product film is used as a **single
fixed full-screen background** that **scrubs with scroll** — content scrolls over it,
with dark tints and gradients layered in for readability.

Built with **Vite + vanilla JS**, **GSAP ScrollTrigger**, and **Lenis** smooth scroll.

---

## Quick start

```bash
cd website
npm install          # installs Vite, GSAP, Lenis, and ffmpeg-static
npm run encode:bg    # re-encodes the background video to all-keyframe H.264 (one-time)
npm run dev          # start the dev server
```

Then open the URL Vite prints (default **http://localhost:5173**).

> `npm run encode:bg` reads `../assets/videos/BRAND-scroll-background.mp4` and writes
> `public/bg.mp4` (all-keyframe, so it seeks smoothly while scrubbing) plus a mobile
> poster at `public/img/mobile-poster.jpg`. It uses the `ffmpeg` binary bundled by the
> `ffmpeg-static` npm package, so **no system ffmpeg install is required**. The
> committed `public/bg.mp4` is already encoded — you only need to re-run this if you
> swap the source video.

---

## Build & preview a production bundle

```bash
npm run build            # outputs to dist/
npm run preview          # serve dist/ over http (do NOT open via file://)
```

Portable build (relative asset paths, servable from any sub-path):

```bash
npm run build:portable   # vite build --base=./
npx serve dist           # or any static file server
```

---

## How the background video works

1. `public/bg.mp4` is a **fixed, full-screen, muted** `<video>` at `z-index: 0`.
2. A `#page`-spanning ScrollTrigger maps total scroll progress → `bgVideo.currentTime`,
   so the film plays forward/back as you scroll (it never autoplays on a timer).
3. Pinned sections (`#impact`, `#workflow`) add scroll length; the `#page` trigger
   absorbs that automatically, so the video simply slows during pins.
4. `.bg-tint` + section gradients keep text readable over bright frames.
5. On touch / small screens the video is swapped for a static poster image.

### Re-encoding for smooth scrubbing

Raw AI-generated MP4s seek poorly. The `encode:bg` script forces every frame to be a
keyframe:

```
-g 1 -keyint_min 1 -sc_threshold 0   # all-keyframe
-crf 18 -preset slow                 # high quality
-movflags +faststart                 # web-ready
```

---

## Project structure

```
website/
├── index.html            # markup for every section + Google Fonts
├── vite.config.js
├── package.json
├── README.md
├── scripts/
│   └── encode-bg.mjs     # all-keyframe re-encode + poster (ffmpeg-static)
├── public/
│   ├── bg.mp4            # scroll-scrubbed background video
│   └── img/
│       ├── hero.png          # product / hero reference
│       ├── material.png      # material / detail reference
│       ├── workspace.png     # environment / mood reference
│       └── mobile-poster.jpg # generated poster for mobile fallback
└── src/
    ├── main.js           # Lenis, ScrollTrigger, video scrub, section logic
    ├── style.css         # tokens, layout, sections, video layer, responsive
    └── glass.css         # glass panels + buttons
```

---

## Sections

1. **Hero** — wordmark, slogan (*"Silence, engineered."*), value prop, CTAs
2. **Impact** — pinned word-by-word reveal of the brand promise
3. **Feature 01 — Adaptive Noise Cancellation**
4. **Feature 02 — Signature Sound**
5. **Design & Materials** — material cards
6. **Made for the audience** — pinned one-card-at-a-time use-case gallery
7. **Specs / Performance** — spec grid
8. **Pre-order** — glass pricing panel + CTA
9. **Footer** — dissolve to black

---

## Brand tokens

- **Palette (dark + teal):** `--bg #090b0d`, `--surface #10141a`, `--text #edf1f3`,
  `--muted #97a4ac`, `--accent #21c0d6` (teal), `--accent-2 #57e0ee`, `--line #263038`
- **Type:** Playfair Display (display) · Inter (body) · Space Mono (technical labels)

> Note: the media assets (video + reference images) depict headphones, so this site is
> built as **BRAND Audio / Sonara Pro**. The Coffeco content in `copy/brand-kit.md`
> describes a different (coffee) product and was superseded for this build.

---

## Verifying in the browser console (dev mode)

```js
window.__bgv.readyState   // 4 = fully buffered
window.__bgv.duration     // seconds
window.__ST.refresh()     // recompute triggers after layout changes
```

---

## Notes & guardrails

- No real brands, logos, or third-party marks; all copy is original and fictional.
- No website text is baked into the video or images — all text is HTML/CSS.
- Keep motion slow: scroll-scrubbed video should feel deliberate.
- Always serve the build over HTTP (Vite/`serve`), never `file://`.
