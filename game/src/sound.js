// Kebun Senja — sound.js
// Bunyi-bunyian kecil dari WebAudio, tanpa file suara: satu osilator pendek
// per aksi (tanam, siram, panen, koin, klik, gagal). AudioContext dibuat
// malas — baru saat pemain pertama kali berinteraksi — supaya browser
// tidak memblokir suara sebelum ada gestur.

let audio = null;
let muted = false;

function ensureAudio() {
  if (audio) return audio;
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    audio = new Ctor();
  } catch {
    return null;
  }
  return audio;
}

function tone(freq, dur, type = 'sine', vol = 0.08, when = 0) {
  const ctx = ensureAudio();
  if (!ctx || muted) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const start = ctx.currentTime + when;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  } catch {
    // Suara tidak pernah boleh merusak permainan.
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

// Satu nada pendek untuk klik dan ganti perkakas.
export function playClick() {
  tone(620, 0.07, 'triangle', 0.05);
}

// Nada turun-naik lembut saat benih masuk tanah.
export function playPlant() {
  tone(340, 0.12, 'sine', 0.07);
  tone(520, 0.14, 'sine', 0.06, 0.07);
}

// Gemericik: tiga nada turun cepat seperti tetesan air.
export function playWater() {
  tone(880, 0.09, 'sine', 0.05);
  tone(660, 0.09, 'sine', 0.05, 0.06);
  tone(520, 0.12, 'sine', 0.05, 0.12);
}

// Petikan ceria saat panen berhasil.
export function playHarvest() {
  tone(523, 0.1, 'triangle', 0.07);
  tone(659, 0.1, 'triangle', 0.07, 0.08);
  tone(784, 0.16, 'triangle', 0.07, 0.16);
}

// Dua denting koin saat panen terjual.
export function playCoins() {
  tone(988, 0.09, 'square', 0.035);
  tone(1319, 0.18, 'square', 0.035, 0.09);
}

// Nada rendah pelan untuk aksi yang tidak bisa dilakukan.
export function playDeny() {
  tone(180, 0.14, 'sawtooth', 0.03);
}

// Arpeggio senja saat musim berganti atau permainan selesai.
export function playSeason() {
  [392, 494, 587, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.06, i * 0.11));
}
