/**
 * motifs.js: quiet background drawings for each module header, in the module's accent color.
 *   m1 knowledge and institutions: a ruled ledger grid with columns (archives, registries)
 *   m2 networks and signals: nodes joined by links
 *   m3 climate and terrain: topographic contour lines
 *   m4 cosmos: orbits and stars
 * All drawings are original and generated here (no clip art). A fixed seed keeps them stable.
 */
import { s } from "./dom.js";
import { reducedMotion } from "./motion.js";

function rng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 600, H = 360;

function ledger() {
  const g = [];
  for (let y = 20; y < H; y += 18) g.push(s("line", { x1: 0, y1: y, x2: W, y2: y, "stroke-width": 0.6 }));
  for (const x of [120, 250, 330, 470]) g.push(s("line", { x1: x, y1: 0, x2: x, y2: H, "stroke-width": 1.2 }));
  const r = rng(11);
  for (let i = 0; i < 26; i++) {
    const col = [0, 120, 250, 330, 470][Math.floor(r() * 5)];
    const y = 20 + 18 * Math.floor(r() * 18);
    g.push(s("line", { x1: col + 8, y1: y - 6, x2: col + 8 + 30 + r() * 60, y2: y - 6, "stroke-width": 3, "stroke-linecap": "round", class: "mo-draw", pathLength: 1, style: `--i:${i}` }));
  }
  return g;
}

function network() {
  const r = rng(23);
  const pts = Array.from({ length: 22 }, () => [40 + r() * (W - 60), 20 + r() * (H - 40)]);
  const g = [];
  pts.forEach((a, i) => {
    const near = pts
      .map((b, j) => [j, Math.hypot(a[0] - b[0], a[1] - b[1])])
      .filter(([j]) => j !== i)
      .sort((x, y) => x[1] - y[1])
      .slice(0, 2);
    near.forEach(([j]) => g.push(s("line", { x1: a[0], y1: a[1], x2: pts[j][0], y2: pts[j][1], "stroke-width": 1 })));
  });
  pts.forEach(([x, y], i) => g.push(s("circle", { cx: x, cy: y, r: i % 5 === 0 ? 6 : 3, fill: "currentColor", stroke: "none" })));
  pts.filter((_, i) => i % 5 === 0).forEach(([x, y], i) => g.push(s("circle", { cx: x, cy: y, r: 14, "stroke-width": 1.2, class: "mo-pulse", style: `--i:${i}` })));
  return g;
}

function contours() {
  const g = [];
  const r = rng(5);
  const centers = [[420, 170], [180, 260]];
  centers.forEach(([cx, cy], c) => {
    const wob = Array.from({ length: 6 }, () => r() * Math.PI * 2);
    for (let k = 1; k <= (c ? 6 : 9); k++) {
      let d = "";
      for (let a = 0; a <= 64; a++) {
        const t = (a / 64) * Math.PI * 2;
        const rad = k * 22 + 6 * Math.sin(t * 3 + wob[0] + k * 0.3) + 4 * Math.sin(t * 5 + wob[1]);
        d += `${a ? "L" : "M"}${(cx + rad * 1.35 * Math.cos(t)).toFixed(1)} ${(cy + rad * Math.sin(t)).toFixed(1)}`;
      }
      g.push(s("path", { d: d + "Z", "stroke-width": k % 4 === 0 ? 1.6 : 0.8, class: "mo-draw", pathLength: 1, style: `--i:${k + c * 9}` }));
    }
  });
  return g;
}

function cosmos() {
  const g = [];
  const cx = 400, cy = 190;
  g.push(s("circle", { cx, cy, r: 10, fill: "currentColor", stroke: "none" }));
  [[60, 0.45], [110, 0.42], [170, 0.4], [240, 0.38]].forEach(([rx, k], i) => {
    g.push(s("ellipse", { cx, cy, rx, ry: rx * k, "stroke-width": 0.9, transform: `rotate(-12 ${cx} ${cy})` }));
    const t = 0.8 + i * 1.7;
    const x = cx + rx * Math.cos(t), y = cy + rx * k * Math.sin(t);
    // Each planet travels along its own oval orbit; inner orbits are faster.
    const ry = rx * k;
    const orbit = `M${cx + rx} ${cy} A${rx} ${ry} 0 1 1 ${cx - rx} ${cy} A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}`;
    const dur = 26 + i * 16;
    g.push(s("g", { transform: `rotate(-12 ${cx} ${cy})` },
      s("circle", { r: 3 + i, fill: "currentColor", stroke: "none" },
        s("animateMotion", { dur: `${dur}s`, begin: `-${(t / (Math.PI * 2)) * dur}s`, repeatCount: "indefinite", path: orbit }))));
  });
  const r = rng(42);
  for (let i = 0; i < 40; i++) g.push(s("circle", { cx: r() * W, cy: r() * H, r: r() * 1.4 + 0.4, fill: "currentColor", stroke: "none" }));
  return g;
}

const DRAW = { m1: ledger, m2: network, m3: contours, m4: cosmos };

export function motif(moduleId) {
  const draw = DRAW[moduleId];
  if (!draw) return null;
  const svg = s(
    "svg",
    { class: `motif motif--${moduleId}`, viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMaxYMid slice", "aria-hidden": "true", focusable: "false" },
    s("g", { fill: "none", stroke: "currentColor" }, draw())
  );
  // SVG orbit animation ignores the reduced-motion setting by itself, so pause it here.
  if (reducedMotion() && svg.pauseAnimations) requestAnimationFrame(() => svg.pauseAnimations());
  return svg;
}
