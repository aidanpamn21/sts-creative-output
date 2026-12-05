/**
 * game-engine.js: the site's one game, "Fact or Myth" (content/games/game1.json).
 * One statement card at a time. Answer with the True and Myth buttons, a swipe on a phone
 * (right = True, left = Myth), or the keyboard (T or right arrow = True, M or left arrow = Myth).
 * The buttons always work, so swipe and keys are extras only.
 * All text comes from the JSON file; edit the text there, not here.
 */
import { h, rich } from "./dom.js";
import { tryJSON, isMissing, isHiddenDraft, placeholder } from "./content-loader.js";
import { enter, reducedMotion } from "./motion.js";

/** Fill "{name}" slots in a label. */
const fill = (text, vars) => String(text || "").replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : ""));

const SWIPE_MIN = 60; // px a finger must travel sideways to count as an answer

export async function mountGame(mount, gameId = "game1") {
  if (!mount) return;
  const game = await tryJSON(`content/games/${gameId}.json`, null);
  const items = (game?.statements || []).filter((s) => !isMissing(s.statement) && /^(true|myth)$/i.test(String(s.answer || "")));
  if (!game || isHiddenDraft(game) || !items.length) {
    const tag = placeholder("the team", `statements in content/games/${gameId}.json`, { block: true });
    mount.replaceChildren(tag || h("p", { class: "lead" }, "The game is not available right now."));
    return;
  }

  const L = game.labels || {};
  const word = (a) => (a === "true" ? L.true || "True" : L.myth || "Myth");
  const total = items.length;
  let i = 0, score = 0, answered = false;

  // Persistent parts of the panel
  const progressEl = h("span", { class: "label fom__count" });
  const scoreEl = h("span", { class: "label fom__score", "aria-live": "polite" });
  const body = h("div", { class: "fom__body" });
  const panel = h(
    "section",
    { class: "game fom", id: "game", "aria-label": game.title || "Fact or Myth" },
    body
  );
  mount.replaceChildren(panel);

  function updateBar() {
    progressEl.textContent = fill(L.progress || "{n} of {total}", { n: i + 1, total });
    scoreEl.textContent = fill(L.score || "Score {score}", { score });
  }

  /* ---------- One card ---------- */
  let card, btnTrue, btnMyth, feedback, statementEl;

  function showCard({ focus = false } = {}) {
    answered = false;
    const item = items[i];
    updateBar();
    statementEl = h("p", { class: "fom__statement", id: "fom-statement", tabindex: "-1" }, rich(item.statement));
    btnTrue = h("button", { class: "btn fom__btn fom__btn--true", type: "button", "aria-pressed": "false", "aria-describedby": "fom-statement" }, word("true"));
    btnMyth = h("button", { class: "btn fom__btn fom__btn--myth", type: "button", "aria-pressed": "false", "aria-describedby": "fom-statement" }, word("myth"));
    btnTrue.addEventListener("click", () => answer("true"));
    btnMyth.addEventListener("click", () => answer("myth"));
    feedback = h("div", { class: "fom__feedback", role: "status", "aria-live": "polite" });
    card = h(
      "div",
      { class: "fom__card" },
      h("div", { class: "game__bar fom__bar" }, progressEl, scoreEl),
      statementEl,
      h("div", { class: "fom__choices" }, btnTrue, btnMyth),
      i === 0 && !isMissing(game.hint) ? h("p", { class: "small muted fom__hint" }, rich(game.hint)) : null,
      feedback
    );
    addSwipe(card);
    body.replaceChildren(card);
    enter(card, { y: 8 });
    if (focus) statementEl.focus();
  }

  function answer(choice) {
    if (answered) return;
    answered = true;
    const item = items[i];
    const right = String(item.answer).toLowerCase();
    const ok = choice === right;
    if (ok) score += 1;
    updateBar();
    [btnTrue, btnMyth].forEach((b) => { b.disabled = true; });
    (choice === "true" ? btnTrue : btnMyth).setAttribute("aria-pressed", "true");
    (choice === "true" ? btnTrue : btnMyth).classList.add("is-chosen");

    const last = i === total - 1;
    const next = h("button", { class: "btn btn--accent fom__next", type: "button" }, last ? L.seeScore || "See score" : L.next || "Next");
    next.addEventListener("click", () => {
      if (last) showEnd();
      else { i += 1; showCard({ focus: true }); }
    });
    const mod = /^m\d$/.test(item.module || "") ? item.module : null;
    feedback.className = `fom__feedback ${ok ? "is-correct" : "is-wrong"}`;
    feedback.replaceChildren(
      h("p", { class: "fom__verdict" }, h("strong", {}, ok ? L.correct || "Correct" : L.wrong || "Not quite"), " ", fill(L.answer || "(answer: {answer})", { answer: word(right) })),
      isMissing(item.explanation) ? null : h("p", {}, rich(item.explanation)),
      mod ? h("p", { class: "fom__tag" }, h("span", { class: `chip chip--${mod}` }, `Module ${mod.slice(1)}`)) : null
    );
    card.append(next);
    enter(feedback, { y: 6 });
    next.focus({ preventScroll: true });
    feedback.scrollIntoView?.({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
  }

  /* ---------- End screen ---------- */
  function showEnd() {
    const result = h("h3", { class: "fom__result", tabindex: "-1" }, fill(L.result || "{score} out of {total}", { score, total }));
    const again = h("button", { class: "btn btn--accent fom__next", type: "button" }, L.playAgain || "Play again");
    again.addEventListener("click", () => { i = 0; score = 0; showCard({ focus: true }); });
    const end = h(
      "div",
      { class: "fom__end" },
      result,
      isMissing(game.end?.text) ? null : h("p", { class: "lead" }, rich(game.end.text)),
      again
    );
    body.replaceChildren(end);
    enter(end, { y: 8 });
    result.focus();
  }

  /* ---------- Swipe (touch and pen only; the buttons stay the main way) ---------- */
  function addSwipe(el) {
    let x0 = null, y0 = 0, dx = 0, dy = 0, id = null;
    const reset = () => {
      x0 = null; id = null;
      el.style.transform = "";
      el.classList.remove("is-dragging", "is-leaning-true", "is-leaning-myth");
    };
    el.addEventListener("pointerdown", (e) => {
      if (answered || e.pointerType === "mouse" || e.target.closest("button, a")) return;
      x0 = e.clientX; y0 = e.clientY; dx = 0; dy = 0; id = e.pointerId;
    });
    el.addEventListener("pointermove", (e) => {
      if (x0 === null || e.pointerId !== id) return;
      dx = e.clientX - x0; dy = e.clientY - y0;
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      el.classList.add("is-dragging");
      el.classList.toggle("is-leaning-true", dx > SWIPE_MIN / 2);
      el.classList.toggle("is-leaning-myth", dx < -SWIPE_MIN / 2);
      if (!reducedMotion()) el.style.transform = `translateX(${dx * 0.35}px) rotate(${dx * 0.02}deg)`;
    });
    el.addEventListener("pointerup", (e) => {
      if (x0 === null || e.pointerId !== id) return;
      const go = Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) > Math.abs(dy) * 1.5 ? (dx > 0 ? "true" : "myth") : null;
      reset();
      if (go) answer(go);
    });
    el.addEventListener("pointercancel", reset);
  }

  /* ---------- Keyboard: T / M, or right / left arrow ---------- */
  const onKey = (e) => {
    if (!panel.isConnected) { document.removeEventListener("keydown", onKey); return; }
    if (answered || e.altKey || e.ctrlKey || e.metaKey || !card || !body.contains(card)) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    // Only when the reader is in the game, or not focused on anything else
    const inGame = panel.contains(document.activeElement) || document.activeElement === document.body || document.activeElement?.id === "main";
    if (!inGame) return;
    const k = e.key.toLowerCase();
    const choice = k === "t" || k === "arrowright" ? "true" : k === "m" || k === "arrowleft" ? "myth" : null;
    if (!choice) return;
    e.preventDefault();
    answer(choice);
  };
  document.addEventListener("keydown", onKey);

  showCard();
}
