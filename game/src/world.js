// Kebun Senja — the garden simulation. No drawing here, only rules:
// till, plant, water, harvest, sell, weather, seasons and the day cycle.
// Water and tilled soil carry between days; a plant grows at the end of
// a day only when its plot is wet enough, and withers after two dry days.
import {
  CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, SEASON_COUNT, GOAL_COINS,
  START_COINS, START_SEEDS, WEATHER, WATER_NEED, WATER_PER_CAN, WITHER_DAYS,
  PLOT_COUNT, BEDS,
} from './config.js';
import { makeRng, pick } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DAYEND = 'dayend';
export const SCREEN_SEASONEND = 'seasonend';
export const SCREEN_GAMEOVER = 'gameover';

/** A fresh plot: untilled, empty, dry. */
export function newPlot() {
  return { tilled: false, crop: null, growth: 0, water: 0, dryDays: 0, withered: false, born: 0 };
}

/** A fresh world. `seed` drives the weather rolls. */
export function newWorld(seed) {
  const rng = makeRng(seed || 20261202);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) plots.push(newPlot());
  return {
    rng, seed: seed || 20261202,
    screen: SCREEN_TITLE,
    day: 1, seasonIndex: 0,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: { lettuce: 0, carrot: 0, tomato: 0, sunflower: 0 },
    sold: { lettuce: 0, carrot: 0, tomato: 0, sunflower: 0 },
    tool: 'water', selectedCrop: 'lettuce',
    plots,
    weather: 'sunny', forecast: 'cloudy',
    message: 'Selamat datang di Kebun Senja! Cangkul tanah, tanam benih, siram setiap hari.',
    daySummary: null,
    seasonSummary: null,
    earnedToday: 0, harvestedToday: 0, grownToday: 0,
    best: 0,
    particles: [],
    hoverPlot: -1, mouseX: 0, mouseY: 0,
    time: 0,
  };
}

export function seasonOf(world) { return SEASONS[world.seasonIndex]; }
export function dayInSeason(world) { return ((world.day - 1) % DAYS_PER_SEASON) + 1; }
export function totalDays() { return DAYS_PER_SEASON * SEASON_COUNT; }
export function isLastDay(world) { return world.day >= totalDays(); }

/** Plot `i`'s rectangle on the 1280x720 field. Plots live in 4 beds
 * (2x2), each bed 3 columns x 2 rows; `i` runs bed by bed. */
export function plotRect(i) {
  const bed = Math.floor(i / 6);
  const local = i % 6;
  const col = local % 3;
  const row = Math.floor(local / 3);
  const bedCol = bed % 2;
  const bedRow = Math.floor(bed / 2);
  const bedX = BEDS.originX + bedCol * (BEDS.cols * BEDS.plotW + (BEDS.cols - 1) * BEDS.gapX + BEDS.bedGapX);
  const bedY = BEDS.originY + bedRow * (BEDS.rows * BEDS.plotH + (BEDS.rows - 1) * BEDS.gapY + BEDS.bedGapY);
  return {
    x: bedX + col * (BEDS.plotW + BEDS.gapX),
    y: bedY + row * (BEDS.plotH + BEDS.gapY),
    w: BEDS.plotW, h: BEDS.plotH,
  };
}

/** Growth stage 0-3 of a planted plot (3 = mature, ready to harvest). */
export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  if (plot.growth >= crop.days) return 3;
  return Math.min(2, Math.floor((plot.growth / crop.days) * 3));
}

export function isMature(plot) {
  return !!plot.crop && plot.growth >= CROPS[plot.crop].days;
}

/** Sell price of one crop, doubled when it is the current season's bonus. */
export function sellPrice(world, cropId) {
  const base = CROPS[cropId].sell;
  return seasonOf(world).bonusCrop === cropId ? base * 2 : base;
}

/** Coins earned from selling one harvested crop. */
function burst(world, x, y, text, color) {
  world.particles.push({ x, y, text, color, life: 1 });
}

/** Apply the selected tool to plot `i`. Returns true when something happened. */
export function useTool(world, i) {
  const plot = world.plots[i];
  const rect = plotRect(i);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  if (world.tool === 'hoe') {
    if (plot.crop) { world.message = 'Tanaman masih tumbuh di sini — panen dulu sebelum mencangkul.'; return false; }
    if (plot.tilled) { world.message = 'Tanah ini sudah dicangkul.'; return false; }
    plot.tilled = true;
    burst(world, cx, cy, '⛏️', '#8a6d4f');
    world.message = 'Tanah dicangkul. Sekarang tanam benih di petak ini.';
    return true;
  }
  if (world.tool === 'seed') {
    if (!plot.tilled) { world.message = 'Cangkul dulu petak ini sebelum menanam.'; return false; }
    if (plot.crop) { world.message = 'Petak ini sudah ditanami.'; return false; }
    const crop = world.selectedCrop;
    if (world.seeds[crop] <= 0) { world.message = `Benih ${CROPS[crop].name} habis — beli di toko benih.`; return false; }
    world.seeds[crop]--;
    plot.crop = crop; plot.growth = 0; plot.dryDays = 0; plot.withered = false; plot.born = world.day;
    burst(world, cx, cy, '🌱', '#5fbf4a');
    world.message = `${CROPS[crop].name} ditanam — siram setiap hari supaya tumbuh ${CROPS[crop].days} hari.`;
    return true;
  }
  if (world.tool === 'water') {
    if (!plot.tilled && !plot.crop) { world.message = 'Tidak ada yang perlu disiram di sini.'; return false; }
    if (plot.water >= 100) { world.message = 'Tanah ini sudah basah kuyup.'; return false; }
    plot.water = Math.min(100, plot.water + WATER_PER_CAN);
    plot.dryDays = 0;
    burst(world, cx, cy, '💧', '#4fc3f7');
    world.message = plot.crop ? `${CROPS[plot.crop].name} disiram — airnya bertahan sampai besok.` : 'Tanah disiram.';
    return true;
  }
  if (world.tool === 'harvest') {
    if (!plot.crop) { world.message = 'Tidak ada tanaman di petak ini.'; return false; }
    if (!isMature(plot)) { world.message = `${CROPS[plot.crop].name} belum matang — tunggu ${CROPS[plot.crop].days - plot.growth} hari lagi.`; return false; }
    const crop = plot.crop;
    world.harvest[crop]++;
    world.harvestedToday++;
    plot.crop = null; plot.growth = 0; plot.withered = false; plot.dryDays = 0;
    burst(world, cx, cy, `+1 ${CROPS[crop].emoji}`, '#f2b705');
    world.message = `${CROPS[crop].name} dipanen! Jual di pasar (tombol Jual Panen) seharga ${sellPrice(world, crop)} koin${seasonOf(world).bonusCrop === crop ? ' — BONUS MUSIM x2!' : ''}.`;
    return true;
  }
  return false;
}

/** Buy one seed of `cropId` when the player can afford it. */
export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.coins < crop.seedCost) { world.message = `Koin tidak cukup untuk benih ${crop.name} (${crop.seedCost} koin).`; return false; }
  world.coins -= crop.seedCost;
  world.seeds[cropId]++;
  world.selectedCrop = cropId;
  world.message = `Beli 1 benih ${crop.name} (${crop.seedCost} koin).`;
  return true;
}

/** Sell everything in the harvest basket. */
export function sellHarvest(world) {
  let total = 0; let count = 0;
  for (const id of CROP_ORDER) {
    const n = world.harvest[id];
    if (n > 0) { total += n * sellPrice(world, id); count += n; world.sold[id] += n; world.harvest[id] = 0; }
  }
  if (count === 0) { world.message = 'Keranjang panen kosong — panen dulu tanaman yang sudah matang.'; return false; }
  world.coins += total;
  world.earnedToday += total;
  world.message = `Terjual ${count} hasil panen — dapat ${total} koin!`;
  return true;
}

/** Roll tomorrow's weather from the seeded rng. */
function rollWeather(world) {
  const r = world.rng();
  if (r < WEATHER.sunny.chance) return 'sunny';
  if (r < WEATHER.sunny.chance + WEATHER.cloudy.chance) return 'cloudy';
  return 'rain';
}

/** End the day: plants grow when wet, soil dries, weather changes. */
export function endDay(world) {
  let grown = 0; let withered = 0;
  const w = WEATHER[world.weather];
  for (const plot of world.plots) {
    if (!plot.crop) {
      // Bare tilled soil still dries out.
      plot.water = Math.max(0, plot.water - w.dry);
      continue;
    }
    if (w.rain > 0) plot.water = Math.min(100, plot.water + w.rain);
    if (plot.water >= WATER_NEED) {
      plot.growth++;
      grown++;
      plot.dryDays = 0;
    } else {
      plot.dryDays++;
      if (plot.dryDays >= WITHER_DAYS) {
        plot.withered = true;
        withered++;
      }
    }
    plot.water = Math.max(0, plot.water - w.dry);
  }
  world.grownToday = grown;
  const earned = world.earnedToday;
  const harvested = world.harvestedToday;
  world.daySummary = {
    day: world.day, season: seasonOf(world).name, weather: WEATHER[world.weather].name,
    grown, withered, harvested, earned,
    nextWeather: WEATHER[world.forecast].name,
  };
  world.earnedToday = 0; world.harvestedToday = 0;
  if (isLastDay(world)) {
    world.seasonSummary = { coins: world.coins, goal: GOAL_COINS, won: world.coins >= GOAL_COINS };
    world.screen = SCREEN_GAMEOVER;
    return;
  }
  world.day++;
  if (dayInSeason(world) === 1) {
    world.seasonIndex++;
    world.seasonSummary = { coins: world.coins, goal: GOAL_COINS, season: seasonOf(world).name };
    world.screen = SCREEN_SEASONEND;
  } else {
    world.screen = SCREEN_DAYEND;
  }
  world.weather = world.forecast;
  world.forecast = rollWeather(world);
}

/** Advance one animation step (particles, clock). */
export function step(world, dt) {
  world.time += dt;
  for (const p of world.particles) p.life -= dt * 0.9;
  world.particles = world.particles.filter((p) => p.life > 0);
}
