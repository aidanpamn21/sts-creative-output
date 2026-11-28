// Smoke test for the local GSAP copies. Safe to delete once real pages use them.
gsap.registerPlugin(ScrollTrigger, SplitText);

const split = SplitText.create("#headline", { type: "chars,words" });
gsap.from(split.chars, { y: 40, opacity: 0, stagger: 0.03, duration: 0.6, ease: "power3.out" });

gsap.to("#box", {
  rotation: 360, x: 100,
  scrollTrigger: { trigger: "#box", start: "top 80%", end: "top 20%", scrub: true }
});

window.__vendorCheck = {
  gsap: gsap.version,
  scrollTrigger: ScrollTrigger.version,
  splitText: SplitText.version,
  chars: split.chars.length,
  triggers: ScrollTrigger.getAll().length
};
document.getElementById("status").textContent =
  `gsap ${gsap.version} · ScrollTrigger ${ScrollTrigger.version} · SplitText ${SplitText.version}`;
