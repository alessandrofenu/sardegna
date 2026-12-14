// localStorage persistence (wrapped: storage can be unavailable).
const KEY = 'sardigna.save.v1';

export function loadSave() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    return d && d.v === 1 ? d : null;
  } catch {
    return null;
  }
}

export function writeSave(data) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...data, v: 1, savedAt: Date.now() })); } catch { /* ignore */ }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
