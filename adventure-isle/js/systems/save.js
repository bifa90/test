const SAVE_KEY = 'adventure-isle-save-v1';
export class SaveSystem {
  constructor() {
    this._pendingSave = null;
    setInterval(() => { if (this._pendingSave) this.save(this._pendingSave); }, 60000);
  }
  save(data) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); return true; }
    catch (e) { return false; }
  }
  load() {
    try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) : null; }
    catch (e) { return null; }
  }
  reset() { localStorage.removeItem(SAVE_KEY); }
  setPendingSave(data) { this._pendingSave = data; }
}
