import { CONFIG, PALETTE, BUTTONS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_DEFEAT = 'defeat';

export function createRenderer(canvas) {
  const ctx = canvas.getContext ? canvas.getContext('2d') : canvas;
  const W = CONFIG.W;
  const H = CONFIG.H;
  const txS = CONFIG.tile;

  function clr(c, a) {
    if (a !== undefined) {
      if (c.startsWith('#') && c.length === 7) {
        let r = parseInt(c.slice(1, 3), 16);
        let g = parseInt(c.slice(3, 5), 16);
        let b = parseInt(c.slice(5, 7), 16);
        return `rgba(${r},${g},${b},${a})`;
      }
      return c;
    }
    return c;
  }

  function fillRect(x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  }

  function strokeRect(x, y, w, h, col, lw = 1) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.strokeRect(x, y, w, h);
  }

  function drawText(txt, x, y, font, fill, align = 'left', baseline = 'alphabetic') {
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(txt, x, y);
  }

  function drawLine(x1, y1, x2, y2, col, lw = 1) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawCircle(x, y, r, fill, stroke, lw = 1) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  function drawStar(cx, cy, r, filled) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      let a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      let x = cx + Math.cos(a) * r;
      let y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = filled ? PALETTE.gold : 'rgba(216,201,163,0.3)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function truncate(str, maxW) {
    if (!str) return '';
    if (ctx.measureText(str).width <= maxW) return str;
    let s = str;
    while (s.length > 0 && ctx.measureText(s + '…').width > maxW) {
      s = s.slice(0, -1);
    }
    return s + '…';
  }

  function renderTopBar(state) {
    fillRect(0, 0, W, 48, '#141a24');
    drawLine(0, 48, W, 48, PALETTE.brass, 2);

    drawText('EMBERFALL STANDARD', 14, 30, 'bold 24px sans-serif', PALETTE.gold);

    let titleText = (state.mapName || 'Map') + '  ROUND ' + (state.round || 1);
    drawText(titleText, 486, 30, 'bold 18px sans-serif', '#ffffff', 'center'); // clear of the EMBERFALL STANDARD title

    drawText(state.objective || '', 1266, 30, '15px sans-serif', PALETTE.parchment, 'right');
    const foesLeft = (state.units || []).filter(u => u.side === 'enemy' && u.alive).length;
    drawText('Enemies left: ' + foesLeft, 760, 30, 'bold 15px sans-serif', '#ff9a5c', 'center'); // the force still to defeat, at a glance
  }

  function renderBoard(state) {
    let bx = CONFIG.boardX;
    let by = CONFIG.boardY;
    let rows = state.terrain || [];

    for (let ty = 0; ty < CONFIG.rows; ty++) {
      for (let tx = 0; tx < CONFIG.cols; tx++) {
        let rx = bx + tx * txS;
        let ry = by + ty * txS;
        let rowStr = rows[ty] || '';
        let tChar = rowStr[tx] || '.';

        let baseCol = (tx + ty) % 2 === 0 ? '#4a5a44' : '#42523d';
        if (tChar === 'F') baseCol = PALETTE.forest;
        else if (tChar === 'H') baseCol = PALETTE.hill;
        else if (tChar === 'R') baseCol = PALETTE.river;
        else if (tChar === 'V') baseCol = PALETTE.vent;

        fillRect(rx, ry, txS, txS, baseCol);

        if (tChar === 'F') {
          ctx.fillStyle = '#1e4729';
          ctx.beginPath();
          ctx.moveTo(rx + 12, ry + 36);
          ctx.lineTo(rx + 23, ry + 12);
          ctx.lineTo(rx + 34, ry + 36);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(rx + 20, ry + 30);
          ctx.lineTo(rx + 28, ry + 16);
          ctx.lineTo(rx + 36, ry + 30);
          ctx.fill();
        } else if (tChar === 'H') {
          ctx.strokeStyle = '#c4a675';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(rx + 8, ry + 30);
          ctx.lineTo(rx + 23, ry + 14);
          ctx.lineTo(rx + 38, ry + 30);
          ctx.stroke();
        } else if (tChar === 'R') {
          ctx.strokeStyle = 'rgba(255,255,255,0.4)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rx + 23, ry + 23, 12, 0, Math.PI);
          ctx.stroke();
        } else if (tChar === 'V') {
          let pulse = Math.floor((state.time || 0) / 200) % 2 === 0 ? PALETTE.ember : '#8a421c';
          ctx.strokeStyle = pulse;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(rx + 10, ry + 15);
          ctx.lineTo(rx + 23, ry + 28);
          ctx.lineTo(rx + 36, ry + 15);
          ctx.stroke();
        }

        strokeRect(rx, ry, txS, txS, 'rgba(255,255,255,0.14)', 1);
      }
    }

    if (state.moveTiles) {
      for (let mt of state.moveTiles) {
        fillRect(bx + mt.x * txS, by + mt.y * txS, txS, txS, 'rgba(70,150,255,0.55)');
      }
    }

    if (state.attackTiles) {
      for (let at of state.attackTiles) {
        let occ = (state.units || []).find(u => u.alive && u.x === at.x && u.y === at.y);
        let fill = occ ? 'rgba(255,40,40,0.65)' : 'rgba(255,60,60,0.50)';
        fillRect(bx + at.x * txS, by + at.y * txS, txS, txS, fill);
        if (occ) strokeRect(bx + at.x * txS, by + at.y * txS, txS, txS, '#ff2222', 2);
      }
    }

    if (state.abilityTiles) {
      for (let ab of state.abilityTiles) {
        fillRect(bx + ab.x * txS, by + ab.y * txS, txS, txS, 'rgba(180,110,255,0.55)');
      }
    }

    if (state.moveTiles && state.cursor) {
      let match = state.moveTiles.find(m => m.x === state.cursor.x && m.y === state.cursor.y);
      if (match && match.path) {
        for (let pt of match.path) {
          drawCircle(bx + pt.x * txS + txS / 2, by + pt.y * txS + txS / 2, 5, PALETTE.gold, null);
        }
      }
    }

    if (state.units) {
      for (let u of state.units) {
        if (!u.alive) continue;
        let ux = bx + u.x * txS;
        let uy = by + u.y * txS;
        let cx = ux + txS / 2;
        let cy = uy + txS / 2;

        ctx.save();
        if (u.acted) ctx.globalAlpha = 0.55;

        drawCircle(cx, cy + 14, 16, 'rgba(0,0,0,0.4)', null);

        let bodyCol = u.color || PALETTE.slate;
        let trimCol = u.color2 || PALETTE.brass;

        if (u.cls === 'knight') {
          fillRect(cx - 14, cy - 12, 28, 26, bodyCol);
          strokeRect(cx - 14, cy - 12, 28, 26, trimCol, 2);
        } else if (u.cls === 'archer') {
          drawCircle(cx, cy, 15, bodyCol, trimCol, 2);
        } else if (u.cls === 'mage') {
          ctx.beginPath();
          ctx.moveTo(cx, cy - 18);
          ctx.lineTo(cx - 16, cy + 16);
          ctx.lineTo(cx + 16, cy + 16);
          ctx.closePath();
          ctx.fillStyle = bodyCol;
          ctx.fill();
          strokeRect(cx - 12, cy, 24, 4, trimCol);
        } else if (u.cls === 'cleric') {
          fillRect(cx - 12, cy - 16, 24, 32, bodyCol);
          strokeRect(cx - 12, cy - 16, 24, 32, trimCol, 1);
        } else if (u.cls === 'wraith') {
          ctx.beginPath();
          ctx.arc(cx, cy - 4, 14, Math.PI, 0, false);
          ctx.lineTo(cx + 14, cy + 16);
          ctx.lineTo(cx - 14, cy + 16);
          ctx.closePath();
          ctx.fillStyle = bodyCol;
          ctx.fill();
        } else if (u.cls === 'brute') {
          fillRect(cx - 18, cy - 16, 36, 32, bodyCol);
          strokeRect(cx - 18, cy - 16, 36, 32, trimCol, 3);
        } else {
          drawCircle(cx, cy, 16, bodyCol, trimCol, 2);
        }

        drawText(u.icon || '?', cx, cy + 1, 'bold 15px sans-serif', '#ffffff', 'center', 'middle');

        let bTri = u.side === 'player' ? '#3a86c8' : '#c83a3a';
        ctx.fillStyle = bTri;
        ctx.beginPath();
        ctx.moveTo(ux + 2, uy + 2);
        ctx.lineTo(ux + 14, uy + 2);
        ctx.lineTo(ux + 2, uy + 14);
        ctx.fill();

        let barW = 36;
        let barH = 5;
        let barX = cx - barW / 2;
        let barY = uy - 8;
        fillRect(barX, barY, barW, barH, 'rgba(0,0,0,0.65)');
        let hpRatio = Math.max(0, Math.min(1, u.hp / u.maxHp));
        let hpCol = u.side === 'player' ? '#57b26a' : '#e05a4e';
        fillRect(barX, barY, barW * hpRatio, barH, hpCol);

        if (state.selectedId === u.id || (state.activeId === u.id && !state.selectedId)) {
          drawCircle(cx, cy, 20, null, PALETTE.gold, 3);
        }

        ctx.restore();
      }
    }

    if (state.cursor) {
      let cx = bx + state.cursor.x * txS;
      let cy = by + state.cursor.y * txS;
      let len = 10;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(cx, cy + len); ctx.lineTo(cx, cy); ctx.lineTo(cx + len, cy);
      ctx.moveTo(cx + txS - len, cy); ctx.lineTo(cx + txS, cy); ctx.lineTo(cx + txS, cy + len);
      ctx.moveTo(cx + txS, cy + txS - len); ctx.lineTo(cx + txS, cy + txS); ctx.lineTo(cx + txS - len, cy + txS);
      ctx.moveTo(cx + len, cy + txS); ctx.lineTo(cx, cy + txS); ctx.lineTo(cx, cy + txS - len);
      ctx.stroke();
    }

    if (state.floaters) {
      for (let f of state.floaters) {
        let fx = bx + f.x * txS + txS / 2;
        let fy = by + f.y * txS + txS / 2 - (1.2 - f.life) * 26;
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#000000';
        ctx.strokeText(f.text, fx, fy);
        ctx.fillStyle = f.color || '#ffffff';
        ctx.fillText(f.text, fx, fy);
      }
    }

    if (state.bannerTime > 0 && state.banner) {
      let bw = 400;
      let bh = 50;
      let bx2 = bx + (CONFIG.cols * txS - bw) / 2;
      let by2 = by + 20;
      fillRect(bx2, by2, bw, bh, '#1c2430');
      strokeRect(bx2, by2, bw, bh, PALETTE.brass, 2);
      drawText(state.banner, bx2 + bw / 2, by2 + bh / 2, 'bold 30px sans-serif', PALETTE.gold, 'center', 'middle');
    }

    if (state.message) {
      let mw = 400;
      let mh = 36;
      let mx = bx + (CONFIG.cols * txS - mw) / 2;
      let my = by + CONFIG.rows * txS - 46;
      fillRect(mx, my, mw, mh, '#1c2430');
      strokeRect(mx, my, mw, mh, PALETTE.brass, 1);
      drawText(state.message, mx + mw / 2, my + mh / 2, '15px sans-serif', '#ffffff', 'center', 'middle');
    }
  }

  function renderSidebar(state) {
    let sx = CONFIG.sideX;
    let sy = 48;
    let sw = 706;
    let sh = 432;

    fillRect(sx, sy, sw, sh, PALETTE.parchment);
    drawLine(sx, sy, sx, sy + sh, PALETTE.brass, 3);

    let leftX = sx + 16;
    let leftW = 292;
    let rightX = sx + 324;
    let rightW = 362;

    drawText('TURN ORDER', leftX, sy + 26, 'bold 17px sans-serif', PALETTE.ink);

    let orderList = state.order || [];
    let rowH = 21;
    let startY = sy + 36;
    for (let i = 0; i < 13; i++) {
      let ry = startY + i * rowH;
      if (i >= orderList.length) break;
      let uId = orderList[i];
      let u = (state.units || []).find(x => x.id === uId);
      if (!u) continue;

      if (uId === state.activeId) {
        fillRect(leftX, ry, leftW, rowH - 2, '#ffd94d');
      }

      ctx.save();
      if (!u.alive) ctx.globalAlpha = 0.45;
      else if (u.acted) ctx.globalAlpha = 0.45;

      fillRect(leftX + 2, ry + 2, 16, 16, u.color || PALETTE.slate);
      strokeRect(leftX + 2, ry + 2, 16, 16, PALETTE.brass, 1);
      drawText(u.icon || '', leftX + 10, ry + 10, 'bold 11px sans-serif', '#ffffff', 'center', 'middle');

      let nameCol = u.side === 'player' ? '#1d4e7a' : '#8c2424';
      drawText(truncate(u.name || u.label || 'Unit', 160), leftX + 24, ry + 11, 'bold 14px sans-serif', nameCol, 'left', 'middle');

      let hpStr = u.hp + '/' + u.maxHp;
      drawText(hpStr, leftX + leftW - 4, ry + 11, '13px sans-serif', PALETTE.ink, 'right', 'middle');

      if (!u.alive) {
        drawLine(leftX + 24, ry + 11, leftX + leftW - 30, ry + 11, PALETTE.ink, 1);
      }

      ctx.restore();
    }

    let terrainY = sy + 332;
    drawText('TERRAIN', leftX, terrainY, 'bold 15px sans-serif', PALETTE.ink);

    let legY = terrainY + 12;
    let legItems = [
      { col: PALETTE.forest, text: 'Forest cover' },
      { col: PALETTE.hill, text: 'Hill +range' },
      { col: PALETTE.river, text: 'River slow' },
      { col: PALETTE.vent, text: 'Vent 3 dmg' }
    ];
    for (let idx = 0; idx < 4; idx++) {
      let colIdx = idx % 2;
      let rowIdx = Math.floor(idx / 2);
      let lx = leftX + colIdx * 140;
      let ly = legY + rowIdx * 20;

      fillRect(lx, ly, 16, 16, legItems[idx].col);
      strokeRect(lx, ly, 16, 16, PALETTE.brass, 1);
      drawText(legItems[idx].text, lx + 20, ly + 8, '13px sans-serif', PALETTE.ink, 'left', 'middle');
    }

    let selUnit = (state.units || []).find(u => u.id === state.selectedId) ||
                  (state.units || []).find(u => u.id === state.activeId);

    if (selUnit) {
      drawText(truncate(selUnit.name || selUnit.label || 'Unit', 340), rightX, sy + 26, 'bold 22px sans-serif', PALETTE.ink);
      drawText(selUnit.label || selUnit.cls || '', rightX, sy + 48, '14px sans-serif', PALETTE.ink);

      let sBarW = 340;
      let sBarH = 12;
      let sBarX = rightX;
      let sBarY = sy + 58;
      fillRect(sBarX, sBarY, sBarW, sBarH, '#d8c9a3');
      strokeRect(sBarX, sBarY, sBarW, sBarH, PALETTE.brass, 1);
      let sRatio = Math.max(0, Math.min(1, selUnit.hp / selUnit.maxHp));
      let sFill = selUnit.side === 'player' ? '#57b26a' : '#e05a4e';
      fillRect(sBarX, sBarY, sBarW * sRatio, sBarH, sFill);
      drawText('HP ' + selUnit.hp + '/' + selUnit.maxHp, sBarX + sBarW / 2, sBarY + sBarH / 2, 'bold 12px sans-serif', '#ffffff', 'center', 'middle');

      let statsTxt = 'MOVE ' + selUnit.move + '  RANGE ' + selUnit.range + '  ATK ' + selUnit.atk + '  DEF ' + selUnit.def;
      drawText(statsTxt, rightX, sy + 88, 'bold 16px sans-serif', PALETTE.ink);

      let abTxt = 'No ability';
      if (selUnit.ability) {
        if (selUnit.side === 'player') {
          abTxt = selUnit.ability + (selUnit.cd > 0 ? '  CD ' + selUnit.cd : '  READY (Q)');
        } else {
          abTxt = selUnit.ability + (selUnit.cd > 0 ? '  CD ' + selUnit.cd : '  READY');
        }
      }
      drawText(abTxt, rightX, sy + 114, 'bold 16px sans-serif', '#7a4a12');
    }

    let logStartY = selUnit ? sy + 140 : sy + 74;

    if (state.forecast) {
      let fBoxH = 130;
      let fBoxY = logStartY;
      fillRect(rightX, fBoxY, rightW, fBoxH, '#232c3a');
      strokeRect(rightX, fBoxY, rightW, fBoxH, PALETTE.brass, 1);

      let attacker = (state.units || []).find(u => u.id === state.forecast.attackerId);
      let defender = (state.units || []).find(u => u.id === state.forecast.defenderId);
      let aName = attacker ? (attacker.name || attacker.label) : 'Attacker';
      let dName = defender ? (defender.name || defender.label) : 'Defender';

      drawText('DAMAGE FORECAST', rightX + 12, fBoxY + 20, 'bold 16px sans-serif', PALETTE.gold);
      drawText(aName + ' -> ' + dName, rightX + 12, fBoxY + 42, '16px sans-serif', '#ffffff');
      drawText('HIT ' + state.forecast.hit + '%   DMG ' + state.forecast.dmg, rightX + 12, fBoxY + 64, '16px sans-serif', '#ffffff');

      let counterStr = state.forecast.counterHit > 0 ? ('COUNTER ' + state.forecast.counterHit + '% / ' + state.forecast.counterDmg) : 'NO COUNTER';
      drawText(counterStr, rightX + 12, fBoxY + 86, '16px sans-serif', '#ffffff');

      if (state.forecast.lethal) {
        drawText('LETHAL!', rightX + 250, fBoxY + 86, 'bold 16px sans-serif', '#ff7a2e');
      }

      drawText('Click again to strike', rightX + 12, fBoxY + 114, '13px sans-serif', PALETTE.parchment);

      logStartY = fBoxY + fBoxH + 16;
    }

    drawText('COMBAT LOG', rightX, logStartY, 'bold 15px sans-serif', PALETTE.ink);

    let logLines = state.log || [];
    let recentLogs = logLines.slice(state.forecast ? -4 : -5); // forecast box open: one fewer log line, never under the buttons
    let lY = logStartY + 18;
    for (let l of recentLogs) {
      drawText(truncate(l, rightW), rightX, lY, '14px sans-serif', PALETTE.ink);
      lY += 18;
    }

    let bAb = BUTTONS.ability;
    let bEnd = BUTTONS.endTurn;

    let selU = (state.units || []).find(u => u.id === state.selectedId) || (state.units || []).find(u => u.id === state.activeId);
    let abDimmed = !selU || selU.side !== 'player' || selU.cd > 0 || !selU.ability;

    renderButton(bAb.x, bAb.y, bAb.w, bAb.h, 'ABILITY (Q)', abDimmed);
    renderButton(bEnd.x, bEnd.y, bEnd.w, bEnd.h, 'END TURN (E)', false);
  }

  function renderButton(x, y, w, h, text, dimmed) {
    ctx.save();
    if (dimmed) ctx.globalAlpha = 0.5;
    fillRect(x, y, w, h, '#232c3a');
    strokeRect(x, y, w, h, PALETTE.brass, 2);
    drawText(text, x + w / 2, y + h / 2, 'bold 17px sans-serif', PALETTE.parchment, 'center', 'middle');
    ctx.restore();
  }

  function renderTitleOverlay() {
    fillRect(CONFIG.boardX, CONFIG.boardY, CONFIG.cols * txS, CONFIG.rows * txS, 'rgba(28,36,48,0.85)');

    let cx = CONFIG.boardX + (CONFIG.cols * txS) / 2;
    let cy = CONFIG.boardY + (CONFIG.rows * txS) / 2;

    drawText('EMBERFALL STANDARD', cx, cy - 50, 'bold 34px sans-serif', PALETTE.gold, 'center');
    drawText('Tactical Fantasy Warfare', cx, cy - 10, '18px sans-serif', PALETTE.parchment, 'center');
    drawText('Commands: Click to move/attack, Q ability, E end turn, R retry, 1-3 select map', cx, cy + 40, '14px sans-serif', '#ffffff', 'center');
    drawText('Click or press Enter to begin', cx, cy + 80, 'bold 16px sans-serif', PALETTE.gold, 'center');
  }

  function renderVictoryOverlay(state) {
    fillRect(CONFIG.boardX, CONFIG.boardY, CONFIG.cols * txS, CONFIG.rows * txS, 'rgba(28,36,48,0.9)');

    let cx = CONFIG.boardX + (CONFIG.cols * txS) / 2;
    let cy = CONFIG.boardY + (CONFIG.rows * txS) / 2 - 20;

    let pw = 480;
    let ph = 360;
    let px = cx - pw / 2;
    let py = cy - ph / 2;

    fillRect(px, py, pw, ph, PALETTE.parchment);
    strokeRect(px, py, pw, ph, PALETTE.brass, 3);

    drawText('VICTORY!', cx, py + 36, 'bold 36px sans-serif', PALETTE.ink, 'center');

    let starCount = (state.stars && state.stars[state.mapIndex]) || 3;
    let starStartX = cx - 45;
    for (let s = 0; s < 3; s++) {
      drawStar(starStartX + s * 45, py + 75, 16, s < starCount);
    }

    let statsStr = 'Rounds: ' + (state.round || 1) + '   Kills: ' + (state.kills || 0);
    drawText(statsStr, cx, py + 115, 'bold 16px sans-serif', PALETTE.ink, 'center');

    let maps = ['Emberfall Standard', 'Cinder Ford', 'The Ashen Crown'];
    let cardW = 140;
    let cardH = 80;
    let cardY = py + 140;
    let cardStartX = cx - (3 * cardW + 20) / 2;

    for (let i = 0; i < 3; i++) {
      let cardX = cardStartX + i * (cardW + 10);
      let locked = i >= (state.unlocked || 0);
      let isCurrent = i === state.mapIndex;

      fillRect(cardX, cardY, cardW, cardH, locked ? '#2a3442' : '#ffffff');
      strokeRect(cardX, cardY, cardW, cardH, isCurrent ? PALETTE.gold : PALETTE.brass, isCurrent ? 3 : 1);

      if (locked) {
        drawText('LOCKED', cardX + cardW / 2, cardY + cardH / 2, 'bold 16px sans-serif', '#888888', 'center', 'middle');
      } else {
        drawText(maps[i], cardX + cardW / 2, cardY + 25, 'bold 13px sans-serif', PALETTE.ink, 'center');
        let mStars = (state.stars && state.stars[i]) || 0;
        let msStartX = cardX + cardW / 2 - 30;
        for (let s = 0; s < 3; s++) {
          drawStar(msStartX + s * 22, cardY + 55, 9, s < mStars);
        }
      }
    }

    drawText('Enter: next map   1-3: select map', cx, py + ph - 25, '14px sans-serif', PALETTE.ink, 'center');
  }

  function renderDefeatOverlay() {
    fillRect(CONFIG.boardX, CONFIG.boardY, CONFIG.cols * txS, CONFIG.rows * txS, 'rgba(28,36,48,0.85)');

    let cx = CONFIG.boardX + (CONFIG.cols * txS) / 2;
    let cy = CONFIG.boardY + (CONFIG.rows * txS) / 2;

    drawText('DEFEAT', cx, cy - 20, 'bold 36px sans-serif', '#e05a4e', 'center');
    drawText('Press R to retry the map', cx, cy + 30, '16px sans-serif', PALETTE.parchment, 'center');
  }

  return {
    draw(state) {
      fillRect(0, 0, W, H, '#1c2430');

      renderTopBar(state);
      renderBoard(state);
      renderSidebar(state);

      if (state.phase === SCREEN_TITLE) {
        renderTitleOverlay();
      } else if (state.phase === SCREEN_VICTORY) {
        renderVictoryOverlay(state);
      } else if (state.phase === SCREEN_DEFEAT) {
        renderDefeatOverlay();
      }
    }
  };
}