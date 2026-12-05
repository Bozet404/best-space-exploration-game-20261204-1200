// config.js — every tuning number for Pale Signal lives here, in one place.
// A survey skiff charts the Vela Reach: fuel, time and hull are the three
// budgets, and every number below is what makes a route a decision.
export const CONFIG = {
  // World
  worldWidth: 6400,
  worldHeight: 4200,
  viewWidth: 1280,
  viewHeight: 800,
  // Mission clock: 45 sols, one sol every 8 seconds of play.
  missionSols: 45,
  solSeconds: 8,
  // Ship
  shipRadius: 14,
  thrustAccel: 260,
  maxSpeed: 320,
  drag: 0.55,
  fuelMax: 100,
  thrustFuelPerSec: 1.6,
  scanFuelCost: 4,
  hullMax: 100,
  asteroidDamage: 10,
  // Economy
  creditsToWin: 10000,
  refuelCostPerUnit: 1,
  // Survey: a planet gives its amount of one resource, sold on the spot.
  resourceValues: { he3: 3, titanium: 5, xeno: 22, ice: 2 },
  resourceNames: { he3: 'Helium-3', titanium: 'Titanium', xeno: 'Xenocrystals', ice: 'Water Ice' },
  resourceColors: { he3: '#7fe7ff', titanium: '#ffb454', xeno: '#c78bff', ice: '#9fd8ff' },
  // Hidden system: surveying it pays the big cache.
  paleSignalBonus: 2500,
  // Scan
  scanRange: 1400,
  scanTimeSec: 0.9,
  // Render
  starCount: 420,
  nebulaCount: 9,
};
