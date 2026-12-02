// Kebun Senja — input.js
// Semua masukan pemain: keyboard dan klik mouse. File ini menerjemahkan
// tombol dan posisi klik menjadi aksi di world.js, lalu membunyikan suara
// yang cocok. Posisi klik diubah dulu ke koordinat canvas 1280×800
// (canvas bisa tampil lebih kecil di layar), dan zona kliknya diambil
// dari render.js supaya sama persis dengan yang tergambar.

import { VIEW_HEIGHT, VIEW_WIDTH, cropByKey } from './config.js';
import { computeZones } from './render.js';
import { buySeed, dismissSeason, endDay, restartGame, sellBasket, startPlaying, useToolOnPlot } from './world.js';
import { playClick, playCoins, playDeny, playHarvest, playPlant, playSeason, playWater } from './sound.js';

function inside(zone, x, y) {
  return zone && x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h;
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
  };
}

function plotOf(state, x, y) {
  const zones = computeZones(state);
  return zones.plots.find((z) => inside(z, x, y)) ?? null;
}

// Suara mengikuti hasil aksi: tanam/siram/panen/koin, atau "tidak bisa".
function soundFor(state, before, action) {
  if (action === 'sell') {
    if (state.coins !== before.coins) playCoins();
    else playDeny();
    return;
  }
  if (state.message !== before.message) {
    if (action === 'plant') playPlant();
    else if (action === 'water') playWater();
    else if (action === 'harvest') playHarvest();
    else playClick();
  } else {
    playDeny();
  }
}

export function attachInput(canvas, state, rng) {
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(canvas, event);
    const plot = plotOf(state, p.x, p.y);
    state.hover = plot ? { row: plot.row, col: plot.col } : null;
  });

  canvas.addEventListener('mouseleave', () => {
    state.hover = null;
  });

  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(canvas, event);
    handleClick(state, rng, p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handleKey(state, rng, event);
  });
}

function handleClick(state, rng, x, y) {
  const zones = computeZones(state);
  // Layar overlay: hanya tombol utamanya yang bisa diklik.
  if (state.screen === 'title' || state.screen === 'help' || state.screen === 'season' || state.screen === 'over') {
    if (inside(zones.overlay, x, y)) {
      playClick();
      if (state.screen === 'title') startPlaying(state);
      else if (state.screen === 'help') state.screen = 'play';
      else if (state.screen === 'season') { dismissSeason(state); playSeason(); }
      else restartGame(state, rng);
    }
    return;
  }
  if (state.screen !== 'play') return;

  for (const zone of zones.tools) {
    if (inside(zone, x, y)) {
      state.tool = zone.tool;
      state.message = `Perkakas ${zone.tool === 'hoe' ? 'Cangkul' : zone.tool === 'seed' ? 'Benih' : zone.tool === 'water' ? 'Siram' : 'Panen'} dipilih.`;
      playClick();
      return;
    }
  }
  for (const zone of zones.seeds) {
    if (inside(zone, x, y)) {
      const before = { coins: state.coins, message: state.message };
      if (state.seed === zone.crop && state.seeds[zone.crop] > 0) {
        state.message = `Benih ${zone.crop} sudah terpilih — klik petak untuk menanam.`;
        playClick();
      } else {
        buySeed(state, zone.crop);
        if (state.coins !== before.coins) playCoins();
        else playDeny();
      }
      return;
    }
  }
  if (inside(zones.sell, x, y)) {
    const before = { coins: state.coins, message: state.message };
    sellBasket(state);
    soundFor(state, before, 'sell');
    return;
  }
  if (inside(zones.endDay, x, y)) {
    endDay(state, rng);
    if (state.screen === 'season' || state.screen === 'over') playSeason();
    else playClick();
    return;
  }
  const plot = zones.plots.find((z) => inside(z, x, y));
  if (plot) {
    const before = { coins: state.coins, message: state.message };
    useToolOnPlot(state, plot.row, plot.col);
    const action = state.tool === 'seed' ? 'plant' : state.tool === 'water' ? 'water' : state.tool === 'harvest' ? 'harvest' : 'hoe';
    soundFor(state, before, action);
  }
}

function handleKey(state, rng, event) {
  const key = event.key.toLowerCase();
  if (key === ' ') {
    event.preventDefault();
    if (state.screen === 'play') {
      endDay(state, rng);
      if (state.screen === 'season' || state.screen === 'over') playSeason();
      else playClick();
    }
    return;
  }
  if (key === 'h') {
    if (state.screen === 'play') state.screen = 'help';
    else if (state.screen === 'help') state.screen = 'play';
    playClick();
    return;
  }
  if (key === 'enter' && state.screen === 'title') {
    startPlaying(state);
    playClick();
    return;
  }
  if (state.screen !== 'play') return;
  const toolKeys = { 1: 'hoe', 2: 'seed', 3: 'water', 4: 'harvest' };
  if (toolKeys[key]) {
    state.tool = toolKeys[key];
    playClick();
    return;
  }
  const crop = cropByKey(key.toUpperCase());
  if (crop) {
    state.seed = crop.id;
    state.tool = 'seed';
    state.message = `Benih ${crop.name} terpilih — klik petak yang sudah dicangkul.`;
    playClick();
  }
}
