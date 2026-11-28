/**
 * pages/home.js: landing page.
 * Night-sky hero: three star layers, a soft "echo" helix far behind, and the main glowing helix
 * in front. Layers drift with the mouse (desktop). The title reveals letter by letter.
 * "Skip animation" and reduced motion both show the final state at once.
 */
import { h, $ } from "../dom.js";
import { createHelix } from "../helix-canvas.js";
import { createStarfield, pointerParallax } from "../starfield.js";
import { revealHeadline, reveal, skipAnimations, reducedMotion, hasGSAP } from "../motion.js";

async function revealTitle(el) {
  if (!hasGSAP() || !window.SplitText) return;
  try { await document.fonts.ready; } catch { /* carry on */ }
  const { gsap, SplitText } = window;
  SplitText.create(el, {
    type: "lines,chars",
    mask: "lines",
    linesClass: "hero-line",
    onSplit(self) {
      return gsap.from(self.chars, { yPercent: 118, rotate: 8, transformOrigin: "0% 100%", duration: 0.9, stagger: 0.045, ease: "power4.out", delay: 0.15 });
    },
  });
}

export default async function home({ site }) {
  $("#hero-question").textContent = site.guidingQuestion;
  $("#hero-desc").textContent = site.description;
  $("#how-steps").replaceChildren(
    ...(site.howItWorks || []).map((step) => h("li", {}, h("h3", {}, step.title), h("p", {}, step.text)))
  );
  $("#team-list").replaceChildren(...(site.team || []).map((n) => h("li", {}, n)));

  const hero = $(".hero");
  const phone = window.innerWidth < 640;
  createStarfield(hero, { pointer: true });
  const echo = createHelix($("#hero-echo"), {
    palette: "night", res: 0.3, alpha: 0.55, simple: true, turns: phone ? 1.1 : 1.7, amplitude: 0.42,
    lineWidth: 10, nodes: false, speed: -(2 * Math.PI) / 70, tilt: 0.6,
  });
  const helix = createHelix($("#hero-helix"), {
    palette: "night", glow: true, turns: phone ? 1.5 : 2.6, amplitude: 0.34,
    lineWidth: phone ? 3 : 4.2, tilt: 0.35,
  });
  pointerParallax([
    { el: $("#hero-echo"), depth: -34 },
    { el: $("#hero-helix"), depth: 16 },
    { el: $(".hero__title"), depth: 7 },
  ]);

  const skip = $("#skip-anim");
  if (reducedMotion()) {
    skip.hidden = true;
    helix.showFinal();
    echo.showFinal();
  } else {
    helix.drawIn(2.0);
    echo.drawIn(2.8);
    revealTitle($("#hero-title"));
    revealHeadline($("#hero-question"), { delay: 0.9 });
    if (hasGSAP()) {
      const { gsap } = window;
      gsap.from(".hero__subtitle", { autoAlpha: 0, y: 10, duration: 0.5, delay: 0.1 });
      gsap.from(["#hero-desc", ".hero .btn-row", ".figkey"], { autoAlpha: 0, y: 14, duration: 0.6, stagger: 0.1, delay: 1.25 });
      gsap.from(".figkey__swatch", { scaleX: 0, transformOrigin: "left", duration: 0.6, stagger: 0.12, delay: 1.6, ease: "power2.out" });
    }
    skip.addEventListener("click", () => {
      skipAnimations();
      echo.showFinal();
      skip.hidden = true;
    });
  }
  reveal(".how__steps li, .team-strip");
}
