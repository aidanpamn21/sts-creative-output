/** game-engine.js: temporary stand-in. The real engine arrives in phase 5. */
import { placeholder } from "./content-loader.js";

export async function mountGame(mount) {
  const tag = placeholder("the builder", "mini-game (built in phase 5)", { block: true });
  tag ? mount.replaceChildren(tag) : mount.closest(".room-game")?.remove();
}
