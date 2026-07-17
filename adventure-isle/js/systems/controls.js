export class ControlsSystem {
  constructor() {
    this.moveX = 0;
    this.moveY = 0;
    this.running = false;
    this.jumpPressed = false;
    this.actionPressed = false;
    this.huntPressed = false;
    this.cameraDX = 0;
    this.cameraDY = 0;
    this.joystickActive = false;
    this.joystickId = null;
    this.joystickOrigin = { x: 0, y: 0 };
    this.cameraIds = new Set();
    this.initJoystick();
    this.initCameraZone();
    this.initButtons();
  }

  initJoystick() {
    const zone = document.getElementById('joystick-zone');
    const base = document.getElementById('joystick-base');
    const thumb = document.getElementById('joystick-thumb');
    if(!zone || !base || !thumb) return;
    const maxR = 50;
    const onStart = (e) => {
      e.preventDefault();
      if (this.joystickId !== null) return;
      const t = e.changedTouches ? e.changedTouches[0] : e;
      this.joystickId = t.identifier ?? 'mouse';
      const rect = zone.getBoundingClientRect();
      const cx = Math.max(80, Math.min(rect.width - 80, t.clientX - rect.left));
      const cy = Math.max(80, Math.min(rect.height - 80, t.clientY - rect.top));
      base.style.left = (cx - 65) + 'px';
      base.style.bottom = 'auto';
      base.style.top = (cy - 65) + 'px';
      base.classList.add('active');
      this.joystickOrigin = { x: cx, y: cy };
      this.updateThumb(thumb, 0, 0);
    };
    const onMove = (e) => {
      if (this.joystickId === null) return;
      let t = null;
      if (e.changedTouches) {
        for (const touch of e.changedTouches) { if (touch.identifier === this.joystickId) { t = touch; break; } }
      } else { t = e; }
      if (!t) return;
      e.preventDefault();
      const rect = zone.getBoundingClientRect();
      let dx = t.clientX - rect.left - this.joystickOrigin.x;
      let dy = t.clientY - rect.top - this.joystickOrigin.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      this.updateThumb(thumb, dx, dy);
      this.moveX = dx / maxR;
      this.moveY = -dy / maxR;
      this.running = Math.abs(this.moveY) > 0.7 || Math.abs(this.moveX) > 0.7;
    };
    const onEnd = (e) => {
      if (e.changedTouches) {
        let found = false;
        for (const touch of e.changedTouches) { if (touch.identifier === this.joystickId) { found = true; break; } }
        if (!found) return;
      }
      this.joystickId = null;
      this.joystickActive = false;
      this.moveX = 0;
      this.moveY = 0;
      this.running = false;
      base.classList.remove('active');
      this.updateThumb(thumb, 0, 0);
    };
    zone.addEventListener('touchstart', onStart, { passive: false });
    zone.addEventListener('touchmove', onMove, { passive: false });
    zone.addEventListener('touchend', onEnd);
    zone.addEventListener('touchcancel', onEnd);
    zone.addEventListener('mousedown', (e) => { this.joystickActive = true; onStart(e); });
    window.addEventListener('mousemove', (e) => { if (this.joystickActive) onMove(e); });
    window.addEventListener('mouseup', (e) => { if (this.joystickActive) { this.joystickActive = false; onEnd(e); } });
  }

  updateThumb(thumb, dx, dy) {
    thumb.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  initCameraZone() {
    const zone = document.getElementById('camera-zone');
    if(!zone) return;
    const cam = this;
    let lastPos = {};
    const onStart = (e) => {
      e.preventDefault();
      for (const t of e.changedTouches || [e]) {
        const id = t.identifier ?? 'mouse';
        cam.cameraIds.add(id);
        lastPos[id] = { x: t.clientX, y: t.clientY };
      }
    };
    const onMove = (e) => {
      e.preventDefault();
      for (const t of e.changedTouches || [e]) {
        const id = t.identifier ?? 'mouse';
        if (!cam.cameraIds.has(id)) continue;
        const last = lastPos[id];
        if (!last) continue;
        cam.cameraDX += t.clientX - last.x;
        cam.cameraDY += t.clientY - last.y;
        lastPos[id] = { x: t.clientX, y: t.clientY };
      }
    };
    const onEnd = (e) => {
      for (const t of e.changedTouches || [e]) {
        const id = t.identifier ?? 'mouse';
        cam.cameraIds.delete(id);
        delete lastPos[id];
      }
    };
    zone.addEventListener('touchstart', onStart, { passive: false });
    zone.addEventListener('touchmove', onMove, { passive: false });
    zone.addEventListener('touchend', onEnd);
    zone.addEventListener('touchcancel', onEnd);
    zone.addEventListener('mousedown', (e) => { onStart(e); const move = (ev) => onMove(ev); const up = (ev) => { onEnd(ev); window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); }; window.addEventListener('mousemove', move); window.addEventListener('mouseup', up); });
  }

  consumeCameraDelta() {
    const d = { dx: this.cameraDX, dy: this.cameraDY };
    this.cameraDX = 0;
    this.cameraDY = 0;
    return d;
  }

  initButtons() {
    const setup = (id, onDown, onUp) => {
      const btn = document.getElementById(id);
      if(!btn) return;
      const down = (e) => { e.preventDefault(); btn.classList.add('pressed'); onDown(); };
      const up = (e) => { e.preventDefault(); btn.classList.remove('pressed'); if (onUp) onUp(); };
      btn.addEventListener('touchstart', down, { passive: false });
      btn.addEventListener('touchend', up, { passive: false });
      btn.addEventListener('touchcancel', up);
      btn.addEventListener('mousedown', down);
      btn.addEventListener('mouseup', up);
      btn.addEventListener('mouseleave', up);
    };
    setup('btn-jump', () => { this.jumpPressed = true; });
    setup('btn-action', () => { this.actionPressed = true; });
    setup('btn-hunt', () => { this.huntPressed = true; });
  }

  consumeJump() { const v = this.jumpPressed; this.jumpPressed = false; return v; }
  consumeAction() { const v = this.actionPressed; this.actionPressed = false; return v; }
  consumeHunt() { const v = this.huntPressed; this.huntPressed = false; return v; }
}
