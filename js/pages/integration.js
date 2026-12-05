/**
 * pages/integration.js: the Integration Lab.
 *  1. Constellation: each module is a star; each thread (content/integration.json) is a line joining
 *     the modules it appears in.
 *  2. Triple helix explorer: pick academia, industry, or government to see where that sector shows up
 *     in every module (from each module's "helixLens") and which threads involve it.
 */
import { CONFIG } from "../config.js";
import { h, s, rich, $, setChildren } from "../dom.js";
import { tryJSON, isMissing, isHiddenDraft, placeholder, cite } from "../content-loader.js";
import { reveal } from "../motion.js";

const LABEL = { academia: "Academia", industry: "Industry", government: "Government" };

/** Where each module's star sits in the map, as fractions of its width and height. */
const POS = { m1: [0.14, 0.7], m2: [0.37, 0.24], m3: [0.63, 0.3], m4: [0.86, 0.72] };

/**
 * The constellation: four module stars, one line per thread joining the modules it links.
 * Stars are links into the rooms. Threads are picked with the buttons under the map
 * (or by clicking a line); the detail panel then explains the connection.
 */
function constellation(threads, mods) {
  const linked = threads.filter((t) => (t.modules || []).filter((m) => POS[m]).length >= 2);
  const box = h("div", { class: `constel${linked.length ? "" : " constel--empty"}` });
  const svg = s("svg", { class: "constel__lines", "aria-hidden": "true", focusable: "false" });
  const detail = h("div", { class: "constel__detail", "aria-live": "polite" });
  let active = null;

  // Lines (one visible path and one wide invisible path that is easier to click)
  const lines = new Map();
  linked.forEach((t, i) => {
    const path = s("path", { class: "constel__line mo-draw", pathLength: 1, style: `--i:${i * 2}` });
    const hit = s("path", { class: "constel__hit" });
    hit.addEventListener("click", () => select(t.id));
    hit.addEventListener("pointerenter", () => path.classList.add("is-hover"));
    hit.addEventListener("pointerleave", () => path.classList.remove("is-hover"));
    svg.append(path, hit);
    lines.set(t.id, { path, hit, t, i });
  });

  // Stars: real links, so they work by keyboard and screen reader
  const stars = CONFIG.MODULES.map((m) => {
    const mod = mods[m];
    const n = mod?.number || m.slice(1);
    return h(
      "a",
      { class: "star", href: `module-${n}.html`, "data-module": m, style: { left: `${POS[m][0] * 100}%`, top: `${POS[m][1] * 100}%` } },
      h("span", { class: "star__dot", "aria-hidden": "true" }),
      h("span", { class: "star__label" }, h("span", { class: "star__num" }, `Module ${n}`), !isMissing(mod?.title) ? h("span", { class: "star__title" }, mod.title) : null)
    );
  });
  box.append(svg, ...stars);

  function draw() {
    const W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const n = linked.length;
    lines.forEach(({ path, hit, t, i }) => {
      const pts = CONFIG.MODULES.filter((m) => t.modules.includes(m)).map((m) => [POS[m][0] * W, POS[m][1] * H]);
      // Threads that share the same pair of modules bow apart, so every line can be seen
      const bow = (i - (n - 1) / 2) * Math.min(22, W / 24);
      let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let k = 1; k < pts.length; k++) {
        const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
        const len = Math.hypot(x1 - x0, y1 - y0) || 1;
        const cx = (x0 + x1) / 2 + (-(y1 - y0) / len) * bow, cy = (y0 + y1) / 2 + ((x1 - x0) / len) * bow;
        d += ` Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      }
      path.setAttribute("d", d);
      hit.setAttribute("d", d);
    });
  }

  // Thread buttons
  const buttons = new Map();
  const btnRow = h("div", { class: "constel__threads", role: "group", "aria-label": "Threads" },
    threads.map((t) => {
      const isLinked = lines.has(t.id);
      const btn = h("button", { class: `thread-btn${isLinked ? "" : " thread-btn--unlinked"}`, type: "button", "aria-pressed": "false" }, t.title);
      btn.addEventListener("click", () => select(t.id));
      if (isLinked) {
        const { path } = lines.get(t.id);
        ["pointerenter", "focus"].forEach((ev) => btn.addEventListener(ev, () => path.classList.add("is-hover")));
        ["pointerleave", "blur"].forEach((ev) => btn.addEventListener(ev, () => path.classList.remove("is-hover")));
      }
      buttons.set(t.id, btn);
      return btn;
    })
  );

  function showDetail(t) {
    if (!t) {
      detail.replaceChildren(h("p", { class: "muted" }, linked.length ? "Pick a thread to see how the modules connect." : "Threads will appear here once they are linked to modules."));
      return;
    }
    const inMods = CONFIG.MODULES.filter((m) => (t.modules || []).includes(m));
    setChildren(detail,
      h("h3", { class: "constel__title" }, t.title),
      isMissing(t.question) ? placeholder(t.owner, "the question this thread asks") : h("p", { class: "constel__question" }, rich(t.question)),
      isMissing(t.note) ? placeholder(t.owner, "a short note on how the modules connect here") : [t.note].flat().filter((x) => !isMissing(x)).map((x) => h("p", {}, rich(x))),
      !isMissing(t.source) ? h("p", { class: "small" }, cite(t.source, t.page, t.owner)) : null,
      inMods.length
        ? h("p", { class: "constel__where" }, "Appears in: ", inMods.map((m) => h("a", { class: `chip chip--${m}`, href: `module-${mods[m]?.number || m.slice(1)}.html` }, `Module ${mods[m]?.number || m.slice(1)}`)))
        : placeholder(t.owner, "which modules this thread appears in (2 or more)")
    );
  }

  function select(id) {
    active = active === id ? null : id;
    const t = threads.find((x) => x.id === active) || null;
    box.classList.toggle("has-active", !!(t && lines.has(t.id)));
    lines.forEach(({ path }, lid) => path.classList.toggle("is-active", lid === active));
    buttons.forEach((btn, bid) => btn.setAttribute("aria-pressed", String(bid === active)));
    stars.forEach((st) => st.classList.toggle("is-on", !!t && (t.modules || []).includes(st.dataset.module)));
    showDetail(t);
  }

  /** Called by the sector explorer: tint the threads that involve a sector. Returns how many match. */
  function highlightSector(k) {
    let count = 0;
    box.dataset.sector = k || "";
    threads.forEach((t) => {
      const on = !!k && (t.sectors || []).includes(k);
      if (on) count += 1;
      buttons.get(t.id)?.classList.toggle("is-match", on);
      buttons.get(t.id)?.classList.toggle("is-dim", !!k && !on);
      lines.get(t.id)?.path.classList.toggle("is-match", on);
      lines.get(t.id)?.path.classList.toggle("is-dim", !!k && !on);
    });
    return count;
  }

  let rt;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(draw, 60); }).observe(box);
  requestAnimationFrame(draw);
  // Open on the first linked thread, so the map explains itself at first sight
  if (linked.length) select(linked[0].id); else showDetail(null);

  return { el: h("div", { class: "constel-wrap" }, box, btnRow, detail), highlightSector, linkedCount: linked.length };
}

function explorer(mods, map) {
  const out = h("div", { class: "explorer__out", "aria-live": "polite" },
    h("p", { class: "muted" }, "Pick a sector to see where it shows up in each module."));
  const buttons = CONFIG.SECTORS.map((k) =>
    h("button", { class: `sector-btn sector-btn--${k}`, type: "button", "aria-pressed": "false", "data-sector": k }, LABEL[k])
  );
  const pick = (k) => {
    const same = buttons.find((b) => b.dataset.sector === k).getAttribute("aria-pressed") === "true";
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(!same && b.dataset.sector === k)));
    const matches = map ? map.highlightSector(same ? null : k) : 0;
    if (same) {
      out.replaceChildren(h("p", { class: "muted" }, "Pick a sector to see where it shows up in each module."));
      return;
    }
    const panels = CONFIG.MODULES.map((m) => {
      const mod = mods[m];
      const text = mod?.helixLens?.[k];
      const body = isMissing(text) ? placeholder(mod?.owner, `how ${k} shows up in Module ${mod?.number || ""}`) : h("p", {}, rich(text));
      if (!body) return null;
      return h(
        "div",
        { class: "explorer__panel", "data-module": m },
        h("h3", {}, h("a", { href: `module-${mod?.number}.html#lens` }, `Module ${mod?.number}: ${mod?.title || ""}`)),
        body
      );
    }).filter(Boolean);
    out.replaceChildren(
      h("p", { class: `explorer__lead sector sector--${k}` }, `${LABEL[k]} across the journey`),
      panels.length ? h("div", { class: `explorer__grid explorer__grid--${k}` }, panels) : h("p", { class: "muted" }, "No notes for this sector yet."),
      h("p", { class: "small muted" }, matches ? `${matches} thread${matches > 1 ? "s" : ""} above involve ${LABEL[k].toLowerCase()} and are highlighted.` : `No threads are tagged with ${LABEL[k].toLowerCase()} yet.`)
    );
  };
  buttons.forEach((b) => b.addEventListener("click", () => pick(b.dataset.sector)));
  return h(
    "section",
    { class: "explorer", "aria-labelledby": "explorer-h" },
    h("h2", { id: "explorer-h" }, "Triple helix explorer"),
    h("p", {}, "Academia, industry, and government show up in every module. Choose one to follow it through the journey."),
    h("div", { class: "sector-btns", role: "group", "aria-label": "Choose a sector" }, buttons),
    out
  );
}

export default async function integration() {
  const [data, ...modList] = await Promise.all([
    tryJSON("content/integration.json", { threads: [] }),
    ...CONFIG.MODULES.map((m) => tryJSON(`content/modules/${m}.json`, null)),
  ]);
  const mods = Object.fromEntries(CONFIG.MODULES.map((m, i) => [m, modList[i]]));
  const threads = (data.threads || []).filter((t) => !isHiddenDraft(t) && !isMissing(t.title));

  // At launch, show only threads that actually link modules.
  const shown = (CONFIG.SHOW_PLACEHOLDERS ? threads : threads.filter((t) => (t.modules || []).length >= 2))
    .map((t, i) => ({ ...t, id: t.id || `thread-${i}` }));
  const need = Math.max(0, 6 - threads.length);
  // At launch, skip the map entirely until at least one thread links modules.
  const map = shown.length || CONFIG.SHOW_PLACEHOLDERS ? constellation(shown, mods) : null;
  const mapSection = map
    ? h(
        "section",
        { class: "constel-section", "aria-labelledby": "threads-h" },
        h("h2", { id: "threads-h" }, "Threads across the modules"),
        h("p", {}, "Each star is a module. Each line is a thread: a question that comes up in more than one module. Pick a thread to see where it runs."),
        map.el,
        !map.linkedCount ? placeholder("Aidan", "which modules each thread links (2 or more per thread). Lines appear on the map once they are set.", { block: true }) : null,
        need ? placeholder("Aidan", `${need} more thread${need > 1 ? "s" : ""} in content/integration.json (aim for 6 to 10)`, { block: true }) : null
      )
    : null;
  $("#page-root").replaceChildren(...[mapSection, explorer(mods, map)].filter(Boolean));
  reveal(".explorer");
}
