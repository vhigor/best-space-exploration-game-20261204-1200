// Screenshot scenes (?shot=cover|survey|deep|return): each stages a real mid-game
// state through the game's own rules, so the frame is what play really looks like.
import { SCREEN, completeSurvey, stepGame } from './game.js';

const IDLE = { x: 0, y: 0, brake: false, scan: false, survey: false };

function run(game, seconds, input) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) stepGame(game, input, 1 / 60);
}

function moveShipTo(game, site, dx, dy) {
  game.ship.x = site.x + dx;
  game.ship.y = site.y + dy;
  game.ship.vx = 40;
  game.ship.vy = -12;
  game.ship.angle = Math.atan2(game.ship.vy, game.ship.vx);
}

export function stageShot(name, game) {
  game.screen = SCREEN.PLAY;
  const planets = game.world.sites.filter((s) => s.kind === 'planet');
  const stations = game.world.sites.filter((s) => s.kind === 'station');
  if (name === 'survey' && stations.length > 0) {
    const station = stations[0];
    station.found = true;
    game.log.push(`Scan contact: ${station.name} (station).`);
    moveShipTo(game, station, -120, 40);
    game.fuel = 46;
    game.hull = 92;
    run(game, 1.4, { ...IDLE, survey: true });
    game.ship.thrusting = true;
    return;
  }
  if (name === 'deep') {
    const star = game.world.star;
    game.ship.x = star.x - 430;
    game.ship.y = star.y + 260;
    game.ship.vx = 55;
    game.ship.vy = -20;
    game.fuel = 31;
    game.hull = 58;
    for (const site of game.world.sites.slice(1, 6)) site.found = true;
    game.log.push('Radiation rising. The bright star is not a shortcut.');
    run(game, 0.8, { ...IDLE, x: 1 });
    return;
  }
  if (name === 'return') {
    for (const site of game.world.sites.filter((s) => s.kind !== 'home').slice(0, 8)) {
      site.found = true;
      if (!site.surveyed) completeSurvey(game, site);
    }
    game.fuel = 38;
    game.hull = 81;
    moveShipTo(game, game.world.home, 150, -60);
    run(game, 1.2, { ...IDLE, x: -1 });
    game.screen = SCREEN.WIN;
    return;
  }
  const planet = planets[0] ?? game.world.home;
  planet.found = true;
  const earlier = planets[1];
  if (earlier) { earlier.found = true; completeSurvey(game, earlier); }
  moveShipTo(game, planet, -165, 55);
  game.fuel = 64;
  game.hull = 88;
  run(game, 0.6, { ...IDLE, x: 1, y: -0.3 });
  game.scanPulse = 0.5;
  game.message = `${planet.name} in range. Hold E to survey.`;
  game.messageTime = 3;
  game.ship.thrusting = true;
}
