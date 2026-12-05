// world.js — builds the Vela Reach: home port, twelve charted systems,
// three hidden anomalies and one uncharted signal that only reveals itself
// once three anomalies have been scanned.
import { CONFIG } from './config.js';
import { mulberry32, pick, range, rangeInt } from './random.js';

const SYSTEM_NAMES = [
  'Thrain', 'Ostro', 'Keth', 'Mira', 'Sable', 'Iona',
  'Rook', 'Tess', 'Varn', 'Halcyon', 'Nadir', 'Corvus',
];
const STAR_COLORS = ['#ffd9a0', '#fff3c4', '#ffb08a', '#a8d8ff', '#ffc4d6', '#c9f2c7'];
const PLANET_COLORS = ['#c96f4a', '#7fae72', '#6f9fd8', '#d8c06f', '#9a6fd8', '#d86f9a', '#6fd8c9', '#e8e4da'];
const PLANET_WORDS = ['Steppe', 'Deep', 'Ridge', 'Hollow', 'Crown', 'Veil', 'Shore', 'Ember', 'Quiet', 'Harbor', 'Frost', 'Bloom'];

function makePlanet(rng, systemName, index, orbitRadius, far) {
  const type = pick(rng, ['he3', 'titanium', 'xeno', 'ice']);
  const rich = far && rng() < 0.35;
  const amount = type === 'xeno'
    ? rangeInt(rng, 12, 30) * (rich ? 2 : 1)
    : type === 'he3'
      ? rangeInt(rng, 60, 160) * (rich ? 2 : 1)
      : type === 'titanium'
        ? rangeInt(rng, 40, 110) * (rich ? 2 : 1)
        : rangeInt(rng, 50, 140) * (rich ? 2 : 1);
  return {
    id: systemName + '-' + (index + 1),
    name: systemName + ' ' + ['I', 'II', 'III', 'IV'][index] + ' — ' + pick(rng, PLANET_WORDS),
    orbitRadius,
    angle: rng() * Math.PI * 2,
    orbitSpeed: (0.02 + rng() * 0.03) * (rng() < 0.5 ? 1 : -1),
    radius: range(rng, 11, 22),
    color: pick(rng, PLANET_COLORS),
    type,
    amount,
    surveyed: false,
    revealed: false,
  };
}

function makeSystem(rng, name, x, y, far, anomaly) {
  const planetCount = rangeInt(rng, 2, 4);
  const planets = [];
  let orbit = 90;
  for (let i = 0; i < planetCount; i++) {
    orbit += range(rng, 55, 95);
    planets.push(makePlanet(rng, name, i, orbit, far));
  }
  return {
    id: name.toLowerCase(),
    name,
    x, y,
    starRadius: range(rng, 26, 40),
    starColor: pick(rng, STAR_COLORS),
    planets,
    scanned: false,
    anomaly,
    belt: rng() < 0.55,
    charted: false,
  };
}

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const W = CONFIG.worldWidth;
  const H = CONFIG.worldHeight;

  const systems = [];
  // Home port, bottom-left, where the skiff starts docked.
  const home = makeSystem(rng, 'Port Vela', 700, 3400, false, false);
  home.isHome = true;
  home.scanned = true;
  home.planets.forEach((p) => { p.revealed = true; });
  systems.push(home);

  // Twelve charted systems on a loose grid with jitter, far from home.
  const cols = 4, rows = 3;
  const anomalySpots = new Set();
  while (anomalySpots.size < 3) anomalySpots.add(rangeInt(rng, 0, 11));
  let n = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const name = SYSTEM_NAMES[n];
      const x = 1500 + c * 1250 + range(rng, -260, 260);
      const y = 650 + r * 1300 + range(rng, -280, 280);
      const far = x > 4200 || y < 1100;
      systems.push(makeSystem(rng, name, x, y, far, anomalySpots.has(n)));
      n++;
    }
  }

  // The Pale Signal: uncharted, far north-east, hidden until revealed.
  const pale = {
    id: 'pale-signal',
    name: 'Pale Signal',
    x: W - 700, y: 620,
    starRadius: 22,
    starColor: '#e8d8ff',
    planets: [{
      id: 'pale-1', name: 'Pale Signal I — Vault', orbitRadius: 130,
      angle: 0.8, orbitSpeed: 0.02, radius: 24, color: '#c78bff',
      type: 'xeno', amount: 110, surveyed: false, revealed: false,
    }],
    scanned: false,
    anomaly: false,
    belt: false,
    charted: false,
    hidden: true,
  };
  systems.push(pale);

  // Asteroid belts: rings of rocks around belt systems.
  const asteroids = [];
  for (const sys of systems) {
    if (!sys.belt) continue;
    const count = rangeInt(rng, 14, 22);
    const beltR = range(rng, 320, 420);
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const r = beltR + range(rng, -60, 60);
      asteroids.push({
        x: sys.x + Math.cos(a) * r,
        y: sys.y + Math.sin(a) * r,
        radius: range(rng, 7, 16),
        angle: a, speed: range(rng, 0.05, 0.16),
        sys, beltR: r,
        spin: range(rng, -0.6, 0.6), rot: rng() * Math.PI * 2,
      });
    }
  }

  // Background stars and nebulae, fixed to the world for parallax.
  const stars = [];
  for (let i = 0; i < CONFIG.starCount; i++) {
    stars.push({
      x: rng() * W, y: rng() * H,
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0, Math.PI * 2),
      c: pick(rng, ['#ffffff', '#cfe4ff', '#ffe9c4', '#ffd0e0']),
    });
  }
  const nebulae = [];
  const nebColors = ['rgba(124, 92, 255, 0.10)', 'rgba(46, 196, 182, 0.09)', 'rgba(255, 140, 66, 0.08)', 'rgba(255, 92, 138, 0.08)'];
  for (let i = 0; i < CONFIG.nebulaCount; i++) {
    nebulae.push({
      x: rng() * W, y: rng() * H,
      r: range(rng, 420, 900),
      c: pick(rng, nebColors),
    });
  }

  return { systems, asteroids, stars, nebulae, home, pale, seed };
}

export function systemAt(world, wx, wy, maxDist) {
  let best = null, bestD = maxDist;
  for (const s of world.systems) {
    if (s.hidden) continue;
    const d = Math.hypot(s.x - wx, s.y - wy);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

export function planetPos(sys, planet, t) {
  const a = planet.angle + planet.orbitSpeed * t;
  return { x: sys.x + Math.cos(a) * planet.orbitRadius, y: sys.y + Math.sin(a) * planet.orbitRadius };
}
