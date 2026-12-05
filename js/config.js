/**
 * config.js: site-wide switches.
 *
 * SHOW_PLACEHOLDERS
 *   true  (development): missing content shows a yellow "Content needed from [owner]" tag,
 *         and text drafted by the builder shows a blue "Draft" tag.
 *   false (launch): missing content and unreviewed builder drafts are hidden.
 *
 * DEBUG
 *   true: content problems are logged as console warnings. Keep false for launch
 *   so the published site has no console warnings.
 */
export const CONFIG = {
  SHOW_PLACEHOLDERS: false,
  DEBUG: false,
  STORAGE_KEY: "whodecides.progress.v1",
  MODULES: ["m1", "m2", "m3", "m4"],
  // Module pages show at most this many key concepts; the Sources page lists only sources of shown concepts
  MAX_CONCEPTS: 3,
  SECTORS: ["academia", "industry", "government"],
};
