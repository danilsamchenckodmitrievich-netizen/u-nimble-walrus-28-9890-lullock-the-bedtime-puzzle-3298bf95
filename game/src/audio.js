// Lullock — sound: everything is synthesized, no audio files, no network.
// A soft low pad hums underneath; it starts barely audible and fades to a
// whisper as the puzzle settles. Each ring that locks answers with one quiet
// chime. Nothing is ever loud, sudden or sharp.
import { CONFIG } from './config.js';

export class LullockAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.padGain = null;
    this.enabled = true;
    this.started = false;
  }

  // AudioContext may only start from a user gesture; call from input.
  ensure() {
    if (this.started || !this.enabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.context = new AC();
      this.master = this.context.createGain();
      this.master.gain.value = 1;
      this.master.connect(this.context.destination);
      this._startPad();
      this.started = true;
    } catch {
      this.context = null; // Silence is fine: the game never needs sound.
    }
  }

  _startPad() {
    const ctx = this.context;
    // A warm major chord, low and slow: C3, E3, G3, each a soft triangle
    // through one shared low-pass filter so nothing ever sounds bright.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    this.padGain = ctx.createGain();
    this.padGain.gain.value = CONFIG.padStartGain;
    filter.connect(this.padGain);
    this.padGain.connect(this.master);
    const freqs = [130.81, 164.81, 196.0];
    for (const [i, freq] of freqs.entries()) {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (i - 1) * 3; // a slow, gentle beating
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.5 : 0.25;
      osc.connect(g);
      g.connect(filter);
      osc.start();
    }
    // One very slow breathing LFO on the pad, so the sound itself sways.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(this.padGain.gain);
    lfo.start();
  }

  // progress 0..1: fade the pad smoothly toward its night level.
  setProgress(progress) {
    if (!this.context || !this.padGain) return;
    const target =
      CONFIG.padStartGain +
      (CONFIG.padEndGain - CONFIG.padStartGain) * progress;
    this.padGain.gain.setTargetAtTime(target, this.context.currentTime, 1.5);
  }

  // One soft chime when a ring settles: a high sine that decays slowly.
  chime() {
    if (!this.context || !this.enabled) return;
    const ctx = this.context;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 659.25;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(CONFIG.chimeGain, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 3);
  }

  // The breathing cue hums one low note per breath, quieter each time.
  breathTone(strength) {
    if (!this.context || !this.enabled) return;
    const ctx = this.context;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 220;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.035 * strength, now + 1.2);
    g.gain.linearRampToValueAtTime(0, now + 5.5);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 6);
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled && this.context) {
      this.context.suspend().catch(() => {});
    } else if (this.enabled && this.context) {
      this.context.resume().catch(() => {});
    }
    return this.enabled;
  }
}
