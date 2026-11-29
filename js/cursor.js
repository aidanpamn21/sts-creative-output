/**
 * cursor.js: a small "helix comet" that follows the mouse.
 *
 * A soft glow trails the pointer, followed by three short strands in the sector colors
 * (academia, industry, government) that twist around the path the mouse took.
 * - The normal cursor stays, so clicking is never harder.
 * - Mouse only: nothing runs for touch, and nothing is drawn with reduced motion.
 * - It never blocks clicks (pointer-events: none) and is hidden from screen readers.
 * - The drawing loop runs only while the trail is visible, then stops.
 */
import { reducedMotion } from "./motion.js";

const LIFE = 420;      // how long a point of the trail lives, in ms
const AMP = 7;         // how far the strands swing from the path, in px
const TWIST = 0.55;    // how quickly the strands twist along the trail

export function initCursor() {
  if (!window.matchMedia("(pointer: fine)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "cursor-trail";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  const styles = getComputedStyle(document.documentElement);
  const colors = ["--academia-glow", "--industry-glow", "--government-glow"].map((v) => styles.getPropertyValue(v).trim() || "#fff");

  let dpr = 1, W = 0, H = 0;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  };
  resize();
  window.addEventListener("resize", resize);

  const target = { x: -100, y: -100 };
  const pos = { x: -100, y: -100 };
  let points = [], running = false, inside = false, phase = 0, big = 0, bigTarget = 0;

  function frame(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (reducedMotion()) { running = false; points = []; return; }

    // The comet eases toward the mouse, which smooths the trail
    pos.x += (target.x - pos.x) * 0.28;
    pos.y += (target.y - pos.y) * 0.28;
    const moved = Math.hypot(target.x - pos.x, target.y - pos.y) > 0.4;
    if (inside && moved) points.push({ x: pos.x, y: pos.y, t: now });
    while (points.length && now - points[0].t > LIFE) points.shift();
    phase += 0.12;
    big += (bigTarget - big) * 0.2;

    // Three strands twisting around the path
    if (points.length > 2) {
      ctx.lineCap = "round";
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = colors[k];
        let prev = null;
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i];
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          const age = 1 - (now - b.t) / LIFE;            // 1 at the head, 0 at the tail
          const swing = Math.sin(phase - i * TWIST + (k * 2 * Math.PI) / 3) * AMP * age;
          const p = { x: b.x + (-dy / len) * swing, y: b.y + (dx / len) * swing };
          if (prev) {
            ctx.globalAlpha = Math.max(0, age) * 0.75;
            ctx.lineWidth = 0.6 + 1.6 * age;
            ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke();
          }
          prev = p;
        }
      }
    }
    // Soft glow at the head; it grows a little over links and buttons
    if (inside) {
      const r = 16 + 10 * big;
      const g = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, r);
      g.addColorStop(0, `rgba(241, 235, 223, ${0.2 + 0.1 * big})`);
      g.addColorStop(1, "rgba(241, 235, 223, 0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (points.length || moved || Math.abs(bigTarget - big) > 0.02) requestAnimationFrame(frame);
    else running = false; // settled: the glow stays drawn, the loop rests
  }
  const wake = () => { if (!running && !reducedMotion()) { running = true; requestAnimationFrame(frame); } };

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    if (!inside) { pos.x = e.clientX; pos.y = e.clientY; inside = true; }
    target.x = e.clientX; target.y = e.clientY;
    bigTarget = e.target.closest && e.target.closest("a, button, input, [role=button]") ? 1 : 0;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => {
    inside = false; points = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  });
  window.addEventListener("motion:skip", () => { points = []; inside = false; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); });
}
