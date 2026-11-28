/**
 * blocks.js: renders the optional "blocks" array in a module file.
 * Each block: { "type": "...", "data": { ... }, "owner": "", "status": "draft | review | final" }
 * Unknown types are skipped safely (with a warning in development).
 * See CONTENT-GUIDE.md for a copy-paste example of every type.
 */
import { h, rich } from "./dom.js";
import { isMissing, isHiddenDraft, draftTag, placeholder, cite, url, warn } from "./content-loader.js";
import { countTo, reducedMotion } from "./motion.js";

const paras = (t) => [t].flat().filter((x) => !isMissing(x)).map((x) => h("p", {}, rich(x)));

const RENDER = {
  text: (d) => (isMissing(d.text) ? null : h("div", { class: "block-text" }, paras(d.text))),

  callout: (d, b) => {
    // A callout without its text is hidden at launch (a title alone says nothing).
    const body = isMissing(d.text) ? placeholder(b.owner, `text for "${d.title || "callout"}"`) : paras(d.text);
    if (!body || (Array.isArray(body) && !body.length)) return null;
    return h(
      "aside",
      { class: "callout" },
      !isMissing(d.title) ? h("h3", {}, d.title) : null,
      body,
      !isMissing(d.source) ? h("p", { class: "small" }, cite(d.source, d.page, b.owner)) : null
    );
  },

  quote: (d, b) => {
    if (isMissing(d.text)) return null;
    if (String(d.text).split(/\s+/).length >= 15) warn(`Quote is 15 words or more; BRIEF.md asks for under 15: "${d.text}"`);
    return h("figure", { class: "quote-figure" }, h("blockquote", { class: "quote" }, rich(d.text)), h("figcaption", {}, cite(d.source, d.page, b.owner)));
  },

  image: (d, b) =>
    isMissing(d.src)
      ? null
      : h(
          "figure",
          {},
          h("img", { src: url(d.src), alt: d.alt || "", loading: "lazy", decoding: "async", width: d.width, height: d.height }),
          h("figcaption", {}, d.caption ? rich(d.caption) : null, " ", !isMissing(d.source) ? cite(d.source, d.page, b.owner) : null)
        ),

  pdf: (d) =>
    isMissing(d.file)
      ? null
      : h("a", { class: "link-card", href: url(d.file), target: "_blank", rel: "noopener" }, h("strong", {}, d.title || "Open the PDF"), d.text ? h("span", { class: "muted" }, d.text) : null, h("span", { class: "label" }, " PDF, opens in a new tab")),

  "video-embed": (d) => {
    if (isMissing(d.url)) return null;
    if (!/^https:\/\/(www\.youtube(-nocookie)?\.com\/embed\/|player\.vimeo\.com\/video\/)/.test(d.url)) {
      warn(`video-embed only accepts YouTube or Vimeo embed links: ${d.url}`);
      return null;
    }
    return h("figure", {}, h("div", { class: "video-embed" }, h("iframe", { src: d.url, title: d.title || "Video", loading: "lazy", allow: "encrypted-media; picture-in-picture", allowfullscreen: true })), d.caption ? h("figcaption", {}, rich(d.caption)) : null);
  },

  "timeline-item": (d) =>
    isMissing(d.title) ? null : h("div", { class: "timeline-item" }, h("span", { class: "timeline-item__when" }, d.when || ""), h("div", {}, h("h3", {}, d.title), paras(d.text))),

  "concept-card": (d, b) => (isMissing(d.term) ? null : h("ul", { class: "concepts" }, conceptEntry(d, b.owner))),

  compare: (d) =>
    isMissing(d.left) && isMissing(d.right)
      ? null
      : h("div", { class: "compare" }, [d.left, d.right].map((side) => h("div", {}, h("h3", {}, side?.title || ""), paras(side?.text)))),

  "data-chip": (d, b) => {
    if (isMissing(d.value)) return null;
    const num = Number(String(d.value).replace(/[^0-9.]/g, ""));
    const suffix = String(d.value).replace(/^[0-9.,\s]+/, "");
    const val = h("span", { class: "data-chip__value" }, String(d.value));
    const chip = h("span", { class: "data-chip" }, val, h("span", { class: "data-chip__label" }, d.label || "", " ", cite(d.source, d.page, b.owner)));
    if (!Number.isNaN(num) && num > 0 && !reducedMotion() && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { countTo(val, num, { suffix }); io.disconnect(); }
      });
      val.textContent = `0${suffix}`;
      io.observe(chip);
    }
    return chip;
  },

  "game-embed": (d) => (isMissing(d.game) ? null : h("div", { class: "game-mount", "data-game": d.game })),

  "link-card": (d) =>
    isMissing(d.url)
      ? null
      : h("a", { class: "link-card", href: url(d.url), target: /^https?:/.test(d.url) ? "_blank" : null, rel: "noopener" }, h("strong", {}, d.title || d.url), d.text ? h("span", { class: "muted" }, d.text) : null),
};

/** One expandable concept entry (also used by the module "Key concepts" list). */
let conceptCount = 0;
export function conceptEntry(c, owner) {
  const id = `concept-${++conceptCount}`;
  const body = h(
    "div",
    { class: "concept__body", id, hidden: true },
    isMissing(c.definition) ? placeholder(owner, `plain-language definition of "${c.term}"`) : h("p", {}, rich(c.definition)),
    h("p", { class: "small muted" }, "Source: ", cite(c.source, c.page, owner))
  );
  const icon = h("span", { class: "concept__icon", "aria-hidden": "true" }, "+");
  const btn = h("button", { class: "concept__toggle", type: "button", "aria-expanded": "false", "aria-controls": id }, h("span", {}, c.term), icon);
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    icon.textContent = open ? "−" : "+";
    body.hidden = !open;
    if (open && !reducedMotion() && window.gsap) window.gsap.from(body, { height: 0, autoAlpha: 0, duration: 0.3, ease: "power2.out", clearProps: "height" });
  });
  return h("li", { class: "concept" }, h("h3", { class: "concept__heading" }, btn), body);
}

export function renderBlock(block) {
  if (!block || typeof block !== "object") return null;
  if (isHiddenDraft(block)) return null;
  const fn = RENDER[block.type];
  if (!fn) {
    warn(`Unknown block type "${block.type}" skipped.`);
    return null;
  }
  const el = fn(block.data || {}, block);
  if (!el) return isMissing(block.data) ? placeholder(block.owner, `${block.type} block content`, { block: true }) : null;
  const tag = draftTag(block, { block: true });
  return tag ? h("div", { class: "is-draft-content" }, tag, el) : el;
}
