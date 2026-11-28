/**
 * starfield.js: layered night sky for the hero, journey and profile.
 *
 * Each layer is a small star tile drawn once on a canvas, then used as a repeating
 * background. Layers move at different speeds when you scroll (and, on desktop, when you
 * move the mouse), which gives depth (parallax) for almost no cost: only transforms change.
 * Reduced motion: stars stay still.
 *
 * createStarfield(host, { fixed, pointer }) adds the layers inside `host`.
 *   fixed   true: the sky stays behind the whole page (journey); false: it fills host only
 *   pointer true: layers drift with the mouse on devices with a fine pointer
 */
import { reducedMotion } from "./motion.js";

const LAYERS = [
  { count: 70, size: [0.4, 1.0], alpha: [0.25, 0.6], speed: 0.08, drift: 6 },
  { count: 34, size: [0.8, 1.6], alpha: [0.4, 0.85], speed: 0.18, drift: 14 },
  { count: 10, size: [1.4, 2.4], alpha: [0.7, 1], speed: 0.32, drift: 26, glow: true },
];
const TILE = 420;

function tile(spec, seed) {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const c = document.createElement("canvas");
  c.width = c.height = TILE;
  const x = c.getContext("2d");
  for (let i = 0; i < spec.count; i++) {
    const px = rnd() * TILE, py = rnd() * TILE;
    const r = spec.size[0] + rnd() * (spec.size[1] - spec.size[0]);
    const warm = rnd() > 0.82;
    x.globalAlpha = spec.alpha[0] + rnd() * (spec.alpha[1] - spec.alpha[0]);
    x.fillStyle = warm ? "#FFE3A3" : "#F1EBDF";
    if (spec.glow) {
      const g = x.createRadialGradient(px, py, 0, px, py, r * 5);
      g.addColorStop(0, warm ? "rgba(255,227,163,.55)" : "rgba(180,205,255,.5)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.save(); x.fillStyle = g; x.beginPath(); x.arc(px, py, r * 5, 0, 7); x.fill(); x.restore();
    }
    x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
  }
  return c.toDataURL("image/png");
}

export function createStarfield(host, { fixed = false, pointer = false } = {}) {
  const sky = document.createElement("div");
  sky.className = `starfield${fixed ? " starfield--fixed" : ""}`;
  sky.setAttribute("aria-hidden", "true");
  const layers = LAYERS.map((spec, i) => {
    const el = document.createElement("div");
    el.className = `starfield__layer starfield__layer--${i + 1}`;
    el.style.backgroundImage = `url(${tile(spec, 17 + i * 101)})`;
    el.style.backgroundSize = `${TILE}px ${TILE}px`;
    sky.append(el);
    return { el, spec };
  });
  host.prepend(sky);

  let px = 0, py = 0, ticking = false;
  const render = () => {
    ticking = false;
    if (reducedMotion()) {
      layers.forEach(({ el }) => (el.style.transform = ""));
      return;
    }
    const y = fixed ? window.scrollY : Math.max(0, window.scrollY);
    layers.forEach(({ el, spec }) => {
      const sy = -((y * spec.speed) % TILE);
      el.style.transform = `translate3d(${(px * spec.drift).toFixed(1)}px, ${(sy + py * spec.drift).toFixed(1)}px, 0)`;
    });
  };
  const request = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(render); }
  };
  window.addEventListener("scroll", request, { passive: true });
  if (pointer && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", (e) => {
      px = e.clientX / window.innerWidth - 0.5;
      py = e.clientY / window.innerHeight - 0.5;
      request();
    }, { passive: true });
  }
  render();
  return { el: sky };
}

/**
 * Pointer parallax for any set of elements: { el, depth } pairs move a little with the mouse.
 * Desktop with a fine pointer only; nothing happens with reduced motion.
 */
export function pointerParallax(items) {
  if (!window.matchMedia("(pointer: fine)").matches) return;
  let ticking = false, px = 0, py = 0;
  const render = () => {
    ticking = false;
    if (reducedMotion()) return items.forEach(({ el }) => (el.style.translate = ""));
    items.forEach(({ el, depth }) => (el.style.translate = `${(px * depth).toFixed(1)}px ${(py * depth).toFixed(1)}px`));
  };
  window.addEventListener("pointermove", (e) => {
    px = e.clientX / window.innerWidth - 0.5;
    py = e.clientY / window.innerHeight - 0.5;
    if (!ticking) { ticking = true; requestAnimationFrame(render); }
  }, { passive: true });
}
