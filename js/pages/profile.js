/**
 * pages/profile.js: "Your Helix Profile".
 * Averages the sector lean from every finished game, names the sector the visitor leaned on
 * (or "balanced"), reshapes the helix to match, and ends with the team's call to action.
 * Works with 1 to 4 games and says honestly how many it is based on.
 */
import { CONFIG } from "../config.js";
import { h, rich, $ } from "../dom.js";
import { tryJSON, isMissing, isHiddenDraft, placeholder, draftTag, url } from "../content-loader.js";
import { progress, normalize, dominant } from "../progress.js";
import { createHelix } from "../helix-canvas.js";
import { countTo, reveal } from "../motion.js";

const LABEL = { academia: "Academia", industry: "Industry", government: "Government" };
const HEADLINE = {
  academia: "You leaned on academia",
  industry: "You leaned on industry",
  government: "You leaned on government",
  balanced: "You kept all three in balance",
};

function draftText(obj, owner, what) {
  if (!obj || isHiddenDraft(obj)) return null;
  if (isMissing(obj.text)) return placeholder(owner, what);
  const tag = draftTag(obj);
  return h("div", { class: tag ? "is-draft-content" : null }, tag, [obj.text].flat().map((p) => h("p", {}, rich(p))));
}

function locked() {
  return h(
    "section",
    { class: "profile-locked" },
    h("p", { class: "lead" }, "Your profile is built from your choices in the games, so there is nothing to show yet."),
    h("p", {}, "Play any one of the four games to unlock it. You don't need all four, but each extra game makes your profile more accurate."),
    h("div", { class: "btn-row" }, h("a", { class: "btn", href: url("journey.html") }, "Go to the journey map"))
  );
}

let helix = null;
let focusAfterRender = false;

async function render(site) {
  const root = $("#page-root");
  if (helix) { helix.destroy(); helix = null; }
  const state = progress.get();
  const games = Object.entries(state.games);
  if (!games.length) {
    const title = h("h2", { class: "profile-locked__title", tabindex: "-1" }, "Your profile is waiting");
    root.replaceChildren(title, h("div", { class: "sheet sheet--text" }, locked()));
    if (focusAfterRender) { focusAfterRender = false; title.focus(); }
    return;
  }

  // Average of each game's normalized lean, so every game counts equally.
  const sum = { academia: 0, industry: 0, government: 0 };
  games.forEach(([, g]) => {
    const n = normalize(g.lean);
    CONFIG.SECTORS.forEach((k) => (sum[k] += n[k]));
  });
  const share = normalize(sum);
  const dom = dominant(share);

  const [modList, cta] = await Promise.all([
    Promise.all(CONFIG.MODULES.map((m) => tryJSON(`content/modules/${m}.json`, null))),
    tryJSON("content/calltoaction.json", { actions: [] }),
  ]);
  const gameTitles = await Promise.all(modList.map((m) => (m?.game ? tryJSON(`content/games/${m.game}.json`, null) : null)));

  const canvas = h("canvas", { class: "profile__helix", "aria-hidden": "true" });
  const n = games.length;
  const basis = n === 4
    ? "Based on all four games."
    : `Based on ${n} of 4 games. Play the other ${4 - n === 1 ? "one" : 4 - n} to make this more accurate.`;

  const bars = h(
    "div",
    { class: "result-bars profile__bars" },
    CONFIG.SECTORS.map((k) => {
      const pct = h("span", { class: "result-bar__pct" }, "0%");
      const fill = h("span", { class: `result-bar__fill result-bar__fill--${k}` });
      requestAnimationFrame(() => {
        fill.style.width = `${Math.round(share[k] * 100)}%`;
        countTo(pct, Math.round(share[k] * 100), { suffix: "%" });
      });
      return h("div", { class: "result-bar" }, h("span", { class: `result-bar__label sector sector--${k}` }, LABEL[k]), h("span", { class: "result-bar__track" }, fill), pct);
    })
  );

  const perGame = h(
    "ul",
    { class: "profile__games" },
    CONFIG.MODULES.map((m, i) => {
      const mod = modList[i];
      const gTitle = gameTitles[i]?.title || `Game ${i + 1}`;
      const g = progress.gameFor(m);
      return h(
        "li",
        { "data-module": m },
        h("a", { href: url(`module-${i + 1}.html#game`) }, `Module ${mod?.number || i + 1}: ${gTitle}`),
        h("span", { class: `badge ${g ? `badge--done badge--${g.dominant}` : ""}` }, g ? (g.dominant === "balanced" ? "Balanced" : LABEL[g.dominant]) : "Not played yet")
      );
    })
  );

  const actions = (cta.actions || []).filter((a) => !isHiddenDraft(a));
  const filled = actions.filter((a) => !isMissing(a.title));
  const need = Math.max(0, 3 - filled.length);
  const ctaList = filled.length
    ? h("ol", { class: "cta__list" }, filled.map((a) => h("li", {}, h("h3", {}, a.title), !isMissing(a.text) ? h("p", {}, rich(a.text)) : null, !isMissing(a.link) ? h("a", { href: url(a.link) }, a.linkLabel || "Find out more") : null)))
    : null;

  const clear = h("button", { class: "btn btn--ghost", type: "button" }, "Start over");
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

  root.replaceChildren(
    h(
      "section",
      { class: "profile band band--night", "aria-labelledby": "profile-h" },
      canvas,
      h("p", { class: "profile__basis label" }, basis),
      h("h2", { class: "profile__headline", id: "profile-h" }, HEADLINE[dom]),
      draftText(site.profile?.explain?.[dom], "the team", "explanation of this result"),
      bars,
      h("p", { class: "small muted" }, "These shares come from a simplified learning model in the games. They describe your choices here, not you as a person.")
    ),
    h("div", { class: "sheet sheet--text profile-sheet" },
    h("section", { class: "profile-section", "aria-labelledby": "why-h" },
      h("h2", { id: "why-h" }, "Why the three need each other"),
      draftText(site.profile?.whyAllThree, "the team", "why the three sectors need each other")),
    h("section", { class: "profile-section", "aria-labelledby": "games-h" }, h("h2", { id: "games-h" }, "Your games"), perGame),
    h(
      "section",
      { class: "profile-section cta", "aria-labelledby": "cta-h" },
      h("h2", { id: "cta-h" }, "What you can do next"),
      !isMissing(cta.intro) ? h("p", { class: "lead" }, rich(cta.intro)) : null,
      ctaList,
      need ? placeholder("the team", `${need} concrete action${need > 1 ? "s" : ""} a student can take (content/calltoaction.json)`, { block: true }) : null
    ),
    h("div", { class: "btn-row profile__end" }, h("a", { class: "btn", href: url("journey.html") }, "Replay the journey"), clear))
  );

  // The helix, reshaped by the visitor's lean (thicker strand = more trust in that sector)
  helix = createHelix(canvas, { palette: "night", glow: true, turns: 2.2, weights: { academia: 1, industry: 1, government: 1 } });
  helix.drawIn(1.4);
  const h1 = helix;
  setTimeout(() => h1.setWeights(Object.fromEntries(CONFIG.SECTORS.map((k) => [k, 0.45 + share[k] * 2.6]))), 900);
  reveal(".profile-section");
}

export default async function profilePage({ site }) {
  await render(site);
  window.addEventListener("progress:change", () => render(site));
}
