/**
 * pages/home.js: landing page text from site.json. (Hero helix animation is added in phase 3.)
 */
import { h, $ } from "../dom.js";

export default async function home({ site }) {
  $("#hero-question").textContent = site.guidingQuestion;
  $("#hero-desc").textContent = site.description;
  $("#how-steps").replaceChildren(
    ...(site.howItWorks || []).map((step) => h("li", {}, h("h3", {}, step.title), h("p", {}, step.text)))
  );
  $("#team-list").replaceChildren(...(site.team || []).map((n) => h("li", {}, n)));
}
