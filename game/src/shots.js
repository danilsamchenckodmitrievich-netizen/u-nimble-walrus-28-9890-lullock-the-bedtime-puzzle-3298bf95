// Lullock — shots: deterministic staged scenes for the dossier's
// screenshots. ?shot=start|play|dim|breath (with &seed=N) paints one scene
// and sets window.__shotReady, instead of running the live loop.
//   start — the title, moon a thin crescent, night still light
//   play  — one ring home, the scene a little darker, mid-puzzle
//   dim   — two rings home, deep dusk, the moon almost whole
//   breath— the closing breathing cue, darkest, circle mid in-breath
import { CONFIG } from './config.js';

export function stageShot(world, shot, renderer) {
  const paint = () => {
    renderer.render(world, true);
    renderer.render(world, true); // paint twice: settle every easing
  };
  if (shot === 'start') {
    world.screen = 'title';
    world.dim = CONFIG.dimBase;
    paint();
  } else if (shot === 'play') {
    world.screen = 'play';
    world.rings[0].locked = true;
    world.rings[0].angle = -Math.PI / 2;
    world.rings[0].glow = 1;
    world.rings[0].settling = 1;
    world.selected = 1;
    world.progress = 1 / 3;
    world.dim = CONFIG.dimBase + CONFIG.dimPerRing;
    paint();
  } else if (shot === 'dim') {
    world.screen = 'play';
    world.rings[0].locked = true;
    world.rings[0].angle = -Math.PI / 2;
    world.rings[0].glow = 1;
    world.rings[0].settling = 1;
    world.rings[1].locked = true;
    world.rings[1].angle = -Math.PI / 2;
    world.rings[1].glow = 1;
    world.rings[1].settling = 1;
    world.selected = 2;
    world.progress = 2 / 3;
    world.dim = CONFIG.dimBase + CONFIG.dimPerRing * 2 + 0.1;
    paint();
  } else if (shot === 'breath') {
    world.screen = 'breath';
    for (const ring of world.rings) {
      ring.locked = true;
      ring.angle = -Math.PI / 2;
      ring.glow = 1;
      ring.settling = 1;
    }
    world.progress = 1;
    world.dim = 0.62;
    world.breath = { cycle: 1, phase: 'in', t: CONFIG.breathInSeconds * 0.6 };
    paint();
  } else {
    paint();
  }
  window.__shotReady = true;
}
