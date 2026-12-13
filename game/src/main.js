import { CONFIG, BUTTONS } from './config.js';
import { createRng } from './random.js';
import { createWorld, startMap, activeUnit, clickTile, confirmAttack, useAbilityMode, endActive, step, refreshRanges } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

window.onerror = (msg, src, line, col, err) => {
  window.__shotError = `${msg} at ${src}:${line}:${col}`;
};

const params = new URLSearchParams(window.location.search);
const seedStr = params.get('seed');
const seed = seedStr ? parseInt(seedStr, 10) || 1234567 : 1234567;
const shotMode = params.get('shot');

const rng = createRng(seed);
const state = createWorld(rng, seed);
startMap(state, 0);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

const input = createInput(canvas);
const renderer = createRenderer(canvas);
const audio = createAudio();

const soundMap = {
  select: () => audio.select(),
  move: () => audio.move(),
  attack: () => audio.hit(),
  hit: () => audio.hit(),
  miss: () => audio.miss(),
  counter: () => audio.hit(),
  kill: () => audio.hit(),
  ability: () => audio.select(),
  heal: () => audio.heal(),
  nova: () => audio.nova(),
  volley: () => audio.volley(),
  charge: () => audio.charge(),
  victory: () => audio.victory(),
  defeat: () => audio.defeat(),
  endTurn: () => audio.endTurn(),
  enemyTurn: () => audio.endTurn(),
  round: () => audio.select(),
  vent: () => audio.vent(),
  invalid: () => audio.invalid()
};

function handleEvents(events) {
  if (!events) return;
  for (const e of events) {
    if (soundMap[e]) soundMap[e]();
  }
}

if (shotMode) {
  state.phase = 'play';
  refreshRanges(state);
  stageShot(state, shotMode, rng);
  renderer.draw(state);
  renderer.draw(state);
  window.__shotReady = true;
} else {
  state.phase = 'title';
  refreshRanges(state);
}

let lastPhase = state.phase;
function updateStatus() {
  if (state.phase !== lastPhase) {
    lastPhase = state.phase;
    if (state.phase === 'title') statusEl.textContent = 'Emberfall Standard - Click or Press Confirm to Start';
    else if (state.phase === 'play') statusEl.textContent = `Map: ${state.mapName} | Round ${state.round}`;
    else if (state.phase === 'victory') statusEl.textContent = 'Victory! Click or Confirm for Next Map';
    else if (state.phase === 'defeat') statusEl.textContent = 'Defeat. Click or Confirm to Restart';
  }
}
updateStatus();

let lastTime = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = lastTime ? Math.min(Math.max((now - lastTime) / 1000, 0), 0.05) : 0;
  lastTime = now;

  if (shotMode) {
    renderer.draw(state);
    return;
  }

  const clicks = input.takeClicks();
  if (clicks.length > 0) {
    audio.unlock();
    for (const c of clicks) {
      if (state.phase === 'title') {
        state.phase = 'play';
        refreshRanges(state);
      } else if (state.phase === 'victory') {
        startMap(state, Math.min(2, state.mapIndex + 1));
        refreshRanges(state);
      } else if (state.phase === 'defeat') {
        startMap(state, state.mapIndex);
        refreshRanges(state);
      } else if (state.phase === 'play') {
        const u = activeUnit(state);
        const isPlayerActive = u && u.side === 'player';
        if (isPlayerActive && c.x >= BUTTONS.ability.x && c.x <= BUTTONS.ability.x + BUTTONS.ability.w &&
            c.y >= BUTTONS.ability.y && c.y <= BUTTONS.ability.y + BUTTONS.ability.h) {
          handleEvents([useAbilityMode(state)]);
        } else if (isPlayerActive && c.x >= BUTTONS.endTurn.x && c.x <= BUTTONS.endTurn.x + BUTTONS.endTurn.w &&
                   c.y >= BUTTONS.endTurn.y && c.y <= BUTTONS.endTurn.y + BUTTONS.endTurn.h) {
          handleEvents(endActive(state));
        } else {
          const tx = Math.floor((c.x - CONFIG.boardX) / CONFIG.tile);
          const ty = Math.floor((c.y - CONFIG.boardY) / CONFIG.tile);
          if (tx >= 0 && tx < CONFIG.cols && ty >= 0 && ty < CONFIG.rows) {
            handleEvents(clickTile(state, tx, ty));
          }
        }
      }
    }
  }

  const hover = input.hover();
  if (hover) {
    const tx = Math.floor((hover.x - CONFIG.boardX) / CONFIG.tile);
    const ty = Math.floor((hover.y - CONFIG.boardY) / CONFIG.tile);
    if (tx >= 0 && tx < CONFIG.cols && ty >= 0 && ty < CONFIG.rows) {
      state.cursor.x = tx;
      state.cursor.y = ty;
    }
  }

  if (input.takeAction('mute')) {
    audio.setMuted(!audio.muted);
  }
  if (input.takeAction('restart')) {
    startMap(state, state.mapIndex);
    refreshRanges(state);
  }
  if (input.takeAction('campaign')) {
    if (state.phase === 'victory') {
      state.showCampaign = !state.showCampaign;
    }
  }
  for (let i = 0; i < 3; i++) {
    if (input.takeAction(`map${i+1}`)) {
      if (i < state.unlocked) {
        startMap(state, i);
        refreshRanges(state);
        state.phase = 'play';
      }
    }
  }

  const uActive = activeUnit(state);
  const isPlayer = uActive && uActive.side === 'player';

  if (input.takeAction('confirm')) {
    audio.unlock();
    if (state.phase === 'title') {
      state.phase = 'play';
      refreshRanges(state);
    } else if (state.phase === 'play') {
      if (state.forecast) {
        handleEvents(confirmAttack(state));
      }
    } else if (state.phase === 'victory') {
      startMap(state, Math.min(2, state.mapIndex + 1));
      refreshRanges(state);
    } else if (state.phase === 'defeat') {
      startMap(state, state.mapIndex);
      refreshRanges(state);
    }
  }

  if (input.takeAction('end')) {
    if (state.phase === 'play' && isPlayer) {
      handleEvents(endActive(state));
    }
  }

  if (input.takeAction('ability')) {
    if (state.phase === 'play' && isPlayer) {
      handleEvents([useAbilityMode(state)]);
    }
  }

  if (input.takeAction('cancel')) {
    if (state.phase === 'play') {
      state.mode = 'move';
      state.forecast = null;
      refreshRanges(state);
    }
  }

  if (input.takeAction('cycle')) {
    if (state.phase === 'play') {
      const enemies = state.units.filter(un => un.side === 'enemy' && un.alive);
      if (enemies.length > 0) {
        let idx = enemies.findIndex(un => un.x === state.cursor.x && un.y === state.cursor.y);
        idx = (idx + 1) % enemies.length;
        state.cursor.x = enemies[idx].x;
        state.cursor.y = enemies[idx].y;
      }
    }
  }

  if (input.takeAction('up')) {
    state.cursor.y = Math.max(0, state.cursor.y - 1);
  }
  if (input.takeAction('down')) {
    state.cursor.y = Math.min(CONFIG.rows - 1, state.cursor.y + 1);
  }
  if (input.takeAction('left')) {
    state.cursor.x = Math.max(0, state.cursor.x - 1);
  }
  if (input.takeAction('right')) {
    state.cursor.x = Math.min(CONFIG.cols - 1, state.cursor.x + 1);
  }

  if (state.phase === 'play') {
    const events = step(state, dt);
    handleEvents(events);
  }

  updateStatus();
  renderer.draw(state);
}

requestAnimationFrame(frame);