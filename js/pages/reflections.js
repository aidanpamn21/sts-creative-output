/**
 * pages/reflections.js: one card per team member (content/reflections.json).
 * Photo is optional; without one, the member's initial is shown.
 */
import { h, rich, $ } from "../dom.js";
import { tryJSON, isMissing, placeholder, url } from "../content-loader.js";
import { reveal } from "../motion.js";

export default async function reflections() {
  const data = await tryJSON("content/reflections.json", { members: [] });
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
  $("#page-root").replaceChildren(
    cards.length ? h("ul", { class: "reflections" }, cards) : placeholder("the team", "reflections in content/reflections.json", { block: true }) || h("p", {}, "Reflections are coming soon.")
  );
  reveal(".reflection");
}
