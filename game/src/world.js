// Lullock — world: the session's state. One dial, three rings, one moon.
// Screens: title -> play -> breath (the closing cue) -> rest (good night).
// There is no score, no timer and no fail state anywhere in this file.
import { CONFIG } from './config.js';
import { dealOffsets, mulberry32 } from './random.js';

const TAU = Math.PI * 2;

function angleDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export class World {
  constructor(seed = CONFIG.defaultSeed) {
    this.seed = seed;
    this.reset(seed);
  }

  reset(seed) {
    const rng = mulberry32(seed);
    const offsets = dealOffsets(rng, CONFIG.rings.length, CONFIG.segments);
    // The night sky: fixed stars for this seed, each with a slow twinkle.
    this.stars = [];
    for (let i = 0; i < 110; i += 1) {
      this.stars.push({
        x: rng() * CONFIG.width,
        y: rng() * (CONFIG.height - 60),
        r: 0.5 + rng() * 1.3,
        phase: rng() * TAU,
        speed: 0.15 + rng() * 0.35,
      });
    }
    this.rings = CONFIG.rings.map((def, i) => ({
      ...def,
      angle: offsets[i], // how far the ring starts from home
      target: -Math.PI / 2, // home is always the star at the top (12 o'clock)
      locked: false,
      glow: 0, // 0..1, rises softly when the ring settles
      settling: 0, // 0..1, eases the ring into its locked place
    }));
    this.selected = 0;
    this.screen = 'title';
    this.elapsed = 0; // seconds since the session began (never shown)
    this.progress = 0; // rings settled / 3 — the moon's waxing, not a score
    this.dim = CONFIG.dimBase;
    this.breath = null; // { cycle, phase: 'in'|'hold'|'out', t }
    this.breathDone = false;
    this.startedAt = null;
  }

  get alignedCount() {
    return this.rings.filter((r) => r.locked).length;
  }

  begin() {
    if (this.screen !== 'title') return;
    this.screen = 'play';
    this.startedAt = this.elapsed;
  }

  // Turn the selected ring toward `targetAngle` (pointer drag), capped at
  // the gentle max speed. Returns nothing; the ring eases, never jumps.
  turnSelectedToward(targetAngle, dt) {
    if (this.screen !== 'play') return;
    const ring = this.rings[this.selected];
    if (ring.locked) return;
    const diff = angleDiff(targetAngle, ring.angle);
    const step = Math.max(-CONFIG.maxTurnSpeed * dt, Math.min(CONFIG.maxTurnSpeed * dt, diff));
    ring.angle = (ring.angle + step + TAU) % TAU;
    this._checkLock(ring);
  }

  // Turn the selected ring by a signed amount (arrow keys), same cap.
  turnSelectedBy(delta, dt) {
    if (this.screen !== 'play') return;
    const ring = this.rings[this.selected];
    if (ring.locked) return;
    const step = Math.max(-CONFIG.maxTurnSpeed * dt, Math.min(CONFIG.maxTurnSpeed * dt, delta));
    ring.angle = (ring.angle + step + TAU) % TAU;
    this._checkLock(ring);
  }

  _checkLock(ring) {
    if (ring.locked) return;
    if (Math.abs(angleDiff(ring.angle, ring.target)) < CONFIG.snapWindow) {
      ring.locked = true;
      ring.settling = 0.0001; // starts the gentle ease into place
      this.onLock?.(ring);
    }
  }

  selectRing(i) {
    if (this.screen !== 'play') return;
    this.selected = ((i % this.rings.length) + this.rings.length) % this.rings.length;
  }

  cycleSelection() {
    // Tab moves to the next ring that still needs turning, if any.
    if (this.screen !== 'play') return;
    for (let step = 1; step <= this.rings.length; step += 1) {
      const i = (this.selected + step) % this.rings.length;
      if (!this.rings[i].locked) {
        this.selected = i;
        return;
      }
    }
  }

  update(dt) {
    this.elapsed += dt;
    // Settle animation: a locked ring glides the last few degrees home and
    // its glow rises slowly. Nothing snaps.
    for (const ring of this.rings) {
      if (ring.locked && ring.settling < 1) {
        ring.settling = Math.min(1, ring.settling + dt / 1.6);
        const ease = 1 - (1 - ring.settling) * (1 - ring.settling);
        ring.angle = ring.target + angleDiff(ring.angle, ring.target) * (1 - ease);
        ring.glow = Math.min(1, ring.glow + dt / 2.5);
      }
    }
    this.progress = this.alignedCount / this.rings.length;
    // Dimming: progress first, then the slow drift of the night itself.
    const drift = this.screen === 'play' ? Math.min(0.12, this.elapsed * CONFIG.dimDriftPerSecond) : 0.12;
    const targetDim = Math.min(
      CONFIG.dimMax,
      CONFIG.dimBase + CONFIG.dimPerRing * this.alignedCount + drift + (this.screen === 'breath' || this.screen === 'rest' ? 0.12 : 0),
    );
    // Ease toward the target: the light always changes gradually.
    this.dim += (targetDim - this.dim) * Math.min(1, dt * 0.35);

    if (this.screen === 'play' && this.alignedCount === this.rings.length) {
      this._startBreathing();
    }
    if (this.screen === 'breath' && this.breath) this._updateBreath(dt);
  }

  _startBreathing() {
    this.screen = 'breath';
    this.breath = { cycle: 1, phase: 'in', t: 0 };
    this.onBreathStart?.();
  }

  _updateBreath(dt) {
    const b = this.breath;
    b.t += dt;
    const durations = {
      in: CONFIG.breathInSeconds,
      hold: CONFIG.breathHoldSeconds,
      out: CONFIG.breathOutSeconds,
    };
    if (b.t >= durations[b.phase]) {
      b.t = 0;
      if (b.phase === 'in') b.phase = 'hold';
      else if (b.phase === 'hold') b.phase = 'out';
      else if (b.cycle < CONFIG.breaths) {
        b.cycle += 1;
        b.phase = 'in';
        this.onBreathCycle?.(b.cycle);
      } else {
        this.screen = 'rest';
        this.breathDone = true;
        this.breath = null;
        this.onRest?.();
      }
    }
  }

  // 0..1 through the current breath phase, for the breathing circle.
  breathPhaseProgress() {
    if (!this.breath) return 0;
    const durations = {
      in: CONFIG.breathInSeconds,
      hold: CONFIG.breathHoldSeconds,
      out: CONFIG.breathOutSeconds,
    };
    return Math.min(1, this.breath.t / durations[this.breath.phase]);
  }

  // The breathing circle's size: grows on the in-breath, rests on the hold,
  // shrinks on the out-breath. Slow, always.
  breathRadius() {
    if (!this.breath) return 0.55;
    const p = this.breathPhaseProgress();
    if (this.breath.phase === 'in') return 0.55 + 0.45 * (p * p * (3 - 2 * p));
    if (this.breath.phase === 'hold') return 1;
    return 1 - 0.45 * (p * p * (3 - 2 * p));
  }

  breathText() {
    if (!this.breath) return '';
    const n = this.breath.cycle;
    if (this.breath.phase === 'in') return `Breath ${n} of ${CONFIG.breaths} — breathe in…`;
    if (this.breath.phase === 'hold') return 'Hold… let the night settle.';
    return '…and breathe out, slowly.';
  }

  // The moon waxes with progress: a crescent at the start, whole at the end.
  moonLitFraction() {
    return 0.25 + 0.75 * this.progress;
  }
}
