/**
 * pages/about.js: About the Project (concept, audience, structure, how to use,
 * team contributions, tools, AI-use note). Text lives in content/site.json "about"
 * and content/team.json so the team can edit it.
 */
import { h, rich, $, setChildren } from "../dom.js";
import { tryJSON, isMissing, isHiddenDraft, placeholder, draftTag } from "../content-loader.js";
import { reveal } from "../motion.js";

const SECTIONS = [
  ["concept", "The concept"],
  ["audience", "Who it is for"],
  ["structure", "How the modules connect"],
  ["howToUse", "How to use this site"],
];

function block(id, title, obj, owner, what) {
  if (!obj || isHiddenDraft(obj)) return null;
  const body = isMissing(obj.text) ? placeholder(obj.owner || owner, what) : [obj.text].flat().map((p) => h("p", {}, rich(p)));
  if (!body) return null;
  const tag = draftTag(obj);
  return h("section", { class: "about-section", id, "aria-labelledby": `${id}-h` }, h("h2", { id: `${id}-h` }, title), tag ? h("div", { class: "is-draft-content" }, tag, body) : body);
}

export default async function about({ site }) {
  const a = site.about || {};
  const team = await tryJSON("content/team.json", { members: [] });
  const members = (team.members || []).filter((m) => !isMissing(m.name));

  const contributions = h(
    "section",
    { class: "about-section", id: "team", "aria-labelledby": "team-h" },
    h("h2", { id: "team-h" }, "Who did what"),
    h(
      "dl",
      { class: "contrib" },
      members.map((m) => {
        const items = (m.contributions || []).filter((c) => !isMissing(c));
        const dd = items.length ? h("ul", {}, items.map((c) => h("li", {}, rich(c)))) : placeholder(m.name, "what you contributed");
        return [
          h("dt", {}, h("span", { class: "contrib__name" }, m.name), !isMissing(m.role) ? h("span", { class: "contrib__role" }, m.role) : placeholder(m.name, "role")),
          h("dd", {}, dd),
        ];
      })
    ),
    !isMissing(team.builder?.text) ? h("p", { class: "small muted" }, rich(team.builder.text)) : null
  );

  setChildren($("#page-root"),
    ...SECTIONS.map(([k, t]) => block(k, t, a[k], "the team", `${t.toLowerCase()} text`)),
    contributions,
    block("tools", "Tools we used", a.tools, "the team", "tools used"),
    block("ai", "How we used AI", a.aiUse, "Aidan", "the AI-use note: what AI was used for, and what the team wrote and checked themselves")
  );
  reveal(".about-section");
}
