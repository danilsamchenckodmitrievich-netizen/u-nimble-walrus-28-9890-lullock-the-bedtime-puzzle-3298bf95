// Lullock — main: the session loop. One slow rotating puzzle that dims
// and quiets as it settles, then closes on a short breathing cue.
// ?seed=N fixes the night. ?shot=start|play|dim|breath stages one scene for
// a screenshot instead of running the loop.
import { CONFIG } from './config.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { LullockAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? CONFIG.defaultSeed) || CONFIG.defaultSeed;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const world = new World(seed);
const renderer = new Renderer(canvas);
const audio = new LullockAudio();

// A quiet chime when a ring settles; the pad fades as the puzzle settles.
world.onLock = () => {
  audio.chime();
  audio.setProgress(world.progress);
};
world.onBreathStart = () => {
  audio.setProgress(1);
  audio.breathTone(1);
};
world.onBreathCycle = (cycle) => {
  audio.breathTone(1 - (cycle - 1) * 0.25);
};
world.onRest = () => {
  audio.setProgress(1);
};

const input = new Input(canvas, world, audio, () => world.begin());

// The playtest and the live loop read the same handle.
window.__lullock = {
  world,
  audio,
  screen: () => world.screen,
  progress: () => world.progress,
  dim: () => world.dim,
};

if (shot) {
  stageShot(world, shot, renderer);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    input.update(dt);
    world.update(dt);
    renderer.render(world, audio.enabled);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
