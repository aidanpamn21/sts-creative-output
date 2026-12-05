/**
 * progress.js: remembers which module rooms were visited.
 * Only non-personal data is stored. If the browser blocks storage, progress is kept
 * in memory for this page view and the site still works.
 *
 * Shape: { v: 1, visited: { m1: true }, games: {} } (games is unused and kept so saved data stays valid)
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
  clear() {
    write(empty());
  },
};

// Keep tabs in sync
window.addEventListener("storage", (e) => {
  if (e.key === CONFIG.STORAGE_KEY) window.dispatchEvent(new CustomEvent("progress:change", { detail: read() }));
});

