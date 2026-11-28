/**
 * router-transitions.js: smooth page changes between rooms.
 *
 * Browsers with cross-document View Transitions use the CSS in base.css (crossfade).
 * Other browsers get a quick ink wipe: it covers the page on click and uncovers on load.
 * Reduced motion: plain navigation.
 */
import { reducedMotion, hasGSAP } from "./motion.js";

const KEY = "whodecides.wipe";
const nativeVT = "CSSViewTransitionRule" in window;

function session(op, v) {
  try {
    if (op === "set") sessionStorage.setItem(KEY, v);
    else if (op === "get") return sessionStorage.getItem(KEY);
    else sessionStorage.removeItem(KEY);
  } catch { return null; }
  return null;
}

function isInternal(a, e) {
  if (!a || e.defaultPrevented || e.button !== 0) return false;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if (a.target && a.target !== "_self") return false;
  if (a.hasAttribute("download")) return false;
  const href = a.getAttribute("href") || "";
  if (!href || href.startsWith("#") || /^(mailto:|tel:)/.test(href)) return false;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin) return false;
  if (!/\.html$|\/$/.test(u.pathname)) return false; // pages only, not PDFs
  if (u.pathname === location.pathname && u.hash) return false;
  return true;
}

export function initTransitions() {
  if (nativeVT || !hasGSAP()) return;
  const { gsap } = window;
  const wipe = document.createElement("div");
  wipe.className = "wipe";
  wipe.setAttribute("aria-hidden", "true");
  document.body.append(wipe);

  // Uncover on arrival
  if (session("get") && !reducedMotion()) {
    gsap.set(wipe, { scaleY: 1, transformOrigin: "top" });
    gsap.to(wipe, { scaleY: 0, duration: 0.35, ease: "power3.inOut", delay: 0.05 });
  }
  session("del");

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (reducedMotion() || !isInternal(a, e)) return;
    e.preventDefault();
    session("set", "1");
    gsap.set(wipe, { transformOrigin: "bottom" });
    gsap.to(wipe, { scaleY: 1, duration: 0.25, ease: "power3.in", onComplete: () => (location.href = a.href) });
  });

  // Back/forward cache: make sure the wipe is not left covering the page
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) gsap.set(wipe, { scaleY: 0 });
  });
}
