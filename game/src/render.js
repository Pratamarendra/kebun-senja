// Kebun Senja — render.js
// Semua yang terlihat di layar digambar di sini dengan canvas 2D:
// langit senja, pagar, bed-bed kebun, tanaman di tiap tahap tumbuh,
// Mira si tukang kebun, panel perkakas/toko/keranjang, dan layar-layar
// (judul, bantuan, ganti musim, selesai). computeZones dipakai input.js
// supaya klik mouse mengenai tombol dan petak yang sama seperti yang
// tergambar.

import {
  BED_COLS,
  BED_ROWS,
  CROPS,
  CROP_ORDER,
  DAYS_PER_SEASON,
  GARDEN,
  GOAL_COINS,
  MESSAGE_BAR,
  PALETTE,
  PANEL,
  SEASON_COUNT,
  TOOLS,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  WEATHERS,
  isBonusCrop,
  seasonOf,
  sellValue,
} from './config.js';
import { basketTotal, basketValue, growthStage, isMature, plotAt } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function plotRect(row, col) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

function toolRect(i) {
  const gap = 8;
  const w = (PANEL.w - gap * (TOOLS.length - 1)) / TOOLS.length;
  return { x: PANEL.x + i * (w + gap), y: PANEL.toolsY, w, h: PANEL.toolsH };
}

function seedRowRect(i) {
  return { x: PANEL.x, y: PANEL.shopY + i * PANEL.shopRowH, w: PANEL.w, h: PANEL.shopRowH - 8 };
}

// Zona klik untuk input.js: petak, perkakas, baris benih, tombol aksi,
// dan tombol utama layar overlay bila ada.
export function computeZones(state) {
  const zones = { plots: [], tools: [], seeds: [], sell: null, endDay: null, overlay: null };
  for (let r = 0; r < BED_ROWS; r += 1) {
    for (let c = 0; c < BED_COLS; c += 1) {
      zones.plots.push({ ...plotRect(r, c), row: r, col: c });
    }
  }
  TOOLS.forEach((tool, i) => zones.tools.push({ ...toolRect(i), tool: tool.id }));
  CROP_ORDER.forEach((id, i) => zones.seeds.push({ ...seedRowRect(i), crop: id }));
  zones.sell = { x: PANEL.x, y: PANEL.buttonsY, w: 214, h: PANEL.buttonsH };
  zones.endDay = { x: PANEL.x + 226, y: PANEL.buttonsY, w: 222, h: PANEL.buttonsH };
  if (state.screen === 'title') zones.overlay = overlayButtonRect('Mulai Berkebun', 'title');
  if (state.screen === 'help') zones.overlay = overlayButtonRect('Tutup', 'help');
  if (state.screen === 'season') zones.overlay = overlayButtonRect('Mulai Musim Baru', 'season');
  if (state.screen === 'over') zones.overlay = overlayButtonRect('Main Lagi', 'over');
  return zones;
}

// Tinggi kartu tiap layar overlay; tombol utama duduk 16px di atas
// bawah kartu, jadi zona klik di computeZones harus menghitung sama.
const OVERLAY_HEIGHTS = { title: 420, help: 430, season: 400, over: 400 };
const OVERLAY_Y = 170;

function overlayHeightFor(screen) {
  return OVERLAY_HEIGHTS[screen] ?? 400;
}

function overlayButtonRect(_label, screen) {
  const w = 260;
  const h = 56;
  return { x: (VIEW_WIDTH - w) / 2, y: OVERLAY_Y + overlayHeightFor(screen) - 72, w, h };
}

// ---- gambar utama -----------------------------------------------------------

export function drawGame(ctx, state) {
  // Urutan gambar penting: langit → kebun → pelangi → rumput/Mira →
  // teks mengambang → kupu-kupu → panel → pesan, supaya tiap lapisan
  // menutupi yang di bawahnya secara alami (mis. Mira menutupi pelangi).
  drawSky(ctx, state);
  drawHeader(ctx, state);
  drawFence(ctx);
  drawGarden(ctx, state);
  drawRainbow(ctx, state);
  drawGrassAndMira(ctx, state);
  drawFloaters(ctx, state);
  drawButterflies(ctx, state);
  drawPanel(ctx, state);
  drawMessageBar(ctx, state);
  if (state.screen === 'title') drawTitleScreen(ctx);
  else if (state.screen === 'help') drawHelpScreen(ctx);
  else if (state.screen === 'season') drawSeasonScreen(ctx, state);
  else if (state.screen === 'over') drawGameOverScreen(ctx, state);
}

function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Glow matahari senja — radial gradient di sekitar matahari.
  const glow = ctx.createRadialGradient(1180, 96, 10, 1180, 96, 180);
  glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
  glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(1000, 0, 280, 276);
  // Matahari senja di kanan atas, awan-awan tipis yang bergeser per hari.
  const sunX = 1180;
  const sunY = 96;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const drift = state.day * 14;
  for (const [cx, cy, s] of [[220 + drift, 84, 1], [560 - drift, 70, 0.8], [980 + drift, 92, 0.9]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30 * s, cy + 5, 36 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.weather === 'hujan') drawRain(ctx);
  // Golden hour (adegan panen): selimut hangat di seluruh langit.
  if (state.goldenHour) {
    ctx.fillStyle = 'rgba(255, 170, 60, 0.08)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
}

function drawRainbow(ctx, state) {
  // Pelangi (adegan hujan) di celah rumput kiri bawah — digambar setelah
  // kebun tapi sebelum Mira, supaya Mira menutupi busurnya secara alami.
  // (Versi sebelumnya di langit kanan atas tertutup panel, tidak terlihat.)
  if (!state.rainbow) return;
  const rcx = 90;
  const rcy = 720;
  const arcs = [
    ['rgba(217, 79, 61, 0.4)', 150],
    ['rgba(242, 183, 5, 0.4)', 136],
    ['rgba(77, 155, 71, 0.4)', 122],
  ];
  for (const [color, r] of arcs) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(rcx, rcy, r, Math.PI, 0);
    ctx.stroke();
  }
}

function drawRain(ctx) {
  ctx.strokeStyle = 'rgba(74, 140, 200, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 137) % VIEW_WIDTH;
    const y = (i * 89) % 640;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 16);
  }
  ctx.stroke();
}

function drawHeader(ctx, state) {
  ctx.fillStyle = PALETTE.header;
  ctx.fillRect(0, 0, VIEW_WIDTH, 66);
  ctx.fillStyle = PALETTE.headerLine;
  ctx.fillRect(0, 66, VIEW_WIDTH, 3);
  text(ctx, '🌻', 18, 44, 30, PALETTE.ink);
  text(ctx, 'KEBUN SENJA', 56, 36, 30, PALETTE.ink, '800');
  // Banner volume — selalu terlihat di semua shot (12px supaya ujungnya
  // tidak menyentuh lingkaran koin di x=352).
  text(ctx, '4 TANAMAN · 3 MUSIM · 21 HARI · TARGET 200 KOIN', 56, 58, 12, PALETTE.inkSoft, '700');
  // Koin dan target.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(352, 32, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98f04';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🪙', 352, 38, 15, '#7a5a00', '700', 'center');
  text(ctx, `${state.coins}`, 374, 42, 26, PALETTE.ink, '800');
  const barX = 420;
  const barW = 128;
  ctx.fillStyle = '#e8dcc3';
  roundRect(ctx, barX, 22, barW, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  const fillW = Math.max(8, Math.min(barW, (barW * state.coins) / GOAL_COINS));
  roundRect(ctx, barX, 22, fillW, 12, 6);
  ctx.fill();
  text(ctx, `Target ${GOAL_COINS} koin`, barX, 54, 12, PALETTE.inkSoft);
  // Kalender musim: 7 kotak hari.
  const season = seasonOf(state);
  text(ctx, `Musim ${season.name} — Hari ${state.day}/${DAYS_PER_SEASON}`, 668, 24, 15, PALETTE.ink, '700', 'center');
  const calW = 7 * 30 + 6 * 5;
  let cx = 668 - calW / 2;
  for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
    const done = d < state.day;
    const today = d === state.day;
    ctx.fillStyle = today ? PALETTE.gold : done ? '#bfe3a8' : '#ffffff';
    ctx.strokeStyle = today ? '#c98f04' : '#cbb98f';
    ctx.lineWidth = today ? 2.5 : 1.5;
    roundRect(ctx, cx, 32, 30, 26, 7);
    ctx.fill();
    ctx.stroke();
    text(ctx, `${d}`, cx + 15, 51, 14, PALETTE.ink, today ? '800' : '600', 'center');
    cx += 35;
  }
  // Cuaca hari ini dan besok.
  const today = WEATHERS[state.weather];
  const next = WEATHERS[state.tomorrow];
  text(ctx, `${today.icon} ${today.label} hari ini`, 992, 26, 14, PALETTE.ink, '700', 'center');
  text(ctx, `Besok: ${next.icon} ${next.label}`, 992, 48, 13, PALETTE.inkSoft, '600', 'center');
  // Musim ke berapa dan bonusnya.
  const bonus = CROPS[season.bonusCrop];
  text(ctx, `Musim ${state.season + 1}/${SEASON_COUNT}`, 1236, 26, 14, PALETTE.ink, '700', 'right');
  text(ctx, `Bonus: ${bonus.emoji} ${bonus.name} ×2`, 1236, 48, 13, PALETTE.greenDark, '700', 'right');
}

function drawFence(ctx) {
  const y = 82;
  ctx.fillStyle = '#b98a5a';
  ctx.fillRect(GARDEN.x, y, BED_COLS * (GARDEN.plotW + GARDEN.gapX) - GARDEN.gapX, 6);
  ctx.fillRect(GARDEN.x, y + 10, BED_COLS * (GARDEN.plotW + GARDEN.gapX) - GARDEN.gapX, 5);
  for (let i = 0; i <= BED_COLS; i += 1) {
    const x = GARDEN.x + i * (GARDEN.plotW + GARDEN.gapX) - 4;
    ctx.fillStyle = '#a87a4e';
    roundRect(ctx, x, y - 6, 9, 26, 3);
    ctx.fill();
  }
}

function drawGarden(ctx, state) {
  for (let r = 0; r < BED_ROWS; r += 1) {
    for (let c = 0; c < BED_COLS; c += 1) {
      drawPlot(ctx, state, r, c);
    }
  }
}

function drawPlot(ctx, state, row, col) {
  const plot = plotAt(state, row, col);
  const rect = plotRect(row, col);
  const hovered = state.hover && state.hover.row === row && state.hover.col === col;
  ctx.fillStyle = plot.tilled ? PALETTE.tilled : PALETTE.plotEmpty;
  ctx.strokeStyle = hovered ? PALETTE.gold : PALETTE.soilDark;
  ctx.lineWidth = hovered ? 3 : 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.stroke();
  // Tekstur tanah deterministik: 3 titik kecil per petak.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 3; i += 1) {
    const hx = (row * 7 + col * 13 + i * 29) % 97;
    const hy = (row * 11 + col * 5 + i * 17) % 89;
    ctx.beginPath();
    ctx.arc(rect.x + 8 + (hx / 97) * (rect.w - 16), rect.y + 8 + (hy / 89) * (rect.h - 16), 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.tilled) {
    // Alur tanah yang dicangkul.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      const y = rect.y + (rect.h * i) / 4;
      ctx.beginPath();
      ctx.moveTo(rect.x + 10, y);
      ctx.lineTo(rect.x + rect.w - 10, y);
      ctx.stroke();
    }
  }
  // Tetes air = petak masih lembap.
  if (plot.moisture > 0) {
    ctx.fillStyle = 'rgba(90,180,235,0.95)';
    for (let i = 0; i < plot.moisture; i += 1) {
      ctx.beginPath();
      ctx.arc(rect.x + 18 + i * 16, rect.y + 16, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (!plot.crop && plot.tilled && !plot.wilted) {
    text(ctx, '+ tanam', rect.x + rect.w / 2, rect.y + rect.h / 2 + 5, 14, 'rgba(255,255,255,0.75)', '600', 'center');
    return;
  }
  if (plot.crop) {
    drawCrop(ctx, plot.crop.id, growthStage(plot), rect, plot.wilted);
  }
  if (plot.wilted) {
    text(ctx, 'LAYU!', rect.x + rect.w / 2, rect.y + 20, 13, '#ffcf8a', '800', 'center');
  } else if (plot.crop && isMature(plot)) {
    // Pita emas "PANEN!" di petak yang sudah matang.
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, rect.x + 8, rect.y + 6, 62, 20, 6);
    ctx.fill();
    text(ctx, 'PANEN!', rect.x + 39, rect.y + 21, 12, '#5a3a00', '800', 'center');
  }
}

// Tanaman digambar dari bentuk dasar: kecambah, semak, lalu buah/bunga
// khas tiap tanaman saat matang. Layu = cokelat dan terkulai.
function drawCrop(ctx, cropId, stage, rect, wilted) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 16;
  const crop = CROPS[cropId];
  const leaf = wilted ? '#8a6a3a' : crop.leaf;
  const dark = wilted ? '#6b4e28' : crop.leafDark;
  const fruit = wilted ? '#7a5a30' : crop.fruit;
  ctx.lineCap = 'round';
  if (stage === 2) {
    // Bayangan lembut di bawah tanaman yang sudah besar.
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(cx, base + 4, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 0) {
    // Kecambah: dua daun kecil di atas batang pendek.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 16);
    ctx.stroke();
    leafShape(ctx, cx - 8, base - 18, 10, 6, -0.5, leaf);
    leafShape(ctx, cx + 8, base - 18, 10, 6, 0.5, leaf);
    return;
  }
  if (cropId === 'bunga') {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - (stage === 2 ? 52 : 34));
    ctx.stroke();
    leafShape(ctx, cx - 12, base - 18, 14, 7, -0.6, leaf);
    leafShape(ctx, cx + 12, base - 26, 14, 7, 0.6, leaf);
    if (stage === 2) {
      const fy = base - 58;
      ctx.fillStyle = fruit;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 15, fy + Math.sin(a) * 15, 9, 6, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7a4a1e';
      ctx.beginPath();
      ctx.arc(cx, fy, 11, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(cx, base - 40, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (cropId === 'wortel') {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, base - 12);
      ctx.lineTo(cx + dx * 1.6, base - 30);
      ctx.stroke();
    }
    if (stage === 2) {
      // Ujung wortel oranye menyembul dari tanah.
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.moveTo(cx - 9, base - 12);
      ctx.lineTo(cx + 9, base - 12);
      ctx.lineTo(cx, base + 6);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  // Selada dan tomat: semak daun, lalu buahnya saat matang.
  const r = stage === 2 ? 26 : 17;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(cx - r * 0.55, base - r * 0.55, r * 0.75, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.55, base - r * 0.55, r * 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.arc(cx, base - r * 0.5, r, 0, Math.PI * 2);
  ctx.fill();
  if (stage === 2 && cropId === 'tomat') {
    ctx.fillStyle = fruit;
    for (const [dx, dy] of [[-12, -14], [10, -20], [2, -8]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base + dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 2 && cropId === 'selada') {
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.arc(cx - 8, base - 26, 6, 0, Math.PI * 2);
    ctx.arc(cx + 10, base - 22, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function leafShape(ctx, x, y, w, h, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGrassAndMira(ctx, state) {
  // Bukit rumput di bawah kebun.
  ctx.fillStyle = PALETTE.grass;
  ctx.beginPath();
  ctx.moveTo(0, 700);
  ctx.quadraticCurveTo(320, 640, 640, 688);
  ctx.quadraticCurveTo(960, 730, VIEW_WIDTH, 676);
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.lineTo(0, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.grassDark;
  ctx.beginPath();
  ctx.ellipse(180, 792, 220, 26, 0, 0, Math.PI * 2);
  ctx.ellipse(1080, 796, 260, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  drawMira(ctx, state);
}

function drawMira(ctx, state) {
  // Posisi/skala dari adegan (state.mira) atau default pojok kiri bawah.
  const m = state.mira ?? { x: 92, y: 700, scale: 1 };
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.scale(m.scale, m.scale);
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(0, 46, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kaki dan baju.
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(-13, 22, 10, 24);
  ctx.fillRect(3, 22, 10, 24);
  ctx.fillStyle = PALETTE.green;
  roundRect(ctx, -18, -6, 36, 32, 8);
  ctx.fill();
  // Lengan memegang gembor.
  ctx.strokeStyle = PALETTE.greenDark;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(14, 4);
  ctx.lineTo(34, 12);
  ctx.stroke();
  // Gembor biru di tangan — "watering can in hand".
  ctx.fillStyle = PALETTE.blue;
  roundRect(ctx, 30, 2, 30, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#2f7fb0';
  ctx.fillRect(56, 6, 14, 6);
  ctx.fillStyle = '#7cc4ec';
  ctx.beginPath();
  ctx.arc(72, 12, 5, 0, Math.PI * 2);
  ctx.fill();
  // Tetesan air saat perkakas Siram aktif.
  if (state.tool === 'water') {
    ctx.fillStyle = 'rgba(90,180,235,0.95)';
    for (const [dx, dy] of [[78, 26], [86, 34], [72, 38]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Kepala dan topi jerami.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -16, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b96f';
  ctx.beginPath();
  ctx.ellipse(0, -24, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a44f';
  ctx.beginPath();
  ctx.arc(0, -26, 11, Math.PI, 0);
  ctx.fill();
  text(ctx, 'Mira si Tukang Kebun', 84, -8, 14, PALETTE.ink, '700');
  const toolName = TOOLS.find((t) => t.id === state.tool)?.name ?? '';
  text(ctx, state.tool === 'water' ? 'menyiram 💧' : `memegang ${toolName}`, 84, 12, 13, PALETTE.inkSoft);
  ctx.restore();
}

function drawFloaters(ctx, state) {
  // Teks feedback mengambang (deterministik, dari adegan): tebal dengan
  // bayangan offset supaya terbaca di atas langit/rumput.
  const floaters = state.floaters ?? [];
  for (const f of floaters) {
    ctx.save();
    ctx.font = '800 28px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(74, 50, 32, 0.5)';
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 0;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawButterflies(ctx, state) {
  // Dua kupu-kupu di rumput — posisi deterministik dari hari; tidak ada
  // saat hujan. Dijauhkan dari Mira (x~200) dan teks mengambang (y=600).
  if (state.weather === 'hujan') return;
  const spots = [
    [70 + state.day * 10, 680, '#f08a24'],
    [750 - state.day * 10, 680, '#9b7ede'],
  ];
  for (const [bx, by, color] of spots) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(bx - 6, by, 7, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(bx + 6, by, 7, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3220';
    ctx.beginPath();
    ctx.ellipse(bx, by, 2.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPanel(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, 612, 16);
  ctx.fill();
  ctx.stroke();
  text(ctx, '🧰 Perkakas (tombol 1-4)', PANEL.x + 16, PANEL.toolsY - 10, 15, PALETTE.ink, '700');
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#ffe3b3' : '#ffffff';
    ctx.strokeStyle = active ? PALETTE.accent : '#d9c4a3';
    ctx.lineWidth = active ? 2.5 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.stroke();
    text(ctx, tool.emoji, r.x + r.w / 2, r.y + 24, 20, PALETTE.ink, '700', 'center');
    text(ctx, tool.name, r.x + r.w / 2, r.y + 46, 13, PALETTE.ink, '700', 'center');
  });
  text(ctx, '🌱 Toko Benih (klik untuk beli / pilih)', PANEL.x + 16, PANEL.shopY - 10, 15, PALETTE.ink, '700');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const r = seedRowRect(i);
    const selected = state.seed === id;
    const bonus = isBonusCrop(state, id);
    ctx.fillStyle = selected ? '#e6f5d8' : '#ffffff';
    ctx.strokeStyle = selected ? PALETTE.green : '#d9c4a3';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.stroke();
    text(ctx, crop.emoji, r.x + 14, r.y + 32, 22, PALETTE.ink);
    text(ctx, `${crop.name} — ${crop.growDays} hari`, r.x + 48, r.y + 22, 14, PALETTE.ink, '700');
    const price = `Benih ${crop.seedCost} koin · Jual ${sellValue(state, id)} koin${bonus ? ' ×2' : ''}`;
    text(ctx, price, r.x + 48, r.y + 42, 12, bonus ? PALETTE.greenDark : PALETTE.inkSoft);
    text(ctx, `×${state.seeds[id]}`, r.x + r.w - 16, r.y + 32, 16, PALETTE.ink, '800', 'right');
  });
  text(ctx, '🧺 Keranjang Panen', PANEL.x + 16, PANEL.basketY - 8, 15, PALETTE.ink, '700');
  const chips = CROP_ORDER.filter((id) => state.basket[id] > 0);
  if (chips.length === 0) {
    text(ctx, 'Belum ada tanaman matang!', PANEL.x + 16, PANEL.basketY + 24, 13, PALETTE.inkSoft);
  } else {
    let bx = PANEL.x + 16;
    for (const id of chips) {
      const label = `${CROPS[id].emoji} ×${state.basket[id]}`;
      text(ctx, label, bx, PANEL.basketY + 24, 15, PALETTE.ink, '700');
      bx += 64;
    }
    text(ctx, `= ${basketValue(state)} koin`, bx + 8, PANEL.basketY + 24, 14, PALETTE.greenDark, '800');
  }
  // Tombol aksi.
  const sell = { x: PANEL.x, y: PANEL.buttonsY, w: 214, h: PANEL.buttonsH };
  const end = { x: PANEL.x + 226, y: PANEL.buttonsY, w: 222, h: PANEL.buttonsH };
  ctx.fillStyle = basketTotal(state) > 0 ? PALETTE.green : '#9db894';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 12);
  ctx.fill();
  text(ctx, '💰 Jual Panen', sell.x + sell.w / 2, sell.y + 35, 16, '#ffffff', '800', 'center');
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, end.x, end.y, end.w, end.h, 12);
  ctx.fill();
  text(ctx, '🌙 Akhiri Hari (Spasi)', end.x + end.w / 2, end.y + 35, 16, '#ffffff', '800', 'center');
  const hint = TOOLS.find((t) => t.id === state.tool)?.hint ?? '';
  text(ctx, `💡 ${hint} (air bertahan antar hari)`, PANEL.x + 16, PANEL.buttonsY + 82, 13, PALETTE.inkSoft);
  text(ctx, 'Tombol: 1-4 perkakas · Q/W/E/R benih · H bantuan', PANEL.x + 16, PANEL.buttonsY + 104, 13, PALETTE.inkSoft);
}

function drawMessageBar(ctx, state) {
  ctx.fillStyle = 'rgba(255,250,238,0.96)';
  ctx.strokeStyle = '#e0cba6';
  ctx.lineWidth = 1.5;
  roundRect(ctx, MESSAGE_BAR.x, MESSAGE_BAR.y, MESSAGE_BAR.w, MESSAGE_BAR.h, 12);
  ctx.fill();
  ctx.stroke();
  text(ctx, state.message, MESSAGE_BAR.x + 18, MESSAGE_BAR.y + 33, 15, PALETTE.ink);
}

// ---- layar overlay ----------------------------------------------------------

function dimBackground(ctx) {
  ctx.fillStyle = 'rgba(74, 50, 32, 0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function overlayCard(ctx, h = 400) {
  const w = 620;
  const x = (VIEW_WIDTH - w) / 2;
  const y = OVERLAY_Y;
  ctx.fillStyle = '#fff8ea';
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
  return { x, y, w, h };
}

function overlayButton(ctx, label, screen) {
  const r = overlayButtonRect(label, screen);
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  text(ctx, label, r.x + r.w / 2, r.y + 36, 18, '#ffffff', '800', 'center');
}

function drawTitleScreen(ctx) {
  dimBackground(ctx);
  const card = overlayCard(ctx, OVERLAY_HEIGHTS.title);
  text(ctx, '🌻 KEBUN SENJA 🌻', VIEW_WIDTH / 2, card.y + 64, 40, PALETTE.ink, '800', 'center');
  text(ctx, 'Taman bermain berkebun', VIEW_WIDTH / 2, card.y + 100, 18, PALETTE.inkSoft, '600', 'center');
  const lines = [
    '⛏️ Cangkul tanah · 🌱 Tanam benih · 💧 Siram tiap hari · 🧺 Panen saat matang',
    '🌧️ Hujan menyiram gratis — matahari mengeringkan tanah.',
    '💧 Air & tanah bertahan antar hari. Tanaman layu setelah 2 hari kering.',
    '⭐ Tanaman bonus musim terjual 2x lipat — pilih yang tepat!',
    '🎯 Target: kumpulkan 200 koin dalam 21 hari (3 musim).',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, VIEW_WIDTH / 2, card.y + 150 + i * 30, 15, PALETTE.ink, '600', 'center');
  });
  text(ctx, 'Klik untuk mulai berkebun. Tombol 1-4 ganti perkakas, Spasi akhiri hari.', VIEW_WIDTH / 2, card.y + 316, 14, PALETTE.inkSoft, '600', 'center');
  overlayButton(ctx, '▶ Mulai Berkebun', 'title');
}

function drawHelpScreen(ctx) {
  dimBackground(ctx);
  const card = overlayCard(ctx, OVERLAY_HEIGHTS.help);
  text(ctx, '❓ Cara Bermain', VIEW_WIDTH / 2, card.y + 56, 32, PALETTE.ink, '800', 'center');
  const lines = [
    '1  Cangkul — siapkan petak kosong sebelum menanam.',
    '2  Benih — tanam benih yang dipilih (Q/W/E/R).',
    '3  Siram — tanaman hanya tumbuh kalau tanahnya basah.',
    '4  Panen — petik tanaman berlabel PANEN! lalu Jual Panen.',
    '',
    '🌧️ Hujan menyiram semua petak gratis. ☀️ Cerah mengeringkan tanah.',
    '🥀 Tanaman layu setelah 2 hari kering — bersihkan dengan Cangkul.',
    '⭐ Tiap musim satu tanaman bonus: harga jualnya 2x lipat!',
    '🎯 Target: 200 koin dalam 21 hari (3 musim × 7 hari).',
    'Spasi — akhiri hari. H — tutup bantuan ini.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, VIEW_WIDTH / 2, card.y + 104 + i * 28, 15, PALETTE.ink, '600', 'center');
  });
  overlayButton(ctx, 'Tutup', 'help');
}

function drawSeasonScreen(ctx, state) {
  dimBackground(ctx);
  const card = overlayCard(ctx, OVERLAY_HEIGHTS.season);
  const season = seasonOf(state);
  text(ctx, `${season.icon} Musim ${season.name} Tiba!`, VIEW_WIDTH / 2, card.y + 64, 36, PALETTE.ink, '800', 'center');
  text(ctx, state.seasonNote, VIEW_WIDTH / 2, card.y + 120, 16, PALETTE.ink, '600', 'center');
  text(ctx, `Koinmu: ${state.coins} / ${GOAL_COINS}. Terus tanam dan siram!`, VIEW_WIDTH / 2, card.y + 158, 16, PALETTE.ink, '600', 'center');
  text(ctx, 'Tanah dan air di petakmu tetap tersimpan antar musim.', VIEW_WIDTH / 2, card.y + 196, 15, PALETTE.inkSoft, '600', 'center');
  overlayButton(ctx, '🌱 Mulai Musim Baru', 'season');
}

function drawGameOverScreen(ctx, state) {
  dimBackground(ctx);
  const card = overlayCard(ctx, OVERLAY_HEIGHTS.over);
  const won = state.result?.won;
  text(ctx, won ? '🎉 Panen Raya!' : '🌙 Musim Berakhir', VIEW_WIDTH / 2, card.y + 64, 36, PALETTE.ink, '800', 'center');
  text(
    ctx,
    won
      ? `Target tercapai — ${state.coins} koin dalam 21 hari!`
      : `Waktu habis — ${state.coins} dari ${GOAL_COINS} koin.`,
    VIEW_WIDTH / 2,
    card.y + 120,
    17,
    PALETTE.ink,
    '700',
    'center',
  );
  text(
    ctx,
    `Menanam ${state.stats.planted} tanaman · memanen ${state.stats.harvested} · mendapat ${state.stats.earned} koin dari jualan.`,
    VIEW_WIDTH / 2,
    card.y + 158,
    15,
    PALETTE.inkSoft,
    '600',
    'center',
  );
  text(ctx, won ? 'Kebun Senja milik Mira jadi kebun paling subur!' : 'Coba lagi — kali ini tanam lebih banyak tanaman bonus!', VIEW_WIDTH / 2, card.y + 196, 15, PALETTE.ink, '600', 'center');
  overlayButton(ctx, '↻ Main Lagi', 'over');
}
