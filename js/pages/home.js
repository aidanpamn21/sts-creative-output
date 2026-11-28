/**
 * pages/home.js: landing page.
 * Text comes from site.json. The helix draws in and slowly turns; the headline reveals line by line.
 * "Skip animation" jumps everything to its final state.
 */
import { h, $ } from "../dom.js";
import { createHelix } from "../helix-canvas.js";
import { revealHeadline, reveal, skipAnimations, reducedMotion, hasGSAP } from "../motion.js";

export default async function home({ site }) {
  $("#hero-question").textContent = site.guidingQuestion;
  $("#hero-desc").textContent = site.description;
  $("#how-steps").replaceChildren(
    ...(site.howItWorks || []).map((step) => h("li", {}, h("h3", {}, step.title), h("p", {}, step.text)))
  );
  $("#team-list").replaceChildren(...(site.team || []).map((n) => h("li", {}, n)));

  const helix = createHelix($("#hero-helix"), { turns: window.innerWidth < 640 ? 1.6 : 2.6 });

  const skip = $("#skip-anim");
  if (reducedMotion()) {
    skip.hidden = true;
    helix.showFinal();
  } else {
    helix.drawIn(1.8);
    revealHeadline($("#hero-title"));
    revealHeadline($("#hero-question"), { delay: 0.35 });
    if (hasGSAP()) {
      window.gsap.from([".hero__subtitle", "#hero-desc", ".hero .btn-row"], {
        autoAlpha: 0, y: 12, duration: 0.5, stagger: 0.08, delay: 0.7,
      });
    }
    skip.addEventListener("click", () => {
      skipAnimations();
      skip.hidden = true;
    });
  }
  reveal(".how__steps li, .team-strip");
}
