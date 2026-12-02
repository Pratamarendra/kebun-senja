// Kebun Senja — shots.js
// Adegan deterministik untuk screenshot (?shot=...&seed=...): tiap nama
// shot membangun satu keadaan kebun yang sama setiap kali dipanggil
// dengan seed yang sama, supaya screenshot bisa diambil ulang dan
// hasilnya tetap. Adegan dibuat langsung dari aturan world.js —
// menanam dan menyiram lewat fungsi yang sama seperti pemain — lalu
// beberapa petak diatur umurnya supaya tiap tahap tumbuh terlihat.
//
//   start   : layar judul di atas kebun hari pertama.
//   play    : hari ke-4, tanaman di berbagai tahap, Mira menyiram.
//   harvest : hari ke-6, banyak tanaman matang berlabel PANEN!.
//   end     : akhir musim — layar ringkasan musim baru.

import { CROPS, CROP_ORDER } from './config.js';
import { makeRng, shuffled } from './random.js';
import { emptyPlot, freshState, isMature } from './world.js';

const SHOT_NAMES = ['start', 'play', 'harvest', 'end'];

function plantAt(state, row, col, cropId, age, moisture = 2) {
  const plot = state.plots[row * 6 + col];
  plot.tilled = true;
  plot.crop = { id: cropId, age };
  plot.moisture = moisture;
  plot.dryDays = 0;
  plot.wilted = false;
  return plot;
}

// Isi kebun dari pola acak tapi deterministik: daftar petak diacak
// dengan seed, lalu tanaman ditanam berurutan mengikuti daftar itu.
function fillGarden(state, rng, plan) {
  const cells = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 6; c += 1) cells.push([r, c]);
  }
  const order = shuffled(rng, cells);
  plan.forEach(([cropId, age, moisture], i) => {
    const [r, c] = order[i % order.length];
    plantAt(state, r, c, cropId, age, moisture);
  });
}

function tillEmptyPlots(state, rng, count) {
  const empties = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 6; c += 1) {
      const plot = state.plots[r * 6 + c];
      if (!plot.tilled) empties.push(plot);
    }
  }
  shuffled(rng, empties)
    .slice(0, count)
    .forEach((plot) => {
      plot.tilled = true;
      plot.moisture = 1;
    });
}

export function applyShot(state, shotName, seed) {
  const rng = makeRng(seed);
  const fresh = freshState(rng);
  Object.assign(state, fresh);
  if (!SHOT_NAMES.includes(shotName)) return false;

  if (shotName === 'start') {
    // Kebun hari pertama: dua kecambah kecil, sisanya baru dicangkul.
    state.screen = 'title';
    state.tool = 'water';
    state.message = 'Selada ditanam — siram setiap hari supaya tumbuh 2 hari.';
    plantAt(state, 0, 0, 'selada', 0, 2);
    plantAt(state, 0, 1, 'selada', 0, 1);
    tillEmptyPlots(state, rng, 2);
    return true;
  }

  if (shotName === 'play') {
    state.screen = 'play';
    state.season = 0;
    state.day = 4;
    state.coins = 86;
    state.weather = 'cerah';
    state.tomorrow = 'hujan';
    state.tool = 'water';
    state.seeds = { selada: 3, wortel: 2, tomat: 4, bunga: 1 };
    state.basket = { selada: 2, wortel: 1, tomat: 0, bunga: 0 };
    fillGarden(state, rng, [
      ['selada', 2, 1], ['wortel', 3, 2], ['tomat', 2, 1], ['selada', 1, 2],
      ['wortel', 1, 0], ['tomat', 3, 2], ['selada', 2, 2], ['bunga', 3, 1],
      ['tomat', 4, 2], ['selada', 0, 1], ['wortel', 2, 2], ['bunga', 1, 0],
      ['selada', 1, 1], ['tomat', 1, 2], ['wortel', 0, 1],
    ]);
    tillEmptyPlots(state, rng, 5);
    state.message = 'Hari ke-4 Musim Semi — tomat dan bunga matahari tumbuh subur. Siram yang masih kering!';
    return true;
  }

  if (shotName === 'harvest') {
    state.screen = 'play';
    state.season = 0;
    state.day = 6;
    state.coins = 124;
    state.weather = 'mendung';
    state.tomorrow = 'cerah';
    state.tool = 'harvest';
    state.seeds = { selada: 2, wortel: 4, tomat: 1, bunga: 2 };
    state.basket = { selada: 3, wortel: 2, tomat: 4, bunga: 1 };
    fillGarden(state, rng, [
      ['tomat', 4, 2], ['tomat', 4, 1], ['bunga', 5, 2], ['bunga', 5, 1],
      ['selada', 2, 2], ['selada', 2, 1], ['wortel', 3, 2], ['wortel', 3, 1],
      ['tomat', 4, 2], ['selada', 1, 0], ['wortel', 2, 2], ['bunga', 2, 1],
    ]);
    tillEmptyPlots(state, rng, 8);
    state.message = 'Panen raya! Tomat dan bunga matahari sudah matang — klik untuk memanen, lalu Jual Panen.';
    return true;
  }

  // end: musim pertama selesai — layar ringkasan musim baru di atas kebun.
  state.screen = 'season';
  state.season = 1;
  state.day = 1;
  state.coins = 148;
  state.weather = 'cerah';
  state.tomorrow = 'hujan';
  state.tool = 'water';
  state.seeds = { selada: 2, wortel: 2, tomat: 2, bunga: 3 };
  state.basket = { selada: 0, wortel: 0, tomat: 0, bunga: 0 };
  fillGarden(state, rng, [
    ['selada', 1, 1], ['wortel', 2, 2], ['selada', 0, 1], ['tomat', 2, 1],
    ['bunga', 1, 2], ['wortel', 1, 0],
  ]);
  tillEmptyPlots(state, rng, 4);
  const bonus = CROPS[CROP_ORDER[1]];
  state.seasonNote = `Musim baru dimulai — tanaman bonus musim ini: ${bonus.emoji} ${bonus.name} (jual 2x lipat!).`;
  state.message = 'Tanah dicangkul. Sekarang tanam benih di petak ini.';
  return true;
}

export function matureCount(state) {
  return state.plots.filter((p) => p.crop && isMature(p)).length;
}

export { emptyPlot };
