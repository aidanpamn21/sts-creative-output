/**
 * pages/game.js: the site's one game, "Fact or Myth" (content/games/game1.json).
 * It sits after the journey, before the Summary. Title and intro line come from the JSON.
 */
import { h, rich, $ } from "../dom.js";
import { tryJSON, isMissing, placeholder } from "../content-loader.js";
import { revealHeadline, reveal } from "../motion.js";

export const GAME_ID = "game1";

export default async function gamePage() {
  const root = $("#page-root");
  const game = await tryJSON(`content/games/${GAME_ID}.json`, null);
  const mount = h("div", { class: "game-mount", "data-game": GAME_ID });
  const article = h(
    "article",
    { class: "room room--game", "aria-labelledby": "room-title" },
    h(
      "header",
      { class: "room-head" },
      h("p", { class: "room-head__num" }, "After the journey"),
      h("h1", { class: "room-head__title", id: "room-title" }, game?.title || "Fact or Myth"),
      !isMissing(game?.intro) ? h("p", { class: "lead room-head__theme" }, rich(game.intro)) : null
    ),
    h("div", { class: "room-body" },
      h("div", { class: "room-main" },
        h("div", { class: "room-section room-game band band--tint" }, mount)))
  );
  root.replaceChildren(article);

  try {
    const { mountGame } = await import("../game-engine.js");
    await mountGame(mount, GAME_ID);
  } catch {
    const tag = placeholder("the team", "the game could not load", { block: true });
    mount.replaceChildren(tag || h("p", { class: "lead" }, "The game is not available right now."));
  }
  revealHeadline($("#room-title"));
  reveal(".room-section");
}
