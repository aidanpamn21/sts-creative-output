/**
 * pages/journey.js: the hub. One stop per module (from content/modules/mN.json),
 * plus a final stop for the Integration Lab and the Helix Profile.
 * The profile stays locked until at least one game is finished.
 */
import { CONFIG } from "../config.js";
import { h, $ } from "../dom.js";
import { tryJSON, field, isMissing, placeholder } from "../content-loader.js";
import { progress } from "../progress.js";
import { createJourneyMap } from "../journey-map.js";
import { createStarfield } from "../starfield.js";
import { reducedMotion, hasGSAP } from "../motion.js";

function statusOf(m) {
  if (progress.gameFor(m)) return { cls: "badge--done", text: "Game completed" };
  if (progress.get().visited[m]) return { cls: "badge--visited", text: "Visited" };
  return { cls: "", text: "Not started" };
}

function moduleStop(mod, i) {
  const status = statusOf(mod.id);
  const badge = h("span", { class: `badge ${status.cls}`, "data-badge": mod.id }, status.text);
  return h(
    "li",
    { class: "stop", "data-module": mod.id },
    h("span", { class: "stop__glow", "aria-hidden": "true" }),
    h("span", { class: "stop__bignum", "aria-hidden": "true" }, String(mod.number || i + 1)),
    h("span", { class: "stop__node", "aria-hidden": "true" }),
    h(
      "article",
      { class: "stop__card" },
      h("p", { class: "stop__num" }, `Module ${mod.number || i + 1}`),
      h("h2", { class: "stop__title" }, h("a", { href: `module-${mod.number || i + 1}.html` }, mod.title || `Module ${i + 1}`)),
      h("p", { class: "stop__theme" }, field(mod.theme, mod.owner, "one-sentence theme")),
      !isMissing(mod.topics) ? h("p", { class: "stop__topics" }, mod.topics.join(" / ")) : null,
      h(
        "div",
        { class: "stop__foot" },
        badge,
        h("a", { class: "btn btn--accent", href: `module-${mod.number || i + 1}.html` }, `Enter Module ${mod.number || i + 1}`)
      )
    )
  );
}

function finalStop() {
  const done = progress.gamesDone();
  const locked = done === 0;
  const profileLink = locked
    ? h("span", { class: "btn btn--ghost", "aria-disabled": "true", id: "profile-link" }, "Your helix profile (locked)")
    : h("a", { class: "btn", href: "profile.html", id: "profile-link" }, "See your helix profile");
  return h(
    "li",
    { class: "stop stop--final" },
    h("span", { class: "stop__node", "aria-hidden": "true" }),
    h(
      "article",
      { class: "stop__card" },
      h("p", { class: "stop__num" }, "Where it all connects"),
      h("h2", { class: "stop__title" }, "Integration Lab and your profile"),
      h("p", { class: "stop__theme" }, "See the threads that run through all four modules, then find out which sector you leaned on in the games."),
      h(
        "p",
        { class: "stop__lock", id: "lock-note" },
        locked
          ? "Your profile needs at least one finished game, so it has choices to read. Play any game to unlock it. You don't need all four."
          : `Unlocked. Your profile is based on ${done} of 4 games.`
      ),
      h("div", { class: "stop__foot" }, h("a", { class: "btn btn--ghost", href: "integration.html" }, "Open the Integration Lab"), profileLink)
    )
  );
}

export default async function journey() {
  const mods = await Promise.all(CONFIG.MODULES.map((m) => tryJSON(`content/modules/${m}.json`, null)));
  const list = h("ol", { class: "journey__stops" });
  mods.forEach((mod, i) => {
    if (!mod) {
      list.append(h("li", { class: "stop" }, h("span", { class: "stop__node" }), placeholder("the builder", `content/modules/m${i + 1}.json could not be loaded`, { block: true })));
      return;
    }
    list.append(moduleStop(mod, i));
  });
  list.append(finalStop());

  const section = h("section", { class: "journey", "aria-label": "Journey map" }, list);
  $("#page-root").replaceChildren(section);
  createStarfield($("#main"), { fixed: true });
  createJourneyMap(section);

  // Parallax: the giant module numbers drift at a different speed from the cards
  if (!reducedMotion() && hasGSAP() && window.ScrollTrigger) {
    section.querySelectorAll(".stop").forEach((stop) => {
      const num = stop.querySelector(".stop__bignum");
      if (num) window.gsap.fromTo(num, { yPercent: 35 }, { yPercent: -35, ease: "none", scrollTrigger: { trigger: stop, start: "top bottom", end: "bottom top", scrub: true } });
    });
  }

  // Live status updates (e.g. progress cleared in another tab)
  window.addEventListener("progress:change", () => {
    CONFIG.MODULES.forEach((m) => {
      const b = document.querySelector(`[data-badge="${m}"]`);
      if (!b) return;
      const st = statusOf(m);
      b.className = `badge ${st.cls}`;
      b.textContent = st.text;
    });
    const old = document.querySelector(".stop--final");
    if (old) old.replaceWith(finalStop());
  });
}
