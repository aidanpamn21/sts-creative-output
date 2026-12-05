/**
 * pages/reflections.js: the team page.
 * 1. One card per team member (content/reflections.json). Photo is optional; without one, the member's initial is shown.
 * 2. Our papers: every paper listed in the module files ("work" in content/modules/mN.json), in one list.
 * 3. Who did what: roles and contributions from content/team.json (moved here from the old About page).
 */
import { CONFIG } from "../config.js";
import { h, rich, $, setChildren } from "../dom.js";
import { tryJSON, isMissing, isHiddenDraft, placeholder, url } from "../content-loader.js";
import { reveal } from "../motion.js";

function reflectionCards(data) {
  const members = (data.members || []).filter((m) => !isMissing(m.name));
  const cards = members
    .map((m) => {
      const text = isMissing(m.takeaway) ? placeholder(m.name, "a 3 to 4 sentence takeaway from STS 10") : h("blockquote", { class: "reflection__text" }, rich(m.takeaway));
      if (!text) return null; // launch: hide members without a reflection
      const avatar = !isMissing(m.photo)
        ? h("img", { class: "reflection__avatar", src: url(m.photo), alt: "", width: 72, height: 72, loading: "lazy" })
        : h("span", { class: "reflection__avatar reflection__avatar--initial", "aria-hidden": "true" }, m.name.trim()[0].toUpperCase());
      return h(
        "li",
        { class: "reflection" },
        avatar,
        h("h2", { class: "reflection__name" }, m.name),
        text,
        !isMissing(m.paper)
          ? h("a", { href: url(m.paper), target: "_blank", rel: "noopener" }, `Read ${m.name}'s reflection paper`, h("span", { class: "visually-hidden" }, " (PDF, opens in a new tab)"))
          : placeholder(m.name, "individual reflection paper (PDF in assets/docs/), if it can be shared")
      );
    })
    .filter(Boolean);
  return cards.length ? h("ul", { class: "reflections" }, cards) : placeholder("the team", "reflections in content/reflections.json", { block: true }) || h("p", {}, "Reflections are coming soon.");
}

function papersSection(mods) {
  const items = [];
  mods.forEach((mod, i) => {
    if (!mod) return;
    (mod.work || []).filter((w) => !isHiddenDraft(w) && !isMissing(w.title)).forEach((w) => {
      const authors = (w.authors || []).filter((a) => !isMissing(a)).join(", ");
      items.push(h(
        "li",
        { class: "work-item" },
        h("span", { class: "work-item__doc", "aria-hidden": "true" }),
        h("h3", {}, w.title),
        h("p", { class: "work-item__meta" }, `Module ${mod.number || i + 1}. ${w.type === "individual" ? "Individual paper" : "Group paper"}${authors ? `, by ${authors}` : ""}`),
        !isMissing(w.blurb) ? h("p", {}, rich(w.blurb)) : null,
        !isMissing(w.file)
          ? h("p", {}, h("a", { href: url(w.file), target: "_blank", rel: "noopener" }, "Open the PDF"), h("span", { class: "visually-hidden" }, " (opens in a new tab)"))
          : placeholder(mod.owner, "PDF file for this paper")
      ));
    });
  });
  const body = items.length ? h("ul", { class: "work-list" }, items) : placeholder("the team", "our papers (\"work\" in each module file)", { block: true });
  if (!body) return null;
  return h("section", { class: "about-section team-papers", id: "papers", "aria-labelledby": "papers-h" }, h("h2", { id: "papers-h" }, "Our papers"), body);
}

function contributionsSection(team) {
  const members = (team.members || []).filter((m) => !isMissing(m.name));
  const rows = members.map((m) => {
    const items = (m.contributions || []).filter((c) => !isMissing(c));
    const dd = items.length ? h("ul", {}, items.map((c) => h("li", {}, rich(c)))) : placeholder(m.name, "what you contributed");
    if (!dd && isMissing(m.role)) return null; // launch: skip members with nothing filled in yet
    return [
      h("dt", {}, h("span", { class: "contrib__name" }, m.name), !isMissing(m.role) ? h("span", { class: "contrib__role" }, m.role) : placeholder(m.name, "role")),
      dd ? h("dd", {}, dd) : null,
    ];
  }).filter(Boolean);
  if (!rows.length) return null;
  return h("section", { class: "about-section", id: "team", "aria-labelledby": "team-h" }, h("h2", { id: "team-h" }, "Who did what"), h("dl", { class: "contrib" }, rows));
}

export default async function reflections() {
  const [data, team, mods] = await Promise.all([
    tryJSON("content/reflections.json", { members: [] }),
    tryJSON("content/team.json", { members: [] }),
    Promise.all(CONFIG.MODULES.map((m) => tryJSON(`content/modules/${m}.json`, null))),
  ]);
  setChildren($("#page-root"), reflectionCards(data), papersSection(mods), contributionsSection(team));
  reveal(".reflection");
  reveal(".about-section");
}
