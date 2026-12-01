// Kebun Senja — tiny sounds, made with the Web Audio API, no files:
// a pop when planting, a splash when watering, a chime when harvesting.
let audio = null;

function ctx() {
  if (audio) return audio;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    audio = AC ? new AC() : null;
  } catch { audio = null; }
  return audio;
}

function tone(freq, dur, type, gain) {
  const ac = ctx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.08, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur);
  } catch { /* sound is optional */ }
}

export function playSound(name) {
  if (name === 'plant') tone(520, 0.12, 'triangle', 0.07);
  else if (name === 'water') { tone(300, 0.18, 'sine', 0.06); setTimeout(() => tone(220, 0.15, 'sine', 0.05), 90); }
  else if (name === 'harvest') { tone(660, 0.1, 'triangle', 0.08); setTimeout(() => tone(880, 0.16, 'triangle', 0.08), 100); }
  else if (name === 'coin') { tone(990, 0.1, 'square', 0.04); setTimeout(() => tone(1320, 0.14, 'square', 0.04), 90); }
  else if (name === 'hoe') tone(180, 0.1, 'sawtooth', 0.05);
  else if (name === 'error') tone(140, 0.15, 'sawtooth', 0.05);
  else if (name === 'day') { tone(440, 0.15, 'sine', 0.06); setTimeout(() => tone(554, 0.15, 'sine', 0.06), 140); setTimeout(() => tone(659, 0.2, 'sine', 0.06), 280); }
}
