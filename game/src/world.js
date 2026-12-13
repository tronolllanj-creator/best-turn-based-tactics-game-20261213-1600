import { CONFIG, TERRAIN, PALETTE, BUTTONS } from './config.js';
import { MAPS, makeUnits, CLASSES } from './units.js';

const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];
const IN = (x,y)=> x>=0 && x<CONFIG.cols && y>=0 && y<CONFIG.rows;
const KEY = (x,y)=> x+','+y;
const MANH = (a,b)=> Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const ADJ = (a,b)=> MANH(a,b)===1;

export function createWorld(rng, seed){
  return {
    phase:'title', mapIndex:0, mapName:'', objective:'',
    terrain:[], units:[], order:[], activeId:null, selectedId:null,
    cursor:{x:0,y:0}, mode:'move',
    moveTiles:[], attackTiles:[], abilityTiles:[],
    forecast:null, log:[], floaters:[],
    banner:'', bannerTime:0, round:1, kills:0,
    stars:[0,0,0], unlocked:1, showCampaign:false,
    enemyTimer:0, message:'', time:0, rng, seed
  };
}

export function startMap(state, idx){
  const m = MAPS[idx];
  state.mapIndex = idx;
  state.mapName = m.name;
  state.objective = m.objective;
  state.terrain = m.terrain.map(r=>r.split(''));
  state.units = makeUnits(idx, state.rng);
  state.round = 1; state.kills = 0;
  state.log = [`${m.name} — ${m.objective}`];
  state.floaters = [];
  state.banner = ''; state.bannerTime = 0;
  state.showCampaign = false;
  state.phase = 'play'; // startMap begins play; main sets 'title' only for the opening panel
  const order = [...state.units].filter(u=>u.alive).sort((a,b)=> b.spd-a.spd || a.id-b.id); // ids are numbers, initiative tie-break
  state.order = order.map(u=>u.id);
  const first = state.order[0];
  const fu = unitById(state, first);
  state.activeId = first;
  state.selectedId = first;
  state.mode = fu.side==='player' ? 'move' : 'move';
  state.enemyTimer = fu.side==='enemy' ? 0.8 : 0;
  refreshRanges(state);
}

export function unitById(state, id){ return state.units.find(u=>u.id===id); }
export function activeUnit(state){ return unitById(state, state.activeId); }
export function terrainAt(state, x, y){ return state.terrain[y]?.[x] || '.'; }

function passable(state, x, y, movingUnit, ignoreOccupied){
  if(!IN(x,y)) return false;
  const t = terrainAt(state,x,y);
  if(!TERRAIN[t]) return false;
  for(const u of state.units){
    if(!u.alive) continue;
    if(u===movingUnit) continue;
    if(u.x===x && u.y===y){
      if(u.side==='enemy' || !ignoreOccupied) return false;
    }
  }
  return true;
}

export function moveTilesFor(state, unit){
  if(!unit.alive || unit.moved) return []; // both sides pathfind; refreshRanges only shows hero ranges
  const start = KEY(unit.x, unit.y);
  const dist = { [start]: 0 };
  const prev = { [start]: null };
  const q = [{x:unit.x, y:unit.y}];
  const move = unit.move;
  while(q.length){
    const cur = q.shift();
    const k = KEY(cur.x, cur.y);
    const d = dist[k];
    if(d >= move) continue;
    for(const [dx,dy] of DIRS){
      const nx=cur.x+dx, ny=cur.y+dy;
      const nk = KEY(nx,ny);
      if(!passable(state,nx,ny,unit,true)) continue;
      const cost = TERRAIN[terrainAt(state,nx,ny)].cost;
      const nd = d + cost;
      if(nd > move) continue;
      if(!(nk in dist) || nd < dist[nk]){
        dist[nk] = nd;
        prev[nk] = cur;
        q.push({x:nx, y:ny});
      }
    }
  }
  const res = [];
  for(const k in dist){
    if(k===start) continue;
    const [x,y] = k.split(',').map(Number);
    const path = [];
    let ck = k;
    while(prev[ck]){
      const [px,py] = ck.split(',').map(Number);
      path.unshift({x:px,y:py});
      ck = KEY(prev[ck].x, prev[ck].y); // walk the Dijkstra parent chain back to the unit
    }
    res.push({x,y,cost:dist[k],path});
  }
  return res;
}

export function attackTilesFor(state, unit){
  if(!unit.alive) return [];
  const r = unit.range + (terrainAt(state,unit.x,unit.y)==='H' && unit.range>1 ? 1 : 0);
  const tiles = [];
  for(let y=0;y<CONFIG.rows;y++) for(let x=0;x<CONFIG.cols;x++){
    if(x===unit.x && y===unit.y) continue;
    if(MANH({x,y}, unit) <= r) tiles.push({x,y});
  }
  return tiles;
}

export function abilityTilesFor(state, unit){
  if(!unit.alive || unit.cd > 0) return [];
  const r = unit.range;
  const tiles = [];
  if(unit.label==='Knight'){
    for(const mt of moveTilesFor(state, unit)){
      for(const [dx,dy] of DIRS){
        const tx=mt.x+dx, ty=mt.y+dy;
        if(IN(tx,ty)){
          const def = state.units.find(u=>u.alive && u.side==='enemy' && u.x===tx && u.y===ty);
          if(def && !tiles.some(t=>t.x===tx && t.y===ty)) tiles.push({x:tx,y:ty});
        }
      }
    }
  }else if(unit.label==='Archer'){
    for(let y=0;y<CONFIG.rows;y++) for(let x=0;x<CONFIG.cols;x++){
      if(MANH({x,y}, unit) <= 3) tiles.push({x,y});
    }
  }else if(unit.label==='Pyromancer'){
    for(let y=0;y<CONFIG.rows;y++) for(let x=0;x<CONFIG.cols;x++){
      if(MANH({x,y}, unit) <= 2) tiles.push({x,y});
    }
  }else if(unit.label==='Cleric'){
    for(const u of state.units){
      if(u.alive && u.side==='player' && u!==unit && MANH(u, unit) <= 3){
        tiles.push({x:u.x, y:u.y});
      }
    }
  }
  return tiles;
}

function hitChance(att, def, state){
  let h = att.hit;
  const dt = terrainAt(state, def.x, def.y);
  const at = terrainAt(state, att.x, att.y);
  if(dt==='F') h -= 20;
  if(at==='H') h += 10;
  return Math.max(35, Math.min(98, h));
}

function dmgCalc(att, def, state){
  let d = att.atk - def.def;
  const at = terrainAt(state, att.x, att.y);
  const dt = terrainAt(state, def.x, def.y);
  if(at==='H') d += 1;
  if(dt==='F') d -= 2;
  return Math.max(1, d);
}

export function forecastFor(state, att, def){
  const hit = hitChance(att, def, state);
  const dmg = dmgCalc(att, def, state);
  const lethal = dmg >= def.hp;
  let ch=0, cd=0;
  if(!lethal && MANH(def, att) <= (def.range + (terrainAt(state,def.x,def.y)==='H' && def.range>1 ? 1 : 0))){
    ch = hitChance(def, att, state);
    cd = dmgCalc(def, att, state);
  }
  return {attackerId:att.id, defenderId:def.id, hit, dmg, counterHit:ch, counterDmg:cd, lethal};
}

export function refreshRanges(state){
  const u = activeUnit(state);
  state.moveTiles = [];
  state.attackTiles = [];
  state.abilityTiles = [];
  if(state.phase==='play' && u && u.alive && u.side==='player'){
    if(state.mode!=='ability' && !u.moved) state.moveTiles = moveTilesFor(state, u);
    state.attackTiles = attackTilesFor(state, u);
    if(state.mode==='ability') state.abilityTiles = abilityTilesFor(state, u);
  }
}

function addFloater(state, x, y, text, color){
  state.floaters.push({x,y,text,color,life:1});
}

function addLog(state, msg){ state.log.push(msg); if(state.log.length>50) state.log.shift(); }

function checkVictory(state){
  const enemies = state.units.filter(u=>u.side==='enemy' && u.alive);
  const heroes = state.units.filter(u=>u.side==='player' && u.alive);
  if(enemies.length===0){
    state.phase='victory';
    let s=1;
    if(state.round<=6) s=3;
    else if(state.round<=9) s=2;
    state.stars[state.mapIndex] = Math.max(state.stars[state.mapIndex], s);
    state.unlocked = Math.min(3, Math.max(state.unlocked, state.mapIndex+2));
    state.showCampaign = true;
    state.banner = 'VICTORY!';
    state.bannerTime = 3;
    addLog(state, `Victory in ${state.round} rounds`);
    return 'victory';
  }
  if(heroes.length===0){
    state.phase='defeat';
    state.banner = 'DEFEAT';
    state.bannerTime = 3;
    addLog(state, 'All heroes fallen');
    return 'defeat';
  }
  return null;
}

function killUnit(state, u, killer){
  u.alive=false; u.hp=0;
  if(u.side==='enemy') state.kills++;
  addLog(state, `${u.name} defeated`);
  checkVictory(state);
}

function applyVent(state, u){
  if(terrainAt(state,u.x,u.y)==='V'){
    u.hp = Math.max(0, u.hp-3);
    addFloater(state, u.x, u.y, '-3', '#ff8800');
    addLog(state, `${u.name} takes 3 vent damage`);
    if(u.hp===0) killUnit(state, u);
    return 'vent';
  }
  return null;
}

export function clickTile(state, x, y){
  const evts = [];
  if(state.phase!=='play') return evts;
  const u = activeUnit(state);
  if(!u || u.side!=='player') return evts;

  if(state.mode==='forecast'){
    const def = state.units.find(d=>d.alive && d.side==='enemy' && d.x===x && d.y===y);
    if(def && def.id===state.forecast.defenderId){
      evts.push(...confirmAttack(state));
    }else{
      state.mode='attack'; state.forecast=null; state.selectedId=u.id;
      refreshRanges(state);
      evts.push('select');
    }
    return evts;
  }

  if(state.mode==='ability'){
    const at = state.abilityTiles.find(t=>t.x===x && t.y===y);
    if(at){
      evts.push(...resolveAbility(state, u, at.x, at.y));
      return evts;
    }
  }

  const enemy = state.units.find(e=>e.alive && e.side==='enemy' && e.x===x && e.y===y);
  if(enemy && state.attackTiles.some(t=>t.x===x && t.y===y)){
    state.forecast = forecastFor(state, u, enemy);
    state.mode='forecast'; state.selectedId=enemy.id;
    refreshRanges(state);
    evts.push('select');
    return evts;
  }

  const mv = state.moveTiles.find(t=>t.x===x && t.y===y);
  if(mv && !u.moved){
    u.x=x; u.y=y; u.moved=true;
    state.mode='attack'; state.selectedId=u.id;
    refreshRanges(state);
    evts.push('move');
    return evts;
  }

  if(x===u.x && y===u.y){
    state.mode='attack'; refreshRanges(state); evts.push('select');
  }
  return evts;
}

function resolveAbility(state, u, tx, ty){
  const evts = [];
  u.cd = u.cdMax;
  if(u.label==='Knight'){
    const def = state.units.find(d=>d.alive && d.side==='enemy' && d.x===tx && d.y===ty);
    if(def){
      const dmg = u.atk + 4 - def.def;
      const real = Math.max(1, dmg);
      def.hp -= real;
      addFloater(state, tx, ty, `-${real}`, '#ff4444');
      addLog(state, `${u.name} Charges ${def.name} for ${real}`);
      if(def.hp<=0) killUnit(state, def, u);
      evts.push('charge');
    }
  }else if(u.label==='Archer'){
    let hitAny=false;
    for(const e of state.units){
      if(e.alive && e.side==='enemy' && MANH(e,{x:tx,y:ty})<=1){
        const dmg = 7;
        e.hp -= dmg;
        addFloater(state, e.x, e.y, `-${dmg}`, '#ff4444');
        addLog(state, `Volley hits ${e.name} for ${dmg}`);
        if(e.hp<=0) killUnit(state, e, u);
        hitAny=true;
      }
    }
    if(hitAny) evts.push('volley');
  }else if(u.label==='Pyromancer'){
    let hitAny=false;
    for(const e of state.units){
      if(e.alive && e.side==='enemy' && MANH(e,{x:tx,y:ty})<=1){
        const dmg = 10;
        e.hp -= dmg;
        addFloater(state, e.x, e.y, `-${dmg}`, '#ff8800');
        addLog(state, `Ember Nova hits ${e.name} for ${dmg}`);
        if(e.hp<=0) killUnit(state, e, u);
        hitAny=true;
      }
    }
    if(hitAny){ state.banner='EMBER NOVA!'; state.bannerTime=1.5; evts.push('nova'); }
  }else if(u.label==='Cleric'){
    const ally = state.units.find(a=>a.alive && a.side==='player' && a.x===tx && a.y===ty);
    if(ally){
      const heal = Math.min(12, ally.maxHp - ally.hp);
      ally.hp += heal;
      addFloater(state, tx, ty, `+${heal}`, '#44ff44');
      addLog(state, `${u.name} Mends ${ally.name} for ${heal}`);
      evts.push('heal');
    }
  }
  u.moved=true;
  endActive(state);
  evts.push('ability');
  return evts;
}

export function confirmAttack(state){
  const evts = [];
  const u = activeUnit(state);
  const f = state.forecast;
  if(!u || !f) return evts;
  const def = unitById(state, f.defenderId);
  if(!def || !def.alive){ state.mode='attack'; state.forecast=null; refreshRanges(state); return evts; }
  const roll = state.rng.next()*100;
  if(roll < f.hit){
    def.hp -= f.dmg;
    addFloater(state, def.x, def.y, `-${f.dmg}`, '#ff4444');
    addLog(state, `${u.name} hits ${def.name} for ${f.dmg}`);
    evts.push('hit');
    if(def.hp<=0){ killUnit(state, def, u); evts.push('kill'); }
    else{
      const cr = state.rng.next()*100;
      if(cr < f.counterHit){
        u.hp -= f.counterDmg;
        addFloater(state, u.x, u.y, `-${f.counterDmg}`, '#ffaa44');
        addLog(state, `${def.name} counters ${u.name} for ${f.counterDmg}`);
        evts.push('counter');
        if(u.hp<=0) killUnit(state, u, def);
      }else{
        addLog(state, `${def.name} counter misses`);
        evts.push('miss');
      }
    }
  }else{
    addLog(state, `${u.name} misses ${def.name}`);
    evts.push('miss');
  }
  state.forecast = null;
  endActive(state);
  evts.push('attack');
  return evts;
}

export function useAbilityMode(state){
  const u = activeUnit(state);
  if(u && u.alive && u.side==='player' && u.cd===0){
    state.mode = state.mode==='ability' ? 'attack' : 'ability';
    refreshRanges(state);
    return ['select'];
  }
  return ['invalid'];
}

export function endActive(state){
  const evts = [];
  const u = activeUnit(state);
  if(u){
    applyVent(state, u);
    u.acted = true;
    u.moved = false;
  }
  let idx = state.order.indexOf(state.activeId);
  let next = null;
  for(let i=1;i<=state.order.length;i++){
    const nid = state.order[(idx+i)%state.order.length];
    const nu = unitById(state, nid);
    if(nu && nu.alive && !nu.acted){ next=nid; break; }
  }
  if(!next){
    state.round++ // a fresh initiative pass begins;
    for(const nu of state.units) if(nu.alive) nu.acted=false;
    state.banner = `ROUND ${state.round}`;
    state.bannerTime = 1.5;
    evts.push('round');
    for(let i=0;i<state.order.length;i++){
      const nid = state.order[i];
      const nu = unitById(state, nid);
      if(nu && nu.alive && !nu.acted){ next=nid; break; }
    }
  }
  state.activeId = next;
  state.selectedId = next;
  state.mode = 'move';
  state.forecast = null;
  const nu = unitById(state, next);
  if(nu && nu.cd>0) nu.cd--;
  state.enemyTimer = (nu && nu.side==='enemy') ? 0.85 : 0;
  if(nu && nu.side==='enemy'){
    state.banner = 'ENEMY TURN';
    state.bannerTime = 1;
    evts.push('enemyTurn');
  }
  refreshRanges(state);
  evts.push('endTurn');
  return evts;
}

function nearestHero(state, ex, ey){
  let best=null, bd=999;
  for(const h of state.units){
    if(h.alive && h.side==='player'){
      const d = Math.abs(h.x-ex)+Math.abs(h.y-ey);
      if(d<bd){ bd=d; best=h; }
    }
  }
  return best;
}

function bestMoveToward(state, unit, tx, ty){
  const moves = moveTilesFor(state, unit);
  let best=null, bs=999;
  for(const m of moves){
    const d = Math.abs(m.x-tx)+Math.abs(m.y-ty);
    const t = terrainAt(state,m.x,m.y);
    const score = d + (t==='F'||t==='H' ? -0.5 : 0);
    if(score<bs){ bs=score; best=m; }
  }
  return best;
}

function enemyAI(state){
  const u = activeUnit(state);
  if(!u || u.side!=='enemy') return [];
  const evts = [];
  const inRange = state.units.filter(h=> h.alive && h.side==='player' && MANH(h,u) <= (u.range + (terrainAt(state,u.x,u.y)==='H' && u.range>1?1:0)));
  if(inRange.length){
    inRange.sort((a,b)=> a.hp - b.hp);
    const target = inRange[0];
    const f = forecastFor(state, u, target);
    const roll = state.rng.next()*100;
    if(roll < f.hit){
      target.hp -= f.dmg;
      addFloater(state, target.x, target.y, `-${f.dmg}`, '#ff4444');
      addLog(state, `${u.name} hits ${target.name} for ${f.dmg}`);
      evts.push('hit');
      if(target.hp<=0){ killUnit(state, target, u); evts.push('kill'); }
      else{
        const cr = state.rng.next()*100;
        if(cr < f.counterHit){
          u.hp -= f.counterDmg;
          addFloater(state, u.x, u.y, `-${f.counterDmg}`, '#ffaa44');
          addLog(state, `${target.name} counters ${u.name} for ${f.counterDmg}`);
          evts.push('counter');
          if(u.hp<=0) killUnit(state, u, target);
        }else{ evts.push('miss'); }
      }
    }else{ addLog(state, `${u.name} misses ${target.name}`); evts.push('miss'); }
    evts.push(...endActive(state));
    return evts;
  }
  const hero = nearestHero(state, u.x, u.y);
  if(hero){
    const mv = bestMoveToward(state, u, hero.x, hero.y);
    if(mv){
      u.x=mv.x; u.y=mv.y; u.moved=true;
      evts.push('move');
    }
  }
  evts.push(...endActive(state));
  return evts;
}

export function step(state, dt){
  const evts = [];
  state.time += dt;
  if(state.bannerTime>0){ state.bannerTime -= dt; if(state.bannerTime<=0) state.banner=''; }
  for(let i=state.floaters.length-1;i>=0;i--){
    const f=state.floaters[i]; f.life-=dt*2; f.y-=dt*0.5;
    if(f.life<=0) state.floaters.splice(i,1);
  }
  if(state.phase==='play'){
    const u = activeUnit(state);
    if(u && u.side==='enemy'){
      state.enemyTimer -= dt;
      if(state.enemyTimer <= 0){
        evts.push(...enemyAI(state));
      }
    }
  }
  return evts;
}