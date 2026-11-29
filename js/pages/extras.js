/**
 * pages/extras.js: generic page for anything in /extras/.
 * The HTML shell sets data-extra="name"; content comes from content/extras/<name>.json:
 *   { "title": "", "owner": "", "intro": "", "blocks": [ ...same block types as module rooms... ] }
 */
import { h, rich, $, setChildren } from "../dom.js";
import { tryJSON, isMissing, placeholder } from "../content-loader.js";
import { renderBlock } from "../blocks.js";

export default async function extras() {
  const name = document.body.dataset.extra;
  const data = await tryJSON(`content/extras/${name}.json`, null);
  const root = $("#page-root");
  if (!data) {
    const tag = placeholder("the builder", `content/extras/${name}.json`, { block: true });
    if (tag) root.replaceChildren(tag);
    return;
  }
  if (!isMissing(data.title)) $("#page-title").textContent = data.title;
  const blocks = (data.blocks || []).map(renderBlock).filter(Boolean);
  setChildren(root,
    isMissing(data.intro) ? placeholder(data.owner, "a short introduction for this page", { block: true }) : h("p", { class: "lead" }, rich(data.intro)),
    blocks.length ? h("div", { class: "annot" }, h("div", {}, blocks)) : placeholder(data.owner, "content blocks (same types as module rooms, see CONTENT-GUIDE.md)", { block: true }),
    !blocks.length && isMissing(data.intro) ? h("p", { class: "muted extras__soon" }, "This page is being prepared.") : null
  );
}
