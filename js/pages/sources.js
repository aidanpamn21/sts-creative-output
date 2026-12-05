/**
 * pages/sources.js: alphabetical APA 7 reference list.
 * Built from every citation key used in the content files. Entries come only from
 * content/sources.json; the site never adds entries itself.
 * Development view also lists keys that are used but missing, and entries that are unused.
 */
import { CONFIG } from "../config.js";
import { h, rich, $ } from "../dom.js";
import { tryJSON, getSources, sourceId, isMissing, placeholder } from "../content-loader.js";

/** Collect every "source" value anywhere inside an object, with where it was used. */
function collectKeys(obj, where, out) {
  if (!obj || typeof obj !== "object") return;
  for (const [k, v] of Object.entries(obj)) {
    // "alsoCites" lists keys cited inside running text, such as "(Lopez, 2018, p. 6)".
    const keys = k === "source" && typeof v === "string" ? [v] : k === "alsoCites" && Array.isArray(v) ? v : null;
    if (keys) {
      for (const key of keys.filter((x) => typeof x === "string" && !isMissing(x))) {
        if (!out.has(key)) out.set(key, new Set());
        out.get(key).add(where);
      }
    } else if (typeof v === "object") collectKeys(v, where, out);
  }
}

export default async function sourcesPage() {
  const files = [
    ...CONFIG.MODULES.map((m, i) => [`content/modules/${m}.json`, `Module ${i + 1}`]),
    ["content/games/game1.json", "Game"],
    ["content/integration.json", "Summary"],
    ["content/calltoaction.json", "Call to action"],
    ["content/extras/rafa.json", "Rafa's page"],
  ];
  const datas = await Promise.all(files.map(([f]) => tryJSON(f, null)));
  // Hidden concepts (past the module page's limit) are not shown, so their sources are not listed
  datas.forEach((d) => {
    if (d && Array.isArray(d.concepts)) d.concepts = d.concepts.filter((c) => !isMissing(c?.term)).slice(0, CONFIG.MAX_CONCEPTS || 3);
  });
  const used = new Map();
  datas.forEach((d, i) => collectKeys(d, files[i][1], used));
  const all = await getSources();

  const entries = [...used.keys()].filter((k) => all.has(k)).map((k) => all.get(k));
  entries.sort((a, b) => String(a.apa || a.key).localeCompare(String(b.apa || b.key), "en", { sensitivity: "base" }));

  const list = entries.length
    ? h(
        "ol",
        { class: "refs" },
        entries.map((s) =>
          h(
            "li",
            { class: "ref", id: sourceId(s.key), tabindex: "-1" },
            isMissing(s.apa) ? placeholder("the team", `full APA 7 entry for "${s.key}"`) : rich(s.apa),
            !isMissing(s.url) && !String(s.apa || "").includes(s.url) ? [" ", h("a", { href: s.url, target: "_blank", rel: "noopener" }, s.url)] : null,
            CONFIG.SHOW_PLACEHOLDERS ? h("span", { class: "ref__used" }, `Used in: ${[...used.get(s.key)].join(", ")}`) : null
          )
        )
      )
    : placeholder("the team", "sources. Add entries to content/sources.json and use their keys in the content files.", { block: true });

  const missing = [...used.keys()].filter((k) => !all.has(k));
  const unused = [...all.keys()].filter((k) => !used.has(k));
  const devNotes = CONFIG.SHOW_PLACEHOLDERS && (missing.length || unused.length)
    ? h(
        "div",
        { class: "ph ph--block refs__dev", role: "note" },
        h("div", {},
          missing.length ? h("p", {}, `Used on the site but missing from sources.json: ${missing.join(", ")}`) : null,
          unused.length ? h("p", {}, `In sources.json but not cited anywhere (not listed): ${unused.join(", ")}`) : null)
      )
    : null;

  $("#page-root").replaceChildren(h("div", { class: "refs-wrap" }, devNotes, list));

  // Highlight the entry a citation link pointed to
  const focusHash = () => {
    const el = location.hash && document.getElementById(location.hash.slice(1));
    if (el) {
      el.classList.add("is-target");
      el.focus({ preventScroll: false });
    }
  };
  focusHash();
  window.addEventListener("hashchange", focusHash);
}
