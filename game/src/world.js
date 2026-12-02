// Kebun Senja — world.js
// Model permainan dan semua aturannya: petak, tanaman, air, cuaca, musim,
// koin, dan keranjang panen. Tidak ada gambar di sini — file ini hanya
// mengubah state, dan render.js yang menggambarkannya.
//
// Satu petak:
//   { tilled, crop, moisture, dryDays, wilted }
//   crop = null | { id, age }
//   moisture 0..2 bertahan antar hari; tanaman tumbuh hanya saat basah.
//   dryDays menghitung hari kering berturut-turut; layu setelah 2 hari.

import {
  BED_COLS,
  BED_ROWS,
  CROPS,
  CROP_ORDER,
  DAYS_PER_SEASON,
  GOAL_COINS,
  MAX_MOISTURE,
  SEASON_COUNT,
  START_COINS,
  START_SEEDS,
  WILT_AFTER_DRY_DAYS,
  isBonusCrop,
  sellValue,
} from './config.js';
import { rollWeather } from './random.js';

export const PLOT_COUNT = BED_ROWS * BED_COLS;

export function emptyPlot() {
  return { tilled: false, crop: null, moisture: 0, dryDays: 0, wilted: false };
}

export function freshState(rng) {
  const firstWeather = rollWeather(rng);
  const state = {
    screen: 'title', // title | play | help | season | over
    season: 0,
    day: 1,
    coins: START_COINS,
    weather: firstWeather,
    tomorrow: rollWeather(rng),
    tool: 'water',
    seed: 'selada',
    seeds: { ...START_SEEDS },
    basket: { selada: 0, wortel: 0, tomat: 0, bunga: 0 },
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    message: 'Selamat datang di Kebun Senja! Klik "Mulai Berkebun" untuk mulai.',
    hover: null, // { row, col } petak di bawah kursor
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0 },
    result: null, // { won, coins } saat permainan selesai
    seasonNote: '',
    // Bidang adegan untuk screenshot (diisi shots.js, dibaca render.js):
    // floaters = teks feedback, mira = posisi/skala Mira, rainbow/goldenHour
    // = efek suasana. Default-nya kosong agar permainan normal bersih.
    floaters: [], // [{x, y, text, color}] teks feedback mengambang (deterministik, untuk screenshot)
    mira: null, // {x, y, scale} posisi/skala Mira per adegan; null = default
    rainbow: false, // tampilkan pelangi (adegan hujan)
    goldenHour: false, // selimut hangat golden hour (adegan panen)
  };
  return state;
}

export function plotAt(state, row, col) {
  return state.plots[row * BED_COLS + col];
}

export function plotIndex(row, col) {
  return row * BED_COLS + col;
}

export function isMature(plot) {
  if (!plot.crop) return false;
  return plot.crop.age >= CROPS[plot.crop.id].growDays;
}

export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop.id];
  const ratio = plot.crop.age / crop.growDays;
  if (ratio >= 1) return 2;
  if (ratio >= 0.45) return 1;
  return 0;
}

export function basketTotal(state) {
  return CROP_ORDER.reduce((sum, id) => sum + state.basket[id], 0);
}

export function basketValue(state) {
  return CROP_ORDER.reduce((sum, id) => sum + state.basket[id] * sellValue(state, id), 0);
}

// ---- aksi pemain pada satu petak -------------------------------------------

export function useToolOnPlot(state, row, col) {
  const plot = plotAt(state, row, col);
  if (!plot) return;
  if (state.tool === 'hoe') return hoePlot(state, plot);
  if (state.tool === 'seed') return plantSeed(state, plot);
  if (state.tool === 'water') return waterPlot(state, plot);
  if (state.tool === 'harvest') return harvestPlot(state, plot);
}

function hoePlot(state, plot) {
  if (plot.wilted) {
    plot.wilted = false;
    plot.crop = null;
    plot.dryDays = 0;
    state.message = 'Tanaman layu dibersihkan. Petak siap ditanami lagi.';
    return;
  }
  if (plot.crop) {
    state.message = 'Petak ini sudah ada tanamannya — cangkul tidak bisa dipakai di sini.';
    return;
  }
  if (plot.tilled) {
    state.message = 'Petak ini sudah dicangkul. Sekarang tanam benih di petak ini.';
    return;
  }
  plot.tilled = true;
  plot.moisture = 0;
  state.message = 'Tanah dicangkul. Sekarang tanam benih di petak ini.';
}

function plantSeed(state, plot) {
  const crop = CROPS[state.seed];
  if (!plot.tilled) {
    state.message = 'Cangkul dulu petak ini (perkakas 1) sebelum menanam.';
    return;
  }
  if (plot.crop) {
    state.message = `${crop.name} tidak bisa ditanam — petak ini sudah terisi.`;
    return;
  }
  if (state.seeds[state.seed] <= 0) {
    state.message = `Benih ${crop.name} habis! Beli di Toko Benih (klik barisnya).`;
    return;
  }
  state.seeds[state.seed] -= 1;
  plot.crop = { id: state.seed, age: 0 };
  plot.moisture = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  state.stats.planted += 1;
  state.message = `${crop.name} ditanam — siram setiap hari supaya tumbuh ${crop.growDays} hari.`;
}

function waterPlot(state, plot) {
  if (!plot.tilled) {
    state.message = 'Tidak ada yang disiram di sini — cangkul dan tanam dulu.';
    return;
  }
  if (!plot.crop) {
    state.message = 'Petak kosong disiram — tanahnya jadi lembap untuk benih nanti.';
    plot.moisture = MAX_MOISTURE;
    return;
  }
  if (plot.moisture >= MAX_MOISTURE) {
    state.message = 'Tanah ini sudah basah kuyup. Siram lagi besok.';
    return;
  }
  plot.moisture = MAX_MOISTURE;
  plot.dryDays = 0;
  state.stats.watered += 1;
  const crop = CROPS[plot.crop.id];
  state.message = isMature(plot)
    ? `${crop.name} sudah matang — panen dengan perkakas Panen (4)!`
    : `${crop.name} disiram 💧 Air bertahan antar hari.`;
}

function harvestPlot(state, plot) {
  if (!plot.crop) {
    state.message = 'Tidak ada tanaman untuk dipanen di petak ini.';
    return;
  }
  if (plot.wilted) {
    state.message = 'Tanaman ini sudah layu — bersihkan dengan Cangkul (1).';
    return;
  }
  if (!isMature(plot)) {
    const crop = CROPS[plot.crop.id];
    const left = crop.growDays - plot.crop.age;
    state.message = `${crop.name} belum matang — ${left} hari lagi. Siram terus ya!`;
    return;
  }
  const crop = CROPS[plot.crop.id];
  state.basket[plot.crop.id] += 1;
  state.stats.harvested += 1;
  plot.crop = null;
  plot.dryDays = 0;
  plot.moisture = Math.max(0, plot.moisture - 1);
  state.message = `${crop.name} dipanen! Jual di Keranjang Panen untuk dapat koin.`;
}

// ---- toko benih dan jual panen --------------------------------------------

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedCost) {
    state.message = `Koin kurang untuk benih ${crop.name} (${crop.seedCost} koin). Jual panen dulu!`;
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  state.seed = cropId;
  state.message = `Beli 1 benih ${crop.name} (${crop.seedCost} koin). Benih ${crop.name} terpilih.`;
  return true;
}

export function sellBasket(state) {
  const total = basketTotal(state);
  if (total === 0) {
    state.message = 'Keranjang masih kosong — panen tanaman matang dulu.';
    return 0;
  }
  const value = basketValue(state);
  state.coins += value;
  state.stats.earned += value;
  const parts = CROP_ORDER.filter((id) => state.basket[id] > 0)
    .map((id) => `${state.basket[id]}× ${CROPS[id].name}`)
    .join(', ');
  state.basket = { selada: 0, wortel: 0, tomat: 0, bunga: 0 };
  state.message = `Panen terjual: ${parts} — dapat ${value} koin! (${state.coins}/${GOAL_COINS})`;
  return value;
}

// ---- pergantian hari --------------------------------------------------------

// Satu hari berlalu: tanaman tumbuh kalau tanahnya basah, layu kalau kering
// dua hari berturut-turut, lalu cuaca besok ditentukan.
export function endDay(state, rng) {
  if (state.screen !== 'play') return;
  const raining = state.weather === 'hujan';
  for (const plot of state.plots) {
    if (!plot.tilled) continue;
    if (raining) plot.moisture = MAX_MOISTURE;
    if (!plot.crop || plot.wilted) continue;
    if (plot.moisture > 0) {
      plot.crop.age = Math.min(plot.crop.age + 1, CROPS[plot.crop.id].growDays);
      plot.moisture -= 1;
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= WILT_AFTER_DRY_DAYS) {
        plot.wilted = true;
      }
    }
  }
  state.weather = state.tomorrow;
  state.tomorrow = rollWeather(rng);
  if (state.day < DAYS_PER_SEASON) {
    state.day += 1;
    state.message = raining
      ? `Hujan semalam menyiram semua petak gratis! Hari ke-${state.day} musim ${seasonName(state)}.`
      : `Hari ke-${state.day} musim ${seasonName(state)} — siram yang masih kering!`;
    return;
  }
  // Musim selesai: lanjut ke musim berikut, atau permainan berakhir.
  if (state.season < SEASON_COUNT - 1) {
    state.season += 1;
    state.day = 1;
    state.screen = 'season';
    const bonus = CROPS[seasonBonus(state)];
    state.seasonNote = `Musim baru dimulai — tanaman bonus musim ini: ${bonus.emoji} ${bonus.name} (jual 2x lipat!).`;
    state.message = state.seasonNote;
    return;
  }
  state.screen = 'over';
  const won = state.coins >= GOAL_COINS;
  state.result = { won, coins: state.coins };
  state.message = won
    ? `Target tercapai! ${state.coins} koin dalam 21 hari. Kebun Senja panen raya!`
    : `Waktu habis — ${state.coins} dari ${GOAL_COINS} koin. Coba lagi, Mira!`;
}

export function seasonName(state) {
  return ['Semi', 'Panas', 'Gugur'][state.season] ?? 'Semi';
}

export function seasonBonus(state) {
  return ['selada', 'wortel', 'bunga'][state.season] ?? 'selada';
}

export function startPlaying(state) {
  state.screen = 'play';
  state.message = 'Hari ke-1 Musim Semi — cangkul petak, tanam benih, lalu siram!';
}

export function dismissSeason(state) {
  state.screen = 'play';
  state.message = `Hari ke-1 musim ${seasonName(state)} — ${state.seasonNote}`;
}

export function restartGame(state, rng) {
  const fresh = freshState(rng);
  Object.assign(state, fresh);
  state.screen = 'play';
  state.message = 'Kebun baru dimulai! Cangkul, tanam, siram, panen — target 200 koin.';
}
