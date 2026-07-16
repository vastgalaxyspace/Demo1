# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single-page scroll-driven product microsite ("Sonara Pro" wireless ANC headphones, fictional BRAND Audio). Vite + vanilla JS — no framework, no router, no component system. All markup lives in `index.html`; all behavior in `src/main.js`.

## Commands

```bash
npm install
npm run dev              # Vite dev server on http://localhost:5173
npm run build            # -> dist/
npm run preview          # serve dist/ over HTTP
npm run build:portable   # vite build --base=./  (servable from any sub-path)
npm run encode:bg        # re-encode the source video -> public/bg.mp4 + poster
```

There are no tests, no linter, and no typecheck. Verification is visual: run `npm run dev` and drive the page (`.claude/launch.json` defines the `dev` server for the preview tooling).

Always serve over HTTP (dev server or `preview`), never `file://` — the background video and module imports break otherwise.

`npm run encode:bg` is only needed if the source video is swapped. `public/bg.mp4` is already committed and encoded. Note that `scripts/encode-bg.mjs` reads `../assets/videos/BRAND-scroll-background.mp4` **relative to the repo's parent directory** — that source tree is not part of this repo, so the script will exit with "Input video not found" unless the asset is placed there.

## Architecture

The central idea: **one fixed full-screen `<video>` at `z-index: 0`, whose `currentTime` is driven by page scroll progress.** It never plays on a timer. Everything else scrolls over it.

`src/main.js` is the whole motion controller, organized as numbered sections:

1. **Lenis smooth scroll** wired into GSAP — `lenis.on("scroll", ScrollTrigger.update)` plus `gsap.ticker.add(t => lenis.raf(t * 1000))`. Anything that touches scroll position must go through `lenis.scrollTo`, not native scrolling.
2. **Video scrub** — a single ScrollTrigger spanning `#page` (`top top` → `bottom bottom`) maps `self.progress` to `bgVideo.currentTime`. Because it spans the whole page, extra scroll length added by pinned sections is absorbed automatically: the video just slows during a pin. Do not add per-section video triggers.
3–8. Reveals (`[data-reveal]` → `.is-in`), the pinned impact word-reveal, the pinned workflow card gallery, parallax (`[data-parallax] img`), nav (desktop bar + collapsing mobile menu), and pointer FX.

Below 900px the nav links collapse into a full-screen overlay panel toggled by `#nav-toggle`. The panel reuses the same `.nav__links` markup rather than duplicating the links, and sits at `z-index:-1` inside `.nav`'s stacking context so it covers the page while leaving the logo and toggle tappable.

Sections are added by writing markup in `index.html` with the right hooks (`data-reveal`, `data-parallax`, an `id`) — `setupReveals`/`setupParallax` pick them up generically. Only `#impact` and `#workflow` have bespoke setup functions, because they pin and render frame-by-frame from scroll progress.

CSS is split as `src/style.css` (tokens, layout, sections, video layer, responsive) and `src/glass.css` (glass panels and buttons). Design tokens are CSS custom properties on `:root` in `style.css` — dark + teal (`--accent: #21c0d6`), Playfair Display / Inter / Space Mono. Use the tokens rather than literal colors.

### Constraints that are easy to break

- **`assetsInlineLimit: 0`** in `vite.config.js` is deliberate — `bg.mp4` and images must stay real files, never base64-inlined.
- **The video must be all-keyframe** (`-g 1 -keyint_min 1 -sc_threshold 0`) or scrubbing stutters. Raw AI-generated MP4s seek poorly; that's the entire reason `encode:bg` exists.
- **Frame 0 of the film is black.** `VIDEO_START = 1.0` offsets the scrub mapping so the hero never lands on a blank frame.
- **`setVideoProgress` checks `readyState` directly** rather than a ready flag set in a listener — in dev the module can attach after `loadedmetadata`/`canplay` already fired. Don't "simplify" this into a boolean flag.
- **`bg.mp4` is ~35 MB, and the `<video>` intentionally ships with `data-src`, not `src`.** `ensureVideoSource()` attaches it only on viewports that actually display the video. Moving the URL back into the `src` attribute would make every phone download 35 MB for a layer CSS hides behind a 78 KB poster.
- **Touch / ≤768px swaps the video for a static poster**; parallax and pointer FX are also disabled there, as is anything gated on `prefers-reduced-motion`.
- **`isTouch` is live, not a snapshot.** It re-syncs on both `matchMedia` change and `resize`, because crossing the breakpoint has to start/stop the scrub and fetch the video. Caching it at import once left the video visible but frozen after a resize.
- **The breakpoints in `main.js` (`mqTouch`, `mqMobileNav`) mirror media queries in `style.css`.** Change one and you must change the other, or the video layer and nav will disagree with their own JS.
- **After any layout change**, ScrollTrigger positions go stale — `ScrollTrigger.refresh()` already fires on `load` and `document.fonts.ready`.

### Layout rules with teeth

- **A pinned element must never exceed `100svh`.** `.impact__pin` and `.workflow__pin` use `height: 100svh` (not `min-height`) plus `overflow: hidden`; `.workflow__track` uses `flex: 0 1 340px` so it surrenders space on short viewports instead of pushing the pin past the viewport. GSAP pins whatever height it measures, so an oversized pin makes its lower half permanently unreachable — this bit the workflow section at 826px on an 800px laptop.
- **GSAP writes the pinned element's measured width/height inline**, so pin sizes are only correct after a refresh. When measuring pins in a headless/emulated browser, note that a CDP resize does not fire `resize`, so values look stale until you dispatch one.
- **Out-specify `.glass` / `.glass-btn`.** `glass.css` imports after `style.css`, so at equal specificity it wins. A bare `.nav__cta { display: none }` loses to `.glass-btn`'s `display: inline-flex`; use `.nav .nav__cta`. The same gotcha is already noted on `.workflow-card`.
- **Anchor clicks must close the mobile menu before scrolling** — `lenis.scrollTo` is a silent no-op while `lenis.stop()` is in effect, which is why `setupNav` calls the shared `closeMobileMenu()` first rather than relying on listener order.

### Dev-only console hooks

In dev, `window.__lenis`, `window.__ST`, and `window.__bgv` are exposed (`window.__bgv.readyState === 4` means fully buffered; `window.__ST.refresh()` recomputes triggers).

## Content guardrails

All brands, copy, and product details are fictional and original — no real brands, logos, or third-party marks. No website text is baked into the video or images; all text is HTML/CSS. Keep motion slow and deliberate.
