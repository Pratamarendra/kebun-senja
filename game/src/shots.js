// Kebun Senja — shots.js
// Adegan deterministik untuk screenshot (?shot=...&seed=...): tiap nama
// shot membangun satu keadaan kebun yang sama setiap kali dipanggil
// dengan seed yang sama, supaya screenshot bisa diambil ulang dan
// hasilnya tetap. Semua 24 petak selalu terisi penuh — tidak ada petak
// kosong di screenshot — dan tidak ada layar modal (judul/musim) yang
// menutupi kebun. Adegan dibuat langsung dari aturan world.js.
//
//   start   : kebun hari pertama yang sudah berbunga penuh, Mira menyiram.
//   play    : hari ke-4 yang sibuk, semua petak terisi berbagai tahap.
//   harvest : hari ke-6, panen di puncak — SEMUA 24 petak matang.
//   end     : momen hujan di musim Panas, pelangi, semua petak basah.

import { makeRng, shuffled } from './random.js';
import { emptyPlot, freshState, isMature } from './world.js';

const SHOT_NAMES = ['start', 'play', 'harvest', 'end'];

// Mira besar di rumput bawah bed, sedang menyiram (dipakai semua adegan).
// x=200 kiri rumput supaya tidak bertabrakan dengan teks mengambang
// di tengah (x~420-680, y=600) maupun label namanya sendiri.
const MIRA_SCENE = { x: 200, y: 645, scale: 1.4 };

function plantAt(state, row, col, cropId, age, moisture = 2) {
  const plot = state.plots[row * 6 + col];
  plot.tilled = true;
  plot.crop = { id: cropId, age };
  plot.moisture = moisture;
  plot.dryDays = 0;
  plot.wilted = false;
  return plot;
}

// Isi SEMUA 24 petak dari pola deterministik: daftar petak diacak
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

// groups: [[cropId, [ages...]], ...] → 24 entri [cropId, age, moisture=2].
function fullPlan(groups) {
  const plan = [];
  for (const [cropId, ages] of groups) {
    for (const age of ages) plan.push([cropId, age, 2]);
  }
  return plan;
}

export function applyShot(state, shotName, seed) {
  // Seed yang sama → kebun yang sama: pengacakan fillGarden memakai rng
  // dari seed ini, jadi screenshot bisa diambil ulang dengan hasil identik.
  const rng = makeRng(seed);
  const fresh = freshState(rng);
  Object.assign(state, fresh);
  if (!SHOT_NAMES.includes(shotName)) return false;

  if (shotName === 'start') {
    // Kebun hari pertama yang sudah berbunga penuh — bukan layar judul.
    state.screen = 'play';
    state.season = 0;
    state.day = 1;
    state.coins = 30;
    state.weather = 'cerah';
    state.tomorrow = 'hujan';
    state.tool = 'water';
    state.mira = { ...MIRA_SCENE };
    state.floaters = [{ x: 560, y: 600, text: 'KEBUN SENJA', color: '#4a3220' }];
    fillGarden(state, rng, fullPlan([
      ['selada', [1, 2, 1, 2, 1, 2]],
      ['wortel', [2, 3, 2, 3, 2, 3]],
      ['tomat', [3, 4, 3, 4, 3, 4]],
      ['bunga', [4, 5, 4, 5, 4, 5]],
    ]));
    state.message = 'Kebun Mira sedang berbunga penuh — 4 tanaman, 3 musim, target 200 koin!';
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
    state.mira = { ...MIRA_SCENE };
    state.floaters = [
      { x: 420, y: 600, text: '+16 KOIN', color: '#357a33' },
      { x: 680, y: 600, text: 'SIRAM TERUS! 💧', color: '#2f7fb0' },
    ];
    fillGarden(state, rng, fullPlan([
      ['selada', [2, 1, 2, 0, 2, 1]],
      ['wortel', [3, 1, 2, 0, 3, 2]],
      ['tomat', [2, 3, 1, 4, 2, 3]],
      ['bunga', [3, 1, 2, 4, 1, 3]],
    ]));
    state.message = 'Hari ke-4 Musim Semi — tomat dan bunga matahari tumbuh subur. Siram yang masih kering!';
    return true;
  }

  if (shotName === 'harvest') {
    state.screen = 'play';
    state.season = 0;
    state.day = 6;
    state.coins = 168;
    state.weather = 'cerah';
    state.tomorrow = 'cerah';
    state.tool = 'harvest';
    state.seeds = { selada: 2, wortel: 4, tomat: 1, bunga: 2 };
    state.basket = { selada: 3, wortel: 2, tomat: 4, bunga: 1 };
    state.mira = { ...MIRA_SCENE };
    state.floaters = [{ x: 560, y: 600, text: 'PANEN RAYA! +204 KOIN!', color: '#b85c22' }];
    state.goldenHour = true;
    fillGarden(state, rng, fullPlan([
      ['selada', [2, 2, 2, 2, 2, 2]],
      ['wortel', [3, 3, 3, 3, 3, 3]],
      ['tomat', [4, 4, 4, 4, 4, 4]],
      ['bunga', [5, 5, 5, 5, 5, 5]],
    ]));
    state.message = 'Panen raya! Semua 24 petak matang — klik untuk memanen, lalu Jual Panen.';
    return true;
  }

  // end: momen hujan di musim Panas — bukan layar ringkasan musim.
  state.screen = 'play';
  state.season = 1;
  state.day = 3;
  state.coins = 148;
  state.weather = 'hujan';
  state.tomorrow = 'cerah';
  state.tool = 'water';
  state.seeds = { selada: 2, wortel: 2, tomat: 2, bunga: 3 };
  state.basket = { selada: 0, wortel: 0, tomat: 0, bunga: 0 };
  state.mira = { ...MIRA_SCENE };
  state.rainbow = true;
  state.floaters = [{ x: 560, y: 600, text: 'HUJAN GRATIS! 💧', color: '#2f7fb0' }];
  fillGarden(state, rng, fullPlan([
    ['selada', [2, 1, 2, 1, 2, 1]],
    ['wortel', [2, 3, 1, 2, 3, 2]],
    ['tomat', [3, 2, 3, 2, 3, 2]],
    ['bunga', [4, 2, 3, 4, 2, 3]],
  ]));
  state.message = 'Hujan menyiram semua petak gratis! Hemat air, tanaman tumbuh subur.';
  return true;
}

export function matureCount(state) {
  return state.plots.filter((p) => p.crop && isMature(p)).length;
}

export { emptyPlot };
