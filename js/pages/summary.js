/**
 * pages/summary.js: the Summary page (after the Fact or Myth game).
 * 1. Threads across the modules: content/integration.json, as a plain list.
 * 2. What you can do next: content/calltoaction.json.
 * 3. About this site: the AI-use note (site.json "about.aiUse"), shown once it is written.
 */
import { CONFIG } from "../config.js";
import { h, rich, $, setChildren } from "../dom.js";
import { tryJSON, isMissing, isHiddenDraft, placeholder, cite, url } from "../content-loader.js";
import { reveal } from "../motion.js";

/** Section 1: the integration threads, as a plain list. */
function threadsSection(integration, mods) {
  const threads = (integration.threads || [])
    .filter((t) => !isHiddenDraft(t) && !isMissing(t.title))
    .filter((t) => CONFIG.SHOW_PLACEHOLDERS || (!isMissing(t.note) && (t.modules || []).length >= 2))
    .slice(0, 5);
  const items = threads.map((t) => {
    const inMods = CONFIG.MODULES.filter((m) => (t.modules || []).includes(m));
    return h(
      "li",
      { class: "thread" },
      h("h3", {}, t.title),
      isMissing(t.question) ? null : h("p", { class: "lead" }, rich(t.question)),
      isMissing(t.note) ? placeholder(t.owner, "a short note on how the modules connect here") : [t.note].flat().filter((x) => !isMissing(x)).map((x) => h("p", {}, rich(x))),
      !isMissing(t.source) ? h("p", { class: "small" }, cite(t.source, t.page, t.owner)) : null,
      inMods.length
        ? h("p", { class: "constel__where" }, "Appears in: ", inMods.map((m) => h("a", { class: `chip chip--${m}`, href: url(`module-${mods[m]?.number || m.slice(1)}.html`) }, `Module ${mods[m]?.number || m.slice(1)}`)))
        : placeholder(t.owner, "which modules this thread appears in (2 or more)")
    );
  });
  if (!items.length) return placeholder("the team", "threads in content/integration.json", { block: true });
  return h(
    "section",
    { class: "profile-section threads", "aria-labelledby": "threads-h" },
    h("h2", { id: "threads-h" }, "Threads across the four modules"),
    h("ol", { class: "threads__list" }, items)
  );
}

/** Section 3: how AI was used. */
function aboutNote(site, team) {
  const ai = site.about?.aiUse;
  const aiText = ai && !isHiddenDraft(ai) && !isMissing(ai.text) ? [ai.text].flat().map((p) => h("p", {}, rich(p))) : placeholder(ai?.owner || "Aidan", "the AI-use note (site.json, about.aiUse): what AI was used for, and what the team wrote and checked themselves");
  // Until the AI-use note is written, the builder line shows only in the footer (no repeat here)
  if (!ai || isHiddenDraft(ai) || isMissing(ai.text)) return aiText ? h("section", { class: "profile-section", "aria-labelledby": "site-h" }, h("h2", { id: "site-h" }, "About this site"), aiText) : null;
  const builder = !isMissing(team.builder?.text) ? h("p", {}, rich(team.builder.text)) : null;
  return h("section", { class: "profile-section", "aria-labelledby": "site-h" }, h("h2", { id: "site-h" }, "About this site"), builder, aiText);
}

async function render(site) {
  const root = $("#page-root");
  const [integration, cta, team, modList] = await Promise.all([
    tryJSON("content/integration.json", { threads: [] }),
    tryJSON("content/calltoaction.json", { actions: [] }),
    tryJSON("content/team.json", {}),
    Promise.all(CONFIG.MODULES.map((m) => tryJSON(`content/modules/${m}.json`, null))),
  ]);
  const mods = Object.fromEntries(CONFIG.MODULES.map((m, i) => [m, modList[i]]));

  const actions = (cta.actions || []).filter((a) => !isHiddenDraft(a));
  const filled = actions.filter((a) => !isMissing(a.title));
  const need = Math.max(0, 3 - filled.length);
  const ctaList = filled.length
    ? h("ol", { class: "cta__list" }, filled.map((a) => h("li", {}, h("h3", {}, a.title), !isMissing(a.text) ? h("p", {}, rich(a.text)) : null, !isMissing(a.link) ? h("a", { href: url(a.link) }, a.linkLabel || "Find out more") : null)))
    : null;

  setChildren(root,
    h("div", { class: "sheet sheet--text profile-sheet" },
      threadsSection(integration, mods),
      filled.length || need
        ? h(
            "section",
            { class: "profile-section cta", "aria-labelledby": "cta-h" },
            h("h2", { id: "cta-h" }, "What you can do next"),
            !isMissing(cta.intro) ? h("p", { class: "lead" }, rich(cta.intro)) : null,
            ctaList,
            need ? placeholder("the team", `${need} concrete action${need > 1 ? "s" : ""} a student can take (content/calltoaction.json)`, { block: true }) : null
          )
        : null,
      aboutNote(site, team),
      h("div", { class: "btn-row profile__end" },
        h("a", { class: "btn", href: url("game.html") }, "Play the game"),
        h("a", { class: "btn btn--ghost", href: url("journey.html") }, "Back to the journey")))
  );
  reveal(".profile-section");
}

export default async function summaryPage({ site }) {
  await render(site);
}
