// Kebun Senja — random.js
// Angka acak yang bisa diulang: satu generator kecil (mulberry32) yang
// diberi seed, jadi cuaca dan adegan screenshot selalu sama untuk seed
// yang sama. Tidak ada ketergantungan pada Math.random di logika game.

export function makeRng(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Bilangan bulat dari min sampai max (inklusif) dari generator rng.
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// Ambil satu elemen acak dari daftar.
export function pickOne(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Acak urutan salinan daftar (Fisher-Yates) tanpa mengubah aslinya.
export function shuffled(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

// Cuaca besok: hujan lebih jarang daripada cerah/mendung.
export function rollWeather(rng) {
  const roll = rng();
  if (roll < 0.28) return 'hujan';
  if (roll < 0.58) return 'mendung';
  return 'cerah';
}
