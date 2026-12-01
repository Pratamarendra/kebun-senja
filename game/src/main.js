// Kebun Senja — boot, game loop and screenshot mode.
// Normal play: title screen, then the garden, 60 updates a second.
// ?shot=start|play|harvest|end stages one deterministic scene and draws
// it once, so a screenshot is a real render of the game's own code.
import { FIELD, STEP, BEST_KEY } from './config.js';
import { newWorld, step, SCREEN_GAMEOVER } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261202);
const shot = params.get('shot');
const world = newWorld(seed);
try { world.best = Number(window.localStorage.getItem(BEST_KEY) || 0); } catch { world.best = 0; }

attachInput(canvas, world, () => {
  if (world.screen === SCREEN_GAMEOVER) {
    try {
      const best = Math.max(world.best, world.coins);
      window.localStorage.setItem(BEST_KEY, String(best));
      world.best = best;
    } catch { /* best score is optional */ }
  }
});

if (shot) {
  stageShot(shot, world);
  step(world, 0.5);
  draw(ctx, world);
  document.title = 'Kebun Senja — shot ' + shot;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) { step(world, STEP); acc -= STEP; }
    draw(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
