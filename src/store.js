import defaultData from './siteData.js';
import { clone, deepMerge, bytesLabel } from './lib.js';

export const STORAGE_KEY = 'aurevo:site:v2';

const listeners = new Set();
let state = loadState();

function loadState() {
  let stored = null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      stored = parsed && typeof parsed === 'object' && parsed.data ? parsed.data : parsed;
    }
  } catch (error) {
    console.warn('[aurevo] stored data could not be read', error);
  }
  return deepMerge(defaultData, stored || {});
}

function persist() {
  try {
    const payload = {
      version: 1,
      savedAt: new Date().toISOString(),
      data: state,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (error) {
    console.error('[aurevo] could not save to localStorage', error);
    return false;
  }
}

function notify() {
  for (const listener of listeners) listener(state);
}

export const getState = () => state;

export function subscribe(listener) {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

/**
 * Clone, mutate and save. Listeners re-render by default; pass
 * `{ notify: false }` for inline edits that should not move focus or rebuild
 * the whole page mid-edit.
 */
export function update(mutator, { notify: shouldNotify = true } = {}) {
  const next = clone(state);
  mutator(next);
  state = next;
  const saved = persist();
  if (shouldNotify) notify();
  return saved;
}

export function resetToDefault() {
  state = clone(defaultData);
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('[aurevo] could not clear localStorage', error);
  }
  notify();
}

export function getMeta() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { hasStored: false, savedAt: null, bytesLabel: '0 B', bytes: 0 };
    const parsed = JSON.parse(raw);
    const bytes = new Blob([raw]).size;
    return {
      hasStored: true,
      savedAt: parsed.savedAt || null,
      bytes,
      bytesLabel: bytesLabel(bytes),
    };
  } catch {
    return { hasStored: false, savedAt: null, bytesLabel: '0 B', bytes: 0 };
  }
}

export function buildJsonExport() {
  return JSON.stringify(state, null, 2);
}

export function buildJsExport() {
  return `/**
 * AUREVO STORE — siteData.js
 * Exported from the admin drawer on ${new Date().toISOString()}.
 * Replace src/siteData.js with this file to publish the changes permanently.
 */

export const siteData = ${JSON.stringify(state, null, 2)};

export default siteData;
`;
}

/** Product list only, ready to paste over src/products.js. */
export function buildProductsJsonExport() {
  return JSON.stringify(state.catalog.products, null, 2);
}

export function buildProductsJsExport() {
  return `/**
 * AUREVO STORE — products.js
 * Exported on ${new Date().toISOString()}.
 * Replace src/products.js with this file to publish product changes.
 */

export const products = ${JSON.stringify(state.catalog.products, null, 2)};

export default products;
`;
}
