// Kebun Senja — every tuning number, crop, season and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, in seconds. */
export const STEP = 1 / 60;

/** Four crops. days = days to mature when watered; bonusSeason names the
 * season that pays double for this crop, so planting is a real choice. */
export const CROPS = {
  lettuce:   { id: 'lettuce',   name: 'Selada',    emoji: '🥬', days: 2, seedCost: 3,  sell: 8,  bonusSeason: 'spring', color: '#5fbf4a', fruit: '#7ed957' },
  carrot:    { id: 'carrot',    name: 'Wortel',    emoji: '🥕', days: 3, seedCost: 5,  sell: 14, bonusSeason: 'autumn', color: '#e07b39', fruit: '#ff8c42' },
  tomato:    { id: 'tomato',    name: 'Tomat',     emoji: '🍅', days: 4, seedCost: 8,  sell: 24, bonusSeason: 'summer', color: '#d63c2f', fruit: '#ff5340' },
  sunflower: { id: 'sunflower', name: 'Bunga Matahari', emoji: '🌻', days: 5, seedCost: 10, sell: 32, bonusSeason: 'summer', color: '#f2b705', fruit: '#ffd93b' },
};
export const CROP_ORDER = ['lettuce', 'carrot', 'tomato', 'sunflower'];

/** Three seasons, 7 days each. The season's bonus crop sells for double. */
export const SEASONS = [
  { id: 'spring', name: 'Musim Semi',  days: 7, bonusCrop: 'lettuce',   sky: ['#ffd9a0', '#ffeecf'], hill: '#8fce6e' },
  { id: 'summer', name: 'Musim Panas', days: 7, bonusCrop: 'sunflower', sky: ['#ffb877', '#ffe3a3'], hill: '#6db85a' },
  { id: 'autumn', name: 'Musim Gugur', days: 7, bonusCrop: 'carrot',    sky: ['#f7a072', '#f9d976'], hill: '#c98f4e' },
];
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 3;
export const GOAL_COINS = 200;
export const START_COINS = 30;
export const START_SEEDS = { lettuce: 4, carrot: 3, tomato: 2, sunflower: 1 };

/** Weather: rain waters every plot, sun dries the soil, clouds are mild. */
export const WEATHER = {
  sunny:  { name: 'Cerah',  emoji: '☀️', dry: 35, rain: 0,  chance: 0.5 },
  cloudy: { name: 'Mendung', emoji: '☁️', dry: 20, rain: 0,  chance: 0.25 },
  rain:   { name: 'Hujan',  emoji: '🌧️', dry: 0,  rain: 70, chance: 0.25 },
};

/** Tools, in toolbar order. Keys 1-4 select them. */
export const TOOLS = [
  { id: 'hoe',     name: 'Cangkul',   emoji: '⛏️', key: '1', hint: 'Klik petak kosong untuk mencangkul tanah' },
  { id: 'seed',    name: 'Benih',     emoji: '🌱', key: '2', hint: 'Pilih benih, klik petak yang sudah dicangkul' },
  { id: 'water',   name: 'Siram',     emoji: '💧', key: '3', hint: 'Klik tanaman untuk menyiram (air bertahan antar hari)' },
  { id: 'harvest', name: 'Panen',     emoji: '🧺', key: '4', hint: 'Klik tanaman matang untuk memanen' },
];

/** Garden layout: 4 beds, each 3 columns x 2 rows of plots. */
export const BEDS = { cols: 3, rows: 2, bedCols: 2, bedRows: 2, plotW: 112, plotH: 92, gapX: 10, gapY: 10, bedGapX: 26, bedGapY: 24, originX: 48, originY: 118 };
export const PLOT_COUNT = 24;

/** Water: a plot needs at least this moisture at day's end to grow. */
export const WATER_NEED = 25;
export const WATER_PER_CAN = 60;
/** A dry plant withers after this many dry days in a row. */
export const WITHER_DAYS = 2;

export const PALETTE = {
  skyTop: '#ffd9a0', skyBottom: '#fff3d6',
  fence: '#a9805a', path: '#e8c890', grass: '#79b657', grassDark: '#5da244',
  soil: '#8a5a33', soilDry: '#b98a5e', soilWet: '#5e3d22', tilled: '#a06a3e',
  panel: '#fff8e7', panelEdge: '#d9a05b', text: '#4a3220', muted: '#8a6d4f',
  gold: '#f2b705', button: '#e07b39', buttonText: '#fff8e7',
  ok: '#3e9e4d', bad: '#d63c2f',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Best-coins key, kept in this browser only. */
export const BEST_KEY = 'kebun-senja.best';
