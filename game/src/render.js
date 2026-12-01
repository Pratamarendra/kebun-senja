// Kebun Senja — every pixel the player sees. Canvas 2D, no images:
// the sky, hills, fence, beds, plants, gardener, HUD, panels and
// overlays are all drawn shapes, so the game loads nothing over the
// network and its screenshots are real renders of its own code.
import { FIELD, CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, GOAL_COINS, TOOLS, WEATHER, PALETTE, FONT } from './config.js';
import { seasonOf, dayInSeason, plotRect, growthStage, isMature, sellPrice } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DAYEND = 'dayend';
export const SCREEN_SEASONEND = 'seasonend';
export const SCREEN_GAMEOVER = 'gameover';

/** Clickable rectangles, rebuilt every frame for input.js. */
export const hits = { tools: [], crops: [], buttons: {}, plots: [] };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, bold) {
  ctx.fillStyle = color;
  ctx.font = (bold ? 'bold ' : '') + size + 'px ' + FONT;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12);
  ctx.fill(); ctx.stroke();
}

// ---- plants -----------------------------------------------------------
function drawPlant(ctx, cropId, stage, x, y, s, time, withered) {
  const crop = CROPS[cropId];
  ctx.save();
  ctx.translate(x, y);
  if (withered) {
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-6 * s, -8 * s, -10 * s, -4 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6 * s, -8 * s, 10 * s, -2 * s); ctx.stroke();
    ctx.fillStyle = '#8a6d3b'; ctx.font = (16 * s) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('🥀', 0, -14 * s);
    ctx.restore();
    return;
  }
  const sway = Math.sin(time * 2 + x * 0.05) * 0.06;
  ctx.rotate(sway);
  if (stage === 0) {
    ctx.fillStyle = '#7ed957';
    ctx.beginPath(); ctx.ellipse(-4 * s, -4 * s, 3 * s, 5 * s, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4 * s, -4 * s, 3 * s, 5 * s, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5fbf4a';
    ctx.beginPath(); ctx.arc(0, -2 * s, 2.5 * s, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 1) {
    ctx.strokeStyle = '#3e9e4d'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -12 * s); ctx.stroke();
    ctx.fillStyle = '#5fbf4a';
    for (const a of [-0.7, 0, 0.7]) {
      ctx.beginPath(); ctx.ellipse(Math.sin(a) * 7 * s, -12 * s, 4 * s, 7 * s, a, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 2) {
    ctx.fillStyle = cropId === 'carrot' ? '#4da34d' : '#3e9e4d';
    for (const [dx, dy, r] of [[-10, -8, 9], [10, -8, 9], [0, -16, 11], [-5, -4, 8], [6, -4, 8]]) {
      ctx.beginPath(); ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
    if (cropId === 'tomato') { ctx.fillStyle = '#ff8a7a'; ctx.beginPath(); ctx.arc(-6 * s, -10 * s, 4 * s, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(7 * s, -12 * s, 4 * s, 0, Math.PI * 2); ctx.fill(); }
    if (cropId === 'sunflower') { ctx.fillStyle = '#ffd93b'; ctx.beginPath(); ctx.arc(0, -20 * s, 7 * s, 0, Math.PI * 2); ctx.fill(); }
  } else {
    if (cropId === 'lettuce') {
      ctx.fillStyle = '#7ed957';
      for (const [dx, dy, r] of [[-12, -6, 10], [12, -6, 10], [0, -14, 12], [-6, -2, 9], [7, -2, 9]]) { ctx.beginPath(); ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#a8e063'; ctx.beginPath(); ctx.arc(0, -10 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
    } else if (cropId === 'carrot') {
      ctx.fillStyle = '#4da34d';
      for (const a of [-0.9, -0.3, 0.3, 0.9]) { ctx.beginPath(); ctx.ellipse(Math.sin(a) * 10 * s, -16 * s, 4 * s, 11 * s, a, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = crop.fruit; ctx.beginPath(); ctx.moveTo(-7 * s, -6 * s); ctx.lineTo(7 * s, -6 * s); ctx.lineTo(0, 8 * s); ctx.closePath(); ctx.fill();
    } else if (cropId === 'tomato') {
      ctx.strokeStyle = '#3e7d32'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8 * s, -14 * s, -4 * s, -26 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8 * s, -14 * s, 4 * s, -26 * s); ctx.stroke();
      ctx.fillStyle = '#3e9e4d';
      ctx.beginPath(); ctx.ellipse(0, -18 * s, 14 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-9, -12], [9, -12], [0, -22]]) { ctx.beginPath(); ctx.arc(dx * s, dy * s, 6.5 * s, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.strokeStyle = '#3e7d32'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30 * s); ctx.stroke();
      ctx.fillStyle = '#3e9e4d';
      ctx.beginPath(); ctx.ellipse(-8 * s, -14 * s, 7 * s, 4 * s, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8 * s, -18 * s, 7 * s, 4 * s, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 11 * s, -34 * s + Math.sin(a) * 11 * s, 5 * s, 8 * s, a, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.arc(0, -34 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ---- garden -----------------------------------------------------------
function drawGarden(ctx, world) {
  // Hills and fence behind the beds.
  ctx.fillStyle = seasonOf(world).hill;
  ctx.beginPath(); ctx.ellipse(300, 700, 500, 120, 0, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1000, 710, 520, 130, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = PALETTE.fence;
  for (let x = 30; x < 800; x += 46) ctx.fillRect(x, 96, 6, 22);
  ctx.fillRect(24, 104, 780, 5);
  // Beds and plots.
  hits.plots = [];
  for (let i = 0; i < world.plots.length; i++) {
    const plot = world.plots[i];
    const r = plotRect(i);
    hits.plots.push(r);
    const wet = plot.water >= 25;
    ctx.fillStyle = plot.tilled ? (wet ? PALETTE.soilWet : PALETTE.tilled) : PALETTE.soilDry;
    ctx.strokeStyle = '#7a4a28'; ctx.lineWidth = 2;
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill(); ctx.stroke();
    if (plot.tilled) {
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
      for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + (r.h / 4) * k); ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * k); ctx.stroke(); }
    }
    if (wet) {
      ctx.fillStyle = 'rgba(79,195,247,0.5)';
      ctx.beginPath(); ctx.arc(r.x + r.w - 16, r.y + 14, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r.x + r.w - 26, r.y + 20, 3, 0, Math.PI * 2); ctx.fill();
    }
    if (plot.crop) {
      const stage = growthStage(plot);
      drawPlant(ctx, plot.crop, stage, r.x + r.w / 2, r.y + r.h - 14, 1.05, world.time, plot.withered);
      if (isMature(plot)) {
        const pulse = 0.5 + 0.5 * Math.sin(world.time * 4);
        ctx.strokeStyle = `rgba(242,183,5,${0.5 + 0.5 * pulse})`; ctx.lineWidth = 3;
        rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9); ctx.stroke();
        text(ctx, 'PANEN!', r.x + r.w / 2, r.y + 14, 11, '#fff', 'center', true);
      }
    } else if (plot.tilled) {
      text(ctx, '+ tanam', r.x + r.w / 2, r.y + r.h / 2, 12, 'rgba(255,248,231,0.75)', 'center', true);
    }
    if (world.hoverPlot === i && world.screen === SCREEN_PLAY) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
      rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 9); ctx.stroke();
    }
  }
}

// ---- gardener ---------------------------------------------------------
function drawGardener(ctx, world) {
  const gx = 92, gy = 640;
  ctx.save();
  // Straw hat.
  ctx.fillStyle = '#e8c890'; ctx.beginPath(); ctx.ellipse(gx, gy - 58, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a05b'; ctx.beginPath(); ctx.arc(gx, gy - 62, 13, Math.PI, 0); ctx.fill();
  // Face and body.
  ctx.fillStyle = '#ffcf9e'; ctx.beginPath(); ctx.arc(gx, gy - 48, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a7d3a'; rr(ctx, gx - 16, gy - 38, 32, 34, 8); ctx.fill();
  ctx.fillStyle = '#5a3d24'; ctx.fillRect(gx - 14, gy - 6, 12, 24); ctx.fillRect(gx + 2, gy - 6, 12, 24);
  // Watering can in hand.
  const canX = gx + 34, canY = gy - 22;
  ctx.fillStyle = '#4fc3f7'; rr(ctx, canX - 12, canY - 8, 24, 16, 4); ctx.fill();
  ctx.fillStyle = '#3aa7d6'; ctx.fillRect(canX + 10, canY - 14, 14, 4);
  ctx.fillStyle = '#4fc3f7'; ctx.beginPath(); ctx.arc(canX - 14, canY, 6, 0, Math.PI * 2); ctx.fill();
  if (world.tool === 'water' && world.screen === SCREEN_PLAY) {
    const mx = world.mouseX, my = world.mouseY;
    if (mx > 40 && mx < 800 && my > 90 && my < 560) {
      ctx.fillStyle = '#4fc3f7'; rr(ctx, mx - 12, my - 26, 24, 16, 4); ctx.fill();
      ctx.fillStyle = '#3aa7d6'; ctx.fillRect(mx + 10, my - 32, 14, 4);
      ctx.fillStyle = 'rgba(79,195,247,0.8)';
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(mx + 18 + k * 4, my - 18 + k * 8, 2.5, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  text(ctx, 'Mira si Tukang Kebun', gx + 60, gy - 46, 13, PALETTE.text, 'left', true);
  text(ctx, world.tool === 'water' ? 'menyiram 💧' : 'siap bekerja', gx + 60, gy - 28, 12, PALETTE.muted, 'left');
  ctx.restore();
}

// ---- HUD --------------------------------------------------------------
function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.fillStyle = PALETTE.panelEdge; ctx.fillRect(0, 64, FIELD.width, 2);
  text(ctx, '🌻 KEBUN SENJA', 24, 24, 26, PALETTE.text, 'left', true);
  text(ctx, 'Taman bermain berkebun — tanam, siram, panen!', 24, 48, 12, PALETTE.muted, 'left');
  // Coins and goal.
  text(ctx, `🪙 ${world.coins}`, 330, 26, 22, '#b8860b', 'left', true);
  const goalW = 150;
  ctx.fillStyle = '#e8d9b8'; rr(ctx, 330, 42, goalW, 10, 5); ctx.fill();
  ctx.fillStyle = PALETTE.gold; rr(ctx, 330, 42, goalW * Math.min(1, world.coins / GOAL_COINS), 10, 5); ctx.fill();
  text(ctx, `Target ${GOAL_COINS} koin`, 486, 47, 12, PALETTE.muted, 'left');
  // Season calendar: 7 day boxes of the current season.
  const season = seasonOf(world);
  text(ctx, `${season.name} — Hari ${dayInSeason(world)}/${DAYS_PER_SEASON}`, 640, 20, 15, PALETTE.text, 'left', true);
  for (let d = 0; d < DAYS_PER_SEASON; d++) {
    const x = 640 + d * 34, y = 30;
    const isToday = d === dayInSeason(world) - 1;
    const done = d < dayInSeason(world) - 1;
    ctx.fillStyle = isToday ? PALETTE.gold : done ? '#bfe3a8' : '#fff';
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5;
    rr(ctx, x, y, 28, 26, 6); ctx.fill(); ctx.stroke();
    text(ctx, String(d + 1), x + 14, y + 13, 13, PALETTE.text, 'center', true);
  }
  // Weather today + forecast.
  const w = WEATHER[world.weather], f = WEATHER[world.forecast];
  text(ctx, `${w.emoji} ${w.name} hari ini`, 900, 22, 15, PALETTE.text, 'left', true);
  text(ctx, `Besok: ${f.emoji} ${f.name}`, 900, 44, 13, PALETTE.muted, 'left');
  text(ctx, `Musim ${world.seasonIndex + 1}/3`, 1120, 22, 14, PALETTE.text, 'left', true);
  text(ctx, `Bonus: ${CROPS[season.bonusCrop].emoji} ${CROPS[season.bonusCrop].name} x2`, 1120, 44, 13, PALETTE.muted, 'left');
}

function drawSidePanel(ctx, world) {
  const x = 820, y = 84, w = 436, h = 556;
  panel(ctx, x, y, w, h);
  let cy = y + 24;
  text(ctx, '🧰 Perkakas  (tombol 1-4)', x + 18, cy, 15, PALETTE.text, 'left', true);
  cy += 26;
  hits.tools = [];
  TOOLS.forEach((tool, i) => {
    const bx = x + 14 + i * 104, by = cy, bw = 98, bh = 52;
    hits.tools.push({ id: tool.id, x: bx, y: by, w: bw, h: bh });
    ctx.fillStyle = world.tool === tool.id ? '#ffe1a8' : '#fff';
    ctx.strokeStyle = world.tool === tool.id ? PALETTE.button : PALETTE.panelEdge; ctx.lineWidth = 2;
    rr(ctx, bx, by, bw, bh, 10); ctx.fill(); ctx.stroke();
    text(ctx, tool.emoji, bx + bw / 2, by + 16, 18, PALETTE.text, 'center');
    text(ctx, tool.name, bx + bw / 2, by + 38, 12, PALETTE.text, 'center', true);
  });
  cy += 66;
  text(ctx, '🌱 Toko Benih  (klik untuk beli / pilih)', x + 18, cy, 15, PALETTE.text, 'left', true);
  cy += 8;
  hits.crops = [];
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const by = cy + i * 52;
    hits.crops.push({ id, x: x + 14, y: by, w: w - 28, h: 46 });
    const sel = world.selectedCrop === id;
    ctx.fillStyle = sel ? '#e8f5d8' : '#fff';
    ctx.strokeStyle = sel ? PALETTE.ok : PALETTE.panelEdge; ctx.lineWidth = 2;
    rr(ctx, x + 14, by, w - 28, 46, 10); ctx.fill(); ctx.stroke();
    text(ctx, crop.emoji, x + 30, by + 23, 20, PALETTE.text, 'left');
    text(ctx, `${crop.name} — ${crop.days} hari`, x + 58, by + 14, 14, PALETTE.text, 'left', true);
    text(ctx, `Benih ${crop.seedCost} koin · Jual ${sellPrice(world, id)} koin${seasonOf(world).bonusCrop === id ? ' ★x2' : ''}`, x + 58, by + 32, 12, PALETTE.muted, 'left');
    text(ctx, `x${world.seeds[id]}`, x + w - 34, by + 23, 16, PALETTE.text, 'right', true);
  });
  cy += CROP_ORDER.length * 52 + 14;
  text(ctx, '🧺 Keranjang Panen', x + 18, cy, 15, PALETTE.text, 'left', true);
  cy += 22;
  let hx = x + 18;
  let anyHarvest = false;
  for (const id of CROP_ORDER) {
    if (world.harvest[id] > 0) {
      anyHarvest = true;
      text(ctx, `${CROPS[id].emoji} x${world.harvest[id]}`, hx, cy, 15, PALETTE.text, 'left', true);
      hx += 92;
    }
  }
  if (!anyHarvest) text(ctx, 'Belum ada — panen tanaman matang!', x + 18, cy, 13, PALETTE.muted, 'left');
  cy += 34;
  // Buttons.
  hits.buttons.sell = { x: x + 14, y: cy, w: 196, h: 44 };
  hits.buttons.endday = { x: x + 224, y: cy, w: 196, h: 44 };
  ctx.fillStyle = PALETTE.ok; rr(ctx, x + 14, cy, 196, 44, 10); ctx.fill();
  text(ctx, '💰 Jual Panen', x + 112, cy + 22, 15, '#fff', 'center', true);
  ctx.fillStyle = PALETTE.button; rr(ctx, x + 224, cy, 196, 44, 10); ctx.fill();
  text(ctx, '🌙 Akhiri Hari (Spasi)', x + 322, cy + 22, 14, '#fff', 'center', true);
  cy += 60;
  const tool = TOOLS.find((t) => t.id === world.tool);
  text(ctx, `💡 ${tool.hint}`, x + 18, cy, 13, PALETTE.muted, 'left');
  cy += 22;
  text(ctx, 'Tombol: 1-4 perkakas · Q/W/E/R benih · H bantuan', x + 18, cy, 12, PALETTE.muted, 'left');
}

// ---- overlays ---------------------------------------------------------
function overlay(ctx, world, title, lines, buttonText) {
  ctx.fillStyle = 'rgba(40,26,12,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 340, 150, 600, 380);
  text(ctx, title, 640, 200, 30, PALETTE.text, 'center', true);
  let y = 250;
  for (const line of lines) { text(ctx, line, 640, y, 16, PALETTE.text, 'center'); y += 30; }
  ctx.fillStyle = PALETTE.button; rr(ctx, 520, 470, 240, 48, 12); ctx.fill();
  text(ctx, buttonText, 640, 494, 17, '#fff', 'center', true);
  hits.buttons.overlay = { x: 520, y: 470, w: 240, h: 48 };
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(40,26,12,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 290, 120, 700, 440);
  text(ctx, '🌻 KEBUN SENJA 🌻', 640, 180, 40, PALETTE.text, 'center', true);
  text(ctx, 'Taman bermain berkebun', 640, 222, 18, PALETTE.muted, 'center');
  const lines = [
    '⛏️ Cangkul tanah · 🌱 Tanam benih · 💧 Siram tiap hari · 🧺 Panen saat matang',
    '🌦️ Hujan menyiram gratis — matahari mengeringkan tanah.',
    '💧 Air & tanah bertahan antar hari. Tanaman layu setelah 2 hari kering.',
    '⭐ Tanaman bonus musim terjual 2x lipat — pilih yang tepat!',
    `🎯 Target: kumpulkan ${GOAL_COINS} koin dalam 21 hari (3 musim).`,
    '',
    'Klik untuk mulai berkebun. Tombol 1-4 ganti perkakas, Spasi akhiri hari.',
  ];
  let y = 270;
  for (const line of lines) { text(ctx, line, 640, y, 15, PALETTE.text, 'center'); y += 28; }
  ctx.fillStyle = PALETTE.button; rr(ctx, 520, 480, 240, 48, 12); ctx.fill();
  text(ctx, '▶  Mulai Berkebun', 640, 504, 18, '#fff', 'center', true);
  hits.buttons.overlay = { x: 520, y: 480, w: 240, h: 48 };
  if (world.best > 0) text(ctx, `Rekor koin terbaik: ${world.best}`, 640, 544, 13, PALETTE.muted, 'center');
}

// ---- main draw --------------------------------------------------------
export function draw(ctx, world) {
  hits.tools = []; hits.crops = []; hits.plots = []; hits.buttons = {};
  const season = seasonOf(world);
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, season.sky[0]); sky.addColorStop(1, season.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Sun and clouds.
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(1140, 110, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[200, 90, 1], [520, 70, 0.8], [900, 100, 0.9]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, 46 * s, 16 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 30 * s, cy + 6, 34 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(120,170,255,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + world.time * 120) % FIELD.width;
      const y = (i * 53 + world.time * 300) % 560 + 70;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 14); ctx.stroke();
    }
  }
  drawGarden(ctx, world);
  drawGardener(ctx, world);
  drawTopBar(ctx, world);
  drawSidePanel(ctx, world);
  // Message bar.
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  rr(ctx, 24, 668, 1232, 40, 10); ctx.fill();
  text(ctx, world.message, 40, 688, 14, PALETTE.text, 'left');
  // Particles.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    text(ctx, p.text, p.x, p.y - (1 - p.life) * 30, 16, p.color, 'center', true);
  }
  ctx.globalAlpha = 1;
  // Overlays.
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (world.screen === SCREEN_DAYEND && world.daySummary) {
    const s = world.daySummary;
    overlay(ctx, world, `🌙 Hari ${s.day} Selesai`, [
      `Cuaca hari ini: ${s.weather} — ${s.grown} tanaman tumbuh, ${s.withered} layu.`,
      `Kamu memanen ${s.harvested} tanaman dan menjual senilai ${s.earned} koin.`,
      `Besok cuacanya ${s.nextWeather} — siram tanamanmu sebelum tidur!`,
      `Koinmu sekarang: ${world.coins} / ${GOAL_COINS}`,
    ], '☀️  Lanjut ke Hari Berikutnya');
  } else if (world.screen === SCREEN_SEASONEND && world.seasonSummary) {
    overlay(ctx, world, `🍂 ${world.seasonSummary.season} Tiba!`, [
      `Musim baru dimulai — tanaman bonus musim ini: ${CROPS[seasonOf(world).bonusCrop].emoji} ${CROPS[seasonOf(world).bonusCrop].name} (jual 2x lipat!).`,
      `Koinmu: ${world.coins} / ${GOAL_COINS}. Terus tanam dan siram!`,
      'Tanah dan air di petakmu tetap tersimpan antar musim.',
    ], '🌱  Mulai Musim Baru');
  } else if (world.screen === SCREEN_GAMEOVER && world.seasonSummary) {
    const s = world.seasonSummary;
    overlay(ctx, world, s.won ? '🎉 PANEN RAYA BERHASIL!' : '🌾 Musim Berakhir', [
      s.won ? `Kamu mengumpulkan ${s.coins} koin — melewati target ${s.goal}!` : `Kamu mengumpulkan ${s.coins} koin dari target ${s.goal}.`,
      s.won ? 'Kebun Senja berkembang berkat tanganmu. Hebat!' : 'Coba lagi — tanam tanaman bonus musim dan jangan lupa menyiram!',
      `Rekor terbaik: ${Math.max(world.best, s.coins)} koin.`,
    ], '🔄  Main Lagi (R)');
  }
}
