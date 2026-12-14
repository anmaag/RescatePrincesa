const STORAGE_KEY = 'rescate3d_muted';

class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem(STORAGE_KEY) === '1';
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0');
    if (!this.muted) this.unlock();
    return this.muted;
  }

  _tone(freqStart, freqEnd, duration, type = 'sine', volume = 0.14, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump() {
    this.unlock();
    this._tone(260, 520, 0.15, 'triangle', 0.14);
  }

  playDoubleJump() {
    this.unlock();
    this._tone(420, 820, 0.16, 'triangle', 0.14);
  }

  playDash() {
    this.unlock();
    this._tone(580, 220, 0.14, 'sawtooth', 0.09);
  }

  playCoin() {
    this.unlock();
    this._tone(880, 1174, 0.09, 'sine', 0.12, 0);
    this._tone(1174, 1568, 0.14, 'sine', 0.11, 0.07);
  }

  playStomp() {
    this.unlock();
    this._tone(180, 70, 0.16, 'square', 0.13);
    this._tone(340, 620, 0.12, 'triangle', 0.11, 0.05);
  }

  playBounce() {
    this.unlock();
    this._tone(220, 760, 0.24, 'sine', 0.16);
  }

  playCheckpoint() {
    this.unlock();
    this._tone(523, 659, 0.12, 'triangle', 0.13, 0);
    this._tone(659, 784, 0.12, 'triangle', 0.13, 0.1);
    this._tone(784, 1046, 0.22, 'triangle', 0.15, 0.2);
  }

  playHurt() {
    this.unlock();
    this._tone(240, 90, 0.28, 'sawtooth', 0.14);
  }

  playLevelClear() {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone(n, n * 1.02, 0.2, 'triangle', 0.14, idx * 0.11);
    });
  }

  playVictory() {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this._tone(n, n * 1.01, 0.24, 'triangle', 0.15, idx * 0.12);
    });
  }

  playKiss() {
    this.unlock();
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((n, idx) => {
      this._tone(n * 0.96, n * 1.03, 0.42, 'sine', 0.08, idx * 0.09);
    });
  }
}

export const sound = new SoundManager();
