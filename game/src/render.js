// Lullock — render: everything the player sees is drawn here, on one
// canvas, with procedural art only. Soft dusk colours, low contrast, and the
// scene always stays readable as it darkens: the moon and the words are
// drawn above the dimming veil.
import { CONFIG, PALETTE } from './config.js';

const TAU = Math.PI * 2;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx, x, y, r, alpha) {
  // A soft four-point star, drawn with curves so it never looks sharp.
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PALETTE.star;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

function drawCrescent(ctx, x, y, r, rotation, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.9);
  ctx.arc(r * 0.55, 0, r * 0.82, Math.PI / 2 + 0.6, Math.PI / 2 - 0.6, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(world, audioEnabled) {
    const ctx = this.ctx;
    const { width, height } = CONFIG;
    const t = world.elapsed;
    this._sky(ctx, width, height);
    this._stars(ctx, world, t);
    this._moon(ctx, world);
    if (world.screen === 'title') this._title(ctx, world);
    else this._dial(ctx, world);
    // The dimming veil: darkness laid over the scene, never over the words.
    if (world.dim > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, world.dim);
      ctx.fillStyle = PALETTE.night;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
    // The moon's glow and the words sit above the veil, so the scene stays
    // readable even at its darkest.
    this._moonGlow(ctx, world);
    if (world.screen === 'title') this._titleText(ctx, world);
    else if (world.screen === 'breath') this._breath(ctx, world);
    else if (world.screen === 'rest') this._rest(ctx, world);
    else this._hints(ctx, world, audioEnabled);
  }

  _sky(ctx, width, height) {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    // A low, slow horizon of hills, darker than the sky, for depth.
    ctx.fillStyle = 'rgba(10, 14, 32, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height - 46);
    ctx.quadraticCurveTo(width * 0.25, height - 78, width * 0.5, height - 52);
    ctx.quadraticCurveTo(width * 0.75, height - 30, width, height - 58);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  _stars(ctx, world, t) {
    // As the scene dims, the stars come out: their alpha rises with dim.
    const starBoost = 0.35 + world.dim * 0.9;
    for (const s of world.stars) {
      const twinkle = 0.65 + 0.35 * Math.sin(t * s.speed + s.phase);
      ctx.globalAlpha = Math.min(1, starBoost * twinkle);
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _moon(ctx, world) {
    const { centerX, centerY } = CONFIG;
    const r = 46;
    const lit = world.moonLitFraction();
    // The lit disc, then the shadow disc sliding away as the moon waxes.
    ctx.save();
    ctx.fillStyle = PALETTE.moonLit;
    ctx.beginPath();
    ctx.arc(centerX, centerY, r, 0, TAU);
    ctx.fill();
    // The unlit part melts into the night: it is sky-coloured, so the moon
    // reads as a true crescent that waxes, never as two overlapping discs.
    ctx.fillStyle = PALETTE.skyMid;
    ctx.globalAlpha = 0.92;
    const shadowX = centerX + (1 - lit) * r * 1.7;
    ctx.beginPath();
    ctx.arc(shadowX, centerY, r * 0.98, 0, TAU);
    ctx.fill();
    ctx.restore();
    // Two quiet craters, only where the moon is lit.
    ctx.save();
    ctx.globalAlpha = 0.18 * lit;
    ctx.fillStyle = '#6b5f7a';
    ctx.beginPath();
    ctx.arc(centerX - 12, centerY - 8, 7, 0, TAU);
    ctx.arc(centerX + 10, centerY + 12, 5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  _moonGlow(ctx, world) {
    const { centerX, centerY } = CONFIG;
    const lit = world.moonLitFraction();
    const g = ctx.createRadialGradient(centerX, centerY, 30, centerX, centerY, 120);
    g.addColorStop(0, `rgba(242, 216, 160, ${0.10 + 0.16 * lit})`);
    g.addColorStop(1, 'rgba(242, 216, 160, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 120, 0, TAU);
    ctx.fill();
  }

  _dial(ctx, world) {
    const { centerX, centerY, segments } = CONFIG;
    const cx = centerX;
    const cy = centerY;
    // The key line: a faint vertical guide at twelve o'clock, and one star
    // marker per ring where its crescent belongs.
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 236, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    ctx.moveTo(cx, cy - 208);
    ctx.lineTo(cx, cy - 62);
    ctx.stroke();
    ctx.restore();
    for (const [i, ring] of world.rings.entries()) {
      const isSelected = world.selected === i && world.screen === 'play';
      this._ring(ctx, world, ring, isSelected, segments);
      drawStar(ctx, cx, cy - ring.radius, 7 + ring.glow * 3, 0.55 + 0.45 * ring.glow);
    }
    // The dial's soft centre label: the moon's phase in words, never a number.
    const phaseNames = ['a thin crescent', 'a growing moon', 'almost whole', 'a whole moon'];
    const label = phaseNames[world.alignedCount];
    ctx.save();
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 108);
    ctx.restore();
  }

  _ring(ctx, world, ring, isSelected, segments) {
    const { centerX: cx, centerY: cy } = CONFIG;
    const rOuter = ring.radius + ring.width / 2;
    const rInner = ring.radius - ring.width / 2;
    ctx.save();
    // The ring's band.
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, TAU);
    ctx.arc(cx, cy, rInner, 0, TAU, true);
    ctx.fillStyle = PALETTE.ringFill;
    ctx.fill();
    // Selection: a warm, soft outline that breathes slowly.
    ctx.lineWidth = isSelected ? 2.5 : 1;
    ctx.strokeStyle = isSelected
      ? `rgba(242, 216, 160, ${0.65 + 0.25 * Math.sin(world.elapsed * 1.2)})`
      : PALETTE.ringLine;
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, rInner, 0, TAU);
    ctx.stroke();
    // Segment dividers and the small moon-phase dots in each cell.
    for (let s = 0; s < segments; s += 1) {
      const a = ring.angle + (s * TAU) / segments;
      const x1 = cx + Math.cos(a) * rInner;
      const y1 = cy + Math.sin(a) * rInner;
      const x2 = cx + Math.cos(a) * rOuter;
      const y2 = cy + Math.sin(a) * rOuter;
      ctx.strokeStyle = 'rgba(232, 236, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      // A dot in each cell except the key cell, sized like a moon phase.
      const midA = a + TAU / segments / 2;
      const mx = cx + Math.cos(midA) * ring.radius;
      const my = cy + Math.sin(midA) * ring.radius;
      const dotR = 1.5 + ((s * 7) % 4) * 0.9;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(mx, my, dotR, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // The key crescent: the one cell that matters, drawn at the ring's
    // angle, pointing outward. When it settles it glows softly.
    const keyA = ring.angle;
    const kx = cx + Math.cos(keyA) * ring.radius;
    const ky = cy + Math.sin(keyA) * ring.radius;
    if (ring.glow > 0) {
      ctx.save();
      ctx.globalAlpha = ring.glow * 0.18;
      ctx.fillStyle = PALETTE.locked;
      ctx.beginPath();
      ctx.arc(kx, ky, ring.width * 0.55, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    drawCrescent(ctx, kx, ky, 11, keyA + Math.PI / 2, ring.locked ? PALETTE.locked : ring.hue);
    ctx.restore();
  }

  _title(ctx, world) {
    // The title screen still shows the dial, dim and quiet, behind the words.
    ctx.save();
    ctx.globalAlpha = 0.55;
    this._dial(ctx, world);
    ctx.restore();
  }

  _titleText(ctx, world) {
    const { width, height } = CONFIG;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '44px Georgia, serif';
    ctx.fillText('Lullock', width / 2, 74);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText('the bedtime puzzle that dims you to sleep', width / 2, 102);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Turn each ring, slowly, until its crescent meets the star above.', width / 2, height - 96);
    ctx.fillText('As the moon grows whole, the night grows darker and quieter.', width / 2, height - 72);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '15px Georgia, serif';
    ctx.fillText('Click a ring, drag it round — or use 1 · 2 · 3 and the arrow keys.  No score.  No timer.  Nothing to lose.', width / 2, height - 44);
    ctx.fillStyle = PALETTE.selected;
    ctx.font = '17px Georgia, serif';
    ctx.fillText('Click or press Enter to begin', width / 2, height - 16);
    ctx.restore();
  }

  _hints(ctx, world, audioEnabled) {
    const { width, height } = CONFIG;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '15px Georgia, serif';
    const ringName = CONFIG.rings[world.selected].name;
    const settled = world.alignedCount;
    const hint =
      settled === 0
        ? `Turn the ${ringName} ring — drag slowly, or hold ← →`
        : settled < 3
          ? `${settled} crescent${settled > 1 ? 's' : ''} home — the night is deepening`
          : 'The moon is whole.';
    ctx.fillText(hint, width / 2, height - 22);
    ctx.textAlign = 'right';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(`sound ${audioEnabled ? 'on' : 'off'} — M to ${audioEnabled ? 'mute' : 'unmute'} · R to begin again`, width - 16, 22);
    ctx.restore();
  }

  _breath(ctx, world) {
    const { width, height, centerX, centerY } = CONFIG;
    const radius = 46 + 58 * world.breathRadius();
    // The breathing circle: a slow moon that swells and shrinks with the breath.
    const g = ctx.createRadialGradient(centerX, centerY, radius * 0.2, centerX, centerY, radius);
    g.addColorStop(0, 'rgba(242, 216, 160, 0.28)');
    g.addColorStop(0.8, 'rgba(200, 190, 230, 0.10)');
    g.addColorStop(1, 'rgba(200, 190, 230, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 26, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 216, 160, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '26px Georgia, serif';
    ctx.fillText(world.breathText(), width / 2, height - 64);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '15px Georgia, serif';
    ctx.fillText('Follow the circle. There is nowhere else to be.', width / 2, height - 36);
    ctx.restore();
  }

  _rest(ctx, world) {
    const { width, height } = CONFIG;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '34px Georgia, serif';
    ctx.fillText('Sleep well.', width / 2, height / 2 - 8);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText('The moon is whole, the room is dark, the quiet is yours.', width / 2, height / 2 + 26);
    ctx.font = '16px Georgia, serif';
    ctx.fillText('Press R for another slow puzzle, or stay here a while and watch the stars.', width / 2, height / 2 + 62);
    ctx.restore();
  }
}
