/**
 * journey-map.js: the scroll-drawn helix thread on journey.html.
 *
 * The three sector strands run down the page. As the visitor scrolls:
 *  - the strands draw themselves (stroke-dashoffset),
 *  - a marker travels down the thread,
 *  - each stop's node "lights up" when the thread reaches it.
 * Phone: thread on the left edge. Desktop: thread in the middle, stops alternate sides.
 * Reduced motion: thread fully drawn, all nodes lit, no marker.
 */
import { s } from "./dom.js";
import { reducedMotion, hasGSAP } from "./motion.js";

const STRANDS = [
  { key: "academia", color: "var(--academia-glow)" },
  { key: "industry", color: "var(--industry-glow)" },
  { key: "government", color: "var(--government-glow)" },
];

export function createJourneyMap(section) {
  const svg = s("svg", { class: "journey__thread", "aria-hidden": "true", focusable: "false" });
  // Each strand is drawn twice: a wide faint halo underneath, and the crisp line on top.
  const halos = STRANDS.map((st) =>
    s("path", { fill: "none", stroke: st.color, "stroke-width": 10, "stroke-linecap": "round", opacity: 0.16, class: "strand-halo" })
  );
  const paths = STRANDS.map((st) =>
    s("path", { fill: "none", stroke: st.color, "stroke-width": 2.5, "stroke-linecap": "round", class: `strand strand--${st.key}` })
  );
  const markerGlow = s("circle", { r: 26, fill: "var(--night-ink)", opacity: 0.18, class: "journey__marker-glow" });
  const markerCore = s("circle", { r: 7, fill: "var(--night-ink)" });
  const marker = s("g", { class: "journey__marker" },
    markerGlow,
    s("circle", { r: 13, fill: "var(--night)", stroke: "var(--night-ink)", "stroke-width": 2 }),
    markerCore
  );
  svg.append(...halos, ...paths, marker);
  section.prepend(svg);

  const stops = Array.from(section.querySelectorAll(".stop"));
  let lengths = [], H = 0, axis = 0, trigger = null, progress = reducedMotion() ? 1 : 0;

  function layout() {
    const rect = section.getBoundingClientRect();
    // Two-sided layout only from 960px; tablets and phones keep the thread on the left
    const desktop = window.matchMedia("(min-width: 60rem)").matches;
    // Node y positions (center of each stop's node). The thread ends at the last node,
    // so it never runs through the final stop's title and text.
    stops.forEach((st) => {
      const node = st.querySelector(".stop__node");
      const r = node.getBoundingClientRect();
      st.dataset.y = r.top + r.height / 2 - rect.top;
    });
    H = stops.length ? Number(stops[stops.length - 1].dataset.y) : rect.height;
    axis = desktop ? rect.width / 2 : 22;
    const amp = desktop ? 26 : 14;
    const period = desktop ? 300 : 220;
    svg.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
    svg.setAttribute("width", rect.width);
    svg.setAttribute("height", rect.height);
    paths.forEach((p, k) => {
      let d = "";
      for (let y = 0; y <= H; y += 6) {
        const x = axis + amp * Math.sin((y / period) * 2 * Math.PI + (k * 2 * Math.PI) / 3);
        d += `${y ? "L" : "M"}${x.toFixed(1)} ${y}`;
      }
      p.setAttribute("d", d);
      halos[k].setAttribute("d", d);
    });
    lengths = paths.map((p) => p.getTotalLength());
    paths.forEach((p, i) => p.setAttribute("stroke-dasharray", lengths[i]));
    halos.forEach((p, i) => p.setAttribute("stroke-dasharray", lengths[i]));
    render();
  }

  function render() {
    const p = progress;
    paths.forEach((path, i) => path.setAttribute("stroke-dashoffset", lengths[i] * (1 - p)));
    halos.forEach((path, i) => path.setAttribute("stroke-dashoffset", lengths[i] * (1 - p)));
    const y = p * H;
    marker.setAttribute("transform", `translate(${axis} ${y})`);
    marker.style.display = reducedMotion() || p <= 0 || p >= 1 ? "none" : "";
    let current = null;
    stops.forEach((st) => {
      const reached = y + 2 >= Number(st.dataset.y);
      st.classList.toggle("is-reached", reached);
      if (reached) current = st;
    });
    // The marker takes on the color of the module it has reached
    const color = current ? getComputedStyle(current).getPropertyValue("--accent-bright").trim() || "var(--night-ink)" : "var(--night-ink)";
    markerGlow.setAttribute("fill", color);
    markerCore.setAttribute("fill", color);
  }

  function bind() {
    if (trigger) trigger.kill();
    trigger = null;
    if (reducedMotion() || !hasGSAP() || !window.ScrollTrigger) {
      progress = 1;
      render();
      return;
    }
    trigger = window.ScrollTrigger.create({
      trigger: section,
      start: "top 55%",
      end: () => `top+=${Math.max(1, H)} 55%`,
      invalidateOnRefresh: true,
      scrub: 0.4,
      onUpdate: (self) => {
        progress = self.progress;
        render();
      },
    });
    progress = trigger.progress;
    render();
  }

  layout();
  bind();
  let rt;
  new ResizeObserver(() => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      layout();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }, 120);
  }).observe(section);
  window.addEventListener("motion:skip", () => { progress = 1; if (trigger) trigger.kill(); render(); });

  return { refresh: layout };
}
