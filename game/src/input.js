// Lullock — input: mouse drag and keyboard, both slow by design. A drag
// never spins a ring fast: the world caps the turn speed, so even a hasty
// hand gets a gentle turn. Clicking a ring selects it; the arrow keys turn
// the selected ring; 1/2/3 and Tab choose a ring.
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

export class Input {
  constructor(canvas, world, audio, onBegin) {
    this.canvas = canvas;
    this.world = world;
    this.audio = audio;
    this.onBegin = onBegin;
    this.dragging = false;
    this.keys = new Set();
    this._bind();
  }

  _canvasPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * CONFIG.width;
    const y = ((event.clientY - rect.top) / rect.height) * CONFIG.height;
    return { x, y };
  }

  _ringAt(x, y) {
    const dx = x - CONFIG.centerX;
    const dy = y - CONFIG.centerY;
    const dist = Math.hypot(dx, dy);
    let best = -1;
    let bestGap = Infinity;
    for (const [i, ring] of CONFIG.rings.entries()) {
      const gap = Math.abs(dist - ring.radius);
      if (gap < ring.width / 2 + 14 && gap < bestGap) {
        best = i;
        bestGap = gap;
      }
    }
    return best;
  }

  _bind() {
    this.canvas.addEventListener('pointerdown', (event) => {
      this.audio.ensure();
      if (this.world.screen === 'title') {
        this.onBegin();
        return;
      }
      if (this.world.screen !== 'play') return;
      const { x, y } = this._canvasPoint(event);
      const ring = this._ringAt(x, y);
      if (ring >= 0) {
        this.world.selectRing(ring);
        this.dragging = true;
        this.canvas.setPointerCapture(event.pointerId);
        this._dragAngle = Math.atan2(y - CONFIG.centerY, x - CONFIG.centerX);
      }
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (!this.dragging || this.world.screen !== 'play') return;
      const { x, y } = this._canvasPoint(event);
      const angle = Math.atan2(y - CONFIG.centerY, x - CONFIG.centerX);
      // Turn toward the pointer; the world caps the speed, so a fast drag
      // still turns the ring slowly.
      this.world.turnSelectedToward(angle, 1 / 60);
      this._dragAngle = angle;
    });
    const endDrag = () => {
      this.dragging = false;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', (event) => {
      if (event.repeat && !['ArrowLeft', 'ArrowRight'].includes(event.code)) return;
      if (event.code === 'Enter' || event.code === 'Space') {
        this.audio.ensure();
        if (this.world.screen === 'title') this.onBegin();
        event.preventDefault();
        return;
      }
      if (event.code === 'KeyM') {
        const on = this.audio.toggle();
        this.audioEnabled = on;
        return;
      }
      if (event.code === 'KeyR') {
        this.world.reset(this.world.seed + 1);
        this.audio.setProgress(0);
        return;
      }
      if (this.world.screen !== 'play') return;
      if (event.code === 'Digit1') this.world.selectRing(0);
      if (event.code === 'Digit2') this.world.selectRing(1);
      if (event.code === 'Digit3') this.world.selectRing(2);
      if (event.code === 'Tab') {
        this.world.cycleSelection();
        event.preventDefault();
      }
      if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
        this.audio.ensure();
        this.keys.add(event.code);
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
  }

  // Held arrow keys turn the selected ring, at the same gentle cap.
  update(dt) {
    if (this.world.screen !== 'play') return;
    const dir = (this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('ArrowLeft') ? 1 : 0);
    if (dir !== 0) this.world.turnSelectedBy(dir * CONFIG.keyTurnSpeed, dt);
  }
}
