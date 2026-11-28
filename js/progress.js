/**
 * progress.js: remembers which rooms were visited and which games were finished.
 * Only non-personal data is stored. If the browser blocks storage, progress is kept
 * in memory for this page view and the site still works.
 *
 * Shape: { v: 1, visited: { m1: true }, games: { game1: { module, lean, dominant, at } } }
 */
import { CONFIG } from "./config.js";

const empty = () => ({ v: 1, visited: {}, games: {} });
let memory = null;

function storage() {
  try {
    const k = "__probe__";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return window.localStorage;
  } catch {
    return null;
  }
}
const store = storage();
export const storageAvailable = !!store;

function read() {
  if (!store) return memory || (memory = empty());
  try {
    const raw = store.getItem(CONFIG.STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : empty();
    return data && data.v === 1 ? data : empty();
  } catch {
    return memory || empty();
  }
}

function write(state) {
  memory = state;
  if (store) {
    try {
      store.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: memory copy still works */
    }
  }
  window.dispatchEvent(new CustomEvent("progress:change", { detail: state }));
}

export const progress = {
  get: read,
  markVisited(moduleId) {
    const s = read();
    if (s.visited[moduleId]) return;
    s.visited[moduleId] = true;
    write(s);
  },
  /** result: { lean: {academia, industry, government}, dominant } */
  saveGame(gameId, moduleId, result) {
    const s = read();
    s.games[gameId] = { module: moduleId, ...result, at: Date.now() };
    s.visited[moduleId] = true;
    write(s);
  },
  gameFor(moduleId) {
    return Object.values(read().games).find((g) => g.module === moduleId) || null;
  },
  gamesDone() {
    return Object.keys(read().games).length;
  },
  clear() {
    write(empty());
  },
};

// Keep tabs in sync
window.addEventListener("storage", (e) => {
  if (e.key === CONFIG.STORAGE_KEY) window.dispatchEvent(new CustomEvent("progress:change", { detail: read() }));
});

/* ---------------- Sector lean helpers ---------------- */

/** Normalize a lean object so the three values add up to 1. */
export function normalize(lean = {}) {
  const v = CONFIG.SECTORS.map((k) => Math.max(0, Number(lean[k]) || 0));
  const sum = v.reduce((a, b) => a + b, 0);
  return Object.fromEntries(CONFIG.SECTORS.map((k, i) => [k, sum ? v[i] / sum : 1 / 3]));
}

/**
 * dominant(lean): the sector with the biggest share, or "balanced" when no sector
 * clearly leads (top share under 40%, or less than 8 points ahead of second).
 */
export function dominant(lean) {
  const n = normalize(lean);
  const sorted = Object.entries(n).sort((a, b) => b[1] - a[1]);
  if (sorted[0][1] < 0.4 || sorted[0][1] - sorted[1][1] < 0.08) return "balanced";
  return sorted[0][0];
}
