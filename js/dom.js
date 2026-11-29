/**
 * dom.js: tiny helpers for building elements safely (no innerHTML with content text).
 */

/**
 * h("p", { class: "lead" }, "Hello", otherNode)
 * props: class, text, attrs via any other key; on* keys add listeners; dataset via data-*.
 * Children that are null/false/undefined are skipped, arrays are flattened.
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v); // dynamic values only
    else el.setAttribute(k, v === true ? "" : v);
  }
  append(el, children);
  return el;
}

export function append(parent, children) {
  for (const c of [children].flat(Infinity)) {
    if (c == null || c === false) continue;
    parent.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return parent;
}

/**
 * setChildren(el, a, b, ...): replace an element's children, skipping empty items.
 * Use this instead of el.replaceChildren() whenever an item may be null
 * (the browser's own method would print the word "null").
 */
export function setChildren(el, ...children) {
  el.replaceChildren();
  return append(el, children);
}

/** SVG element helper */
export function s(tag, attrs = {}, ...children) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  append(el, children);
  return el;
}

/**
 * rich("Some *italic* text and a [link](https://x.y)")
 * Supports *italic*, **bold** and [label](url). Everything else is plain text.
 * Returns a DocumentFragment.
 */
export function rich(text) {
  const frag = document.createDocumentFragment();
  if (text == null) return frag;
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0, m;
  const str = String(text);
  while ((m = re.exec(str))) {
    if (m.index > last) frag.append(str.slice(last, m.index));
    if (m[1]) frag.append(h("strong", {}, m[1]));
    else if (m[2]) frag.append(h("em", {}, m[2]));
    else {
      const safe = /^(https?:|mailto:|\.{0,2}\/|[\w-]+\.html|#|assets\/)/.test(m[4]) ? m[4] : "#";
      const ext = /^https?:/.test(safe);
      frag.append(h("a", { href: safe, target: ext ? "_blank" : null, rel: ext ? "noopener" : null }, m[3]));
    }
    last = re.lastIndex;
  }
  if (last < str.length) frag.append(str.slice(last));
  return frag;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Turn any text into a safe id fragment */
export const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
