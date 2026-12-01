// Bloom Keeper — canvas rendering: garden beds, crops at every growth stage,
// the watering can in hand, seed and harvest inventory, the season calendar,
// decorations, day/night lighting and the tidy HUD.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, CROPS, CROP_ORDER, DECORATIONS, DECOR_ORDER,
  FERTILIZER_COST, SEASONS, SEASON_DAYS, beautyStars, dayInSeason, seasonOf, harvestValue,
} from './config.js';
import { COLS, ROWS, TOOLS, growthStage, gardenScore } from './world.js';

// Layout of the 1280x720 canvas.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 58 },
  toolBar: { x: 8, y: 66, w: 152, h: 586 },
  garden: { x: 176, y: 96, w: 714, h: 536 },
  sidePanel: { x: 912, y: 66, w: 360, h: 586 },
  bottomBar: { x: 0, y: 660, w: 1280, h: 60 },
};
const PLOT_W = 138;
const PLOT_H = 128;
const PLOT_GAP_X = 6;
const PLOT_GAP_Y = 8;

export function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: LAYOUT.garden.x + col * (PLOT_W + PLOT_GAP_X),
    y: LAYOUT.garden.y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStem(ctx, x, yBase, height, color = '#3e9b4f') {
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, yBase);
  ctx.quadraticCurveTo(x + 4, yBase - height * 0.6, x, yBase - height);
  ctx.stroke();
}

/** Draw one crop at its growth stage, centred at (cx, groundY). */
function drawCrop(ctx, cropId, stage, cx, groundY, t) {
  const crop = CROPS[cropId];
  const sway = Math.sin(t / 700 + cx) * 2;
  if (stage === 0) {
    // Seeds: three little dots in the soil.
    ctx.fillStyle = '#5b3a1e';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx, groundY - 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    // Sprout: two fresh leaves.
    drawStem(ctx, cx, groundY, 16);
    drawLeaf(ctx, cx - 9, groundY - 14, 11, -0.5, '#7ed957');
    drawLeaf(ctx, cx + 9, groundY - 14, 11, 0.5, '#5ec24a');
    return;
  }
  if (stage === 2) {
    // Growing: taller stem, leaves, a bud.
    drawStem(ctx, cx, groundY, 44);
    drawLeaf(ctx, cx - 14, groundY - 22, 15, -0.6, '#4caf50');
    drawLeaf(ctx, cx + 14, groundY - 30, 15, 0.6, '#66bb6a');
    drawLeaf(ctx, cx - 10, groundY - 38, 11, -0.4, '#7ed957');
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx + sway, groundY - 48, 7, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Mature: the crop itself, drawn per kind.
  if (cropId === 'sunflower') {
    drawStem(ctx, cx, groundY, 62, '#4a7c2f');
    drawLeaf(ctx, cx - 16, groundY - 26, 16, -0.6, '#4caf50');
    drawLeaf(ctx, cx + 16, groundY - 36, 16, 0.6, '#66bb6a');
    const hx = cx + sway;
    const hy = groundY - 70;
    ctx.fillStyle = '#ffcf3f';
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(hx + Math.cos(a) * 16, hy + Math.sin(a) * 16, 9, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6d4c1f';
    ctx.beginPath();
    ctx.arc(hx, hy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3e2c10';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(hx - 5 + (i % 3) * 5, hy - 4 + Math.floor(i / 3) * 7, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'carrot') {
    drawLeaf(ctx, cx - 8, groundY - 26, 16, -0.5, '#43a047');
    drawLeaf(ctx, cx + 8, groundY - 26, 16, 0.5, '#66bb6a');
    drawLeaf(ctx, cx, groundY - 34, 16, 0, '#7ed957');
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.moveTo(cx - 12, groundY - 12);
    ctx.lineTo(cx + 12, groundY - 12);
    ctx.lineTo(cx, groundY + 6);
    ctx.closePath();
    ctx.fill();
    text(ctx, '🥕', cx, groundY - 52, 22, '#000');
  } else if (cropId === 'tomato') {
    drawStem(ctx, cx, groundY, 52);
    drawLeaf(ctx, cx - 15, groundY - 22, 15, -0.6, '#4caf50');
    drawLeaf(ctx, cx + 15, groundY - 32, 15, 0.6, '#66bb6a');
    for (const [dx, dy] of [[-12, -44], [10, -50], [0, -34]]) {
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(cx + dx, groundY + dy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(cx + dx - 3, groundY + dy - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'strawberry') {
    drawStem(ctx, cx, groundY, 34, '#3e9b4f');
    drawLeaf(ctx, cx - 16, groundY - 16, 15, -0.6, '#4caf50');
    drawLeaf(ctx, cx + 16, groundY - 16, 15, 0.6, '#66bb6a');
    drawLeaf(ctx, cx, groundY - 24, 14, 0, '#7ed957');
    for (const [dx, dy] of [[-12, -34], [12, -38], [0, -30]]) {
      ctx.fillStyle = '#ef476f';
      ctx.beginPath();
      ctx.ellipse(cx + dx, groundY + dy, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(cx + dx - 2, groundY + dy - 3, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'pumpkin') {
    drawStem(ctx, cx, groundY, 30);
    drawLeaf(ctx, cx - 18, groundY - 14, 16, -0.6, '#4caf50');
    drawLeaf(ctx, cx + 18, groundY - 14, 16, 0.6, '#66bb6a');
    ctx.fillStyle = '#f4842b';
    ctx.beginPath();
    ctx.ellipse(cx, groundY - 12, 30, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d96c1e';
    ctx.lineWidth = 2;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.ellipse(cx, groundY - 12, Math.abs(dx) + 6, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4a7c2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, groundY - 32);
    ctx.quadraticCurveTo(cx + 6, groundY - 40, cx + 2, groundY - 44);
    ctx.stroke();
  }
}

function drawWeed(ctx, cx, y, t) {
  const sway = Math.sin(t / 500 + cx) * 2;
  ctx.strokeStyle = '#2f7d32';
  ctx.lineWidth = 3;
  for (const dx of [-10, -3, 4, 11]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, y);
    ctx.quadraticCurveTo(cx + dx + sway, y - 18, cx + dx + sway * 2, y - 30 - (dx % 5));
    ctx.stroke();
  }
  text(ctx, '🌿', cx + 22, y - 26, 16, '#000');
}

function drawPest(ctx, cx, y, t) {
  const hop = Math.abs(Math.sin(t / 300 + cx)) * -6;
  ctx.fillStyle = '#4e342e';
  ctx.beginPath();
  ctx.arc(cx, y + hop, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.arc(cx - 7, y + hop, 3, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '🐛', cx + 16, y - 14, 15, '#000');
}

function drawWateringCan(ctx, x, y, scale = 1, tilt = 0.3) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(tilt);
  ctx.fillStyle = '#7ec8e3';
  roundRect(ctx, -16, -10, 34, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#5aa9c9';
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.lineTo(34, 2);
  ctx.lineTo(18, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5aa9c9';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-18, 0, 9, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#4a90b8';
  roundRect(ctx, 30, 0, 8, 8, 2);
  ctx.fill();
  ctx.restore();
}

/** The whole frame: HUD, toolbar, garden, side panel, cursor tool. */
export function render(ctx, state, ui, t) {
  const season = seasonOf(state.day);
  const stars = beautyStars(state);

  // Sky / grass backdrop.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, '#bfe8ff');
  sky.addColorStop(0.5, '#dff5d8');
  sky.addColorStop(1, '#a8d88a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Decorative clouds and sun.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[240, 78, 1], [640, 66, 0.7], [1080, 80, 0.85]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26 * s, cy + 4, 30 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- Top bar ----
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, 8, 8, 1264, 46, 12);
  ctx.fill();
  ctx.strokeStyle = '#c8e6c9';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🌻 Bloom Keeper', 24, 32, 24, '#2e7d32', 'left', 'bold');
  text(ctx, `🪙 ${state.coins} coins`, 250, 32, 20, '#8d6e00', 'left', 'bold');
  text(ctx, `⭐ Garden score ${gardenScore(state)}`, 420, 32, 18, '#5d4037');
  // Season calendar: 10 day dots, today highlighted, season name beside.
  const calX = 640;
  text(ctx, `${season} · Day ${state.day}`, calX, 22, 16, '#2e7d32', 'left', 'bold');
  text(ctx, 'Season calendar', calX, 42, 11, '#757575');
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const dx = 800 + (d - 1) * 22;
    const today = d === dayInSeason(state.day);
    ctx.fillStyle = today ? '#ff8f00' : '#c8e6c9';
    ctx.beginPath();
    ctx.arc(dx, 31, today ? 9 : 7, 0, Math.PI * 2);
    ctx.fill();
    if (today) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, String(d), dx, 31, 9, today ? '#fff' : '#33691e', 'center', 'bold');
  }
  text(ctx, state.weather === 'rainy' ? '🌧️ Rain' : state.weather === 'cloudy' ? '☁️ Cloudy' : '☀️ Sunny', 1040, 32, 17, '#37474f');
  text(ctx, `★ ${stars}/5 beauty`, 1150, 32, 17, '#6a1b9a', 'left', 'bold');

  // ---- Left toolbar: tools + seed picker ----
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, LAYOUT.toolBar.x, LAYOUT.toolBar.y, LAYOUT.toolBar.w, LAYOUT.toolBar.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c8e6c9';
  ctx.stroke();
  text(ctx, 'Tools', 20, 88, 16, '#2e7d32', 'left', 'bold');
  const toolList = Object.values(TOOLS);
  ui.toolRects = [];
  toolList.forEach((tool, i) => {
    const y = 100 + i * 52;
    const selected = state.selectedTool === tool.id;
    ctx.fillStyle = selected ? '#c8e6c9' : '#f1f8e9';
    roundRect(ctx, 16, y, 136, 44, 9);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#2e7d32';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, tool.icon, 30, y + 22, 20, '#000');
    text(ctx, tool.name, 56, y + 16, 13, '#212121', 'left', 'bold');
    text(ctx, `key ${tool.key}`, 56, y + 32, 11, '#757575');
    ui.toolRects.push({ x: 16, y, w: 136, h: 44, tool: tool.id });
  });
  text(ctx, 'Seeds — pick one', 20, 372, 16, '#2e7d32', 'left', 'bold');
  ui.seedRects = [];
  CROP_ORDER.forEach((cropId, i) => {
    const crop = CROPS[cropId];
    const y = 384 + i * 40;
    const selected = state.selectedCrop === cropId && state.selectedTool === 'seeds';
    ctx.fillStyle = selected ? '#fff3e0' : '#fafafa';
    roundRect(ctx, 16, y, 136, 34, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ff8f00';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, crop.emoji, 28, y + 17, 18, '#000');
    text(ctx, crop.name, 52, y + 11, 12, '#212121', 'left', 'bold');
    text(ctx, `×${state.seeds[cropId]} · ${crop.seedCost}c`, 52, y + 25, 10, '#757575');
    ui.seedRects.push({ x: 16, y, w: 136, h: 34, crop: cropId });
  });
  text(ctx, '💡 Click a bed to use', 20, 606, 12, '#757575');
  text(ctx, 'the selected tool.', 20, 622, 12, '#757575');
  text(ctx, 'Space = End Day', 20, 640, 12, '#757575');

  // ---- Garden ----
  ctx.fillStyle = 'rgba(139, 94, 52, 0.25)';
  roundRect(ctx, LAYOUT.garden.x - 10, LAYOUT.garden.y - 10, LAYOUT.garden.w + 20, LAYOUT.garden.h + 20, 16);
  ctx.fill();
  // Fence posts around the beds.
  ctx.fillStyle = '#8d6e63';
  for (let x = LAYOUT.garden.x - 4; x <= LAYOUT.garden.x + LAYOUT.garden.w + 4; x += 72) {
    ctx.fillRect(x - 3, LAYOUT.garden.y - 14, 6, 10);
    ctx.fillRect(x - 3, LAYOUT.garden.y + LAYOUT.garden.h + 4, 6, 10);
  }
  // Decorations sit along the garden's top edge.
  state.decor.forEach((decorId, slot) => {
    if (!decorId) return;
    const decor = DECORATIONS[decorId];
    const dx = LAYOUT.garden.x + 60 + slot * 170;
    const dy = LAYOUT.garden.y - 34;
    text(ctx, decor.emoji, dx, dy, 30, '#000', 'center');
  });

  ui.plotRects = [];
  state.plots.forEach((plot, index) => {
    const r = plotRect(index);
    ui.plotRects.push({ ...r, index });
    // Soil.
    ctx.fillStyle = plot.tilled ? (plot.watered ? '#5d4037' : '#8d6e63') : '#a1887f';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = plot.tilled ? '#6d4c41' : '#8d6e63';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (!plot.tilled) {
      ctx.fillStyle = '#bcaaa4';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(r.x + 24 + i * 30, r.y + 30 + (i % 2) * 44, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      text(ctx, 'untouched grass', r.x + r.w / 2, r.y + r.h - 14, 11, '#6d4c41', 'center');
    } else {
      // Furrows.
      ctx.strokeStyle = plot.watered ? '#4e342e' : '#795548';
      ctx.lineWidth = 2;
      for (let fy = r.y + 26; fy < r.y + r.h - 12; fy += 18) {
        ctx.beginPath();
        ctx.moveTo(r.x + 12, fy);
        ctx.lineTo(r.x + r.w - 12, fy);
        ctx.stroke();
      }
    }
    const cx = r.x + r.w / 2;
    const groundY = r.y + r.h - 22;
    if (plot.crop) {
      drawCrop(ctx, plot.crop, growthStage(plot), cx, groundY, t);
      if (plot.growth >= 1) {
        // Ripe glow + harvest hint.
        ctx.fillStyle = 'rgba(255, 213, 79, 0.9)';
        roundRect(ctx, r.x + 18, r.y + 8, 102, 20, 10);
        ctx.fill();
        text(ctx, '✓ READY — click!', r.x + r.w / 2, r.y + 18, 11, '#5d4037', 'center', 'bold');
      } else {
        // Growth bar.
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        roundRect(ctx, r.x + 24, r.y + 10, 90, 8, 4);
        ctx.fill();
        ctx.fillStyle = '#8bc34a';
        roundRect(ctx, r.x + 24, r.y + 10, 90 * plot.growth, 8, 4);
        ctx.fill();
      }
      if (plot.watered) text(ctx, '💧', r.x + r.w - 16, r.y + 34, 15, '#000');
    }
    if (plot.weed) drawWeed(ctx, cx - 30, groundY + 4, t);
    if (plot.pest) drawPest(ctx, cx + 30, groundY + 2, t);
    if (plot.crop && plot.pest) {
      text(ctx, 'pests!', cx, r.y + r.h - 6, 10, '#b71c1c', 'center', 'bold');
    }
  });

  // ---- Right panel: inventory, shop, decorations, goals ----
  const p = LAYOUT.sidePanel;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c8e6c9';
  ctx.stroke();
  let y = p.y + 14;
  text(ctx, '🎒 Seed & Harvest Inventory', p.x + 14, y, 15, '#2e7d32', 'left', 'bold');
  y += 22;
  ui.inventoryRows = [];
  CROP_ORDER.forEach((cropId) => {
    const crop = CROPS[cropId];
    const value = harvestValue(state, cropId);
    text(ctx, `${crop.emoji} ${crop.name}`, p.x + 14, y, 13, '#212121');
    text(ctx, `seeds ×${state.seeds[cropId]}`, p.x + 150, y, 12, '#5d4037');
    text(ctx, `harvested ×${state.harvests[cropId]} · sells ${value}c`, p.x + 230, y, 11, '#757575');
    y += 19;
  });
  y += 2;
  text(ctx, `✨ Fertilizer ×${state.fertilizer}`, p.x + 14, y, 13, '#5d4037');
  y += 18;
  ctx.strokeStyle = '#e0e0e0';
  ctx.beginPath();
  ctx.moveTo(p.x + 14, y);
  ctx.lineTo(p.x + p.w - 14, y);
  ctx.stroke();
  y += 15;
  text(ctx, '🛒 Seed Shop', p.x + 14, y, 15, '#2e7d32', 'left', 'bold');
  y += 20;
  ui.shopRects = [];
  CROP_ORDER.forEach((cropId) => {
    const crop = CROPS[cropId];
    const inSeason = crop.season === season;
    ctx.fillStyle = inSeason ? '#e8f5e9' : '#fafafa';
    roundRect(ctx, p.x + 14, y - 11, p.w - 28, 27, 8);
    ctx.fill();
    text(ctx, `${crop.emoji} ${crop.name}`, p.x + 24, y + 3, 12, '#212121', 'left', 'bold');
    text(ctx, `${crop.days}d · ${crop.sellPrice}c${inSeason ? ' · ★ in season!' : ''}`, p.x + 150, y + 3, 11, inSeason ? '#2e7d32' : '#757575');
    ctx.fillStyle = '#ff8f00';
    roundRect(ctx, p.x + p.w - 72, y - 11, 58, 27, 8);
    ctx.fill();
    text(ctx, `Buy ${crop.seedCost}c`, p.x + p.w - 43, y + 3, 11, '#fff', 'center', 'bold');
    ui.shopRects.push({ x: p.x + p.w - 72, y: y - 11, w: 58, h: 27, crop: cropId });
    y += 31;
  });
  // Fertilizer buy button.
  ctx.fillStyle = '#7e57c2';
  roundRect(ctx, p.x + 14, y - 11, p.w - 28, 26, 8);
  ctx.fill();
  text(ctx, `✨ Buy fertilizer — ${FERTILIZER_COST} coins (you have ×${state.fertilizer})`, p.x + p.w / 2, y + 2, 12, '#fff', 'center', 'bold');
  ui.fertilizerRect = { x: p.x + 14, y: y - 11, w: p.w - 28, h: 26 };
  y += 34;
  ctx.strokeStyle = '#e0e0e0';
  ctx.beginPath();
  ctx.moveTo(p.x + 14, y);
  ctx.lineTo(p.x + p.w - 14, y);
  ctx.stroke();
  y += 15;
  text(ctx, '🏡 Decorations — buy beauty', p.x + 14, y, 15, '#2e7d32', 'left', 'bold');
  y += 20;
  ui.decorRects = [];
  DECOR_ORDER.forEach((decorId, i) => {
    const decor = DECORATIONS[decorId];
    const slot = state.decor.indexOf(decorId);
    const owned = slot !== -1;
    const bx = p.x + 14 + i * 86;
    ctx.fillStyle = owned ? '#f3e5f5' : '#fafafa';
    roundRect(ctx, bx, y, 78, 48, 8);
    ctx.fill();
    ctx.strokeStyle = '#e0e0e0';
    ctx.stroke();
    text(ctx, decor.emoji, bx + 39, y + 15, 19, '#000', 'center');
    text(ctx, owned ? 'placed ✓' : `${decor.cost}c · +${decor.beauty}★`, bx + 39, y + 35, 10, owned ? '#6a1b9a' : '#757575', 'center');
    ui.decorRects.push({ x: bx, y, w: 78, h: 48, decor: decorId });
  });
  y += 60;
  text(ctx, '🎯 Goals', p.x + 14, y, 15, '#2e7d32', 'left', 'bold');
  y += 18;
  // Goals are defined in config; show progress inline from state.
  const goalLines = [
    [`Harvest 5 crops`, state.totalHarvests >= 5, `(${Math.min(5, state.totalHarvests)}/5)`],
    [`Hold 100 coins`, state.coins >= 100, `(${Math.min(100, state.coins)}/100)`],
    [`Reach 3★ beauty`, stars >= 3, `(${stars}/3)`],
    [`Harvest 15 crops`, state.totalHarvests >= 15, `(${Math.min(15, state.totalHarvests)}/15)`],
  ];
  for (const [label, done, prog] of goalLines) {
    text(ctx, done ? '✅' : '⬜', p.x + 14, y, 12, '#000');
    text(ctx, `${label} ${prog}`, p.x + 34, y, 12, done ? '#2e7d32' : '#424242');
    y += 17;
  }
  // End Day button.
  ui.endDayRect = { x: p.x + 14, y: y + 2, w: p.w - 28, h: 36 };
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, ui.endDayRect.x, ui.endDayRect.y, ui.endDayRect.w, ui.endDayRect.h, 10);
  ctx.fill();
  text(ctx, '🌙 End Day  (Space)', p.x + p.w / 2, ui.endDayRect.y + 18, 16, '#fff', 'center', 'bold');

  // ---- Bottom bar: message + hints ----
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, 8, 668, 1264, 44, 12);
  ctx.fill();
  ctx.strokeStyle = '#c8e6c9';
  ctx.stroke();
  text(ctx, `💬 ${state.message}`, 24, 690, 15, '#33691e');
  const tool = TOOLS[state.selectedTool];
  const toolHint = state.selectedTool === 'seeds'
    ? `Holding ${CROPS[state.selectedCrop].name} seeds — click a tilled bed to plant.`
    : `Holding the ${tool.name} — click a bed to use it.`;
  text(ctx, toolHint, 24, 706, 12, '#757575');

  // ---- Day/night lighting ----
  const darkness = state.timeOfDay < 0.25 || state.timeOfDay > 0.85
    ? 0.28
    : state.timeOfDay < 0.35 || state.timeOfDay > 0.75 ? 0.12 : 0;
  if (darkness > 0) {
    ctx.fillStyle = `rgba(20, 30, 80, ${darkness})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    text(ctx, state.timeOfDay > 0.85 ? '🌙 Night falls…' : '🌅 Morning light', CANVAS_WIDTH - 24, 690, 14, '#fff', 'right');
  }

  // ---- Watering can in hand: the tool follows the cursor ----
  if (ui.mouse && ui.mouse.inside) {
    const { x, y: my } = ui.mouse;
    if (state.selectedTool === 'can') {
      drawWateringCan(ctx, x, my - 6, 1.1, 0.25);
      // Droplets while hovering a plot.
      const overPlot = ui.plotRects.find((r) => x >= r.x && x <= r.x + r.w && my >= r.y && my <= r.y + r.h);
      if (overPlot) {
        ctx.fillStyle = '#4fc3f7';
        for (let i = 0; i < 3; i += 1) {
          ctx.beginPath();
          ctx.arc(x + 26 + i * 7, my + 14 + ((t / 160 + i * 9) % 14), 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (state.selectedTool === 'hoe') {
      text(ctx, '⛏️', x, my - 8, 26, '#000', 'center');
    } else if (state.selectedTool === 'seeds') {
      text(ctx, CROPS[state.selectedCrop].emoji, x, my - 8, 26, '#000', 'center');
    } else if (state.selectedTool === 'fertilizer') {
      text(ctx, '✨', x, my - 8, 24, '#000', 'center');
    } else if (state.selectedTool === 'hand') {
      text(ctx, '🧤', x, my - 8, 26, '#000', 'center');
    }
  }
}
