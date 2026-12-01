// Sunvale Garden — bootstrap and game loop. One job: wire the canvas, the state
// and the modules together, run the frame loop, and stage ?shot= scenes.
import { CANVAS_W, CANVAS_H } from './config.js';
import { createState } from './state.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { handleClick, handleKey, handleMove, initMarket } from './input.js';
import { stageShot } from './shots.js';
import { rollWeather } from './weather.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const errorsEl = document.getElementById('errors');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') || '0');
const seed = Number.isFinite(seedParam) && seedParam !== 0 ? seedParam : (Date.now() % 2147483647);

const state = createState(seed);
const audio = createAudio();
let showHelp = false;
// Debug hook for local playtests (harmless in the shipped game).
window.__sunvale = { state, audio };

initMarket(state);
rollWeather(state);
state.weather = 'sunny';
state.weatherTomorrow = 'cloudy';

if (shotName) {
  stageShot(shotName, state);
  state.timeOfDay = 0.45;
}

window.addEventListener('error', (event) => {
  if (errorsEl) errorsEl.textContent += `${event.message}\n`;
});

function scaleCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = Math.min(window.innerWidth / CANVAS_W, window.innerHeight / CANVAS_H);
  canvas.style.width = `${CANVAS_W * scale}px`;
  canvas.style.height = `${CANVAS_H * scale}px`;
  canvas.width = Math.round(CANVAS_W * dpr);
  canvas.height = Math.round(CANVAS_H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

canvas.addEventListener('click', (event) => {
  audio.unlock();
  const { x, y } = toGameCoords(event);
  handleClick(state, audio, x, y, {});
});

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = toGameCoords(event);
  handleMove(state, x, y);
});

canvas.addEventListener('mouseleave', () => {
  state.cursor.inside = false;
  state.hoverPlot = -1;
});

window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
  audio.unlock();
  const toggleHelp = handleKey(state, audio, event.key, {});
  if (toggleHelp) showHelp = !showHelp;
});

window.addEventListener('resize', scaleCanvas);
scaleCanvas();

let lastNow = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - lastNow) / 1000 || 0);
  lastNow = now;
  if (state.started && !state.daySummary) {
    state.timeOfDay = Math.min(0.95, state.timeOfDay + dt * 0.004);
  }
  if (state.splash > 0) state.splash = Math.max(0, state.splash - dt * 0.5);
  render(ctx, state, now, showHelp);
  if (statusEl) {
    statusEl.textContent = `Sunvale Garden, day ${state.dayIndex + 1}, ${state.gold} gold, tool ${state.tool}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
