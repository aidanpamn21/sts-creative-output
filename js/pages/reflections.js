/**
 * pages/reflections.js: the team page.
 * 1. One card per team member (content/reflections.json). Photo is optional; without one, the member's initial is shown.
 * 2. Who did what: roles and contributions from content/team.json (moved here from the old About page).
 */
import { h, rich, $, setChildren } from "../dom.js";
import { tryJSON, isMissing, placeholder, url } from "../content-loader.js";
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
        text
      );
    })
    .filter(Boolean);
  return cards.length ? h("ul", { class: "reflections" }, cards) : placeholder("the team", "reflections in content/reflections.json", { block: true }) || h("p", {}, "Reflections are coming soon.");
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
  const [data, team] = await Promise.all([
    tryJSON("content/reflections.json", { members: [] }),
    tryJSON("content/team.json", { members: [] }),
  ]);
  setChildren($("#page-root"), reflectionCards(data), contributionsSection(team));
  reveal(".reflection");
  reveal(".about-section");
}
