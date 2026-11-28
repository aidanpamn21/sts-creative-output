/**
 * helix-canvas.js: the signature triple helix.
 *
 * createHelix(canvas, options) draws three intertwined strands, one per sector:
 *   academia (blue), industry (amber), government (teal).
 * Strands get thicker and brighter where they pass "in front", so the twist reads in 3D.
 * Small nodes along the strands echo the "network" motif.
 *
 * Options:
 *   weights   { academia, industry, government }  strand thickness (profile page reshapes these)
 *   turns     number of full twists across the canvas
 *   speed     rotation in radians per second (one turn every 40 s by default)
 *   amplitude fraction of canvas height used by the twist
 *   palette   "day" (on paper) or "night" (bright strands for dark backgrounds)
 *   glow      draw a soft halo under strands that pass in front (cheap: one wide, faint stroke)
 *   res       pixel-density multiplier; an "echo" layer uses a low value (0.25) so it looks blurred
 *   alpha     overall opacity of the drawing
 *   tilt      0 to 1: strands also sway slowly, so the helix feels alive, not just rotating
 *   simple    true: each strand is one smooth line of even width (used for the soft echo layer)
 *
 * Returns { drawIn(duration), setWeights(weights, animate), showFinal(), destroy() }.
 * Reduced motion: drawn once, fully, with no rotation.
 */
import { reducedMotion, hasGSAP, onMotionPreferenceChange } from "./motion.js";

const SECTORS = [
  { key: "academia", cssVar: "--academia", nightVar: "--academia-glow", fallback: "#1E56A0" },
  { key: "industry", cssVar: "--industry-strand", nightVar: "--industry-glow", fallback: "#B87A10" },
  { key: "government", cssVar: "--government", nightVar: "--government-glow", fallback: "#0E7C6B" },
];

export function createHelix(canvas, opts = {}) {
  const o = {
    turns: 2.5,
    speed: (2 * Math.PI) / 40,
    amplitude: 0.36,
    lineWidth: 3.2,
    nodes: true,
    palette: "day",
    glow: false,
    res: 1,
    alpha: 1,
    tilt: 0,
    simple: false,
    weights: { academia: 1, industry: 1, government: 1 },
    ...opts,
  };
  const ctx = canvas.getContext("2d");
  const styles = getComputedStyle(document.documentElement);
  const colors = SECTORS.map((s) => (styles.getPropertyValue(o.palette === "night" ? s.nightVar : s.cssVar) || s.fallback).trim());
  const state = { p: reducedMotion() ? 1 : 0, rot: 0, w: { ...o.weights } };
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, visible = true, running = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2) * o.res;
    const r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    draw();
  }

  /** One frame: build all segments, sort back-to-front, draw. */
  function draw() {
    if (!W || !H) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const steps = Math.max(80, Math.round(W / 4));
    const amp = H * o.amplitude;
    const cy = H / 2;
    const maxI = Math.floor(steps * state.p);
    const segs = [];
    const dots = [];
    SECTORS.forEach((s, k) => {
      const weight = Math.max(0.35, state.w[s.key] ?? 1);
      const phase = (k * 2 * Math.PI) / 3;
      let prev = null;
      for (let i = 0; i <= maxI; i++) {
        const t = i / steps;
        const th = t * o.turns * 2 * Math.PI + phase + state.rot;
        const sway = o.tilt ? Math.sin(t * Math.PI * 2 + state.rot * 0.7) * amp * 0.25 * o.tilt : 0;
        const pt = { x: t * W, y: cy + amp * Math.sin(th) + sway, z: Math.cos(th) };
        if (prev) segs.push({ a: prev, b: pt, z: (prev.z + pt.z) / 2, k, weight });
        if (o.nodes && i % Math.round(steps / (o.turns * 6)) === 0 && i > 0) dots.push({ ...pt, k, weight });
        prev = pt;
      }
    });
    ctx.lineJoin = "round";
    if (o.simple) {
      // Soft echo: one continuous line per strand, so it stays smooth when drawn small and scaled up.
      ctx.lineCap = "round";
      SECTORS.forEach((sec, k) => {
        const mine = segs.filter((sg) => sg.k === k);
        if (!mine.length) return;
        ctx.globalAlpha = 0.6 * o.alpha;
        ctx.strokeStyle = colors[k];
        ctx.lineWidth = o.lineWidth * Math.max(0.35, state.w[sec.key] ?? 1);
        ctx.beginPath();
        ctx.moveTo(mine[0].a.x, mine[0].a.y);
        mine.forEach((sg) => ctx.lineTo(sg.b.x, sg.b.y));
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      return;
    }
    if (o.glow) {
      // Halo: one wide, faint, continuous stroke under each run of a strand that is in front.
      ctx.lineCap = "round";
      SECTORS.forEach((sec, k) => {
        ctx.strokeStyle = colors[k];
        ctx.lineWidth = o.lineWidth * Math.max(0.35, state.w[sec.key] ?? 1) * 5;
        ctx.globalAlpha = 0.13 * o.alpha;
        ctx.beginPath();
        let open = false;
        for (const sg of segs) {
          if (sg.k !== k) continue;
          if (sg.z > 0.1) {
            if (!open) { ctx.moveTo(sg.a.x, sg.a.y); open = true; }
            ctx.lineTo(sg.b.x, sg.b.y);
          } else open = false;
        }
        ctx.stroke();
      });
    }
    segs.sort((m, n) => m.z - n.z);
    ctx.lineCap = "butt";
    for (const sg of segs) {
      const depth = (sg.z + 1) / 2; // 0 back, 1 front
      ctx.globalAlpha = (0.28 + 0.72 * depth) * o.alpha;
      ctx.strokeStyle = colors[sg.k];
      ctx.lineWidth = o.lineWidth * sg.weight * (0.55 + 0.65 * depth);
      ctx.beginPath();
      ctx.moveTo(sg.a.x, sg.a.y);
      ctx.lineTo(sg.b.x, sg.b.y);
      ctx.stroke();
    }
    for (const d of dots) {
      const depth = (d.z + 1) / 2;
      if (depth < 0.55) continue;
      ctx.globalAlpha = depth * o.alpha;
      ctx.fillStyle = colors[d.k];
      ctx.beginPath();
      ctx.arc(d.x, d.y, (1.6 + 2.2 * depth) * Math.sqrt(d.weight), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(ts) {
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
    last = ts;
    state.rot += o.speed * dt;
    draw();
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running || reducedMotion() || !visible || document.hidden) return;
    running = true; last = 0;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  // Pause when off screen or tab hidden (saves battery)
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    visible ? start() : stop();
  });
  io.observe(canvas);
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onVis);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const onSkip = () => api.showFinal();
  window.addEventListener("motion:skip", onSkip);
  onMotionPreferenceChange(() => (reducedMotion() ? api.showFinal() : start()));
  resize();

  const api = {
    /** Strands draw in from left to right, then rotation starts. */
    drawIn(duration = 1.6) {
      if (reducedMotion() || !hasGSAP()) return api.showFinal();
      state.p = 0;
      window.gsap.to(state, { p: 1, duration, ease: "power2.inOut", onUpdate: draw, onComplete: start });
    },
    setWeights(weights, animate = true) {
      const target = { ...state.w, ...weights };
      if (!animate || reducedMotion() || !hasGSAP()) {
        state.w = target;
        draw();
        return;
      }
      window.gsap.to(state.w, { ...target, duration: 0.9, ease: "power2.inOut", onUpdate: draw });
    },
    showFinal() {
      if (hasGSAP()) window.gsap.killTweensOf(state);
      state.p = 1;
      stop();
      draw();
    },
    start,
    destroy() {
      stop(); io.disconnect(); ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("motion:skip", onSkip);
    },
  };
  return api;
}

/**
 * createSpine(): thin vertical helix on the left edge of content pages (desktop only).
 * It twists as you scroll, a quiet reminder of the thread running through every page.
 */
export function createSpine() {
  const host = document.createElement("div");
  host.className = "spine";
  host.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  host.append(canvas);
  document.body.append(host);

  const ctx = canvas.getContext("2d");
  const styles = getComputedStyle(document.documentElement);
  const colors = SECTORS.map((s) => (styles.getPropertyValue(s.cssVar) || s.fallback).trim());
  let W = 0, H = 0, dpr = 1, ticking = false;

  function draw() {
    ticking = false;
    if (!W || !H) return;
    const scroll = reducedMotion() ? 0 : window.scrollY;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const period = 220, amp = W * 0.36, cx = W / 2;
    const segs = [];
    SECTORS.forEach((s, k) => {
      let prev = null;
      for (let y = 0; y <= H; y += 4) {
        const th = ((y + scroll * 0.6) / period) * 2 * Math.PI + (k * 2 * Math.PI) / 3;
        const pt = { x: cx + amp * Math.sin(th), y, z: Math.cos(th) };
        if (prev) segs.push({ a: prev, b: pt, z: (prev.z + pt.z) / 2, k });
        prev = pt;
      }
    });
    segs.sort((m, n) => m.z - n.z);
    ctx.lineCap = "butt";
    for (const sg of segs) {
      const d = (sg.z + 1) / 2;
      // fade out at top and bottom edges
      const edge = Math.min(1, sg.a.y / 80, (H - sg.a.y) / 80);
      ctx.globalAlpha = (0.15 + 0.55 * d) * Math.max(0, edge);
      ctx.strokeStyle = colors[sg.k];
      ctx.lineWidth = 1 + 1.6 * d;
      ctx.beginPath();
      ctx.moveTo(sg.a.x, sg.a.y);
      ctx.lineTo(sg.b.x, sg.b.y);
      ctx.stroke();
    }
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    draw();
  }
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener("scroll", () => {
    if (!ticking && !reducedMotion()) {
      ticking = true;
      requestAnimationFrame(draw);
    }
  }, { passive: true });
  resize();
}
