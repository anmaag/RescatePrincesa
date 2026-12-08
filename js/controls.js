export class Controls {
  constructor({ canvas, joystickZone, joystickKnob, btnJump, btnDash, onPause }) {
    this.keys = new Set();
    this.joyVec = { x: 0, y: 0 };
    this.joyPointerId = null;
    this.joyCenter = { x: 0, y: 0 };
    this.joyRadius = 46;

    this.camPointerId = null;
    this.camLastX = 0;
    this.cameraDeltaX = 0;

    this.jumpQueued = false;
    this.dashQueued = false;
    this.onPause = onPause;

    this._bindKeyboard();
    this._bindJoystick(joystickZone, joystickKnob);
    this._bindButton(btnJump, () => {
      this.jumpQueued = true;
    });
    this._bindButton(btnDash, () => {
      this.dashQueued = true;
    });
    this._bindCameraDrag(canvas);
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        if (code === 'Space' || code === 'KeyZ') this.jumpQueued = true;
        if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX') this.dashQueued = true;
        if (code === 'KeyP' || code === 'Escape') this.onPause?.();
      }
      this.keys.add(code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.joyVec.x = 0;
      this.joyVec.y = 0;
    });
  }

  _bindJoystick(zone, knob) {
    if (!zone || !knob) return;

    const updateStick = (clientX, clientY) => {
      const dx = clientX - this.joyCenter.x;
      const dy = clientY - this.joyCenter.y;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, this.joyRadius);
      const angle = Math.atan2(dy, dx);
      const kx = Math.cos(angle) * clamped;
      const ky = Math.sin(angle) * clamped;

      knob.style.transform = `translate(${kx}px, ${ky}px)`;
      const norm = clamped / this.joyRadius;
      if (norm < 0.12) {
        this.joyVec.x = 0;
        this.joyVec.y = 0;
      } else {
        this.joyVec.x = (kx / this.joyRadius);
        this.joyVec.y = (ky / this.joyRadius);
      }
    };

    const resetStick = () => {
      this.joyPointerId = null;
      this.joyVec.x = 0;
      this.joyVec.y = 0;
      knob.style.transform = 'translate(0px, 0px)';
    };

    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.joyPointerId !== null) return;
      this.joyPointerId = e.pointerId;
      try {
        zone.setPointerCapture(e.pointerId);
      } catch {
        // Ignorar si el navegador no soporta captura en este elemento
      }
      const rect = zone.getBoundingClientRect();
      this.joyCenter.x = rect.left + rect.width / 2;
      this.joyCenter.y = rect.top + rect.height / 2;
      updateStick(e.clientX, e.clientY);
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.joyPointerId) return;
      updateStick(e.clientX, e.clientY);
    });

    window.addEventListener('pointerup', (e) => {
      if (e.pointerId === this.joyPointerId) resetStick();
    });
    window.addEventListener('pointercancel', (e) => {
      if (e.pointerId === this.joyPointerId) resetStick();
    });
  }

  _bindButton(btn, onPress) {
    if (!btn) return;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.classList.add('is-pressed');
      onPress();
    });
    const release = () => btn.classList.remove('is-pressed');
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  }

  _bindCameraDrag(canvas) {
    if (!canvas) return;
    canvas.addEventListener('pointerdown', (e) => {
      if (this.camPointerId !== null) return;
      this.camPointerId = e.pointerId;
      this.camLastX = e.clientX;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.camPointerId) return;
      const dx = e.clientX - this.camLastX;
      this.camLastX = e.clientX;
      this.cameraDeltaX += dx * 0.006;
    });
    const release = (e) => {
      if (e.pointerId === this.camPointerId) this.camPointerId = null;
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
  }

  getMoveVector() {
    let x = this.joyVec.x;
    let y = this.joyVec.y;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;

    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  consumeJump() {
    const q = this.jumpQueued;
    this.jumpQueued = false;
    return q;
  }

  consumeDash() {
    const q = this.dashQueued;
    this.dashQueued = false;
    return q;
  }

  consumeCameraDelta(dt) {
    let delta = this.cameraDeltaX;
    this.cameraDeltaX = 0;
    if (this.keys.has('KeyQ')) delta += 1.8 * dt;
    if (this.keys.has('KeyE')) delta -= 1.8 * dt;
    return delta;
  }
}
