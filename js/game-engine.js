/**
 * game-engine.js: one engine for all mini-games. Each game is a JSON file in content/games/.
 *
 * Flow: intro -> steps -> outcome ("what this shows") -> sector lean saved for the profile page.
 * Step types (mechanics):
 *   "choices"  pick one option; each option adds sector lean and shows feedback + reactions
 *   "sliders"  split a pool of points across the three sectors; events can cap a sector
 *   "ranking"  order items; the top N are "funded"
 * Everything works by keyboard; feedback is announced through an aria-live region.
 * Outcomes are a simplified learning model and are labeled that way on screen.
 */
import { CONFIG } from "./config.js";
import { h, s, rich } from "./dom.js";
import { tryJSON, isMissing, isHiddenDraft, placeholder, draftTag, cite, url } from "./content-loader.js";
import { progress, normalize, dominant } from "./progress.js";
import { enter, pulse, countTo, reducedMotion } from "./motion.js";

const LABEL = { academia: "Academia", industry: "Industry", government: "Government", balanced: "A balance of all three" };
const DEFAULT_MODEL_NOTE =
  "This game is a simplified learning model. It shows how the parts relate to each other, not what would happen in real life.";

export async function mountGame(mount, gameId, moduleId) {
  const game = await tryJSON(`content/games/${gameId}.json`, null);
  const section = mount.closest(".room-game");
  if (!game || isHiddenDraft(game)) {
    const tag = !game ? placeholder("the builder", `content/games/${gameId}.json`, { block: true }) : null;
    if (tag) mount.replaceChildren(tag);
    else section ? section.remove() : mount.remove();
    return;
  }
  const heading = section && section.querySelector("h2");
  if (heading && !isMissing(game.title)) heading.textContent = `Play: ${game.title}`;
  new Game(mount, game, moduleId || game.module).intro();
}

class Game {
  constructor(mount, game, moduleId) {
    this.mount = mount;
    this.g = game;
    this.moduleId = moduleId;
    this.steps = (game.steps || []).filter((st) => !isHiddenDraft(st));
    this.word = game.stepWord || "step";
    this.reset();

    this.stage = h("div", { class: "game__stage" });
    this.live = h("p", { class: "visually-hidden", "aria-live": "polite", "aria-atomic": "true" });
    this.stepLabel = h("span", { class: "game__step label" });
    this.leanBar = leanBar();
    mount.replaceChildren(
      h(
        "div",
        { class: "game", role: "region", "aria-label": `Mini-game: ${game.title || "game"}` },
        draftTag(game, { block: true }),
        h("div", { class: "game__bar" }, this.stepLabel, h("div", { class: "game__leanwrap" }, h("span", { class: "label game__leanlabel" }, "Your lean so far"), this.leanBar.el)),
        this.stage,
        this.live
      )
    );
  }

  reset() {
    this.i = -1;
    this.lean = { academia: 0, industry: 0, government: 0 };
    this.role = null;
    this.funded = [];
    this.log = [];
    this.closed = false;
  }

  say(text) {
    this.live.textContent = "";
    setTimeout(() => (this.live.textContent = text), 30);
  }

  addLean(lean = {}, weight = 1) {
    for (const k of CONFIG.SECTORS) this.lean[k] += (Number(lean[k]) || 0) * weight;
    this.leanBar.set(this.lean);
  }

  show(screen, focusEl) {
    this.stage.replaceChildren(screen);
    enter(screen, { y: 10 });
    if (focusEl) focusEl.focus({ preventScroll: true });
    // Scroll back up if the top of the game is hidden (above the screen or under the pinned bars)
    const top = this.mount.getBoundingClientRect().top;
    if (top < pinnedOffset()) this.mount.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  }

  /* ---------------- Intro ---------------- */
  intro(takeFocus = false) {
    this.reset();
    this.leanBar.set(this.lean);
    this.stepLabel.textContent = "Before you start";
    const it = this.g.intro || {};
    const prev = progress.get().games[this.g.id];
    const title = h("h3", { class: "game__title", tabindex: "-1" }, this.g.title || "Mini-game");
    const start = h("button", { class: "btn btn--accent", type: "button" }, prev ? "Play again" : "Start the game");
    start.addEventListener("click", () => this.next());
    const screen = h(
      "div",
      { class: "game__screen game__intro" },
      title,
      isMissing(it.text) ? placeholder(this.g.owner, "game introduction", { block: true }) : [it.text].flat().map((p) => h("p", {}, rich(p))),
      !isMissing(it.howToPlay) ? h("p", { class: "game__how" }, h("strong", {}, "How to play: "), rich(it.howToPlay)) : null,
      h("p", { class: "small muted" }, [it.time, `${this.steps.length} ${this.word}s`].filter(Boolean).join(", "), ". No timer, take your time."),
      prev ? h("p", { class: "game__prev" }, `You finished this game before and leaned toward ${LABEL[prev.dominant].toLowerCase()}. Playing again replaces that result.`) : null,
      h("div", { class: "btn-row" }, start)
    );
    // On first load the game must not grab focus; after "Play again" focus goes to its title.
    this.show(screen, takeFocus ? title : null);
  }

  next() {
    this.i += 1;
    if (this.i >= this.steps.length) {
      // Optional closing screen after the last round, before the result
      if (this.hasClosing() && !this.closed) { this.closed = true; return this.closing(); }
      return this.outcome();
    }
    const st = this.steps[this.i];
    this.stepLabel.textContent = `${this.word[0].toUpperCase()}${this.word.slice(1)} ${this.i + 1} of ${this.steps.length}`;
    const fn = { choices: this.choices, sliders: this.sliders, ranking: this.ranking }[st.type];
    if (!fn) {
      if (CONFIG.DEBUG) console.warn(`[game] Unknown step type "${st.type}" skipped.`);
      return this.next();
    }
    fn.call(this, st);
  }

  /** Shared frame for a step: heading, optional event, prompt, body, feedback, continue. */
  frame(st, body) {
    const heading = h("h3", { class: "game__title", tabindex: "-1" }, st.title || `Step ${this.i + 1}`);
    const feedback = h("div", { class: "game__feedback" });
    const cont = h("button", { class: "btn", type: "button", hidden: true }, this.i === this.steps.length - 1 && !this.hasClosing() ? "See your result" : "Continue");
    cont.addEventListener("click", () => this.next());
    const ev = st.event && !isMissing(st.event.text)
      ? h("div", { class: "game__event", role: "note" }, h("strong", {}, st.event.title || "Something changed"), h("p", {}, rich(st.event.text)))
      : null;
    const screen = h(
      "div",
      { class: "game__screen" },
      heading,
      ev,
      !isMissing(st.prompt) ? h("p", { class: "game__prompt", id: `prompt-${this.g.id}-${this.i}` }, rich(st.prompt)) : placeholder(this.g.owner, "step prompt"),
      body,
      feedback,
      h("div", { class: "btn-row game__next" }, cont)
    );
    this.show(screen, heading);
    if (ev) this.say(`${st.event.title || "Something changed"}. ${st.event.text}`);
    return { feedback, cont, screen };
  }

  done(feedbackEl, nodes, cont, announce) {
    feedbackEl.replaceChildren(...nodes.filter(Boolean));
    enter(feedbackEl, { y: 8 });
    cont.hidden = false;
    cont.focus({ preventScroll: true });
    if (announce) this.say(announce);
    // On phones the feedback can land below the screen: bring it and Continue into view.
    requestAnimationFrame(() => {
      const r = cont.getBoundingClientRect();
      if (r.bottom > window.innerHeight || r.top < pinnedOffset()) {
        feedbackEl.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
      }
    });
  }

  /* ---------------- Mechanic: choices ---------------- */
  choices(st) {
    const group = h("div", { class: "options", role: "group", "aria-labelledby": `prompt-${this.g.id}-${this.i}` });
    const { feedback, cont } = this.frame(st, group);
    const opts = (st.options || []).filter((o) => !isMissing(o.label));
    opts.forEach((o) => {
      const btn = h(
        "button",
        { class: "option", type: "button", "aria-pressed": "false" },
        h("span", { class: "option__label" }, o.label),
        !isMissing(o.detail) ? h("span", { class: "option__detail" }, o.detail) : null
      );
      btn.addEventListener("click", () => {
        if (group.dataset.locked) return;
        group.dataset.locked = "1";
        group.querySelectorAll(".option").forEach((b) => {
          b.disabled = b !== btn;
          b.classList.toggle("is-chosen", b === btn);
        });
        btn.setAttribute("aria-pressed", "true");
        if (st.setsRole) this.role = o.id;
        this.addLean(o.lean, st.weight ?? 1);
        popLean(btn, o.lean, st.weight ?? 1);
        this.log.push({ step: st.title, choice: o.label });
        const fb = (this.role && o.feedbackByRole && o.feedbackByRole[this.role]) || o.feedback;
        const reactions = (o.reactions || []).filter((r) => !isMissing(r.text));
        this.done(
          feedback,
          [
            !isMissing(fb) ? h("p", { class: "game__fbtext" }, rich(fb)) : null,
            reactions.length
              ? h("div", { class: "reactions" }, h("p", { class: "label" }, "How others react"), h("ul", {}, reactions.map((r) => h("li", {}, h("strong", {}, `${r.group}: `), rich(r.text)))))
              : null,
          ],
          cont,
          [`You chose: ${o.label}.`, fb, ...reactions.map((r) => `${r.group}: ${r.text}`)].filter(Boolean).join(" ")
        );
        pulse(btn);
      });
      group.append(btn);
    });
    if (!opts.length) group.append(placeholder(this.g.owner, "options for this step"));
  }

  /* ---------------- Mechanic: sliders ---------------- */
  sliders(st) {
    const pool = st.pool || 100;
    const stepSize = st.step || 10;
    const limits = st.limits || {};
    const values = Object.fromEntries(CONFIG.SECTORS.map((k) => [k, 0]));
    const left = h("strong", { class: "sliders__left" }, String(pool));
    const leftRow = h("p", { class: "sliders__remaining", "aria-live": "polite" }, "Points left to place: ", left);
    const rows = CONFIG.SECTORS.map((k) => {
      const max = limits[k]?.max ?? pool;
      const id = `sl-${this.g.id}-${this.i}-${k}`;
      const out = h("output", { for: id, class: "slider__out" }, "0");
      const input = h("input", { type: "range", id, min: 0, max, step: stepSize, value: 0, class: `slider slider--${k}`, "aria-valuetext": `0 points` });
      input.addEventListener("input", () => {
        const others = CONFIG.SECTORS.filter((x) => x !== k).reduce((a, x) => a + values[x], 0);
        let v = Math.min(Number(input.value), pool - others, max);
        v = Math.max(0, Math.floor(v / stepSize) * stepSize);
        input.value = v;
        values[k] = v;
        input.style.setProperty("--p", `${(v / max) * 100}%`);
        out.textContent = v;
        input.setAttribute("aria-valuetext", `${v} points`);
        const rem = pool - CONFIG.SECTORS.reduce((a, x) => a + values[x], 0);
        left.textContent = rem;
        lock.disabled = rem !== 0;
        lockHint.hidden = rem === 0;
        this.leanBar.preview(this.lean, values);
      });
      return h(
        "div",
        { class: `slider-row slider-row--${k}` },
        h("label", { for: id, class: "slider__label" }, h("span", { class: `sector sector--${k}` }, LABEL[k]), max < pool ? h("span", { class: "small muted" }, ` (up to ${max} this round)`) : null),
        input,
        out
      );
    });
    const lock = h("button", { class: "btn btn--accent", type: "button", disabled: true }, "Lock in this round");
    const lockHint = h("p", { class: "small muted" }, `Place all ${pool} points to lock in.`);
    const body = h("div", { class: "sliders" }, rows, leftRow, h("div", { class: "btn-row" }, lock), lockHint);
    const { feedback, cont } = this.frame(st, body);
    lock.addEventListener("click", () => {
      body.querySelectorAll("input").forEach((x) => (x.disabled = true));
      lock.hidden = true;
      lockHint.hidden = true;
      const share = Object.fromEntries(CONFIG.SECTORS.map((k) => [k, (values[k] / pool) * 3]));
      this.addLean(share, st.weight ?? 1);
      const dom = dominant(values);
      const res = (st.results || {})[dom];
      this.log.push({ step: st.title, choice: CONFIG.SECTORS.map((k) => `${LABEL[k]} ${values[k]}`).join(", ") });
      this.done(
        feedback,
        [h("p", { class: "label" }, `This round leaned toward ${LABEL[dom].toLowerCase()}`), !isMissing(res) ? h("p", { class: "game__fbtext" }, rich(res)) : null],
        cont,
        `Round locked. ${res || ""}`
      );
    });
  }

  /* ---------------- Mechanic: ranking ---------------- */
  ranking(st) {
    const items = (st.items || []).filter((x) => !isMissing(x.label)).map((x) => ({ ...x }));
    const fund = st.fund || 2;
    const list = h("ol", { class: "ranking", "aria-describedby": `prompt-${this.g.id}-${this.i}` });
    const lock = h("button", { class: "btn btn--accent", type: "button" }, "Lock in my ranking");
    const { feedback, cont } = this.frame(st, h("div", {}, h("p", { class: "small muted" }, `Use the Up and Down buttons to reorder. The top ${fund} get funded.`), list, h("div", { class: "btn-row" }, lock)));

    const render = (focusId, dir) => {
      list.replaceChildren(
        ...items.map((it, idx) => {
          const up = h("button", { class: "rank-btn", type: "button", "aria-label": `Move ${it.label} up`, disabled: idx === 0 }, "Up");
          const down = h("button", { class: "rank-btn", type: "button", "aria-label": `Move ${it.label} down`, disabled: idx === items.length - 1 }, "Down");
          up.addEventListener("click", () => move(idx, -1, it.id));
          down.addEventListener("click", () => move(idx, 1, it.id));
          const li = h(
            "li",
            { class: `rank-item${idx < fund ? " is-funded" : ""}`, "data-id": it.id },
            h("span", { class: "rank-item__pos", "aria-hidden": "true" }, String(idx + 1)),
            h("span", { class: "rank-item__text" }, h("strong", {}, it.label), !isMissing(it.detail) ? h("span", { class: "small muted" }, it.detail) : null),
            h("span", { class: "rank-item__tag label" }, idx < fund ? "Funded" : "Not funded"),
            h("span", { class: "rank-item__btns" }, up, down)
          );
          if (it.id === focusId) {
            requestAnimationFrame(() => {
              const target = dir < 0 ? (idx === 0 ? down : up) : idx === items.length - 1 ? up : down;
              target.focus();
              pulse(li);
            });
          }
          return li;
        })
      );
    };
    const move = (idx, dir, id) => {
      const j = idx + dir;
      if (j < 0 || j >= items.length) return;
      [items[idx], items[j]] = [items[j], items[idx]];
      render(id, dir);
      this.say(`${items[j].label} is now number ${j + 1}${j < fund ? ", funded" : ", not funded"}.`);
    };
    render();
    lock.addEventListener("click", () => {
      list.querySelectorAll("button").forEach((b) => (b.disabled = true));
      lock.hidden = true;
      this.funded = items.slice(0, fund);
      this.funded.forEach((it) => this.addLean(it.lean, st.weight ?? 1));
      this.log.push({ step: st.title, choice: this.funded.map((x) => x.label).join(", ") });
      const out = items.slice(fund);
      this.done(
        feedback,
        [
          h("p", { class: "game__fbtext" }, h("strong", {}, "Funded: "), this.funded.map((x) => x.label).join(" and "), "."),
          out.length ? h("p", { class: "game__fbtext muted" }, h("strong", {}, "Not funded this time: "), out.map((x) => x.label).join(", "), ".") : null,
          !isMissing(st.feedback) ? h("p", {}, rich(st.feedback)) : null,
        ],
        cont,
        `Ranking locked. Funded: ${this.funded.map((x) => x.label).join(" and ")}.`
      );
    });
  }

  /* ---------------- Closing screen (optional "closing" in the game file) ---------------- */
  hasClosing() {
    const c = this.g.closing;
    return !!c && !isHiddenDraft(c) && (!isMissing(c.text) || !isMissing(c.list));
  }

  closing() {
    const c = this.g.closing;
    this.stepLabel.textContent = c.label || "After the last round";
    const heading = h("h3", { class: "game__title", tabindex: "-1" }, c.title || "Who was left out");
    const items = (c.list || []).filter((x) => !isMissing(x.who));
    const cont = h("button", { class: "btn btn--accent", type: "button" }, "See your result");
    cont.addEventListener("click", () => this.next());
    const screen = h(
      "div",
      { class: "game__screen game__closing" },
      heading,
      [c.text].flat().filter((p) => !isMissing(p)).map((p) => h("p", {}, rich(p))),
      items.length ? h("ul", { class: "game__closing-list" }, items.map((x) => h("li", {}, h("strong", {}, x.who), isMissing(x.why) ? null : [" ", rich(x.why)]))) : null,
      !isMissing(c.after) ? h("p", {}, rich(c.after)) : null,
      h("div", { class: "btn-row" }, cont)
    );
    this.show(screen, heading);
    this.say(`${heading.textContent}. ${items.map((x) => x.who).join(", ")}.`);
  }

  /* ---------------- Outcome and debrief ---------------- */
  outcome() {
    this.stepLabel.textContent = "Your result";
    const dom = dominant(this.lean);
    const share = normalize(this.lean);
    const oc = (this.g.outcomes || {})[dom] || {};
    progress.saveGame(this.g.id, this.moduleId, { lean: share, dominant: dom });

    const heading = h("h3", { class: "game__title", tabindex: "-1" }, isMissing(oc.title) ? `You leaned toward ${LABEL[dom].toLowerCase()}` : oc.title);
    const bars = h(
      "div",
      { class: "result-bars" },
      CONFIG.SECTORS.map((k) => {
        const pct = h("span", { class: "result-bar__pct" }, "0%");
        const fill = h("span", { class: `result-bar__fill result-bar__fill--${k}` });
        requestAnimationFrame(() => {
          fill.style.width = `${Math.round(share[k] * 100)}%`;
          countTo(pct, Math.round(share[k] * 100), { suffix: "%" });
        });
        return h("div", { class: "result-bar" }, h("span", { class: `result-bar__label sector sector--${k}` }, LABEL[k]), h("span", { class: "result-bar__track" }, fill), pct);
      })
    );
    const deb = this.g.debrief || {};
    const debriefHidden = isHiddenDraft(deb);
    const conceptLinks = (deb.concepts || []).filter((c) => !isMissing(c));
    const debrief = debriefHidden
      ? null
      : h(
          "div",
          { class: "debrief" },
          h("h4", {}, "What this shows"),
          draftTag(deb),
          isMissing(deb.text) ? placeholder(this.g.owner, "debrief text") : [deb.text].flat().map((p) => h("p", {}, rich(p))),
          conceptLinks.length
            ? h("p", { class: "debrief__concepts" }, "Connects to: ", conceptLinks.map((c) => h("a", { class: "chip", href: url(`module-${String(this.moduleId).replace(/\D/g, "") || 1}.html#concepts`) }, c)))
            : placeholder(this.g.owner, "which key concepts this game connects to (list their terms in debrief.concepts)")
        );

    const replay = h("button", { class: "btn btn--ghost", type: "button" }, "Play again");
    replay.addEventListener("click", () => this.intro(true));
    const screen = h(
      "div",
      { class: "game__screen game__outcome" },
      heading,
      isMissing(oc.text) ? placeholder(this.g.owner, `outcome text for "${dom}"`) : h("p", { class: "lead" }, rich(oc.text)),
      bars,
      this.g.visual === "knowledgeMap" ? knowledgeMap(this.funded, this.stage.clientWidth) : null,
      caseCard(this.g),
      debrief,
      h("p", { class: "small muted game__model" }, this.g.modelNote || DEFAULT_MODEL_NOTE),
      h(
        "div",
        { class: "btn-row" },
        h("a", { class: "btn btn--accent", href: url("summary.html") }, "Next: See your summary"),
        replay,
        h("a", { class: "btn btn--ghost", href: url("journey.html") }, "Back to the map")
      )
    );
    this.show(screen, heading);
    burst(this.mount.querySelector(".game"));
    this.say(`Game complete. ${heading.textContent}. ${CONFIG.SECTORS.map((k) => `${LABEL[k]} ${Math.round(share[k] * 100)} percent`).join(", ")}. Saved for your summary.`);
  }
}

/** Height of everything pinned at the top of the screen (set by main.js as scroll-padding). */
function pinnedOffset() {
  return parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
}

/* ---------------- Small visual pieces ---------------- */

/** Stacked three-color bar showing the running sector lean. */
function leanBar() {
  const segs = Object.fromEntries(CONFIG.SECTORS.map((k) => [k, h("span", { class: `leanbar__seg leanbar__seg--${k}` })]));
  const el = h("div", { class: "leanbar", "aria-hidden": "true" }, Object.values(segs));
  const paint = (lean) => {
    const total = CONFIG.SECTORS.reduce((a, k) => a + Math.max(0, lean[k] || 0), 0);
    CONFIG.SECTORS.forEach((k) => (segs[k].style.flexGrow = total ? Math.max(0, lean[k] || 0) : 1));
    el.classList.toggle("is-empty", !total);
  };
  return {
    el,
    set: paint,
    /** live preview while dragging sliders */
    preview(base, values) {
      const tmp = {};
      CONFIG.SECTORS.forEach((k) => (tmp[k] = (base[k] || 0) + (values[k] || 0) / 33));
      paint(tmp);
    },
  };
}

/** Game 4: funded projects join a small map of "what we now know". */
function knowledgeMap(funded, avail = 520) {
  if (!funded.length) return null;
  // Draw at the real available width so labels keep their full size on phones.
  const W = Math.max(280, Math.min(520, Math.round(avail))), H = 140, cx = W / 2, cy = 60;
  const pad = W < 400 ? 62 : 80;
  // Spread funded projects evenly left to right, on the same line as the center.
  const nodes = funded.map((f, i) => {
    const x = funded.length === 1 ? W - pad : pad + (i / (funded.length - 1)) * (W - 2 * pad);
    const xx = Math.abs(x - cx) < 60 ? Math.min(W - pad, x + 120) : x;
    return { ...f, x: xx, y: cy };
  });
  const svg = s(
    "svg",
    { viewBox: `0 0 ${W} ${H}`, class: "kmap", role: "img", "aria-label": `Knowledge map: ${funded.map((f) => f.adds || f.label).join(", ")}` },
    nodes.map((n) => s("line", { x1: cx, y1: cy, x2: n.x, y2: n.y, stroke: "var(--accent)", "stroke-width": 1.5, class: "kmap__link" })),
    s("circle", { cx, cy, r: W < 400 ? 38 : 44, fill: "var(--accent)" }),
    s("text", { x: cx, y: cy - 3, "text-anchor": "middle", class: "kmap__center" }, "What we"),
    s("text", { x: cx, y: cy + 13, "text-anchor": "middle", class: "kmap__center" }, "know"),
    nodes.map((n) =>
      s("g", { class: "kmap__node" },
        s("circle", { cx: n.x, cy: n.y, r: 9, fill: "var(--paper-raised)", stroke: "var(--accent)", "stroke-width": 2 }),
        s("text", { x: n.x, y: n.y + (W < 400 ? 60 : 32), "text-anchor": "middle", class: "kmap__label" }, n.adds || n.label)
      )
    )
  );
  if (!reducedMotion() && window.gsap) {
    requestAnimationFrame(() => {
      window.gsap.from(svg.querySelectorAll(".kmap__link"), { attr: { x2: cx, y2: cy }, duration: 0.6, stagger: 0.15 });
      window.gsap.from(svg.querySelectorAll(".kmap__node"), { autoAlpha: 0, duration: 0.4, stagger: 0.15, delay: 0.3 });
    });
  }
  return h("figure", { class: "kmap-figure" }, svg, h("figcaption", {}, "Your knowledge map: what the projects you funded add."));
}

/** Optional case card shown with the outcome (game 3: the Montreal Protocol). */
function caseCard(g) {
  const c = g.caseCard;
  if (!c || isHiddenDraft(c)) return null;
  const body = isMissing(c.text) ? placeholder(c.owner || g.owner, `case card text: ${c.title || "case"}`) : [c.text].flat().map((p) => h("p", {}, rich(p)));
  if (!body || (Array.isArray(body) && !body.length)) return null;
  return h("aside", { class: "callout game__case" }, h("h4", {}, c.title || "Case"), body, !isMissing(c.source) ? h("p", { class: "small" }, cite(c.source, c.page, c.owner || g.owner)) : null);
}

/* ---------------- Feedback flourishes (skipped with reduced motion) ---------------- */

/** A small "+2 Academia" chip floats up from the chosen option, showing what the choice added. */
function popLean(btn, lean = {}, weight = 1) {
  if (reducedMotion() || !window.gsap) return;
  const top = CONFIG.SECTORS.filter((k) => (Number(lean[k]) || 0) > 0).sort((a, b) => lean[b] - lean[a])[0];
  if (!top) return;
  const amount = Math.round((Number(lean[top]) || 0) * weight * 10) / 10;
  const chip = h("span", { class: `lean-pop lean-pop--${top}`, "aria-hidden": "true" }, `+${amount} ${LABEL[top]}`);
  btn.append(chip);
  window.gsap.fromTo(chip, { y: 6, autoAlpha: 0 }, { y: -26, autoAlpha: 1, duration: 0.5, ease: "power2.out", onComplete: () => window.gsap.to(chip, { autoAlpha: 0, y: -40, delay: 0.7, duration: 0.4, onComplete: () => chip.remove() }) });
}

/** Outcome: a short burst of dots in the three sector colors. */
function burst(host) {
  if (!host || reducedMotion() || !window.gsap) return;
  const colors = ["var(--academia)", "var(--industry-strand)", "var(--government)"];
  const b = h("span", { class: "burst", "aria-hidden": "true" });
  for (let i = 0; i < 24; i++) b.append(h("i", { style: { background: colors[i % 3] } }));
  host.append(b);
  const dots = b.querySelectorAll("i");
  dots.forEach((d, i) => {
    const a = (i / dots.length) * Math.PI * 2 + Math.random() * 0.3;
    const r = 90 + Math.random() * 120;
    window.gsap.fromTo(d, { x: 0, y: 0, scale: 1, autoAlpha: 1 }, { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.6, scale: 0.2, autoAlpha: 0, duration: 1 + Math.random() * 0.4, ease: "power3.out" });
  });
  setTimeout(() => b.remove(), 1600);
}
