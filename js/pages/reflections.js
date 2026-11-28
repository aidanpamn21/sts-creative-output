/** pages/reflections.js: temporary stub. Replaced in phase 6. */
import { $ } from "../dom.js";
import { placeholder } from "../content-loader.js";

export default async function page() {
  const root = $("#page-root");
  const tag = placeholder("the builder", "this page is built in phase 6", { block: true });
  if (root && tag) root.append(tag);
}
