// Kebun Senja — keyboard and mouse. Clicks hit the overlay button first,
// then the side panel (tools, seed shop, Sell, End Day), then the plots.
// Keys: 1-4 tools, Q/W/E/R seeds, Space end day, H help, R restart.
import { CROP_ORDER, TOOLS } from './config.js';
import { useTool, buySeed, sellHarvest, endDay, newWorld, SCREEN_TITLE, SCREEN_PLAY, SCREEN_DAYEND, SCREEN_SEASONEND, SCREEN_GAMEOVER } from './world.js';
import { hits } from './render.js';
import { playSound } from './sound.js';

function inside(x, y, r) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, world, onAction) {
  function toField(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toField(e);
    world.mouseX = p.x; world.mouseY = p.y;
    world.hoverPlot = -1;
    if (world.screen === SCREEN_PLAY) {
      for (let i = 0; i < hits.plots.length; i++) {
        if (inside(p.x, p.y, hits.plots[i])) { world.hoverPlot = i; break; }
      }
    }
  });

  canvas.addEventListener('click', (e) => {
    const p = toField(e);
    world.mouseX = p.x; world.mouseY = p.y;
    // Overlay button (title / day-end / season-end / game over).
    if (world.screen !== SCREEN_PLAY && inside(p.x, p.y, hits.buttons.overlay)) {
      if (world.screen === SCREEN_TITLE) { world.screen = SCREEN_PLAY; playSound('day'); }
      else if (world.screen === SCREEN_DAYEND || world.screen === SCREEN_SEASONEND) { world.screen = SCREEN_PLAY; playSound('day'); }
      else if (world.screen === SCREEN_GAMEOVER) { Object.assign(world, newWorld(world.seed)); world.screen = SCREEN_PLAY; }
      onAction();
      return;
    }
    if (world.screen !== SCREEN_PLAY) return;
    // Side panel: tools.
    for (const t of hits.tools) {
      if (inside(p.x, p.y, t)) { world.tool = t.id; playSound('plant'); onAction(); return; }
    }
    // Side panel: seed shop (buy + select).
    for (const c of hits.crops) {
      if (inside(p.x, p.y, c)) {
        if (world.selectedCrop === c.id && world.seeds[c.id] > 0) { world.tool = 'seed'; }
        else if (buySeed(world, c.id)) playSound('coin');
        else playSound('error');
        onAction();
        return;
      }
    }
    // Sell and End Day buttons.
    if (inside(p.x, p.y, hits.buttons.sell)) {
      if (sellHarvest(world)) playSound('coin'); else playSound('error');
      onAction(); return;
    }
    if (inside(p.x, p.y, hits.buttons.endday)) {
      endDay(world); playSound('day'); onAction(); return;
    }
    // Plots.
    for (let i = 0; i < hits.plots.length; i++) {
      if (inside(p.x, p.y, hits.plots[i])) {
        const ok = useTool(world, i);
        if (ok) playSound(world.tool === 'water' ? 'water' : world.tool === 'harvest' ? 'harvest' : world.tool === 'hoe' ? 'hoe' : 'plant');
        else playSound('error');
        onAction();
        return;
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === ' ') {
      e.preventDefault();
      if (world.screen === SCREEN_PLAY) { endDay(world); playSound('day'); onAction(); }
      else if (world.screen === SCREEN_DAYEND || world.screen === SCREEN_SEASONEND || world.screen === SCREEN_TITLE) {
        world.screen = SCREEN_PLAY; onAction();
      }
      return;
    }
    if (world.screen !== SCREEN_PLAY) {
      if (k === 'r' && world.screen === SCREEN_GAMEOVER) { Object.assign(world, newWorld(world.seed)); world.screen = SCREEN_PLAY; onAction(); }
      if (k === 'enter' && world.screen === SCREEN_TITLE) { world.screen = SCREEN_PLAY; onAction(); }
      return;
    }
    const tool = TOOLS.find((t) => t.key === k);
    if (tool) { world.tool = tool.id; onAction(); return; }
    const cropKeys = { q: 0, w: 1, e: 2, r: 3 };
    if (k in cropKeys) {
      world.selectedCrop = CROP_ORDER[cropKeys[k]];
      world.tool = 'seed';
      onAction();
      return;
    }
    if (k === 'h') {
      world.message = '1-4 perkakas · Q/W/E/R pilih benih · klik petak untuk memakai perkakas · Spasi akhiri hari.';
      onAction();
    }
  });
}
