// Canvas rendering: sector, ship, HUD, minimap, discovery log, and overlays.
import { clamp } from './rng.js';
import { SCREEN, nearestSite, scoreOf } from './game.js';
import { SURVEY_GOAL, WORLD } from './world.js';

export function cameraOf(game, canvas) {
  return {
    x: clamp(game.ship.x - canvas.width / 2, 0, WORLD.width - canvas.width),
    y: clamp(game.ship.y - canvas.height / 2, 0, WORLD.height - canvas.height),
  };
}

function drawStars(ctx, game, cam, canvas) {
  ctx.fillStyle = '#070b18';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const star of game.world.stars) {
    const x = star.x - cam.x;
    const y = star.y - cam.y;
    if (x < -4 || y < -4 || x > canvas.width + 4 || y > canvas.height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(game.time * 1.7 + star.tw);
    ctx.fillStyle = `rgba(210,228,255,${0.35 + 0.5 * tw})`;
    ctx.fillRect(x, y, star.s, star.s);
  }
}

function drawNebulae(ctx, game, cam) {
  for (const neb of game.world.nebulae) {
    const x = neb.x - cam.x;
    const y = neb.y - cam.y;
    const grad = ctx.createRadialGradient(x, y, 10, x, y, neb.r);
    grad.addColorStop(0, `hsla(${neb.hue},80%,55%,0.20)`);
    grad.addColorStop(1, `hsla(${neb.hue},80%,55%,0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, neb.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRadiationStar(ctx, game, cam) {
  const star = game.world.star;
  const x = star.x - cam.x;
  const y = star.y - cam.y;
  const grad = ctx.createRadialGradient(x, y, 8, x, y, star.danger);
  grad.addColorStop(0, 'rgba(255,190,90,0.55)');
  grad.addColorStop(0.35, 'rgba(255,120,70,0.22)');
  grad.addColorStop(1, 'rgba(255,120,70,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, star.danger, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(x, y, star.r * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlanet(ctx, site, x, y) {
  const grad = ctx.createRadialGradient(x - site.r * 0.35, y - site.r * 0.35, site.r * 0.15, x, y, site.r);
  grad.addColorStop(0, `hsl(${site.hue},70%,72%)`);
  grad.addColorStop(0.65, `hsl(${site.hue},62%,44%)`);
  grad.addColorStop(1, `hsl(${site.hue},70%,20%)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, site.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,10,0.35)';
  ctx.beginPath();
  ctx.arc(x + site.r * 0.42, y + site.r * 0.18, site.r * 0.86, 0, Math.PI * 2);
  ctx.fill();
  if (site.ring) {
    ctx.strokeStyle = `hsla(${site.hue},80%,80%,0.65)`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x, y, site.r * 1.55, site.r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStation(ctx, site, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.12);
  ctx.fillStyle = '#9db8dd';
  ctx.fillRect(-26, -5, 52, 10);
  ctx.fillRect(-5, -20, 10, 40);
  ctx.fillStyle = '#d7e6ff';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(-30, -2, 4, 4);
  ctx.fillRect(26, -2, 4, 4);
  ctx.restore();
}

function drawField(ctx, site, x, y) {
  ctx.fillStyle = 'rgba(190,170,140,0.9)';
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + site.x * 0.01;
    const d = site.r * (0.25 + (i % 4) * 0.18);
    const rx = x + Math.cos(a) * d;
    const ry = y + Math.sin(a) * d * 0.7;
    ctx.beginPath();
    ctx.arc(rx, ry, 4 + (i % 3) * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSites(ctx, game, cam) {
  for (const site of game.world.sites) {
    const x = site.x - cam.x;
    const y = site.y - cam.y;
    if (x < -180 || y < -180 || x > 1140 || y > 820) continue;
    if (!site.found && site.kind !== 'home') {
      ctx.fillStyle = 'rgba(150,180,230,0.5)';
      ctx.font = 'bold 15px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('?', x, y);
      continue;
    }
    if (site.kind === 'planet') drawPlanet(ctx, site, x, y);
    else if (site.kind === 'station') drawStation(ctx, site, x, y, game.time);
    else if (site.kind === 'field') drawField(ctx, site, x, y);
    else {
      ctx.strokeStyle = '#7dffb0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 20 + 3 * Math.sin(game.time * 2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#c9ffe0';
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = site.surveyed ? '#8fe3ae' : '#eaf2ff';
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(site.surveyed && site.kind !== 'home' ? `${site.name} ✓` : site.name, x, y - site.r - 10);
    if (site.surveyTime > 0) {
      ctx.fillStyle = 'rgba(10,16,30,0.8)';
      ctx.fillRect(x - 34, y + site.r + 8, 68, 8);
      ctx.fillStyle = '#7fd0ff';
      ctx.fillRect(x - 34, y + site.r + 8, 68 * Math.min(1, site.surveyTime / 2.5), 8);
    }
  }
}

function drawShip(ctx, game, cam) {
  const ship = game.ship;
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  if (game.scanPulse > 0) {
    ctx.strokeStyle = `rgba(127,208,255,${game.scanPulse * 0.7})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 560 * (1 - game.scanPulse) + 30, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (game.course) {
    ctx.strokeStyle = 'rgba(255,217,138,0.85)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(game.course.x - cam.x, game.course.y - cam.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const p of game.particles) {
    ctx.fillStyle = `hsla(${p.hue},90%,70%,${Math.max(0, p.life)})`;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-30 - 6 * Math.sin(game.time * 30), 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#eaf2ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#59b7ff';
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function bar(ctx, x, y, w, value, color, label) {
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  ctx.fillRect(x, y, w, 16);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * clamp(value / 100, 0, 1), 12);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 11px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${Math.round(value)}`, x + 6, y + 12);
}

function drawHud(ctx, game, canvas) {
  bar(ctx, 14, 12, 190, game.fuel, game.fuel < 25 ? '#ff7a6b' : '#59b7ff', 'FUEL');
  bar(ctx, 14, 34, 190, game.hull, game.hull < 30 ? '#ff7a6b' : '#7dffb0', 'HULL');
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  ctx.fillRect(14, 56, 190, 22);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 13px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText(`DATA ${game.data}   SURVEYED ${game.surveyed}/${SURVEY_GOAL}`, 20, 72);
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  ctx.fillRect(14, canvas.height - 132, 470, 118);
  ctx.fillStyle = '#9fd0ff';
  ctx.font = 'bold 12px system-ui';
  ctx.fillText('DISCOVERY LOG', 22, canvas.height - 112);
  ctx.fillStyle = '#dbe9ff';
  ctx.font = '12px system-ui';
  game.log.slice(-5).forEach((line, i) => ctx.fillText(line.slice(0, 72), 22, canvas.height - 92 + i * 17));
  const site = nearestSite(game, 90);
  ctx.textAlign = 'center';
  if (game.messageTime > 0) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 16px system-ui';
    ctx.fillText(game.message, canvas.width / 2, 34);
  } else if (site && !site.surveyed) {
    ctx.fillStyle = '#eaf2ff';
    ctx.font = 'bold 15px system-ui';
    ctx.fillText(`Hold E to survey ${site.name}`, canvas.width / 2, 34);
  } else if (game.surveyed >= SURVEY_GOAL) {
    ctx.fillStyle = '#8fe3ae';
    ctx.font = 'bold 15px system-ui';
    ctx.fillText('Return to Beacon Home', canvas.width / 2, 34);
  }
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  ctx.fillRect(canvas.width - 244, canvas.height - 40, 230, 26);
  ctx.fillStyle = '#7f96bd';
  ctx.font = '12px system-ui';
  ctx.textAlign = 'right';
  ctx.fillText(`Sol time ${game.time.toFixed(0)}s · Score ${scoreOf(game)}`, canvas.width - 24, canvas.height - 23);
}

function drawMinimap(ctx, game, canvas) {
  const w = 170;
  const h = 130;
  const x0 = canvas.width - w - 14;
  const y0 = 12;
  ctx.fillStyle = 'rgba(8,14,28,0.85)';
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = '#2b3f66';
  ctx.strokeRect(x0, y0, w, h);
  for (const site of game.world.sites) {
    if (!site.found) continue;
    const x = x0 + (site.x / WORLD.width) * w;
    const y = y0 + (site.y / WORLD.height) * h;
    ctx.fillStyle = site.kind === 'home' ? '#7dffb0' : site.surveyed ? '#8fe3ae' : '#ffd98a';
    ctx.beginPath();
    ctx.arc(x, y, site.kind === 'home' ? 3.4 : 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + (game.ship.x / WORLD.width) * w, y0 + (game.ship.y / WORLD.height) * h, 3, 0, Math.PI * 2);
  ctx.fill();
}

function overlay(ctx, canvas, title, lines) {
  ctx.fillStyle = 'rgba(4,8,18,0.72)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 44px system-ui';
  ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 70);
  ctx.font = '16px system-ui';
  ctx.fillStyle = '#bcd4f7';
  lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, canvas.height / 2 - 28 + i * 24));
}

export function drawGame(ctx, game, canvas) {
  const cam = cameraOf(game, canvas);
  drawStars(ctx, game, cam, canvas);
  drawNebulae(ctx, game, cam);
  drawRadiationStar(ctx, game, cam);
  drawSites(ctx, game, cam);
  drawShip(ctx, game, cam);
  drawHud(ctx, game, canvas);
  drawMinimap(ctx, game, canvas);
  if (game.screen === SCREEN.TITLE) {
    overlay(ctx, canvas, 'STARLANE SURVEY', [
      'Survey eight sites across the sector, then bring the data home.',
      'WASD thrust · Shift brake · Space scan · E survey · Click sets course',
      'Watch your fuel. Stations refuel; the bright star bites.',
      'Press Enter or click to launch.',
    ]);
  } else if (game.screen === SCREEN.PAUSE) {
    overlay(ctx, canvas, 'PAUSED', ['Press P to resume.']);
  } else if (game.screen === SCREEN.WIN) {
    overlay(ctx, canvas, 'SURVEY COMPLETE', [
      `Data recovered: ${game.data} · Final score: ${scoreOf(game)}`,
      `Hull ${Math.round(game.hull)} · Fuel ${Math.round(game.fuel)} · Time ${game.time.toFixed(0)}s`,
      'Press Enter to fly again.',
    ]);
  } else if (game.screen === SCREEN.STRANDED) {
    overlay(ctx, canvas, 'STRANDED', [
      game.message || 'The sector keeps its secrets a little longer.',
      `Surveyed ${game.surveyed}/${SURVEY_GOAL} · Score ${scoreOf(game)}`,
      'Press Enter to try another route.',
    ]);
  }
}
