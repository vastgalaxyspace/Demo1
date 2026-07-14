/* =========================================================
   SONARA PRO — motion controller
   - Lenis smooth scroll
   - GSAP ScrollTrigger
   - Scroll-scrubbed fixed background video
   - Impact word reveal (pinned)
   - Workflow one-card gallery (pinned)
   - Reveal-on-scroll, parallax, nav, cursor, glow
   ========================================================= */

import "./style.css";
import "./glass.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = window.matchMedia("(hover: none)").matches || window.innerWidth <= 768;

/* ---------------------------------------------------------
   1. Smooth scroll (Lenis) wired into ScrollTrigger
   --------------------------------------------------------- */
const lenis = new Lenis({
  duration: 1.15,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: !prefersReduced,
});

lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------------------------------------------------------
   2. Scroll-scrubbed background video
   Map overall page-scroll progress -> bgVideo.currentTime.
   Using a #page-spanning trigger naturally absorbs the extra
   scroll length added by pinned sections.
   --------------------------------------------------------- */
const bgVideo = document.querySelector("#bgv");
let lastVideoT = -1;
let lastProgress = 0;

// The generated film fades in from black; frame 0 is pure black. Start the
// scrub mapping at this offset so the hero always sits on a real composition.
const VIDEO_START = 1.0;
const VIDEO_TAIL = 0.05;

function primeVideo() {
  if (!bgVideo) return;
  // Muted video may play without a gesture: kick the decode pipeline, then
  // park on the first real (post-fade) frame so the hero is never blank.
  const p = bgVideo.play();
  if (p && typeof p.then === "function") {
    p.then(() => {
      bgVideo.pause();
      setVideoProgress(lastProgress, true);
    }).catch(() => {
      // Autoplay refused: retry on first interaction instead.
      const retry = () => primeVideo();
      window.addEventListener("pointerdown", retry, { once: true });
      window.addEventListener("wheel", retry, { once: true, passive: true });
      window.addEventListener("keydown", retry, { once: true });
    });
  }
}

if (bgVideo) {
  // Refresh layout once metadata is known. We deliberately do NOT gate scrubbing
  // on a flag set here: in dev the module can attach after these events already
  // fired, so setVideoProgress checks readyState directly instead.
  bgVideo.addEventListener("loadedmetadata", () => ScrollTrigger.refresh());
  bgVideo.addEventListener("canplay", () => setVideoProgress(lastProgress), { once: true });
  if (bgVideo.readyState >= 2) {
    setVideoProgress(0, true);
  }
  primeVideo();
}

function setVideoProgress(progress, force = false) {
  lastProgress = progress;
  const fill = document.querySelector("#scrollbar-fill");
  if (fill) fill.style.width = (progress * 100).toFixed(2) + "%";

  if (!bgVideo || isTouch) return;
  const dur = bgVideo.duration;
  // readyState >= 2 (HAVE_CURRENT_DATA) means the frame data needed to seek exists.
  if (!dur || Number.isNaN(dur) || bgVideo.readyState < 2) return;

  const t = VIDEO_START + progress * (dur - VIDEO_START - VIDEO_TAIL);
  if (force || Math.abs(t - lastVideoT) > 0.008) {
    bgVideo.currentTime = t;
    lastVideoT = t;
  }
}

ScrollTrigger.create({
  trigger: "#page",
  start: "top top",
  end: "bottom bottom",
  onUpdate: (self) => setVideoProgress(self.progress),
});

/* ---------------------------------------------------------
   3. Reveal-on-scroll
   --------------------------------------------------------- */
function setupReveals() {
  const els = gsap.utils.toArray("[data-reveal]");
  els.forEach((el) => {
    ScrollTrigger.create({
      trigger: el,
      start: "top 85%",
      once: true,
      onEnter: () => el.classList.add("is-in"),
    });
  });
}

/* ---------------------------------------------------------
   4. Impact — pinned word-by-word reveal
   --------------------------------------------------------- */
function setupImpact() {
  const section = document.querySelector("#impact");
  if (!section) return;
  const pin = section.querySelector(".impact__pin");
  const foot = section.querySelector(".impact__foot");
  const words = [...section.querySelectorAll(".word")];

  function render(p) {
    words.forEach((word, i) => {
      const start = (i / words.length) * 0.72;
      const o = gsap.utils.clamp(0, 1, (p - start) / 0.12);
      word.style.opacity = 0.12 + o * 0.88;
      word.style.filter = `blur(${(1 - o) * 8}px)`;
      word.style.transform = `translateY(${(1 - o) * 18}px)`;
    });
    if (foot) foot.classList.toggle("is-in", p > 0.82);
  }

  render(0);

  ScrollTrigger.create({
    trigger: section,
    start: "top top",
    end: () => "+=" + window.innerHeight * 1.7,
    pin,
    scrub: 1,
    invalidateOnRefresh: true,
    onUpdate: (self) => render(self.progress),
  });
}

/* ---------------------------------------------------------
   5. Workflow — one-card-at-a-time pinned gallery
   --------------------------------------------------------- */
function setupWorkflow() {
  const section = document.querySelector("#workflow");
  if (!section) return;
  const track = section.querySelector("#workflow-track");
  const slides = [...track.querySelectorAll(".workflow-card")];
  const progressBar = section.querySelector("#workflow-progress");
  const N = slides.length;

  function render(p) {
    const pos = p * (N - 1);
    slides.forEach((el, i) => {
      const d = pos - i;
      const ad = Math.abs(d);
      el.style.opacity = String(Math.max(0, 1 - ad / 0.6));
      el.style.transform = `translate(calc(-50% + ${-d * 130}px), -50%) scale(${
        1 - Math.min(ad, 1) * 0.06
      })`;
      el.style.filter = `blur(${Math.min(ad * 10, 14)}px)`;
      el.style.zIndex = String(100 - Math.round(ad * 10));
      el.style.pointerEvents = Number(el.style.opacity) > 0.6 ? "auto" : "none";
    });
    if (progressBar) progressBar.style.width = (10 + p * 90).toFixed(1) + "%";
  }

  render(0);

  ScrollTrigger.create({
    trigger: section,
    start: "top top",
    end: () => "+=" + Math.max(1, N - 1) * window.innerHeight * 0.72,
    pin: ".workflow__pin",
    scrub: 1,
    invalidateOnRefresh: true,
    onUpdate: (self) => render(self.progress),
  });
}

/* ---------------------------------------------------------
   6. Subtle parallax on feature imagery
   --------------------------------------------------------- */
function setupParallax() {
  if (prefersReduced || isTouch) return;
  gsap.utils.toArray("[data-parallax] img").forEach((img) => {
    gsap.fromTo(
      img,
      { yPercent: -6 },
      {
        yPercent: 6,
        ease: "none",
        scrollTrigger: {
          trigger: img.closest("[data-parallax]"),
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      },
    );
  });
}

/* ---------------------------------------------------------
   7. Nav — scrolled state + smooth anchor jumps
   --------------------------------------------------------- */
function setupNav() {
  const nav = document.querySelector("#nav");
  ScrollTrigger.create({
    start: "top -80",
    end: 99999,
    onUpdate: (self) => nav.classList.toggle("is-scrolled", self.scroll() > 80),
    onToggle: (self) => nav.classList.toggle("is-scrolled", self.isActive),
  });

  document.querySelectorAll("[data-scroll]").forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = link.getAttribute("href");
      if (!id || !id.startsWith("#")) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.3 });
    });
  });
}

/* ---------------------------------------------------------
   8. Pointer glow + custom cursor (desktop only)
   --------------------------------------------------------- */
function setupPointerFx() {
  if (isTouch || prefersReduced) return;
  const glow = document.querySelector("#glow");
  const cursor = document.querySelector("#cursor");
  let gx = 0, gy = 0, cx = 0, cy = 0, tx = 0, ty = 0;

  window.addEventListener("pointermove", (e) => {
    tx = e.clientX;
    ty = e.clientY;
    if (glow) glow.style.opacity = "1";
    if (cursor) cursor.style.opacity = "1";
  });

  gsap.ticker.add(() => {
    gx += (tx - gx) * 0.08;
    gy += (ty - gy) * 0.08;
    cx += (tx - cx) * 0.18;
    cy += (ty - cy) * 0.18;
    if (glow) glow.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -50%)`;
    if (cursor) cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
  });

  document
    .querySelectorAll("a, button, .workflow-card, .design__card")
    .forEach((el) => {
      el.addEventListener("pointerenter", () => cursor?.classList.add("is-hover"));
      el.addEventListener("pointerleave", () => cursor?.classList.remove("is-hover"));
    });
}

/* ---------------------------------------------------------
   Boot
   --------------------------------------------------------- */
function init() {
  setupReveals();
  setupImpact();
  setupWorkflow();
  setupParallax();
  setupNav();
  setupPointerFx();

  // Recalculate after fonts/images settle.
  window.addEventListener("load", () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
}

init();

/* Dev hooks for Claude Preview / console verification */
if (import.meta.env.DEV) {
  window.__lenis = lenis;
  window.__ST = ScrollTrigger;
  window.__bgv = bgVideo;
}
