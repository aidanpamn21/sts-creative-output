/**
 * pages/game.js: the site's one game (content/games/game1.json, the Triple Helix Budget).
 * It sits after the journey, before the Summary. The game section uses the same look as it
 * had inside the module rooms.
 */
import { h, $ } from "../dom.js";
import { placeholder } from "../content-loader.js";
import { revealHeadline, reveal } from "../motion.js";

export const GAME_ID = "game1";

export default async function gamePage() {
  const root = $("#page-root");
  const mount = h("div", { class: "game-mount", "data-game": GAME_ID, "data-module": "m1" });
  const article = h(
    "article",
    { class: "room room--game", "aria-labelledby": "room-title" },
    h(
      "header",
      { class: "room-head" },
      h("p", { class: "room-head__num" }, "After the journey"),
      h("h1", { class: "room-head__title", id: "room-title" }, "The game"),
      h("p", { class: "lead room-head__theme" }, "One short game, about 4 minutes. Your choices build your helix profile on the Summary page.")
    ),
    h("div", { class: "room-body" },
      h("div", { class: "room-main" },
        h("section", { class: "room-section room-game band band--tint", id: "game", "aria-labelledby": "game-h" },
          h("h2", { id: "game-h" }, "Play"),
          mount)))
  );
  root.replaceChildren(article);

  try {
    const { mountGame } = await import("../game-engine.js");
    await mountGame(mount, GAME_ID, "m1");
  } catch {
    const tag = placeholder("the builder", "the game could not load", { block: true });
    if (tag) mount.replaceChildren(tag);
  }
  if (!document.querySelector("#game")) {
    // The game file is missing or still a hidden draft: say so plainly instead of showing an empty page.
    article.querySelector(".room-main").append(h("p", { class: "lead" }, "The game is not available right now."));
  }
  revealHeadline($("#room-title"));
  reveal(".room-section");
}
