### 1) Touch-Safe Start Menu Toggle

```javascript
function bindStartMenu(button, menu, { open, close, isOpen }) {
  let startX = 0, startY = 0, isDragging = false;

  const setExpanded = (expanded) => {
    button.setAttribute('aria-expanded', expanded);
    menu.style.zIndex = '100000';
  };

  const handleToggle = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (isOpen()) {
      close();
      setExpanded(false);
      button.focus();
    } else {
      open();
      setExpanded(true);
    }
  };

  const onPointerDown = (e) => {
    startX = e.clientX;
    startY = e.clientY;
    isDragging = false;
  };

  const onPointerMove = (e) => {
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) isDragging = true;
  };

  const onPointerUp = (e) => {
    if (isDragging) return;
    handleToggle(e);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleToggle(e);
    } else if (e.key === 'Escape' && isOpen()) {
      close();
      setExpanded(false);
      button.focus();
    }
  };

  const onWindowClick = (e) => {
    if (isOpen() && !menu.contains(e.target) && !button.contains(e.target)) {
      close();
      setExpanded(false);
    }
  };

  const onWindowKey = (e) => {
    if (e.key === 'Escape' && isOpen()) {
      close();
      setExpanded(false);
      button.focus();
    }
  };

  button.addEventListener('pointerdown', onPointerDown);
  button.addEventListener('pointermove', onPointerMove);
  button.addEventListener('pointerup', onPointerUp);
  button.addEventListener('keydown', onKeyDown);
  window.addEventListener('click', onWindowClick, true);
  window.addEventListener('keydown', onWindowKey);

  setExpanded(isOpen());

  return () => {
    button.removeEventListener('pointerdown', onPointerDown);
    button.removeEventListener('pointermove', onPointerMove);
    button.removeEventListener('pointerup', onPointerUp);
    button.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('click', onWindowClick, true);
    window.removeEventListener('keydown', onWindowKey);
  };
}
```

* **Pointer Events Unified:** Uses `pointerdown`/`pointerup` to handle mouse, touch, and stylus natively without doubling up with legacy `click` or `touchend` events (prevents ghost clicks).
* **Movement Threshold (>10px):** Tracks distance between pointer-down and pointer-up; ignores taps that turned into scrolls or window drags.
* **Capture-Phase & Propagation:** `e.stopPropagation()` stops the toggle click from triggering global outside-close listeners prematurely; the explicit window `click` listener uses capture phase (`true`) to reliably catch outside clicks.
* **A11y & Focus Management:** Automatically manages `aria-expanded` and returns keyboard focus to the activator button when closed via Escape.

---

### 2) Gentle Web Audio UI & Speech Coach

```javascript
class RetroAudioSystem {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('retro_muted') === 'true';
    this.speechOn = localStorage.getItem('retro_speech') === 'false' ? false : false; // Default OFF
    this.lastSoundTime = 0;
  }

  _initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playSoftClick() {
    if (this.muted) return;
    const now = performance.now();
    if (now - this.lastSoundTime < 50) return; // Throttle 50ms
    this.lastSoundTime = now;
    this._initContext();

    const t = this.ctx.currentTime;
    // Parameters: Sine wave, Freq 400Hz -> 200Hz, Gain 0.05
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.03);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, t);

    // ADSR: A:0.002, D:0.02, S:0, R:0.01, Peak Gain: 0.05
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.05, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.03);
  }

  playChime() {
    if (this.muted) return;
    const now = performance.now();
    if (now - this.lastSoundTime < 100) return;
    this.lastSoundTime = now;
    this._initContext();

    const t = this.ctx.currentTime;
    // Parameters: Triangle wave, Freq 523.25 (C5), Gain 0.08
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, t);

    // ADSR: A:0.01, D:0.1, S:0.02, R:0.15, Peak Gain: 0.08
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.08, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.11);
    gain.gain.linearRampToValueAtTime(0.0001, t + 0.26);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.26);
  }

  speak(text) {
    if (!this.speechOn || this.muted || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel(); // Clear queue
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = document.documentElement.lang || 'en-US';
    
    // Pick local voice if available
    const voices = window.speechSynthesis.getVoices();
    const localVoice = voices.find(v => v.lang.startsWith(utter.lang) && v.localService) || voices[0];
    if (localVoice) utter.voice = localVoice;

    window.speechSynthesis.speak(utter);
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('retro_muted', this.muted);
    if (this.muted && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return this.muted;
  }

  toggleSpeech() {
    this.speechOn = !this.speechOn;
    localStorage.setItem('retro_speech', this.speechOn);
    if (!this.speechOn && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return this.speechOn;
  }
}
```

* **Zero Load-Time Audio:** `AudioContext` is instantiated and resumed strictly inside user interaction handlers (`playSoftClick`/`playChime`), avoiding browser autoplay blocks and console warnings.
* **Gentle Envelope Specs:** Uses low-pass filters (800Hz–1200Hz), low peak gains (`0.05` to `0.08`), and smooth exponential/linear ramps (Clicks: A:2ms, D:20ms, R:10ms; Chimes: A:10ms, D:100ms, R:150ms) to replace harsh square waves.
* **Throttle & Mute State:** Enforces a 50–100ms rate limit on rapid calls to prevent audio buffer stacking/clipping. Master mute state persists in `localStorage` and immediately cancels active `speechSynthesis` queues.
* **Opt-in Speech & Local Voice:** Speech defaults strictly to `false`, requires manual activation, uses native device voices (`localService`), and honors `document.documentElement.lang`. *(Note: `prefers-reduced-motion` strictly governs layout animations; audio/speech operates under user preference settings).*
