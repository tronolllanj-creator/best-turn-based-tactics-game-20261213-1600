import { PALETTE } from './config.js';

let AC = null;
let master = null;
let muted = false;

class Tone {
  constructor(freq) { this.freq = freq; }
}

export function createAudio(seed = 1) {
  function ensure() {
    if (AC) return AC;
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      return null;
    }
    master = AC.createGain();
    master.gain.value = muted ? 0 : 0.25;
    master.connect(AC.destination);
    return AC;
  }
  function now() {
    const s = ensure();
    return s ? s.currentTime : 0;
  }

  // tone(freqStart, freqEnd, dur, type, gain, delay=0, slide exponential)
  function tone(f0, f1, dur, type, gain, delay, slideType) {
    const s = ensure();
    if (!s) return;
    const t = now() + (delay || 0);
    const o = s.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(1, f0), t);
    if (f1 && f1 !== f0) {
      if (slideType === 'linear') o.frequency.linearRampToValueAtTime(Math.max(1, f1), t + dur);
      else o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    }
    const g = s.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain || 0.2, t + Math.min(0.01, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  // simple bandpass noise burst
  function noise(dur, freq, gain, delay, q, type) {
    const s = ensure();
    if (!s) return;
    const t = now() + (delay || 0);
    const len = Math.max(1, Math.floor(s.sampleRate * dur));
    const buf = s.createBuffer(1, len, s.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = s.createBufferSource();
    src.buffer = buf;
    const f = s.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q || 1;
    const g = s.createGain();
    g.gain.setValueAtTime(gain || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function thud(base, dur) {
    const s = ensure();
    if (!s) return;
    const t = now();
    const o = s.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(base * 0.4, t + dur);
    const g = s.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function unlock() { ensure(); if (AC && AC.state === 'suspended') AC.resume(); }
  function setMuted(m) { muted = !!m; if (master) master.gain.value = muted ? 0 : 0.25; }
  function isMuted() { return muted; }

  // individual sounds
  function sSelect() { tone(680, 780, 0.06, 'square', 0.14, 0); tone(1200, 1200, 0.03, 'square', 0.06, 0.015); }
  function sMove() { tone(240, 210, 0.09, 'sine', 0.12, 0); noise(0.08, 900, 0.05, 0, 1, 'lowpass'); }
  function sHit() {
    // sword: noise snash + metal thunk
    noise(0.18, 2600, 0.18, 0, 2, 'highpass');
    noise(0.1, 700, 0.12, 0, 1, 'bandpass');
    thud(160, 0.18);
    tone(180, 80, 0.18, 'square', 0.12, 0);
  }
  function sMiss() {
    // whoosh
    const s = ensure();
    if (s) {
      const t = now();
      tone(300, 900, 0.22, 'sawtooth', 0.06, 0, 'linear');
      noise(0.24, 400, 0.1, 0, 0.8, 'bandpass');
      tone(300, 900, 0.22, 'sine', 0.04, 0, 'linear');
    }
  }
  function sHeal() {
    // chime arpeggio
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.12, i * 0.07));
    tone(1568, 1568, 0.4, 'sine', 0.05, 0.28);
  }
  function sNova() {
    // low boom
    const s = ensure();
    if (s) {
      const t = now();
      const o = s.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.7);
      const g = s.createGain();
      g.gain.setValueAtTime(0.42, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.95);
      noise(0.5, 300, 0.25, 0, 0.7, 'lowpass');
      for (let i = 0; i < 3; i++) tone(1200, 600, 0.14, 'sawtooth', 0.05, 0.05 * i, 'linear');
    }
  }
  function sVolley() {
    // whistle ticks
    for (let i = 0; i < 5; i++) tone(1400 - i * 60, 1400 - i * 60, 0.05, 'square', 0.09, i * 0.08);
    noise(0.2, 600, 0.1, 0.1, 1, 'bandpass');
    tone(400, 200, 0.3, 'sawtooth', 0.06, 0.2, 'linear');
  }
  function sCharge() {
    // rising tone
    tone(300, 1200, 0.5, 'sawtooth', 0.16, 0, 'linear');
    thud(150, 0.2);
    noise(0.2, 1200, 0.1, 0.35, 1, 'bandpass');
  }
  function sVictory() {
    // fanfare notes
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    notes.forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.18, i * 0.14));
    [392, 523.25, 659.25].forEach((f) => tone(f, f, 0.6, 'square', 0.05, 0.42));
  }
  function sDefeat() {
    // descending tones
    [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, f, 0.5, 'sine', 0.2, i * 0.5));
    tone(98, 60, 0.9, 'triangle', 0.12, 1.4);
  }
  function sEndTurn() {
    tone(440, 320, 0.12, 'triangle', 0.14, 0);
    tone(220, 220, 0.1, 'square', 0.06, 0.06);
  }
  function sInvalid() { tone(160, 120, 0.12, 'sawtooth', 0.08, 0); }
  function sVent() { noise(0.3, 500, 0.12, 0, 0.8, 'lowpass'); thud(90, 0.25); }

  return {
    unlock,
    setMuted,
    get muted() { return muted; },
    select: sSelect,
    move: sMove,
    hit: sHit,
    miss: sMiss,
    heal: sHeal,
    nova: sNova,
    volley: sVolley,
    charge: sCharge,
    victory: sVictory,
    defeat: sDefeat,
    endTurn: sEndTurn,
    invalid: sInvalid,
    vent: sVent,
  };
}
