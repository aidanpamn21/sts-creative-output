/**
 * pages/integration.js: the Integration Lab.
 *  1. Thread map: each thread (content/integration.json) is a row; a line joins the modules it appears in.
 *  2. Triple helix explorer: pick academia, industry, or government to see where that sector shows up
 *     in every module (from each module's "helixLens") and which threads involve it.
 */
import { CONFIG } from "../config.js";
import { h, rich, $ } from "../dom.js";
import { tryJSON, isMissing, isHiddenDraft, placeholder, cite } from "../content-loader.js";
import { reveal } from "../motion.js";

const LABEL = { academia: "Academia", industry: "Industry", government: "Government" };

function threadRow(t, mods, idx) {
  const linked = CONFIG.MODULES.map((m) => (t.modules || []).includes(m));
  const first = linked.indexOf(true), last = linked.lastIndexOf(true);
  const detailId = `thread-${t.id || idx}`;
  const toggle = h("button", { class: "thread__toggle", type: "button", "aria-expanded": "false", "aria-controls": detailId }, t.title || "Untitled thread");
  const cells = !linked.some(Boolean)
    ? h("p", { class: "thread__empty" }, "Modules not linked yet")
    : h(
    "div",
    { class: "thread__cells", "aria-hidden": "true" },
    first >= 0 && last > first ? h("span", { class: "thread__line", style: { left: `${((first + 0.5) / 4) * 100}%`, width: `${((last - first) / 4) * 100}%` } }) : null,
    CONFIG.MODULES.map((m, i) => h("span", { class: `thread__cell${linked[i] ? " is-on" : ""}`, "data-m": m }, h("span", { class: "thread__dot" })))
  );
  const where = linked.some(Boolean)
    ? h("p", { class: "thread__where" }, "Appears in: ", CONFIG.MODULES.filter((_, i) => linked[i]).map((m) => {
        const mod = mods[m];
        return h("a", { class: `chip chip--${m}`, href: `module-${mod?.number || m.slice(1)}.html` }, `Module ${mod?.number || m.slice(1)}`);
      }))
    : placeholder(t.owner, "which modules this thread appears in (2 or more)");
  const detail = h(
    "div",
    { class: "thread__detail", id: detailId, hidden: true },
    isMissing(t.question) ? placeholder(t.owner, "the question this thread asks") : h("p", { class: "thread__question" }, rich(t.question)),
    isMissing(t.note) ? placeholder(t.owner, "a short note on how the modules connect here") : h("p", {}, rich(t.note)),
    !isMissing(t.source) ? h("p", { class: "small" }, cite(t.source, t.page, t.owner)) : null,
    where
  );
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    detail.hidden = !open;
  });
  return h(
    "li",
    { class: "thread", "data-sectors": (t.sectors || []).join(" ") },
    h("div", { class: "thread__head" }, h("h3", { class: "thread__title" }, toggle), cells),
    detail
  );
}

function explorer(mods, threadList) {
  const out = h("div", { class: "explorer__out", "aria-live": "polite" },
    h("p", { class: "muted" }, "Pick a sector to see where it shows up in each module."));
  const buttons = CONFIG.SECTORS.map((k) =>
    h("button", { class: `sector-btn sector-btn--${k}`, type: "button", "aria-pressed": "false", "data-sector": k }, LABEL[k])
  );
  const pick = (k) => {
    const same = buttons.find((b) => b.dataset.sector === k).getAttribute("aria-pressed") === "true";
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(!same && b.dataset.sector === k)));
    threadList.querySelectorAll(".thread").forEach((row) => {
      const on = !same && row.dataset.sectors.split(" ").includes(k);
      row.classList.toggle("is-match", on);
      row.classList.toggle("is-dim", !same && !on);
    });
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
    const matches = threadList.querySelectorAll(".thread.is-match").length;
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
  const shown = CONFIG.SHOW_PLACEHOLDERS ? threads : threads.filter((t) => (t.modules || []).length >= 2);
  const list = h("ol", { class: "threads" }, shown.map((t, i) => threadRow(t, mods, i)));
  const head = h(
    "div",
    { class: "threads__head", "aria-hidden": "true" },
    h("span", {}),
    h("div", { class: "thread__cells" }, CONFIG.MODULES.map((m) => h("span", { class: "thread__colhead", "data-m": m }, `M${mods[m]?.number || m.slice(1)}`)))
  );
  const need = Math.max(0, 6 - threads.length);
  const mapSection = h(
    "section",
    { class: "threads-section", "aria-labelledby": "threads-h" },
    h("h2", { id: "threads-h" }, "Threads across the modules"),
    h("p", {}, "Each line joins the modules where a thread appears. Open a thread to read how they connect."),
    shown.length ? [head, list] : null,
    need ? placeholder("Aidan", `${need} more thread${need > 1 ? "s" : ""} in content/integration.json (aim for 6 to 10)`, { block: true }) : null
  );
  // At launch, skip the thread map entirely until at least one thread links modules.
  const showMap = shown.length || CONFIG.SHOW_PLACEHOLDERS;
  $("#page-root").replaceChildren(...[showMap ? mapSection : null, explorer(mods, list)].filter(Boolean));
  reveal(".explorer");
}
