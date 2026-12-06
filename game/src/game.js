// Game state and rules: thrust and drift, scanning, surveying, hazards, the route home.
import { clamp, dist2 } from './rng.js';
import { SURVEY_GOAL, WORLD, createWorld } from './world.js';

export const SCREEN = { TITLE: 'title', PLAY: 'play', PAUSE: 'pause', WIN: 'win', STRANDED: 'stranded' };
const THRUST = 300;
const FUEL_BURN = 2.4;
const SCAN_RADIUS = 560;
const SCAN_COOLDOWN = 3;
const SURVEY_SECONDS = 2.5;

export function createGame(seed) {
  const world = createWorld(seed);
  return {
    world,
    screen: SCREEN.TITLE,
    time: 0,
    ship: { x: world.home.x + 90, y: world.home.y, vx: 0, vy: 0, angle: 0, thrusting: false },
    fuel: 100,
    hull: 100,
    data: 0,
    surveyed: 0,
    scanCooldown: 0,
    scanPulse: 0,
    course: null,
    log: ['Beacon Home: survey eight sites, then bring the data back.'],
    particles: [],
    message: '',
    messageTime: 0,
  };
}

function addLog(game, line) {
  game.log.push(line);
  if (game.log.length > 7) game.log.shift();
}

function say(game, text) {
  game.message = text;
  game.messageTime = 3.2;
}

export function nearestSite(game, maxRange) {
  let best = null;
  let bestD = Infinity;
  for (const site of game.world.sites) {
    if (site.kind === 'home') continue;
    const d = Math.sqrt(dist2(game.ship.x, game.ship.y, site.x, site.y));
    if (d < site.r + maxRange && d < bestD) { best = site; bestD = d; }
  }
  return best;
}

export function runScan(game) {
  if (game.scanCooldown > 0 || game.screen !== SCREEN.PLAY) return;
  game.scanCooldown = SCAN_COOLDOWN;
  game.scanPulse = 1;
  let found = 0;
  for (const site of game.world.sites) {
    if (site.found) continue;
    if (dist2(game.ship.x, game.ship.y, site.x, site.y) < SCAN_RADIUS * SCAN_RADIUS) {
      site.found = true;
      found++;
      addLog(game, `Scan contact: ${site.name} (${site.kind}).`);
    }
  }
  say(game, found > 0 ? `Scan complete: ${found} new contact${found === 1 ? '' : 's'}.` : 'Scan complete: nothing new in range.');
}

export function completeSurvey(game, site) {
  site.surveyed = true;
  site.surveyTime = 0;
  game.surveyed++;
  game.data += site.data;
  if (site.fuel > 0) game.fuel = clamp(game.fuel + site.fuel, 0, 100);
  addLog(game, `${site.name}: ${site.log}`);
  say(game, `${site.name} surveyed. +${site.data} data${site.fuel > 0 ? `, +${site.fuel} fuel` : ''}.`);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    game.particles.push({ x: site.x, y: site.y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, life: 0.9, hue: site.hue });
  }
  if (game.surveyed >= SURVEY_GOAL) say(game, 'Survey complete. Return to Beacon Home.');
}

function stepSurvey(game, input, dt) {
  const site = nearestSite(game, 90);
  if (!site || site.surveyed) return;
  if (!site.found) { site.found = true; addLog(game, `Close contact: ${site.name} (${site.kind}).`); }
  if (input.survey) {
    site.surveyTime += dt;
    if (site.surveyTime >= SURVEY_SECONDS) completeSurvey(game, site);
  } else if (site.surveyTime > 0) {
    site.surveyTime = Math.max(0, site.surveyTime - dt * 1.5);
  }
}

function stepHazards(game, dt) {
  const star = game.world.star;
  const dStar = Math.sqrt(dist2(game.ship.x, game.ship.y, star.x, star.y));
  if (dStar < star.danger) {
    game.hull = clamp(game.hull - 7 * dt, 0, 100);
    const pull = 60 * (1 - dStar / star.danger);
    game.ship.vx += ((star.x - game.ship.x) / Math.max(dStar, 1)) * pull * dt;
    game.ship.vy += ((star.y - game.ship.y) / Math.max(dStar, 1)) * pull * dt;
    if (game.hull <= 0) { game.screen = SCREEN.STRANDED; say(game, 'Hull breached by stellar radiation.'); }
  }
  for (const site of game.world.sites) {
    if (site.kind !== 'field') continue;
    const d = Math.sqrt(dist2(game.ship.x, game.ship.y, site.x, site.y));
    if (d < site.r * 0.55) {
      game.hull = clamp(game.hull - 10 * dt, 0, 100);
      game.ship.vx *= 1 - 0.8 * dt;
      game.ship.vy *= 1 - 0.8 * dt;
    }
  }
}

export function stepGame(game, input, dt) {
  if (game.screen !== SCREEN.PLAY) return;
  game.time += dt;
  game.scanCooldown = Math.max(0, game.scanCooldown - dt);
  game.scanPulse = Math.max(0, game.scanPulse - dt * 0.7);
  game.messageTime = Math.max(0, game.messageTime - dt);
  const ship = game.ship;
  let ax = input.x;
  let ay = input.y;
  if (game.course) {
    const dx = game.course.x - ship.x;
    const dy = game.course.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 36) game.course = null;
    else if (ax === 0 && ay === 0) { ax = dx / d; ay = dy / d; }
  }
  ship.thrusting = (ax !== 0 || ay !== 0) && game.fuel > 0;
  if (ship.thrusting) {
    const len = Math.hypot(ax, ay) || 1;
    ship.vx += (ax / len) * THRUST * dt;
    ship.vy += (ay / len) * THRUST * dt;
    game.fuel = clamp(game.fuel - FUEL_BURN * dt, 0, 100);
    game.particles.push({ x: ship.x - Math.cos(ship.angle) * 16, y: ship.y - Math.sin(ship.angle) * 16, vx: -ship.vx * 0.15, vy: -ship.vy * 0.15, life: 0.45, hue: 200 });
  }
  const drag = input.brake ? 1.6 : 0.1;
  ship.vx *= Math.exp(-drag * dt);
  ship.vy *= Math.exp(-drag * dt);
  ship.x = clamp(ship.x + ship.vx * dt, 24, WORLD.width - 24);
  ship.y = clamp(ship.y + ship.vy * dt, 24, WORLD.height - 24);
  if (Math.hypot(ship.vx, ship.vy) > 12) ship.angle = Math.atan2(ship.vy, ship.vx);
  if (input.scan) runScan(game);
  stepSurvey(game, input, dt);
  stepHazards(game, dt);
  for (const p of game.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  game.particles = game.particles.filter((p) => p.life > 0);
  const homeD = Math.sqrt(dist2(ship.x, ship.y, game.world.home.x, game.world.home.y));
  if (game.surveyed >= SURVEY_GOAL && homeD < 120) game.screen = SCREEN.WIN;
  else if (game.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 6 && game.screen === SCREEN.PLAY) {
    game.screen = SCREEN.STRANDED;
    say(game, 'Tanks dry. The beacon light is very far away.');
  }
}

export function scoreOf(game) {
  return game.data * 10 + Math.round(game.hull) + Math.round(game.fuel) + game.surveyed * 25;
}
