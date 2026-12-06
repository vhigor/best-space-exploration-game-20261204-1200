// Sector generation: one home beacon, survey sites worth reaching, and hazards.
import { dist2, mulberry32, pick, range } from './rng.js';

export const WORLD = { width: 3400, height: 2600 };
export const SURVEY_GOAL = 8;

const PLANET_NAMES = ['Vesper', 'Ondine', 'Kestrel', 'Marisol', 'Tundra', 'Alder', 'Perrin', 'Sable', 'Iona', 'Cinder'];
const STATION_NAMES = ['Relay Nine', 'Port Lumen', 'Dock Serein'];
const FIELD_NAMES = ['Glass Shoals', 'The Anvil Drift', 'Pale Belt', 'Shard Reach'];
const PLANET_LOGS = [
  'Shallow seas under a violet sky. Algae mats, no cities.',
  'Cracked ice plains. Something warm moves far below.',
  'A ring of bright dust. The samples ring like bells.',
  'Storm bands locked in place for a century of sols.',
  'Old riverbeds, dry now. The delta fans point home.',
  'Thin air, thick silence. We planted a listening post.',
];
const STATION_LOGS = [
  'Crew long gone. The coffee machine still blinks.',
  'Docking clamps held. Manifest lists one crate: seeds.',
  'A mural of a coastline nobody here ever saw.',
];
const FIELD_LOGS = [
  'Ice cores older than the beacon. Handle gently.',
  'Metallic shards, magnetised in a slow spiral.',
  'A frozen probe, still repeating a cheerful tone.',
];

function farFromAll(sites, x, y, minGap) {
  return sites.every((s) => dist2(x, y, s.x, s.y) > minGap * minGap);
}

function placeSite(rng, sites, kind, index) {
  for (let tries = 0; tries < 80; tries++) {
    const x = range(rng, 260, WORLD.width - 260);
    const y = range(rng, 240, WORLD.height - 240);
    if (!farFromAll(sites, x, y, 430)) continue;
    const base = { id: `${kind}-${index}`, kind, x, y, found: false, surveyed: false, surveyTime: 0 };
    if (kind === 'planet') {
      return { ...base, name: pick(rng, PLANET_NAMES), r: range(rng, 34, 58), hue: Math.floor(range(rng, 0, 360)), ring: rng() < 0.35, data: 14, fuel: 12, log: pick(rng, PLANET_LOGS) };
    }
    if (kind === 'station') {
      return { ...base, name: STATION_NAMES[index % STATION_NAMES.length], r: 30, hue: 205, ring: false, data: 10, fuel: 42, log: pick(rng, STATION_LOGS) };
    }
    return { ...base, name: FIELD_NAMES[index % FIELD_NAMES.length], r: range(rng, 44, 66), hue: 35, ring: false, data: 18, fuel: 0, log: pick(rng, FIELD_LOGS) };
  }
  return null;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const home = { id: 'home', kind: 'home', name: 'Beacon Home', x: 320, y: WORLD.height / 2, r: 34, hue: 150, found: true, surveyed: true, data: 0, fuel: 0, log: 'Beacon Home. All routes end here.' };
  const sites = [home];
  for (let i = 0; i < 8; i++) { const s = placeSite(rng, sites, 'planet', i); if (s) sites.push(s); }
  for (let i = 0; i < 3; i++) { const s = placeSite(rng, sites, 'station', i); if (s) sites.push(s); }
  for (let i = 0; i < 4; i++) { const s = placeSite(rng, sites, 'field', i); if (s) sites.push(s); }
  const nebulae = [];
  for (let i = 0; i < 4; i++) nebulae.push({ x: range(rng, 400, WORLD.width - 400), y: range(rng, 300, WORLD.height - 300), r: range(rng, 260, 430), hue: Math.floor(range(rng, 240, 320)) });
  const star = { x: WORLD.width - 520, y: 460, r: 90, danger: 340 };
  const stars = [];
  for (let i = 0; i < 420; i++) stars.push({ x: rng() * WORLD.width, y: rng() * WORLD.height, s: rng() < 0.12 ? 2 : 1, tw: rng() * 6.28 });
  return { seed, home, sites, nebulae, star, stars };
}
