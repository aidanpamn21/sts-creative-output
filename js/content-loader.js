/**
 * content-loader.js: loads JSON content files and owns the placeholder rules.
 *
 * Placeholder rules (see CONTENT-GUIDE.md):
 *  - A value is "missing" if it is empty, null, or starts with "TODO".
 *  - Missing content: shows "Content needed from [owner]" in development, hidden at launch.
 *  - Content with "status": "draft" and "draftedBy": "builder" was written by the site builder,
 *    not the team. It shows a blue "Draft" tag in development and is HIDDEN at launch
 *    until a teammate reviews it and changes status to "review" or "final".
 */
import { CONFIG } from "./config.js";
import { h } from "./dom.js";

/** Relative path prefix: "" for root pages, "../" for pages in /extras/ */
export const ROOT = document.documentElement.dataset.root || "";
export const url = (p) => (/^(https?:|mailto:|#)/.test(p) ? p : ROOT + p);

const cache = new Map();

export function warn(...args) {
  if (CONFIG.DEBUG) console.warn("[content]", ...args);
}

export function loadJSON(path) {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(url(path)).then((r) => {
        if (!r.ok) throw new Error(`${path} returned ${r.status}`);
        return r.json();
      })
    );
  }
  return cache.get(path);
}

/** Like loadJSON but never throws: returns fallback and warns in development. */
export async function tryJSON(path, fallback = null) {
  try {
    return await loadJSON(path);
  } catch (e) {
    warn(`Could not load ${path}.`, e.message);
    return fallback;
  }
}

export function isMissing(v) {
  if (v == null) return true;
  if (typeof v === "string") return v.trim() === "" || /^TODO\b/i.test(v.trim());
  if (Array.isArray(v)) return v.length === 0 || v.every(isMissing);
  if (typeof v === "object") return Object.values(v).every(isMissing);
  return false;
}

/** True when this object is a builder draft that must not show at launch. */
export function isHiddenDraft(obj) {
  return !CONFIG.SHOW_PLACEHOLDERS && isBuilderDraft(obj);
}
export function isBuilderDraft(obj) {
  return !!obj && obj.status === "draft" && obj.draftedBy === "builder";
}

/** Yellow tag: content needed. Returns null at launch. */
export function placeholder(owner, what, { block = false } = {}) {
  if (!CONFIG.SHOW_PLACEHOLDERS) return null;
  const who = isMissing(owner) ? "the team" : owner;
  return h(
    block ? "div" : "span",
    { class: `ph${block ? " ph--block" : ""}`, role: "note" },
    `Content needed from ${who}: ${what}`
  );
}

/** Blue tag: builder draft, needs team review. Returns null unless it applies. */
export function draftTag(obj, { block = false } = {}) {
  if (!CONFIG.SHOW_PLACEHOLDERS || !isBuilderDraft(obj)) return null;
  return h(
    block ? "div" : "span",
    { class: `ph ph--draft${block ? " ph--block" : ""}`, role: "note" },
    "Draft by the builder. Needs team review before launch."
  );
}

/**
 * text(value, owner, what): returns the value as a string node, or a placeholder,
 * or null (launch + missing). Use for single fields.
 */
export function field(value, owner, what) {
  return isMissing(value) ? placeholder(owner, what) : value;
}

/* ---------------- Sources and citations ---------------- */

let sourcesMap = null;

export async function getSources() {
  if (sourcesMap) return sourcesMap;
  const data = await tryJSON("content/sources.json", { sources: [] });
  sourcesMap = new Map((data.sources || []).map((s) => [s.key, s]));
  return sourcesMap;
}

/** Anchor id used on sources.html for a citation key */
export const sourceId = (key) => `src-${String(key).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

/**
 * cite(key, page): in-text citation linking to its Sources entry.
 * Missing key or unknown source: placeholder in development, nothing at launch.
 */
export function cite(key, page, owner) {
  if (isMissing(key)) return placeholder(owner, "citation");
  const src = sourcesMap && sourcesMap.get(key);
  if (!src) {
    warn(`Citation key "${key}" is not in content/sources.json.`);
    return CONFIG.SHOW_PLACEHOLDERS
      ? h("span", { class: "cite cite--missing", title: "Add this key to content/sources.json" }, `[${key}: not in sources.json]`)
      : null;
  }
  const label = src.cite || key;
  const p = isMissing(page) ? "" : `, ${/[–,-]/.test(String(page)) ? "pp." : "p."} ${page}`;
  return h("a", { class: "cite", href: url(`sources.html#${sourceId(key)}`) }, `(${label}${p})`);
}
