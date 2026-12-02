// Kebun Senja — main.js
// Titik masuk permainan: membaca parameter URL, membuat state, memasang
// input, lalu menggambar ulang setiap frame. Tanpa ?shot, permainan
// dimulai normal dari layar judul dengan seed acak dari jam; dengan
// ?shot=start|play|harvest|end&seed=N, adegan deterministik dari shots.js
// yang tampil — itulah yang dipakai untuk mengambil screenshot.

import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { attachInput } from './input.js';
import { makeRng } from './random.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';
import { freshState } from './world.js';

function readParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot') ?? '';
  const seedRaw = Number(params.get('seed') ?? '1');
  const seed = Number.isFinite(seedRaw) ? Math.trunc(seedRaw) : 1;
  return { shot, seed };
}

function boot() {
  const canvas = document.getElementById('garden');
  const ctx = canvas.getContext('2d');
  const { shot, seed } = readParams();
  const rng = makeRng((Date.now() % 2147483647) + seed * 7919);
  const state = freshState(rng);

  let shotApplied = false;
  if (shot) {
    shotApplied = applyShot(state, shot, seed);
    if (!shotApplied) {
      state.message = `Adegan "${shot}" tidak dikenal — mulai dari awal.`;
    }
  }
  document.title = shotApplied ? `Kebun Senja — ${shot}` : 'Kebun Senja — Taman Bermain Berkebun';

  attachInput(canvas, state, rng);

  function frame() {
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawGame(ctx, state);
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);

  // Untuk pengujian otomatis: keadaan permainan bisa dibaca dari konsol.
  window.__kebunSenja = { state, shot: shotApplied ? shot : null, seed };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
