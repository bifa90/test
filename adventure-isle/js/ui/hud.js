export class HUDSystem {
  constructor() {
    this.meatEl = document.getElementById('meat-count');
    this.fishEl = document.getElementById('fish-count');
    this.coinEl = document.getElementById('coin-count');
    this.timeEl = document.getElementById('time-display');
    this.toastEl = document.getElementById('toast');
    this.dialogueEl = document.getElementById('dialogue-bubble');
    this.dialogueTextEl = document.getElementById('dialogue-text');
    this.dialogueNameEl = document.getElementById('dialogue-name');
    this.interactEl = document.getElementById('interact-hint');
    this.interactTextEl = document.getElementById('interact-text');
    this.actionLabelEl = document.getElementById('btn-action-label');
    this.huntLabelEl = document.getElementById('btn-hunt-label');
    this.toastTimer = null;
    this.dialogueTimer = null;
  }

  setResources(meat, fish, coin) {
    if (this.meatEl) this.meatEl.textContent = meat;
    if (this.fishEl) this.fishEl.textContent = fish;
    if (this.coinEl) this.coinEl.textContent = coin;
  }

  setTime(timeStr, isNight) {
    if (this.timeEl) this.timeEl.textContent = (isNight ? '🌙 ' : '☀️ ') + timeStr;
  }

  toast(msg, duration = 2000) {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.add('hidden'), duration);
  }

  showDialogue(text, name, duration = 3500) {
    if (!this.dialogueEl) return;
    this.dialogueTextEl.textContent = text;
    this.dialogueNameEl.textContent = name || '';
    this.dialogueEl.classList.remove('hidden');
    if (this.dialogueTimer) clearTimeout(this.dialogueTimer);
    if (duration > 0) this.dialogueTimer = setTimeout(() => this.hideDialogue(), duration);
  }

  hideDialogue() { if (this.dialogueEl) this.dialogueEl.classList.add('hidden'); }
  showInteract(text) { if (this.interactEl) { this.interactTextEl.textContent = text; this.interactEl.classList.remove('hidden'); } }
  hideInteract() { if (this.interactEl) this.interactEl.classList.add('hidden'); }
  setActionLabel(text) { if (this.actionLabelEl) this.actionLabelEl.textContent = text; }
  setHuntLabel(text) { if (this.huntLabelEl) this.huntLabelEl.textContent = text; }

  updateMenuStats(meat, fish, coin) {
    const m = document.getElementById('menu-meat'), f = document.getElementById('menu-fish'), c = document.getElementById('menu-coin');
    if (m) m.textContent = meat; if (f) f.textContent = fish; if (c) c.textContent = coin;
  }

  showLoading(percent, text) {
    const bar = document.getElementById('loading-bar'), txt = document.getElementById('loading-text');
    if (bar) bar.style.width = percent + '%';
    if (txt) txt.textContent = text;
  }

  hideLoading() {
    const ls = document.getElementById('loading-screen');
    if (ls) { ls.style.opacity = '0'; setTimeout(() => ls.classList.add('hidden'), 600); }
  }

  showHUD() { document.getElementById('hud')?.classList.remove('hidden'); }
}
