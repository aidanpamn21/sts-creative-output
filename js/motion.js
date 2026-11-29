/**
 * motion.js: every animation rule in one place.
 *
 * Rules (from the design system):
 *  - Hovers 150 ms, state changes 300 ms, reveals 600 ms max.
 *  - Section reveals: 20 px rise + fade, once, 60 ms stagger.
 *  - Reduced motion: no drawing, rotation or parallax; show final states.
 *  - If GSAP fails to load, everything is simply shown (no hidden content).
 */
const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
let skipped = false;

export const reducedMotion = () => mq.matches || skipped;
export const hasGSAP = () => typeof window.gsap !== "undefined";

/** "Skip animation": jump every running animation to its end state. */
export function skipAnimations() {
  skipped = true;
  if (hasGSAP()) {
    window.gsap.globalTimeline.getChildren(true, true, true).forEach((t) => t.progress(1));
  }
  document.documentElement.classList.add("motion-skipped");
  window.dispatchEvent(new Event("motion:skip"));
}

export function initMotion() {
  if (!hasGSAP()) return false;
  const { gsap } = window;
  const plugins = [window.ScrollTrigger, window.SplitText].filter(Boolean);
  gsap.registerPlugin(...plugins);
  gsap.defaults({ ease: "power3.out", duration: 0.5 });
  return true;
}

/** Fade-and-rise reveal for content as it scrolls into view (once). */
export function reveal(targets) {
  if (reducedMotion() || !hasGSAP() || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  const els = gsap.utils.toArray(targets).filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.9);
  if (!els.length) return;
  // Opacity only (not visibility): hidden-by-visibility content would drop out of the
  // keyboard Tab order. Focusing anything inside reveals it at once.
  gsap.set(els, { opacity: 0, y: 20 });
  const show = (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, overwrite: true });
  ScrollTrigger.batch(els, { start: "top 90%", once: true, onEnter: show });
  els.forEach((el) => el.addEventListener("focusin", () => show([el]), { once: true }));
}

/** Headline reveal line by line (SplitText). Waits for fonts so lines are measured correctly. */
export async function revealHeadline(el, { delay = 0 } = {}) {
  if (!el || reducedMotion() || !hasGSAP() || !window.SplitText) return null;
  try {
    await document.fonts.ready;
  } catch { /* fonts API missing: carry on */ }
  const { gsap, SplitText } = window;
  let tween;
  SplitText.create(el, {
    type: "lines",
    mask: "lines",
    aria: "none", // lines stay readable text; no aria-label on a plain paragraph
    autoSplit: true,
    onSplit(self) {
      tween = gsap.from(self.lines, { yPercent: 105, duration: 0.6, stagger: 0.09, delay, ease: "power4.out" });
      return tween;
    },
  });
  return tween;
}

/** Animate a number in an element from its current value to `to`. */
export function countTo(el, to, { duration = 0.6, suffix = "" } = {}) {
  const from = Number(el.dataset.value || 0);
  el.dataset.value = to;
  if (reducedMotion() || !hasGSAP()) {
    el.textContent = `${Math.round(to)}${suffix}`;
    return;
  }
  const obj = { v: from };
  window.gsap.to(obj, {
    v: to,
    duration,
    ease: "power2.out",
    onUpdate: () => (el.textContent = `${Math.round(obj.v)}${suffix}`),
  });
}

/** Small "this changed" pulse for feedback (game values, saved states). */
export function pulse(el) {
  if (!el || reducedMotion() || !hasGSAP()) return;
  window.gsap.fromTo(el, { scale: 0.96 }, { scale: 1, duration: 0.3, ease: "back.out(3)" });
}

/** Fade/rise a freshly inserted element (used for game feedback and outcomes). */
export function enter(el, { y = 12, delay = 0 } = {}) {
  if (!el || reducedMotion() || !hasGSAP()) return;
  // Opacity only (not visibility): an element hidden by visibility cannot take keyboard focus.
  window.gsap.from(el, { opacity: 0, y, duration: 0.4, delay });
}

/** Re-run when the user turns reduced motion on/off mid-visit. */
export function onMotionPreferenceChange(fn) {
  mq.addEventListener ? mq.addEventListener("change", fn) : mq.addListener(fn);
}
