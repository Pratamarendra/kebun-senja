// Kebun Senja — config.js
// Satu tempat untuk semua angka dan aturan main yang bisa disetel:
// ukuran layar, palet senja, daftar tanaman, musim, perkakas, dan ekonomi.
// File lain (world, render, input) hanya membaca dari sini, jadi mengubah
// aturan main cukup di sini tanpa menyentuh logika atau gambar.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

export const GOAL_COINS = 200;
export const START_COINS = 30;
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 3;
export const BED_ROWS = 4;
export const BED_COLS = 6;
export const WILT_AFTER_DRY_DAYS = 2;
export const MAX_MOISTURE = 2;

// Palet senja: langit hangat, tanah cokelat, rumput hijau lembut.
export const PALETTE = {
  skyTop: '#ffd9a0',
  skyBottom: '#ffeecf',
  header: '#fff6e3',
  headerLine: '#e8b96f',
  ink: '#4a3220',
  inkSoft: '#7a5a3a',
  soilDark: '#5d3a1e',
  soil: '#7a4e28',
  soilLight: '#96683a',
  tilled: '#8a5a30',
  plotEmpty: '#a97a48',
  grass: '#8fbf6a',
  grassDark: '#6da34e',
  panel: '#fff8ea',
  panelLine: '#e0a866',
  accent: '#e07b39',
  accentDark: '#b85c22',
  green: '#4d9b47',
  greenDark: '#357a33',
  gold: '#f2b705',
  blue: '#4aa8dd',
  red: '#d94f3d',
};

// Tanaman: tiap tanaman punya jadwal tumbuh dan harga sendiri.
// sellPrice = harga jual dasar per buah; musim bonus menggandakannya.
export const CROPS = {
  selada: {
    id: 'selada',
    name: 'Selada',
    key: 'Q',
    emoji: '🥬',
    growDays: 2,
    seedCost: 3,
    sellPrice: 8,
    leaf: '#79c94f',
    leafDark: '#4f9e35',
    fruit: '#a5e075',
  },
  wortel: {
    id: 'wortel',
    name: 'Wortel',
    key: 'W',
    emoji: '🥕',
    growDays: 3,
    seedCost: 5,
    sellPrice: 14,
    leaf: '#5fb84a',
    leafDark: '#3e8f33',
    fruit: '#f08a24',
  },
  tomat: {
    id: 'tomat',
    name: 'Tomat',
    key: 'E',
    emoji: '🍅',
    growDays: 4,
    seedCost: 8,
    sellPrice: 24,
    leaf: '#4da34a',
    leafDark: '#357a33',
    fruit: '#e0492f',
  },
  bunga: {
    id: 'bunga',
    name: 'Bunga Matahari',
    key: 'R',
    emoji: '🌻',
    growDays: 5,
    seedCost: 10,
    sellPrice: 32,
    leaf: '#6db84e',
    leafDark: '#4a8f35',
    fruit: '#f7c531',
  },
};

export const CROP_ORDER = ['selada', 'wortel', 'tomat', 'bunga'];

// Musim: nama, tanaman bonus musim itu, dan warna aksen kalendernya.
export const SEASONS = [
  { name: 'Semi', bonusCrop: 'selada', tint: '#7ec850', icon: '🌱' },
  { name: 'Panas', bonusCrop: 'wortel', tint: '#f2a541', icon: '☀️' },
  { name: 'Gugur', bonusCrop: 'bunga', tint: '#d97b4f', icon: '🍂' },
];

// Perkakas: urutan tombol 1-4.
export const TOOLS = [
  { id: 'hoe', name: 'Cangkul', key: '1', emoji: '⛏️', hint: 'Cangkul petak kosong' },
  { id: 'seed', name: 'Benih', key: '2', emoji: '🌱', hint: 'Tanam benih terpilih' },
  { id: 'water', name: 'Siram', key: '3', emoji: '💧', hint: 'Siram petak yang kering' },
  { id: 'harvest', name: 'Panen', key: '4', emoji: '🧺', hint: 'Panen tanaman yang matang' },
];

// Cuaca: hujan menyiram semua petak gratis; cerah mengeringkan tanah.
export const WEATHERS = {
  cerah: { label: 'Cerah', icon: '☀️', rain: false },
  mendung: { label: 'Mendung', icon: '☁️', rain: false },
  hujan: { label: 'Hujan', icon: '🌧️', rain: true },
};

// Geometri kebun: petak-petak bed di sisi kiri layar.
export const GARDEN = {
  x: 24,
  y: 104,
  plotW: 118,
  plotH: 106,
  gapX: 10,
  gapY: 10,
};

// Panel kanan: perkakas, toko benih, keranjang panen, tombol aksi.
export const PANEL = {
  x: 808,
  y: 88,
  w: 448,
  toolsY: 128,
  toolsH: 58,
  shopY: 222,
  shopRowH: 58,
  basketY: 486,
  buttonsY: 566,
  buttonsH: 54,
};

export const MESSAGE_BAR = { x: 24, y: 716, w: 1232, h: 52 };

// Benih awal di inventaris Mira.
export const START_SEEDS = { selada: 3, wortel: 2, tomat: 2, bunga: 1 };

export function cropByKey(key) {
  return CROP_ORDER.map((id) => CROPS[id]).find((c) => c.key === key) ?? null;
}

export function seasonOf(state) {
  return SEASONS[state.season] ?? SEASONS[0];
}

export function isBonusCrop(state, cropId) {
  return seasonOf(state).bonusCrop === cropId;
}

export function sellValue(state, cropId) {
  const crop = CROPS[cropId];
  return isBonusCrop(state, cropId) ? crop.sellPrice * 2 : crop.sellPrice;
}
