// Sunvale Garden — all drawing. One job: turn the state into the 1280x800 canvas
// picture — header + season calendar, seed pouch, tools, beds, harvest basket,
// market, quests, bottom bar, overlays — plus the hit-test layout input.js uses.
import {
  CANVAS_W, CANVAS_H, CROPS, SEASONS, SEASON_DAYS, TOOLS, CROP_BY_ID,
  BED_COUNT, BED_ROWS, BED_COLS, seasonOfDay, dayInSeason,
} from './config.js';
import { cropOf, isMature, stageOf } from './crops.js';
import { weatherById, seasonColor, marketMultiplier } from './weather.js';
import { QUESTS, questsCompleted } from './quests.js';
import { basketValue, basketCount, sellPrice } from './shop.js';

export const LAYOUT = {
  header: { x: 0, y: 0, w: CANVAS_W, h: 58 },
  left: { x: 12, y: 66, w: 226, h: 670 },
  garden: { x: 250, y: 66, w: 688, h: 670 },
  right: { x: 950, y: 66, w: 318, h: 670 },
  bottom: { x: 12, y: 744, w: 1256, h: 48 },
};

export function plotRects() {
  const g = LAYOUT.garden;
  const bedsTop = g.y + 34;
  const bedsH = 522;
  const bedW = (g.w - 16) / 2;
  const bedH = (bedsH - 16) / 2;
  const rects = [];
  for (let bed = 0; bed < BED_COUNT; bed += 1) {
    const bx = g.x + (bed % 2) * (bedW + 16);
    const by = bedsTop + Math.floor(bed / 2) * (bedH + 16);
    const innerX = bx + 10;
    const innerY = by + 30;
    const pw = (bedW - 20 - 16) / BED_COLS;
    const ph = (bedH - 30 - 10 - 8) / BED_ROWS;
    for (let row = 0; row < BED_ROWS; row += 1) {
      for (let col = 0; col < BED_COLS; col += 1) {
        rects.push({
          bed, row, col,
          x: innerX + col * (pw + 8),
          y: innerY + row * (ph + 8),
          w: pw, h: ph,
        });
      }
    }
  }
  return rects;
}

export function seedRowRects() {
  const rects = [];
  const x = LAYOUT.left.x + 8;
  const y0 = LAYOUT.left.y + 34;
  for (let i = 0; i < CROPS.length; i += 1) {
    rects.push({ x, y: y0 + i * 36, w: LAYOUT.left.w - 16, h: 33 });
  }
  return rects;
}

export function toolRects() {
  const rects = [];
  const x = LAYOUT.left.x + 8;
  const y0 = LAYOUT.left.y + 34 + CROPS.length * 36 + 26;
  for (let i = 0; i < TOOLS.length; i += 1) {
    rects.push({ x, y: y0 + i * 42, w: LAYOUT.left.w - 16, h: 38 });
  }
  return rects;
}

export function harvestRowRects() {
  const rects = [];
  const x = LAYOUT.right.x + 8;
  const y0 = LAYOUT.right.y + 34;
  for (let i = 0; i < CROPS.length; i += 1) {
    rects.push({ x, y: y0 + i * 24, w: LAYOUT.right.w - 16, h: 22 });
  }
  return rects;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill, stroke) {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- plants: one recognisable silhouette per crop and stage ----
function drawPlant(ctx, crop, stage, cx, baseY, s) {
  const leafC = crop.leaf;
  const fruitC = crop.fruit;
  if (stage === 0) {
    leaf(ctx, cx - 4 * s, baseY, 14 * s, -0.6, leafC);
    leaf(ctx, cx + 4 * s, baseY, 14 * s, 0.6, leafC);
    return;
  }
  const stemH = stage === 1 ? 20 * s : 30 * s;
  ctx.strokeStyle = '#3d7a2e';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - stemH);
  ctx.stroke();
  leaf(ctx, cx - 3 * s, baseY - stemH * 0.45, 16 * s, -0.9, leafC);
  leaf(ctx, cx + 3 * s, baseY - stemH * 0.6, 16 * s, 0.9, leafC);
  if (stage === 1) return;
  const topY = baseY - stemH;
  if (stage === 2) {
    circle(ctx, cx, topY - 4 * s, 6 * s, fruitC);
    circle(ctx, cx, topY - 4 * s, 2.5 * s, '#ffffff');
    return;
  }
  // stage 3 — mature, one drawing per crop
  switch (crop.id) {
    case 'chive':
      for (let i = -2; i <= 2; i += 1) {
        ctx.strokeStyle = leafC;
        ctx.lineWidth = 2.5 * s;
        ctx.beginPath();
        ctx.moveTo(cx + i * 5 * s, baseY);
        ctx.quadraticCurveTo(cx + i * 7 * s, baseY - 26 * s, cx + i * 9 * s, baseY - 34 * s);
        ctx.stroke();
      }
      circle(ctx, cx, baseY - 34 * s, 3 * s, '#c9a7eb');
      break;
    case 'radish':
      leaf(ctx, cx - 5 * s, baseY - 22 * s, 18 * s, -0.7, leafC);
      leaf(ctx, cx + 5 * s, baseY - 22 * s, 18 * s, 0.7, leafC);
      circle(ctx, cx, baseY - 6 * s, 10 * s, fruitC);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 6 * s, baseY - 8 * s, 3 * s, 3 * s);
      break;
    case 'lettuce': {
      for (let r = 3; r >= 1; r -= 1) {
        circle(ctx, cx, baseY - 8 * s, r * 6 * s, r === 1 ? '#c5e89a' : r === 2 ? '#8fd694' : leafC);
      }
      break;
    }
    case 'carrot':
      leaf(ctx, cx - 4 * s, baseY - 26 * s, 18 * s, -0.6, leafC);
      leaf(ctx, cx + 4 * s, baseY - 26 * s, 18 * s, 0.6, leafC);
      ctx.fillStyle = fruitC;
      ctx.beginPath();
      ctx.moveTo(cx - 8 * s, baseY - 18 * s);
      ctx.lineTo(cx + 8 * s, baseY - 18 * s);
      ctx.lineTo(cx, baseY + 2 * s);
      ctx.closePath();
      ctx.fill();
      break;
    case 'tomato':
      circle(ctx, cx - 8 * s, baseY - 16 * s, 7 * s, fruitC);
      circle(ctx, cx + 8 * s, baseY - 14 * s, 7 * s, fruitC);
      circle(ctx, cx, baseY - 26 * s, 7 * s, fruitC);
      ctx.fillStyle = '#ffffff';
      circle(ctx, cx - 10 * s, baseY - 18 * s, 2 * s, '#ffffff');
      break;
    case 'sunflower':
      ctx.strokeStyle = '#3d7a2e';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx, baseY - 44 * s);
      ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        leaf(ctx, cx + Math.cos(a) * 12 * s, baseY - 46 * s, 12 * s, a, '#ffd54f');
      }
      circle(ctx, cx, baseY - 46 * s, 9 * s, '#6d4c41');
      break;
    case 'strawberry':
      leaf(ctx, cx - 8 * s, baseY - 14 * s, 16 * s, -0.8, leafC);
      leaf(ctx, cx + 8 * s, baseY - 14 * s, 16 * s, 0.8, leafC);
      circle(ctx, cx - 7 * s, baseY - 6 * s, 5 * s, fruitC);
      circle(ctx, cx + 7 * s, baseY - 4 * s, 5 * s, fruitC);
      circle(ctx, cx, baseY - 10 * s, 5 * s, '#e53935');
      break;
    case 'pumpkin':
      ctx.fillStyle = fruitC;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 8 * s, 18 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e65100';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 20 * s);
      ctx.lineTo(cx, baseY + 3 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 9 * s, baseY - 18 * s);
      ctx.quadraticCurveTo(cx - 12 * s, baseY - 8 * s, cx - 9 * s, baseY + 2 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 9 * s, baseY - 18 * s);
      ctx.quadraticCurveTo(cx + 12 * s, baseY - 8 * s, cx + 9 * s, baseY + 2 * s);
      ctx.stroke();
      break;
    case 'corn': {
      ctx.strokeStyle = '#3d7a2e';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx, baseY - 46 * s);
      ctx.stroke();
      leaf(ctx, cx - 4 * s, baseY - 20 * s, 20 * s, -1.1, leafC);
      leaf(ctx, cx + 4 * s, baseY - 30 * s, 20 * s, 1.1, leafC);
      ctx.fillStyle = fruitC;
      rr(ctx, cx - 10 * s, baseY - 34 * s, 9 * s, 16 * s, 4);
      ctx.fill();
      rr(ctx, cx + 2 * s, baseY - 26 * s, 9 * s, 16 * s, 4);
      ctx.fill();
      break;
    }
    case 'blueberry':
      circle(ctx, cx - 10 * s, baseY - 16 * s, 11 * s, leafC);
      circle(ctx, cx + 10 * s, baseY - 16 * s, 11 * s, leafC);
      circle(ctx, cx, baseY - 22 * s, 12 * s, '#2e7d32');
      circle(ctx, cx - 8 * s, baseY - 20 * s, 4 * s, fruitC);
      circle(ctx, cx + 6 * s, baseY - 24 * s, 4 * s, fruitC);
      circle(ctx, cx, baseY - 14 * s, 4 * s, fruitC);
      break;
    case 'moonmelon':
      ctx.strokeStyle = '#2e7d32';
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 14 * s, baseY);
      ctx.quadraticCurveTo(cx, baseY - 12 * s, cx + 14 * s, baseY);
      ctx.stroke();
      circle(ctx, cx, baseY - 8 * s, 11 * s, fruitC);
      ctx.strokeStyle = '#4db6ac';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.arc(cx, baseY - 8 * s, 6 * s, 0.3, 2.4);
      ctx.stroke();
      break;
    case 'apple': {
      ctx.fillStyle = '#6d4c41';
      ctx.fillRect(cx - 3 * s, baseY - 22 * s, 6 * s, 22 * s);
      circle(ctx, cx - 10 * s, baseY - 26 * s, 12 * s, leafC);
      circle(ctx, cx + 10 * s, baseY - 26 * s, 12 * s, leafC);
      circle(ctx, cx, baseY - 34 * s, 13 * s, '#43a047');
      circle(ctx, cx - 9 * s, baseY - 30 * s, 4 * s, fruitC);
      circle(ctx, cx + 8 * s, baseY - 36 * s, 4 * s, fruitC);
      circle(ctx, cx + 2 * s, baseY - 24 * s, 4 * s, fruitC);
      break;
    }
    default:
      circle(ctx, cx, topY - 6 * s, 7 * s, fruitC);
  }
}

function drawWeed(ctx, cx, baseY, s) {
  ctx.strokeStyle = '#1b5e20';
  ctx.lineWidth = 2 * s;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 4 * s, baseY);
    ctx.lineTo(cx + i * 6 * s, baseY - 16 * s - Math.abs(i) * 2 * s);
    ctx.stroke();
  }
  text(ctx, '!', cx, baseY - 24 * s, 13, '#ffeb3b');
}

function drawWateringCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#2f9e8f';
  rr(ctx, -14 * s, -10 * s, 26 * s, 20 * s, 5);
  ctx.fill();
  ctx.fillStyle = '#237a6e';
  ctx.fillRect(-14 * s, -10 * s, 26 * s, 5 * s);
  ctx.strokeStyle = '#237a6e';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(12 * s, -6 * s);
  ctx.lineTo(26 * s, -16 * s);
  ctx.stroke();
  ctx.fillStyle = '#8fd8ce';
  ctx.beginPath();
  ctx.moveTo(24 * s, -20 * s);
  ctx.lineTo(30 * s, -18 * s);
  ctx.lineTo(28 * s, -10 * s);
  ctx.lineTo(24 * s, -12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#237a6e';
  ctx.beginPath();
  ctx.arc(-16 * s, 0, 8 * s, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawGardener(ctx, x, y, s, state, now) {
  // Straw-hat gardener standing on the garden path, holding the selected tool.
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(x - 14 * s, y - 34 * s, 28 * s, 34 * s); // apron body
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(x - 14 * s, y - 34 * s, 28 * s, 6 * s);
  circle(ctx, x, y - 44 * s, 11 * s, '#ffcc9e'); // face
  ctx.fillStyle = '#f9d976'; // straw hat
  ctx.beginPath();
  ctx.ellipse(x, y - 52 * s, 20 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 10 * s, y - 62 * s, 20 * s, 10 * s);
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(x - 10 * s, y - 54 * s, 20 * s, 3 * s);
  ctx.fillStyle = '#3e2723';
  circle(ctx, x - 4 * s, y - 44 * s, 1.5 * s, '#3e2723');
  circle(ctx, x + 4 * s, y - 44 * s, 1.5 * s, '#3e2723');
  // Arm + held tool
  const armX = x + 14 * s;
  const armY = y - 26 * s;
  ctx.strokeStyle = '#ffcc9e';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(x + 8 * s, y - 28 * s);
  ctx.lineTo(armX + 6 * s, armY + 4 * s);
  ctx.stroke();
  if (state.tool === 'can') {
    drawWateringCan(ctx, armX + 16 * s, armY + 8 * s, s, -0.25);
    // falling droplets while watering
    const splash = Math.max(0, state.splash);
    if (splash > 0 || state.tool === 'can') {
      for (let i = 0; i < 5; i += 1) {
        const dropY = armY + 22 * s + ((now / 90 + i * 7) % 14) * s;
        circle(ctx, armX + 26 * s + (i % 2) * 8 * s, dropY, 2 * s, '#4fc3f7');
      }
    }
  } else if (state.tool === 'trowel') {
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(armX + 6 * s, armY + 4 * s);
    ctx.lineTo(armX + 16 * s, armY + 16 * s);
    ctx.stroke();
    ctx.fillStyle = '#b0bec5';
    ctx.beginPath();
    ctx.moveTo(armX + 16 * s, armY + 16 * s);
    ctx.lineTo(armX + 24 * s, armY + 26 * s);
    ctx.lineTo(armX + 14 * s, armY + 26 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = '#78909c';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(armX + 8 * s, armY + 6 * s);
    ctx.lineTo(armX + 22 * s, armY + 18 * s);
    ctx.moveTo(armX + 8 * s, armY + 18 * s);
    ctx.lineTo(armX + 22 * s, armY + 6 * s);
    ctx.stroke();
  }
  text(ctx, 'YOU · GARDENER', x, y + 14 * s, 10, '#5d4037');
}

function drawHeader(ctx, state, now) {
  const h = LAYOUT.header;
  ctx.fillStyle = '#2e4d2a';
  ctx.fillRect(h.x, h.y, h.w, h.h);
  ctx.fillStyle = '#1e331c';
  ctx.fillRect(h.x, h.y + h.h - 4, h.w, 4);
  text(ctx, '🌻 SUNVALE GARDEN', 16, 20, 22, '#fffde7');
  text(ctx, '12 Crops · 4 Seasons · 3 Tools · 7-Day Market Week', 16, 42, 12, '#c8e6c9');
  // Season calendar strip: 4 seasons x 7 days
  const calX = 330;
  const calY = 8;
  const cellW = 17;
  const cellH = 26;
  for (let s = 0; s < 4; s += 1) {
    const season = SEASONS[s];
    const gx = calX + s * (7 * cellW + 10);
    text(ctx, `${season.icon} ${season.short}`, gx + 3, 16, 10, '#e8f5e9');
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      const dayIndex = s * SEASON_DAYS + d;
      const cx = gx + d * cellW;
      const isNow = dayIndex === state.dayIndex % 28;
      const isPast = dayIndex < state.dayIndex % 28;
      ctx.fillStyle = isNow ? '#ffd54f' : season.color;
      ctx.globalAlpha = isPast ? 0.35 : isNow ? 1 : 0.75;
      rr(ctx, cx, calY + 10, cellW - 2, cellH, 3);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (isNow) {
        ctx.strokeStyle = '#fffde7';
        ctx.lineWidth = 2;
        rr(ctx, cx, calY + 10, cellW - 2, cellH, 3);
        ctx.stroke();
      }
      text(ctx, String(d + 1), cx + (cellW - 2) / 2, calY + 23, 11, isNow ? '#3e2723' : '#ffffff', 'bold', 'center');
    }
  }
  // Gold / day / weather, right side
  const rx = CANVAS_W - 16;
  text(ctx, `🪙 ${state.gold}g`, rx, 18, 20, '#ffd54f', 'bold', 'right');
  const season = seasonOfDay(state.dayIndex);
  const weather = weatherById(state.weather);
  text(ctx, `Day ${state.dayIndex + 1} · ${season.name} ${dayInSeason(state.dayIndex)}/7`, rx, 40, 13, '#ffffff', 'bold', 'right');
  text(ctx, `${weather.icon} ${weather.name} → ${weatherById(state.weatherTomorrow).name}`, rx - 240, 40, 12, '#e8f5e9', 'normal', 'right');
  // time-of-day bar
  ctx.fillStyle = '#1e331c';
  rr(ctx, rx - 360, 8, 110, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd54f';
  rr(ctx, rx - 360, 8, 110 * state.timeOfDay, 8, 4);
  ctx.fill();
  text(ctx, state.timeOfDay < 0.5 ? '☀️ morning' : state.timeOfDay < 0.8 ? '🌤️ afternoon' : '🌆 dusk', rx - 244, 12, 10, '#c8e6c9', 'normal', 'left');
}

function drawLeftPanel(ctx, state) {
  const p = LAYOUT.left;
  panel(ctx, p.x, p.y, p.w, p.h, '#fff8e1', '#d7ccc8');
  text(ctx, '🌱 SEED POUCH', p.x + 10, p.y + 18, 12, '#5d4037');
  const rows = seedRowRects();
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const r = rows[i];
    const selected = state.selectedCrop === crop.id;
    const have = state.seeds[crop.id] || 0;
    const inSeason = crop.seasons.includes(seasonOfDay(state.dayIndex).id);
    ctx.fillStyle = selected ? '#c8e6c9' : i % 2 === 0 ? '#fffde7' : '#f5efdc';
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#2e7d32';
      ctx.lineWidth = 2;
      rr(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.stroke();
    }
    circle(ctx, r.x + 12, r.y + r.h / 2, 6, crop.fruit);
    if (inSeason) {
      ctx.strokeStyle = '#f2b234';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x + 12, r.y + r.h / 2, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    text(ctx, crop.name.replace(' Tree', '').replace(' Bush', ''), r.x + 24, r.y + 12, 10, '#3e2723');
    text(ctx, `${crop.days}d · ${crop.seasons.map((s) => s.slice(0, 2).toUpperCase()).join('/')}${inSeason ? ' · ★ in season' : ''}`, r.x + 24, r.y + 25, 9, inSeason ? '#b8860b' : '#8d6e63', 'normal');
    text(ctx, `×${have}`, r.x + r.w - 66, r.y + 17, 13, have > 0 ? '#2e7d32' : '#c62828', 'bold', 'right');
    ctx.fillStyle = '#2e7d32';
    rr(ctx, r.x + r.w - 62, r.y + 6, 56, 21, 5);
    ctx.fill();
    text(ctx, `+ BUY ${crop.seed}g`, r.x + r.w - 34, r.y + 17, 10, '#ffffff', 'bold', 'center');
  }
  const ty = p.y + 34 + CROPS.length * 36 + 8;
  text(ctx, '🧰 TOOLS — keys 1/2/3', p.x + 10, ty + 8, 12, '#5d4037');
  const tools = toolRects();
  for (let i = 0; i < TOOLS.length; i += 1) {
    const tool = TOOLS[i];
    const r = tools[i];
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#a5d6a7' : '#efebe9';
    rr(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#2e7d32';
      ctx.lineWidth = 2;
      rr(ctx, r.x, r.y, r.w, r.h, 7);
      ctx.stroke();
    }
    const icon = tool.id === 'can' ? '🚿' : tool.id === 'trowel' ? '🥄' : '✂️';
    text(ctx, `${icon} ${tool.name} [${tool.key}]`, r.x + 10, r.y + 13, 13, '#3e2723');
    text(ctx, tool.blurb, r.x + 10, r.y + 28, 9, '#8d6e63', 'normal');
  }
  const cy = tools[2].y + tools[2].h + 12;
  text(ctx, `🪱 Compost ×${state.compost} — press C on a bed`, p.x + 10, cy, 11, '#5d4037');
  text(ctx, '💧 Moist soil grows, dry soil stalls.', p.x + 10, cy + 18, 10, '#8d6e63', 'normal');
}

function drawGarden(ctx, state, now) {
  const g = LAYOUT.garden;
  panel(ctx, g.x, g.y, g.w, g.h, '#aed581', '#7cb342');
  // lawn texture dots
  ctx.fillStyle = 'rgba(124,179,66,0.5)';
  for (let i = 0; i < 40; i += 1) {
    const x = g.x + 20 + ((i * 97) % (g.w - 40));
    const y = g.y + 20 + ((i * 53) % (g.h - 40));
    ctx.fillRect(x, y, 3, 3);
  }
  text(ctx, '🌿 THE FOUR BEDS — click a plot to use your tool', g.x + 12, g.y + 20, 12, '#33691e');
  const rects = plotRects();
  for (let i = 0; i < rects.length; i += 1) {
    const r = rects[i];
    const plot = state.plots[i];
    const crop = cropOf(plot);
    // bed label once per bed
    if (r.row === 0 && r.col === 0) {
      text(ctx, `BED ${String.fromCharCode(65 + r.bed)}`, r.x, r.y - 12, 11, '#33691e');
    }
    const moist = plot.moisture;
    const soil = moist >= 50 ? '#6d4c41' : moist >= 25 ? '#8d6e63' : '#a1887f';
    ctx.fillStyle = soil;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
    // furrow lines
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + r.h * 0.4);
    ctx.lineTo(r.x + r.w - 8, r.y + r.h * 0.4);
    ctx.moveTo(r.x + 8, r.y + r.h * 0.7);
    ctx.lineTo(r.x + r.w - 8, r.y + r.h * 0.7);
    ctx.stroke();
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 16;
    if (crop) {
      drawPlant(ctx, crop, stageOf(plot), cx, baseY, 1);
      if (isMature(plot)) {
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 3;
        rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 7);
        ctx.stroke();
        ctx.fillStyle = '#ffd54f';
        rr(ctx, r.x + r.w / 2 - 30, r.y + 4, 60, 15, 7);
        ctx.fill();
        text(ctx, '✓ READY', r.x + r.w / 2, r.y + 12, 10, '#3e2723', 'bold', 'center');
      } else {
        // growth bar
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        rr(ctx, r.x + 10, r.y + r.h - 10, r.w - 20, 5, 2);
        ctx.fill();
        ctx.fillStyle = '#aed581';
        rr(ctx, r.x + 10, r.y + r.h - 10, (r.w - 20) * plot.progress, 5, 2);
        ctx.fill();
      }
    }
    if (plot.weed) drawWeed(ctx, cx + 18, baseY, 0.8);
    if (plot.pest) {
      text(ctx, '🐛!', cx + 22, r.y + 22, 13, '#ff7043');
    }
    if (plot.compost) {
      ctx.fillStyle = '#4e342e';
      circle(ctx, r.x + 10, r.y + r.h - 8, 2.5, '#4e342e');
      circle(ctx, r.x + 16, r.y + r.h - 6, 2.5, '#4e342e');
      circle(ctx, r.x + 22, r.y + r.h - 8, 2.5, '#4e342e');
    }
    // moisture meter
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    rr(ctx, r.x + 8, r.y + r.h - 26, 8, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#29b6f6';
    const mh = 18 * (moist / 100);
    rr(ctx, r.x + 8, r.y + r.h - 26 + (18 - mh), 8, mh, 3);
    ctx.fill();
    if (plot.justWatered > 0) {
      for (let d = 0; d < 4; d += 1) {
        circle(ctx, cx - 12 + d * 8, r.y + 18 + ((now / 120 + d * 3) % 8), 2.5, '#4fc3f7');
      }
    }
    if (state.hoverPlot === i) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
  }
  // gardener strip at the bottom of the garden
  const gy = g.y + g.h - 84;
  ctx.fillStyle = 'rgba(255,248,225,0.85)';
  rr(ctx, g.x + 10, gy, g.w - 20, 74, 10);
  ctx.fill();
  drawGardener(ctx, g.x + 52, gy + 56, 1, state, now);
  const tool = TOOLS.find((t) => t.id === state.tool);
  const crop = CROP_BY_ID[state.selectedCrop];
  text(ctx, `Holding: ${tool.name} — ${tool.verb} with a click`, g.x + 135, gy + 20, 13, '#3e2723');
  text(ctx, `Seed in pocket: ${crop.name} ×${state.seeds[crop.id] || 0} · Compost ×${state.compost}`, g.x + 135, gy + 40, 12, '#5d4037', 'normal');
  text(ctx, `Planted ${state.plots.filter((p) => p.cropId).length}/24 beds · ${state.plots.filter((p) => p.cropId && p.progress >= 1).length} ready to harvest`, g.x + 135, gy + 58, 12, '#2e7d32');
  // weather particles over the garden
  const weather = weatherById(state.weather);
  if (weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(100,181,246,0.8)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 24; i += 1) {
      const x = g.x + ((i * 137 + now / 12) % (g.w - 20)) + 10;
      const y = g.y + ((i * 89 + now / 6) % 500) + 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 12);
      ctx.stroke();
    }
  } else if (weather.id === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 24; i += 1) {
      const x = g.x + ((i * 113 + now / 25) % (g.w - 20)) + 10;
      const y = g.y + ((i * 71 + now / 14) % 500) + 60;
      circle(ctx, x, y, 2.5, 'rgba(255,255,255,0.95)');
    }
  }
}

function drawRightPanel(ctx, state) {
  const p = LAYOUT.right;
  panel(ctx, p.x, p.y, p.w, p.h, '#fff8e1', '#d7ccc8');
  text(ctx, '🧺 HARVEST BASKET', p.x + 10, p.y + 18, 13, '#5d4037');
  text(ctx, `value ${basketValue(state)}g · ${basketCount(state)} crops`, p.x + 150, p.y + 18, 11, '#8d6e63', 'normal');
  const rows = harvestRowRects();
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const r = rows[i];
    const have = state.harvest[crop.id] || 0;
    ctx.fillStyle = i % 2 === 0 ? '#fffde7' : '#f5efdc';
    rr(ctx, r.x, r.y, r.w, r.h, 5);
    ctx.fill();
    circle(ctx, r.x + 10, r.y + r.h / 2, 5, crop.fruit);
    text(ctx, crop.name, r.x + 22, r.y + r.h / 2, 11, '#3e2723', 'normal');
    text(ctx, `×${have}`, r.x + 150, r.y + r.h / 2, 12, have > 0 ? '#2e7d32' : '#bcaaa4');
    const price = sellPrice(state, crop.id);
    const mult = marketMultiplier(state, crop.id);
    text(ctx, `${price}g ${mult >= 1.15 ? '▲' : mult <= 0.9 ? '▼' : '·'}`, r.x + r.w - 8, r.y + r.h / 2, 11, mult >= 1.15 ? '#2e7d32' : mult <= 0.9 ? '#c62828' : '#8d6e63', 'bold', 'right');
  }
  const sellY = rows[11].y + rows[11].h + 10;
  ctx.fillStyle = '#f2b234';
  rr(ctx, p.x + 8, sellY, p.w - 16, 30, 7);
  ctx.fill();
  text(ctx, `💰 SELL ALL — ${basketValue(state)}g  (key S)`, p.x + p.w / 2, sellY + 15, 13, '#3e2723', 'bold', 'center');
  const qy = sellY + 44;
  text(ctx, `🎯 QUESTS — ${questsCompleted(state)}/5 done`, p.x + 10, qy, 13, '#5d4037');
  for (let i = 0; i < QUESTS.length; i += 1) {
    const q = QUESTS[i];
    const done = !!state.questsDone[q.id];
    const prog = Math.min(q.goal, q.progress(state));
    const y = qy + 16 + i * 34;
    ctx.fillStyle = done ? '#e8f5e9' : '#fffde7';
    rr(ctx, p.x + 8, y, p.w - 16, 30, 6);
    ctx.fill();
    text(ctx, done ? '✅' : '⬜', p.x + 20, y + 15, 12, '#3e2723');
    text(ctx, `${q.name} — ${q.hint}`, p.x + 38, y + 9, 11, done ? '#2e7d32' : '#3e2723', done ? 'bold' : 'normal');
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    rr(ctx, p.x + 38, y + 20, 150, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#7ec850';
    rr(ctx, p.x + 38, y + 20, 150 * (prog / q.goal), 6, 3);
    ctx.fill();
    text(ctx, `${prog}/${q.goal} · +${q.reward}g`, p.x + 196, y + 22, 10, '#8d6e63', 'normal');
  }
  const ty = qy + 16 + QUESTS.length * 34 + 8;
  text(ctx, '📅 MARKET WEEK', p.x + 10, ty, 12, '#5d4037');
  text(ctx, `Day ${state.marketDay}/7 — prices re-roll weekly`, p.x + 10, ty + 16, 10, '#8d6e63', 'normal');
  const best = [...CROPS].sort((a, b) => marketMultiplier(state, b.id) - marketMultiplier(state, a.id)).slice(0, 3);
  text(ctx, `Hot: ${best.map((c) => `${c.name} ${(marketMultiplier(state, c.id)).toFixed(1)}×`).join('  ·  ')}`, p.x + 10, ty + 32, 10, '#2e7d32');
  text(ctx, 'Tip: plant what the season loves — it grows', p.x + 10, ty + 48, 10, '#8d6e63', 'normal');
  text(ctx, 'fastest and harvests +1. Rain waters free!', p.x + 10, ty + 62, 10, '#8d6e63', 'normal');
}

function drawBottomBar(ctx, state) {
  const b = LAYOUT.bottom;
  panel(ctx, b.x, b.y, b.w, b.h, '#2e4d2a', '#1e331c');
  const plot = state.hoverPlot >= 0 ? state.plots[state.hoverPlot] : null;
  let info = 'Hover a bed to inspect it · Click to use your tool · Space = End Day · H = Help';
  if (plot) {
    const crop = cropOf(plot);
    if (crop) {
      info = `Bed ${plot.bed + 1} · ${crop.name} · ${isMature(plot) ? 'READY — harvest with Shears!' : `growing ${Math.round(plot.progress * 100)}% (${crop.days}d crop)`} · soil ${Math.round(plot.moisture)}%${plot.compost ? ' · composted' : ''}${plot.weed ? ' · WEED!' : ''}${plot.pest ? ' · APHIDS!' : ''}`;
    } else {
      info = `Bed ${plot.bed + 1} · empty soil ${Math.round(plot.moisture)}%${plot.weed ? ' · WEED — clear with Shears' : ''} · plant ${CROP_BY_ID[state.selectedCrop].name} with the Trowel`;
    }
  }
  text(ctx, info, b.x + 12, b.y + 15, 12, '#e8f5e9', 'normal');
  const log = state.log[0] || '';
  text(ctx, log, b.x + 12, b.y + 34, 11, '#a5d6a7', 'normal');
  // End Day button
  ctx.fillStyle = '#ffd54f';
  rr(ctx, b.x + b.w - 190, b.y + 8, 178, 32, 8);
  ctx.fill();
  text(ctx, '🌙 END DAY  (Space)', b.x + b.w - 101, b.y + 24, 14, '#3e2723', 'bold', 'center');
}

function drawDaySummary(ctx, state) {
  const s = state.daySummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(30,51,28,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 460;
  const h = 300;
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  panel(ctx, x, y, w, h, '#fffde7', '#8d6e63');
  text(ctx, `🌙 DAY ${s.day} — ${s.season}`, x + w / 2, y + 32, 22, '#3e2723', 'bold', 'center');
  text(ctx, `Weather: ${s.weather}`, x + w / 2, y + 64, 14, '#5d4037', 'normal', 'center');
  text(ctx, `${s.matured} crop${s.matured === 1 ? '' : 's'} ripened overnight`, x + w / 2, y + 92, 14, '#2e7d32', 'normal', 'center');
  text(ctx, s.tip, x + w / 2, y + 122, 13, '#5d4037', 'normal', 'center');
  text(ctx, `Gold: ${state.gold}g · Harvested: ${state.stats.harvested} · Sold: ${state.stats.sold}`, x + w / 2, y + 152, 13, '#3e2723', 'normal', 'center');
  text(ctx, `Quests done: ${questsCompleted(state)}/5`, x + w / 2, y + 178, 13, '#3e2723', 'normal', 'center');
  ctx.fillStyle = '#2e7d32';
  rr(ctx, x + w / 2 - 110, y + 210, 220, 40, 8);
  ctx.fill();
  text(ctx, '▶ KEEP GARDENING (Space)', x + w / 2, y + 230, 14, '#ffffff', 'bold', 'center');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(30,51,28,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 720;
  const h = 420;
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  panel(ctx, x, y, w, h, '#fffde7', '#8d6e63');
  text(ctx, '🌻 SUNVALE GARDEN', x + w / 2, y + 56, 40, '#2e7d32', 'bold', 'center');
  text(ctx, '12 Crops · 4 Seasons · 3 Tools · 7-Day Market Week', x + w / 2, y + 96, 16, '#5d4037', 'normal', 'center');
  text(ctx, 'Plant seeds with the Trowel · Water with the Can · Harvest with Shears', x + w / 2, y + 140, 14, '#3e2723', 'normal', 'center');
  text(ctx, 'Soil moisture carries between days · Rain waters for free · Season crops pay +1', x + w / 2, y + 166, 14, '#3e2723', 'normal', 'center');
  text(ctx, 'Weeds and aphids creep in overnight — clear them before they stall growth', x + w / 2, y + 192, 14, '#3e2723', 'normal', 'center');
  text(ctx, 'Sell harvests at the weekly market · Finish quests · Grow the Golden Apple Tree', x + w / 2, y + 218, 14, '#3e2723', 'normal', 'center');
  ctx.fillStyle = '#2e7d32';
  rr(ctx, x + w / 2 - 150, y + 260, 300, 52, 10);
  ctx.fill();
  text(ctx, '▶ START GARDENING', x + w / 2, y + 286, 18, '#ffffff', 'bold', 'center');
  text(ctx, 'Mouse + keyboard · 1/2/3 tools · B buy seed · C compost · S sell all · Space end day', x + w / 2, y + 340, 12, '#8d6e63', 'normal', 'center');
  text(ctx, 'An original game — art, names and music drawn and written for Sunvale.', x + w / 2, y + 366, 11, '#8d6e63', 'normal', 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(30,51,28,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 560;
  const h = 340;
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  panel(ctx, x, y, w, h, '#fffde7', '#8d6e63');
  text(ctx, 'HOW TO PLAY', x + w / 2, y + 34, 22, '#2e7d32', 'bold', 'center');
  const lines = [
    '1 / 2 / 3 — pick Trowel, Watering Can, Shears',
    'Click a seed, then a bed to plant it (Trowel)',
    'Click a bed with the Can to water (+45 moisture)',
    'Click a ripe (gold-ringed) bed with Shears to harvest',
    'C — compost a planted bed for +50% growth',
    'B — buy one more of the selected seed',
    'S — sell the whole harvest basket',
    'Space — end the day: crops grow, weather rolls',
    '★ = in season: grows fastest and harvests +1',
    'M — mute · H — close this help',
  ];
  lines.forEach((line, i) => text(ctx, line, x + 28, y + 66 + i * 26, 13, '#3e2723', 'normal'));
}

export function render(ctx, state, now, showHelp) {
  ctx.fillStyle = '#c8e6c9';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawHeader(ctx, state, now);
  drawLeftPanel(ctx, state);
  drawGarden(ctx, state, now);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  if (state.daySummary) drawDaySummary(ctx, state);
  if (!state.started) drawTitle(ctx, state);
  if (showHelp) drawHelp(ctx);
  // cursor tool badge
  if (state.cursor.inside && state.started && !state.daySummary) {
    const tool = TOOLS.find((t) => t.id === state.tool);
    ctx.fillStyle = 'rgba(46,77,42,0.9)';
    rr(ctx, state.cursor.x + 14, state.cursor.y + 14, 118, 22, 6);
    ctx.fill();
    text(ctx, `${tool.id === 'can' ? '🚿' : tool.id === 'trowel' ? '🥄' : '✂️'} ${tool.verb}`, state.cursor.x + 20, state.cursor.y + 25, 11, '#ffffff');
  }
}
