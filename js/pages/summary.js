/**
 * pages/summary.js: the Summary page (replaces the Integration Lab and the Helix Profile).
 * 1. Your helix profile: the sector lean from the one game (content/games/game1.json).
 *    Before the game is played, a short note points to the Game page.
 * 2. Threads across the modules: content/integration.json, as a plain list.
 * 3. What you can do next: content/calltoaction.json.
 * 4. About this site: shown once the AI-use note (site.json "about.aiUse") is written, with the builder line (team.json "builder").
 */
import { CONFIG } from "../config.js";
import { h, rich, $, setChildren } from "../dom.js";
import { tryJSON, isMissing, isHiddenDraft, placeholder, draftTag, cite, url } from "../content-loader.js";
import { progress, normalize, dominant } from "../progress.js";
import { createHelix } from "../helix-canvas.js";
import { countTo, reveal } from "../motion.js";

const GAME_ID = "game1";
const LABEL = { academia: "Academia", industry: "Industry", government: "Government" };
const HEADLINE = {
  academia: "You leaned on academia",
  industry: "You leaned on industry",
  government: "You leaned on government",
  balanced: "You kept all three strands working",
};

function draftText(obj, owner, what) {
  if (!obj || isHiddenDraft(obj)) return null;
  if (isMissing(obj.text)) return placeholder(owner, what);
  const tag = draftTag(obj);
  return h("div", { class: tag ? "is-draft-content" : null }, tag, [obj.text].flat().map((p) => h("p", {}, rich(p))));
}

/** Section 1, before the game is played. */
function notPlayed() {
  return h(
    "section",
    { class: "profile band band--night", "aria-labelledby": "profile-h" },
    h("h2", { class: "profile__headline", id: "profile-h", tabindex: "-1" }, "Your profile is waiting"),
    h("p", {}, "Your helix profile is built from your choices in the game. Play it once, about 4 minutes, and your result appears here."),
    h("div", { class: "btn-row profile__end" }, h("a", { class: "btn btn--glow", href: url("game.html") }, "Play the game"))
  );
}

/** Section 1, after the game. Returns [section, start helix]. */
function profileResult(site, saved) {
  const share = normalize(saved.lean);
  const dom = saved.dominant || dominant(share);
  const canvas = h("canvas", { class: "profile__helix", "aria-hidden": "true" });
  const bars = h(
    "div",
    { class: "result-bars profile__bars" },
    CONFIG.SECTORS.map((k) => {
      const pct = h("span", { class: "result-bar__pct" }, "0%");
      const fill = h("span", { class: `result-bar__fill result-bar__fill--${k}` });
      requestAnimationFrame(() => {
        fill.style.width = `${Math.round((share[k] || 0) * 100)}%`;
        countTo(pct, Math.round((share[k] || 0) * 100), { suffix: "%" });
      });
      return h("div", { class: "result-bar" }, h("span", { class: `result-bar__label sector sector--${k}` }, LABEL[k]), h("span", { class: "result-bar__track" }, fill), pct);
    })
  );
  const section = h(
    "section",
    { class: "profile band band--night", "aria-labelledby": "profile-h" },
    canvas,
    h("p", { class: "profile__basis label" }, "Based on your Triple Helix Budget game."),
    h("h2", { class: "profile__headline", id: "profile-h", tabindex: "-1" }, HEADLINE[dom] || HEADLINE.balanced),
    draftText(site.profile?.explain?.[dom], "the team", "explanation of this result"),
    bars,
    h("p", { class: "small muted" }, "These shares come from a simplified learning model in the game. They describe your choices here, not you as a person.")
  );
  const start = () => {
    const helix = createHelix(canvas, { palette: "night", glow: true, turns: 2.2, weights: { academia: 1, industry: 1, government: 1 } });
    helix.drawIn(1.4);
    setTimeout(() => helix.setWeights(Object.fromEntries(CONFIG.SECTORS.map((k) => [k, 0.45 + (share[k] || 0) * 2.6]))), 900);
    return helix;
  };
  return [section, start];
}

/** Section 2: the integration threads, as a plain list. */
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

/** Section 4: who built the site and how AI was used. */
function aboutNote(site, team) {
  const ai = site.about?.aiUse;
  const aiText = ai && !isHiddenDraft(ai) && !isMissing(ai.text) ? [ai.text].flat().map((p) => h("p", {}, rich(p))) : placeholder(ai?.owner || "Aidan", "the AI-use note (site.json, about.aiUse): what AI was used for, and what the team wrote and checked themselves");
  // Until the AI-use note is written, the builder line shows only in the footer (no repeat here)
  if (!ai || isHiddenDraft(ai) || isMissing(ai.text)) return aiText ? h("section", { class: "profile-section", "aria-labelledby": "site-h" }, h("h2", { id: "site-h" }, "About this site"), aiText) : null;
  const builder = !isMissing(team.builder?.text) ? h("p", {}, rich(team.builder.text)) : null;
  return h("section", { class: "profile-section", "aria-labelledby": "site-h" }, h("h2", { id: "site-h" }, "About this site"), builder, aiText);
}

let helix = null;
let focusAfterRender = false;

async function render(site) {
  const root = $("#page-root");
  if (helix) { helix.destroy(); helix = null; }
  const saved = progress.get().games[GAME_ID];

  const [integration, cta, team, modList] = await Promise.all([
    tryJSON("content/integration.json", { threads: [] }),
    tryJSON("content/calltoaction.json", { actions: [] }),
    tryJSON("content/team.json", {}),
    Promise.all(CONFIG.MODULES.map((m) => tryJSON(`content/modules/${m}.json`, null))),
  ]);
  const mods = Object.fromEntries(CONFIG.MODULES.map((m, i) => [m, modList[i]]));

  let profile, startHelix = null;
  if (saved) [profile, startHelix] = profileResult(site, saved);
  else profile = notPlayed();

  const actions = (cta.actions || []).filter((a) => !isHiddenDraft(a));
  const filled = actions.filter((a) => !isMissing(a.title));
  const need = Math.max(0, 3 - filled.length);
  const ctaList = filled.length
    ? h("ol", { class: "cta__list" }, filled.map((a) => h("li", {}, h("h3", {}, a.title), !isMissing(a.text) ? h("p", {}, rich(a.text)) : null, !isMissing(a.link) ? h("a", { href: url(a.link) }, a.linkLabel || "Find out more") : null)))
    : null;

  let clear = null;
  if (saved) {
    clear = h("button", { class: "btn btn--ghost", type: "button" }, "Start over");
    let armed = false, timer;
    clear.addEventListener("click", () => {
      if (!armed) {
        armed = true;
        clear.textContent = "Yes, clear my progress";
        timer = setTimeout(() => { armed = false; clear.textContent = "Start over"; }, 5000);
        return;
      }
      clearTimeout(timer);
      focusAfterRender = true;
      progress.clear();
    });
  }

  setChildren(root,
    profile,
    h("div", { class: "sheet sheet--text profile-sheet" },
      saved
        ? h("section", { class: "profile-section", "aria-labelledby": "why-h" },
            h("h2", { id: "why-h" }, "Why the three need each other"),
            draftText(site.profile?.whyAllThree, "the team", "why the three sectors need each other"))
        : null,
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
        h("a", { class: "btn", href: url("game.html") }, saved ? "Play the game again" : "Play the game"),
        h("a", { class: "btn btn--ghost", href: url("journey.html") }, "Back to the journey"),
        clear))
  );
  // Remove a "Why the three" section left empty at launch
  root.querySelectorAll(".profile-section").forEach((sec) => { if (sec.children.length < 2) sec.remove(); });

  if (startHelix) helix = startHelix();
  if (focusAfterRender) { focusAfterRender = false; root.querySelector("#profile-h")?.focus(); }
  reveal(".profile-section");
}

export default async function summaryPage({ site }) {
  await render(site);
  window.addEventListener("progress:change", () => render(site));
}
