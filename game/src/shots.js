import { startMap, refreshRanges, forecastFor, unitById } from './world.js';

const placedIds = new Set();
function place(state, name, x, y, hp) {
  const u = state.units.find(u => u.name.includes(name) && !placedIds.has(u.id));
  if (u) { placedIds.add(u.id); u.x = x; u.y = y; if (hp !== undefined) u.hp = hp; }
}

function setActive(state, name) {
  const u = state.units.find(u => u.name.includes(name));
  if (!u) return;
  state.activeId = u.id;
  state.selectedId = u.id;
  state.mode = 'move';
  state.forecast = null;
  const idx = state.order.indexOf(u.id);
  for (let i = 0; i < idx; i++) {
    const o = unitById(state, state.order[i]);
    if (o) o.acted = true;
  }
  u.acted = false;
  refreshRanges(state);
}

export function stageShot(state, shot, rng) {
  placedIds.clear(); // each staged scene places every wraith exactly once
  if (shot === 'play') {
    startMap(state, 0);
    state.round = 2;
    place(state, 'Kael', 4, 4);
    place(state, 'Bram', 3, 6);
    place(state, 'Sera', 2, 3);
    place(state, 'Mira', 2, 5);
    place(state, 'Noor', 1, 4);
    place(state, 'Wraith', 7, 3, 11);
    place(state, 'Wraith', 8, 5, 20);
    place(state, 'Wraith', 9, 2, 20);
    place(state, 'Wraith', 9, 6, 20);
    place(state, 'Brute', 10, 4, 30);
    place(state, 'Hexer', 10, 1, 18);
    place(state, 'Wraith', 8, 7, 20);
    setActive(state, 'Kael');
    state.cursor = { x: 7, y: 3 };
    state.log = [
      'Kael hits Ash Wraith for 9',
      'Sera volleys the ford',
      'Ash Brute misses Bram',
      'Noor mends Kael +12',
      'Round 2 — your move'
    ];
    state.banner = '';
    state.bannerTime = 0;
    return { screen: 'play' };
  }
  if (shot === 'aim') {
    startMap(state, 0);
    state.round = 2;
    place(state, 'Kael', 4, 4);
    place(state, 'Bram', 3, 6);
    place(state, 'Sera', 4, 3);
    place(state, 'Mira', 2, 5);
    place(state, 'Noor', 1, 4);
    place(state, 'Wraith', 7, 3, 11);
    place(state, 'Wraith', 8, 5, 20);
    place(state, 'Wraith', 9, 2, 20);
    place(state, 'Wraith', 9, 6, 20);
    place(state, 'Brute', 10, 4, 30);
    place(state, 'Hexer', 10, 1, 18);
    place(state, 'Wraith', 8, 7, 20);
    const sera = state.units.find(u => u.name.includes('Sera'));
    const wraith = state.units.find(u => u.name.includes('Wraith') && u.x === 7 && u.y === 3);
    setActive(state, 'Sera');
    state.mode = 'forecast';
    state.selectedId = wraith?.id;
    state.cursor = { x: 7, y: 3 };
    if (sera && wraith) state.forecast = forecastFor(state, sera, wraith);
    state.log = [
      'Kael hits Ash Wraith for 9',
      'Sera volleys the ford',
      'Ash Brute misses Bram',
      'Noor mends Kael +12',
      'Round 2 — your move'
    ];
    state.banner = '';
    state.bannerTime = 0;
    return { screen: 'play' };
  }
  if (shot === 'nova') {
    startMap(state, 0);
    state.round = 2;
    place(state, 'Kael', 4, 4);
    place(state, 'Bram', 3, 6);
    place(state, 'Sera', 2, 3);
    place(state, 'Mira', 5, 4);
    place(state, 'Noor', 1, 4);
    const w1 = state.units.find(u => u.name.includes('Wraith') && u.x === 7 && u.y === 3);
    const w2 = state.units.find(u => u.name.includes('Wraith') && u.x === 8 && u.y === 5);
    const w3 = state.units.find(u => u.name.includes('Wraith') && u.x === 9 && u.y === 2);
    const w4 = state.units.find(u => u.name.includes('Wraith') && u.x === 9 && u.y === 6);
    const w5 = state.units.find(u => u.name.includes('Wraith') && u.x === 8 && u.y === 7);
    place(state, 'Brute', 10, 4, 30);
    place(state, 'Hexer', 10, 1, 8);
    if (w1) w1.hp = 5;
    if (w2) w2.hp = 5;
    if (w3) w3.hp = 20;
    if (w4) w4.hp = 20;
    if (w5) w5.hp = 20;
    setActive(state, 'Mira');
    state.banner = 'EMBER NOVA!'; // Mira's signature blast over the vent field
    state.bannerTime = 2;
    state.floaters = [
      { x: 7, y: 3, text: '-10', color: '#ff6600', life: 1.2 },
      { x: 8, y: 5, text: '-10', color: '#ff6600', life: 1.2 },
      { x: 7, y: 4, text: '-10', color: '#ff6600', life: 1.2 }
    ];
    state.log = [
      'Mira casts Ember Nova!',
      'Ash Wraith takes 10',
      'Cinder Hexer takes 10',
      'Vent flares under the brute'
    ];
    return { screen: 'play' };
  }
  if (shot === 'victory') {
    startMap(state, 0);
    state.phase = 'victory';
    state.showCampaign = true;
    state.stars = [3, 2, 0];
    state.unlocked = 2;
    state.round = 6;
    state.kills = 7;
    state.units.forEach(u => { if (u.side === 'enemy') { u.alive = false; u.hp = 0; } });
    place(state, 'Kael', 4, 4);
    place(state, 'Bram', 3, 6);
    place(state, 'Sera', 2, 3);
    place(state, 'Mira', 2, 5);
    place(state, 'Noor', 1, 4);
    state.log = [
      'Victory in 6 rounds!',
      'Kael fells the Ash Brute',
      'The standard still flies'
    ];
    state.banner = 'VICTORY!';
    state.bannerTime = 2;
    return { screen: 'victory' };
  }
  return { screen: 'play' };
}
