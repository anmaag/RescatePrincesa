export class Controls {
  constructor({ canvas, joystickZone, joystickKnob, btnJump, btnDash, onPause }) {
    this.keys = new Set();
    this.joyVec = { x: 0, y: 0 };
    this.joyTouchId = null;
    this.joyPointerId = null;
    this.joyCenter = { x: 0, y: 0 };
    this.joyRadius = 46;

    this.camTouchId = null;
    this.camPointerId = null;
    this.camLastX = 0;
    this.cameraDeltaX = 0;

    this.jumpQueued = false;
    this.dashQueued = false;
    this.dashHeld = false;
    this.onPause = onPause;

    this._bindKeyboard();
    this._bindJoystick(joystickZone, joystickKnob);
    this._bindButton(btnJump, () => {
      this.jumpQueued = true;
    });
    this._bindButton(
      btnDash,
      () => {
        this.dashQueued = true;
        this.dashHeld = true;
      },
      () => {
        this.dashHeld = false;
      }
    );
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
        if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX' || code === 'KeyF' || code === 'KeyJ') {
          this.dashQueued = true;
        }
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
      this.dashHeld = false;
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
      if (norm < 0.1) {
        this.joyVec.x = 0;
        this.joyVec.y = 0;
      } else {
        this.joyVec.x = kx / this.joyRadius;
        this.joyVec.y = ky / this.joyRadius;
      }
    };

    const resetStick = () => {
      this.joyTouchId = null;
      this.joyPointerId = null;
      this.joyVec.x = 0;
      this.joyVec.y = 0;
      knob.style.transform = 'translate(0px, 0px)';
    };

    // Eventos táctiles nativos (Android/Pixel e iOS)
    zone.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        if (this.joyTouchId !== null) return;
        const touch = e.changedTouches[0];
        if (!touch) return;
        this.joyTouchId = touch.identifier;
        const rect = zone.getBoundingClientRect();
        this.joyCenter.x = rect.left + rect.width / 2;
        this.joyCenter.y = rect.top + rect.height / 2;
        updateStick(touch.clientX, touch.clientY);
      },
      { passive: false }
    );

    window.addEventListener(
      'touchmove',
      (e) => {
        if (this.joyTouchId === null) return;
        for (const touch of e.changedTouches) {
          if (touch.identifier === this.joyTouchId) {
            e.preventDefault();
            updateStick(touch.clientX, touch.clientY);
            break;
          }
        }
      },
      { passive: false }
    );

    const endTouch = (e) => {
      if (this.joyTouchId === null) return;
      for (const touch of e.changedTouches) {
        if (touch.identifier === this.joyTouchId) {
          resetStick();
          break;
        }
      }
    };
    window.addEventListener('touchend', endTouch, { passive: true });
    window.addEventListener('touchcancel', endTouch, { passive: true });

    // Eventos de ratón / puntero no táctil
    zone.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      e.preventDefault();
      if (this.joyPointerId !== null) return;
      this.joyPointerId = e.pointerId;
      try {
        zone.setPointerCapture(e.pointerId);
      } catch {
        // Ignorar
      }
      const rect = zone.getBoundingClientRect();
      this.joyCenter.x = rect.left + rect.width / 2;
      this.joyCenter.y = rect.top + rect.height / 2;
      updateStick(e.clientX, e.clientY);
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || e.pointerId !== this.joyPointerId) return;
      updateStick(e.clientX, e.clientY);
    });

    const endPointer = (e) => {
      if (e.pointerId === this.joyPointerId) resetStick();
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
  }

  _bindButton(btn, onPress, onRelease = null) {
    if (!btn) return;
    btn.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        btn.classList.add('is-pressed');
        onPress();
      },
      { passive: false }
    );
    const releaseTouch = () => {
      btn.classList.remove('is-pressed');
      onRelease?.();
    };
    btn.addEventListener('touchend', releaseTouch, { passive: true });
    btn.addEventListener('touchcancel', releaseTouch, { passive: true });

    btn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      e.preventDefault();
      btn.classList.add('is-pressed');
      onPress();
    });
    const release = () => {
      btn.classList.remove('is-pressed');
      onRelease?.();
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  }

  _bindCameraDrag(canvas) {
    if (!canvas) return;
    canvas.addEventListener(
      'touchstart',
      (e) => {
        if (this.camTouchId !== null) return;
        const touch = e.changedTouches[0];
        if (!touch) return;
        this.camTouchId = touch.identifier;
        this.camLastX = touch.clientX;
      },
      { passive: true }
    );
    canvas.addEventListener(
      'touchmove',
      (e) => {
        if (this.camTouchId === null) return;
        for (const touch of e.changedTouches) {
          if (touch.identifier === this.camTouchId) {
            const dx = touch.clientX - this.camLastX;
            this.camLastX = touch.clientX;
            this.cameraDeltaX += dx * 0.006;
            break;
          }
        }
      },
      { passive: true }
    );
    const endCamTouch = (e) => {
      if (this.camTouchId === null) return;
      for (const touch of e.changedTouches) {
        if (touch.identifier === this.camTouchId) {
          this.camTouchId = null;
          break;
        }
      }
    };
    canvas.addEventListener('touchend', endCamTouch, { passive: true });
    canvas.addEventListener('touchcancel', endCamTouch, { passive: true });

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || this.camPointerId !== null) return;
      this.camPointerId = e.pointerId;
      this.camLastX = e.clientX;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || e.pointerId !== this.camPointerId) return;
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

  isFireHeld() {
    return (
      this.dashHeld ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.keys.has('KeyX') ||
      this.keys.has('KeyF') ||
      this.keys.has('KeyJ')
    );
  }

  consumeCameraDelta(dt) {
    let delta = this.cameraDeltaX;
    this.cameraDeltaX = 0;
    if (this.keys.has('KeyQ')) delta += 1.8 * dt;
    if (this.keys.has('KeyE')) delta -= 1.8 * dt;
    return delta;
  }
}
