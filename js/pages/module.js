/**
 * pages/module.js: one template for all four module rooms.
 * Reads content/modules/<data-module>.json and builds, in order:
 *   header, why it matters, key concepts, real-world example, extra blocks,
 *   triple helix lens, our work (+ Rafa's slot), mini-game, bridge to the next room.
 * Sections with no content are hidden at launch (SHOW_PLACEHOLDERS = false).
 */
import { CONFIG } from "../config.js";
import { h, rich, $ } from "../dom.js";
import { tryJSON, isMissing, isHiddenDraft, placeholder, field, cite, url } from "../content-loader.js";
import { progress } from "../progress.js";
import { conceptEntry, renderBlock } from "../blocks.js";
import { motif } from "../motifs.js";
import { reveal, revealHeadline } from "../motion.js";

const SECTOR_LABEL = { academia: "Academia", industry: "Industry", government: "Government" };

/** Build a section; returns null if it has nothing to show. */
function section(id, title, ...content) {
  const kids = content.flat(Infinity).filter(Boolean);
  if (!kids.length) return null;
  return h("section", { class: "room-section", id, "aria-labelledby": `${id}-h` }, h("h2", { id: `${id}-h` }, title), kids);
}

/** Paper sheet that holds reading sections over the night sky. Null if empty. */
function sheet(...sections) {
  const kids = sections.filter(Boolean);
  return kids.length ? h("div", { class: "sheet sheet--text room-sheet" }, kids) : null;
}

/** Text column with an optional margin note beside it. */
function annot(main, note) {
  const m = [main].flat().filter(Boolean);
  if (!m.length && !note) return null;
  return h("div", { class: "annot" }, h("div", { class: "annot__main" }, m), note ? h("aside", { class: "note" }, note) : null);
}

function header(mod) {
  const n = mod.number;
  const devMeta = CONFIG.SHOW_PLACEHOLDERS
    ? h("p", { class: "ph", role: "note" }, `Owner: ${isMissing(mod.owner) ? "not assigned yet" : mod.owner}. Status: ${mod.status || "draft"}.`)
    : null;
  return h(
    "header",
    { class: "room-head" },
    motif(mod.id),
    h("span", { class: "room-num", "aria-hidden": "true" }, String(n)),
    h("p", { class: "room-head__num" }, `Module ${n} of 4`),
    h("h1", { class: "room-head__title", id: "room-title" }, mod.title || placeholder(mod.owner, "module title")),
    h("p", { class: "lead room-head__theme" }, field(mod.theme, mod.owner, "one-sentence theme")),
    !isMissing(mod.topics) ? h("ul", { class: "room-head__topics", "aria-label": "Topics in this module" }, mod.topics.map((t) => h("li", {}, t))) : null,
    devMeta
  );
}

function why(mod) {
  const ps = (mod.whyItMatters || []).filter((p) => !isMissing(p)).map((p) => h("p", {}, rich(p)));
  const body = ps.length ? ps : placeholder(mod.owner, "2 to 3 short paragraphs on why this module matters", { block: true });
  return section("why", "Why it matters", annot(body));
}

function concepts(mod) {
  const list = (mod.concepts || []).filter((c) => !isHiddenDraft(c));
  const filled = list.filter((c) => !isMissing(c.term));
  const items = filled.map((c) => conceptEntry(c, mod.owner));
  const need = Math.max(0, 3 - filled.length);
  const ph = need ? placeholder(mod.owner, `${need} more key concept${need > 1 ? "s" : ""} (term, plain definition, source key, page). Aim for 3 to 5.`, { block: true }) : null;
  return section(
    "concepts",
    "Key concepts",
    annot([
      items.length ? h("p", { class: "section-intro" }, "Open a concept to read a plain-language definition and where it comes from.") : null,
      items.length ? h("ul", { class: "concepts" }, items) : null,
      ph,
    ])
  );
}

function example(mod) {
  const ex = mod.example || {};
  if (isHiddenDraft(ex)) return null;
  const has = !isMissing(ex.title) || !isMissing(ex.story);
  if (!has) return section("example", "A real case", annot(placeholder(mod.owner, "one real-world case: title, short story, image or simple graphic, caption, source key", { block: true })));
  const fig = !isMissing(ex.image)
    ? h("figure", {}, h("img", { src: url(ex.image), alt: ex.imageAlt || "", loading: "lazy", decoding: "async" }), !isMissing(ex.caption) ? h("figcaption", {}, rich(ex.caption)) : null)
    : placeholder(mod.owner, "an image or simple graphic for this case (original, or credited)", { block: true });
  return section(
    "example",
    "A real case",
    annot(
      [h("h3", { class: "example__title" }, ex.title || ""), [ex.story].flat().filter((p) => !isMissing(p)).map((p) => h("p", {}, rich(p))), isMissing(ex.story) ? placeholder(mod.owner, "the story of this case") : null, fig],
      h("span", {}, h("span", { class: "note__kind" }, "Source"), " ", cite(ex.source, ex.page, mod.owner))
    )
  );
}

function blocks(mod) {
  const els = (mod.blocks || []).map(renderBlock).filter(Boolean);
  if (!els.length) return null;
  return h("section", { class: "room-section room-blocks", id: "more", "aria-label": "More from this module" }, annot(els));
}

function lens(mod) {
  const l = mod.helixLens || {};
  const items = CONFIG.SECTORS.map((k) => {
    const body = isMissing(l[k]) ? placeholder(mod.owner, `how ${k} shows up in this module`) : h("p", {}, rich(l[k]));
    if (!body) return null;
    return h("div", { class: `lens__item lens__item--${k}` }, h("h3", {}, SECTOR_LABEL[k]), body);
  }).filter(Boolean);
  if (!items.length) return null;
  const el = section(
    "lens",
    "The triple helix lens",
    h("p", { class: "section-intro" }, "Academia, industry, and government each play a part. Here is where each one shows up in this module."),
    h("div", { class: "lens" }, items)
  );
  el.classList.add("band", "band--night");
  return el;
}

function work(mod) {
  const items = (mod.work || []).filter((w) => !isHiddenDraft(w) && !isMissing(w.title)).map((w) => {
    const authors = (w.authors || []).filter((a) => !isMissing(a)).join(", ");
    return h(
      "li",
      { class: "work-item" },
      h("span", { class: "work-item__doc", "aria-hidden": "true" }),
      h("h3", {}, w.title),
      h("p", { class: "work-item__meta" }, `${w.type === "individual" ? "Individual paper" : "Group paper"}${authors ? `, by ${authors}` : ""}`),
      !isMissing(w.blurb) ? h("p", {}, rich(w.blurb)) : null,
      !isMissing(w.file)
        ? h("p", {}, h("a", { href: url(w.file), target: "_blank", rel: "noopener" }, "Open the PDF"), h("span", { class: "visually-hidden" }, " (opens in a new tab)"))
        : placeholder(mod.owner, "PDF file in assets/docs/")
    );
  });
  const ph = !items.length ? placeholder(mod.owner, "our papers for this module: title, authors, short blurb, PDF in assets/docs/", { block: true }) : null;

  // Reserved slot for Rafa (BRIEF.md 8.4, item 6)
  const rafa = mod.rafa || {};
  const rafaItems = (rafa.items || []).filter((r) => !isMissing(r.title) && !isHiddenDraft(r));
  let rafaSlot = null;
  if (rafaItems.length) {
    rafaSlot = h(
      "div",
      { class: "rafa-slot" },
      h("h3", {}, rafa.title || "Team contribution: Rafa"),
      rafaItems.map((r) => h("div", { class: "rafa-slot__item" }, h("h4", {}, r.title), r.text ? h("p", {}, rich(r.text)) : null, r.link ? h("a", { href: url(r.link) }, r.linkLabel || "Open") : null))
    );
  } else if (CONFIG.SHOW_PLACEHOLDERS) {
    rafaSlot = h(
      "div",
      { class: "rafa-slot rafa-slot--empty" },
      h("h3", {}, rafa.title || "Team contribution: Rafa"),
      placeholder("Rafa", 'module content or an extra piece. Add it to "rafa.items" in this module file. Hidden at launch while empty.')
    );
  }
  return section("work", "Our work", annot([items.length ? h("ul", { class: "work-list" }, items) : null, ph]), rafaSlot);
}

function game(mod) {
  if (isMissing(mod.game)) return null;
  return h("section", { class: "room-section room-game band band--tint", id: "game", "aria-labelledby": "game-h" },
    h("h2", { id: "game-h" }, "Play"),
    h("div", { class: "game-mount", "data-game": mod.game, "data-module": mod.id })
  );
}

function bridge(mod, nextMod) {
  const n = mod.number;
  const next = n < 4
    ? { href: `module-${n + 1}.html`, label: `Next: Module ${n + 1}`, name: nextMod?.title }
    : { href: "integration.html", label: "Next: Integration Lab", name: "Threads across all four modules" };
  return h(
    "nav",
    { class: "room-bridge band band--accent", "aria-label": "Next room" },
    h("p", { class: "room-bridge__text" }, field(mod.bridge, mod.owner, "one sentence linking this module to the next")),
    h("a", { class: "room-bridge__next", href: next.href },
      h("span", { class: "room-bridge__label" }, next.label.split(": ")[0]),
      h("span", { class: "room-bridge__dest" }, next.label.split(": ")[1]),
      !isMissing(next.name) ? h("span", { class: "room-bridge__name" }, next.name) : null),
    h("a", { class: "room-bridge__back", href: "journey.html" }, "Back to the map")
  );
}

export default async function modulePage() {
  const id = document.body.dataset.module;
  const root = $("#page-root");
  // This module and the next one (for the "Next" block) load together
  const n = Number(id.slice(1));
  const [mod, nextMod] = await Promise.all([
    tryJSON(`content/modules/${id}.json`, null),
    n < 4 ? tryJSON(`content/modules/m${n + 1}.json`, null) : null,
  ]);
  if (!mod) {
    root.replaceChildren(h("div", { class: "page-head" }, h("h1", {}, "This room could not be loaded"), h("p", {}, "Try reloading the page, or go back to the journey map."), h("a", { class: "btn", href: "journey.html" }, "Back to the map")));
    return;
  }
  document.title = `Module ${mod.number}: ${mod.title} | Who Decides? A Journey Through STS 10`;
  progress.markVisited(id);

  const article = h(
    "article",
    { class: "room", "aria-labelledby": "room-title" },
    header(mod),
    CONFIG.SHOW_PLACEHOLDERS && !isMissing(mod.titleNote) ? h("p", { class: "ph ph--draft", role: "note" }, `Title: ${mod.titleNote}`) : null,
    h("div", { class: "room-body" },
      h("div", { class: "room-main" },
        sheet(why(mod), concepts(mod), example(mod), blocks(mod)),
        lens(mod),
        sheet(work(mod)),
        game(mod))),
    bridge(mod, nextMod)
  );
  root.replaceChildren(article);

  // "In this room": a short list of the room's parts, so visitors see the structure and can jump.
  const parts = [["why", "Why it matters"], ["concepts", "Key concepts"], ["example", "A real case"], ["lens", "Helix lens"], ["work", "Our work"], ["game", "Play the game"]]
    .filter(([id]) => article.querySelector(`#${id}`));
  if (parts.length > 1) {
    const jump = h("nav", { class: "room-jump", "aria-label": "In this room" },
      h("span", { class: "room-jump__label" }, "In this room"),
      h("ul", {}, parts.map(([id, label]) => h("li", {}, h("a", { href: `#${id}` }, label)))));
    // First in the body: a pinned bar at the top on phones and tablets, a pinned side column on laptops.
    article.querySelector(".room-body").prepend(jump);
    // Highlight the part of the room you are reading: the last part whose top has passed 40% of the screen
    const links = parts.map(([pid]) => [article.querySelector(`#${pid}`), jump.querySelector(`a[href="#${pid}"]`)]);
    let ticking = false;
    const spy = () => {
      ticking = false;
      const line = window.innerHeight * 0.4;
      let current = links[0];
      for (const pair of links) if (pair[0].getBoundingClientRect().top <= line) current = pair;
      links.forEach(([, a]) => (a === current[1] ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
    };
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
    spy();
  }

  // Games are mounted by the shared engine (phase 5). Missing engine or game file never breaks the room.
  const mounts = article.querySelectorAll(".game-mount");
  if (mounts.length) {
    try {
      const { mountGame } = await import("../game-engine.js");
      for (const m of mounts) await mountGame(m, m.dataset.game, id);
    } catch {
      mounts.forEach((m) => {
        const tag = placeholder("the builder", "mini-game (built in phase 5)", { block: true });
        tag ? m.replaceChildren(tag) : m.closest(".room-game")?.remove();
      });
    }
  }

  revealHeadline($("#room-title"));
  reveal(".room-section");
}
