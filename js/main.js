/**
 * main.js: runs on every page.
 * 1. Sets up GSAP plugins.  2. Builds header, nav, progress meter and footer from content/site.json.
 * 3. Loads the page's own script from js/pages/<data-page>.js.
 */
import { CONFIG } from "./config.js";
import { h, s, $ } from "./dom.js";
import { tryJSON, url, warn, getSources } from "./content-loader.js";
import { progress } from "./progress.js";
import { initMotion } from "./motion.js";
import { initTransitions } from "./router-transitions.js";
import { createStarfield } from "./starfield.js";

const FALLBACK_SITE = {
  title: "Who Decides?",
  nav: [
    { id: "home", label: "Home", href: "index.html" },
    { id: "journey", label: "Journey", href: "journey.html" },
    { id: "game", label: "Game", href: "game.html" },
    { id: "summary", label: "Summary", href: "summary.html" },
    { id: "reflections", label: "Reflections", href: "reflections.html" },
    { id: "sources", label: "Sources", href: "sources.html" },
  ],
  pages: [],
};

/** Small three-strand helix mark, sector colored. */
export function helixMark(size = 22) {
  const strands = [
    ["var(--academia)", 0],
    ["var(--industry-strand)", (2 * Math.PI) / 3],
    ["var(--government)", (4 * Math.PI) / 3],
  ];
  const path = (ph) => {
    let d = "";
    for (let x = 0; x <= 24; x += 1) {
      const y = 12 + 7 * Math.sin((x / 24) * 2 * Math.PI + ph);
      d += `${x ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(2)}`;
    }
    return d;
  };
  return s(
    "svg",
    { viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true", focusable: "false" },
    strands.map(([c, ph]) => s("path", { d: path(ph), fill: "none", stroke: c, "stroke-width": 2, "stroke-linecap": "round" }))
  );
}

function renderHeader(site, pageNavId) {
  const host = $("#site-header");
  if (!host) return;
  const navId = "site-nav";
  const toggle = h("button", { class: "nav-toggle", "aria-expanded": "false", "aria-controls": navId }, "Menu");
  const nav = h(
    "nav",
    { class: "site-nav", id: navId, "aria-label": "Main" },
    h(
      "ul",
      {},
      site.nav.map((n) =>
        h("li", {}, h("a", { href: url(n.href), "aria-current": n.id === pageNavId ? "page" : null }, n.label))
      )
    )
  );
  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close" : "Menu";
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
  };
  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });
  // Tapping anywhere outside the open menu closes it
  document.addEventListener("click", (e) => {
    if (nav.classList.contains("is-open") && !nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
  });

  // One pip: the site has one game (content/games/game1.json)
  const pips = [h("span", { class: "progress-meter__pip", "data-m": "game1" })];
  const meterLong = h("span", { class: "pm-long" });
  const meterShort = h("span", { class: "pm-short" });
  const meterText = h("span", { class: "progress-meter__text" }, meterLong, meterShort);
  const meter = h(
    "a",
    { class: "progress-meter", href: url("game.html"), "aria-live": "polite" },
    h("span", { class: "progress-meter__pips", "aria-hidden": "true" }, pips),
    meterText
  );
  const updateMeter = () => {
    const n = progress.get().games.game1 ? 1 : 0;
    pips[0].classList.toggle("is-done", !!n);
    meterLong.textContent = `${n} of 1 game`;
    meterShort.textContent = `${n}/1 game`;
    meter.href = url(n ? "summary.html" : "game.html");
    meter.setAttribute("aria-label", n ? "Game played. Open your summary." : "Game not played yet. Open the game.");
  };
  updateMeter();
  window.addEventListener("progress:change", updateMeter);

  host.replaceChildren(
    h(
      "div",
      { class: "site-header__inner" },
      h("a", { class: "site-title", href: url("index.html") }, helixMark(), site.shortTitle || site.title),
      meter,
      toggle,
      nav
    )
  );
}

async function renderFooter(site) {
  const host = $("#site-footer");
  if (!host) return;
  // Who built the site (team.json "builder") and the AI-use note (site.json "about.aiUse"), shown when filled in
  const team = await tryJSON("content/team.json", {});
  const ai = site.about?.aiUse;
  const aiText = ai && !(ai.status === "draft" && ai.draftedBy === "builder") ? [ai.text].flat().filter((t) => t && String(t).trim()) : [];
  host.replaceChildren(
    h(
      "div",
      { class: "site-footer__inner" },
      h("p", {}, site.footer || "A creative output for STS 10, Ateneo de Manila University."),
      team.builder?.text ? h("p", { class: "small" }, team.builder.text) : null,
      aiText.map((t) => h("p", { class: "small" }, t)),
      h(
        "ul",
        {},
        (site.footerLinks || site.nav).map((n) => h("li", {}, h("a", { href: url(n.href) }, n.label)))
      )
    )
  );
}

/**
 * Jump links and scroll-into-view must land below everything pinned at the top
 * (the header, plus the "In this room" bar on module pages).
 */
function updateScrollOffset() {
  const header = document.querySelector(".site-header");
  const bar = document.querySelector(".room-jump");
  const barOnTop = bar && bar.getBoundingClientRect().width > window.innerWidth * 0.6;
  const offset = (header ? header.offsetHeight : 0) + (barOnTop ? bar.offsetHeight : 0) + 16;
  document.documentElement.style.scrollPaddingTop = `${offset}px`;
}

async function boot() {
  initMotion();
  const page = document.body.dataset.page || "home";
  // Start everything the page needs at once (site text, sources, the page's own script), then wait for all three.
  const pageScript = import(`./pages/${page}.js`).catch((e) => e);
  const [siteData] = await Promise.all([tryJSON("content/site.json", null), getSources()]);
  const site = siteData || FALLBACK_SITE;
  renderHeader(site, document.body.dataset.nav || page);
  renderFooter(site);
  initTransitions();
  // One night sky behind every page (mouse parallax on the home page only)
  const main = document.getElementById("main");
  if (main && page !== "404") createStarfield(main, { fixed: true, pointer: page === "home" });

  try {
    const mod = await pageScript;
    if (mod instanceof Error) throw mod;
    await mod.default({ site, page });
  } catch (e) {
    warn(`Page script for "${page}" failed.`, e);
    if (CONFIG.DEBUG) console.error(e);
  }

  // The helix comet that follows the mouse loads last, and only on devices with a mouse.
  if (window.matchMedia("(pointer: fine)").matches) {
    import("./cursor.js").then((m) => m.initCursor()).catch(() => {});
  }

  updateScrollOffset();
  window.addEventListener("resize", updateScrollOffset);
  if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  document.documentElement.classList.add("is-ready");

  // Content is built by script, so the browser's own jump to #anchor happens too early. Redo it.
  if (location.hash.length > 1) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView({ block: "start" });
  }
}

boot();
