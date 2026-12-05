// shots.js — deterministic states for the four screenshots. Each shot sets
// real game state (position, fuel, log, credits) and freezes time, so the
// frame is a true render of the game, not a mock-up.
//   ?shot=1  cover: mid-survey near Thrain, log full, resources showing
//   ?shot=2  thrusting through a belt near Sable, scan pulse firing
//   ?shot=3  surveying the rich vault world of Halcyon, banner up
//   ?shot=4  victory screen: Grand Survey complete
import { CONFIG } from './config.js';
import { addLog, scanSystem } from './resources.js';

function setLog(game, lines) {
  game.ledger.log = [];
  for (const [sol, text] of lines) addLog(game.ledger, sol, text);
}

export function applyShot(game, shot) {
  const { world, ship, ledger } = game;
  const byName = (name) => world.systems.find((s) => s.name === name);
  // The frame is frozen because the loop never runs in shot mode; do not
  // set paused (it would relabel the PAUSE button) and do not leave the
  // skiff docked when it is out in the Reach.
  game.started = true;
  ship.docked = false;
  document.getElementById('start-overlay').classList.add('hidden');

  if (shot === 1) {
    const thrain = byName('Thrain');
    scanSystem(world, ledger, thrain);
    const p = thrain.planets[0];
    p.surveyed = true;
    ledger.surveyedCount = 3;
    ledger.resources.he3 = 214; ledger.resources.titanium = 86; ledger.resources.xeno = 24; ledger.resources.ice = 61;
    ledger.credits = 1842;
    ledger.solsLeft = 38;
    ledger.systemsCharted = 2;
    ship.x = thrain.x + 260; ship.y = thrain.y - 180;
    ship.vx = 60; ship.vy = -40;
    ship.fuel = 82;
    game.selected = thrain;
    setLog(game, [
      [1, 'Left Port Vela — the Reach is waiting'],
      [3, 'Scanned Port Vela: Water Ice ×120, Titanium ×64'],
      [5, 'Scanned Thrain: Helium-3 ×140, Titanium ×86, Xenocrystals ×24'],
      [8, 'Surveyed Thrain II — Ember: +140 Helium-3 (420 cr)'],
    ]);
  } else if (shot === 2) {
    const sable = byName('Sable');
    scanSystem(world, ledger, sable);
    ledger.credits = 910;
    ledger.solsLeft = 33;
    ledger.resources.titanium = 40;
    ship.x = sable.x - 380; ship.y = sable.y + 150;
    ship.vx = 240; ship.vy = -60;
    ship.angle = Math.atan2(-60, 240);
    ship.thrusting = true; ship.flame = 1;
    ship.fuel = 64;
    game.selected = sable;
    game.scanFx = { active: true, start: game.time - 0.15, x: sable.x, y: sable.y };
    setLog(game, [
      [6, 'Surveyed Ostro I — Ridge: +96 Titanium (480 cr)'],
      [9, 'Scanned Sable: Titanium ×120, Water Ice ×90'],
      [13, 'Anomaly at Sable — signal 1/3'],
    ]);
  } else if (shot === 3) {
    const hal = byName('Halcyon');
    scanSystem(world, ledger, hal);
    const rich = hal.planets.reduce((a, b) => (a.amount > b.amount ? a : b));
    rich.surveyed = true;
    ledger.surveyedCount = 7;
    ledger.resources.he3 = 320; ledger.resources.titanium = 210; ledger.resources.xeno = 58; ledger.resources.ice = 140;
    ledger.credits = 5310;
    ledger.solsLeft = 24;
    ledger.systemsCharted = 5;
    const pos = { x: hal.x + Math.cos(rich.angle) * rich.orbitRadius, y: hal.y + Math.sin(rich.angle) * rich.orbitRadius };
    ship.x = pos.x + 120; ship.y = pos.y - 90;
    ship.fuel = 71;
    game.selected = hal;
    game.banner = { text: '+' + rich.amount + ' ' + CONFIG.resourceNames[rich.type] + '  ·  +' + (rich.amount * CONFIG.resourceValues[rich.type]) + ' cr', until: game.time + 999 };
    setLog(game, [
      [10, 'Surveyed Mira III — Crown: +44 Xenocrystals (968 cr)'],
      [15, 'Scanned Halcyon: Xenocrystals ×58, Helium-3 ×130'],
      [19, 'Anomaly at Keth — signal 2/3'],
      [22, 'Surveyed ' + rich.name + ': +' + rich.amount + ' ' + CONFIG.resourceNames[rich.type]],
    ]);
  } else if (shot === 4) {
    ledger.credits = 10240;
    ledger.surveyedCount = 14;
    ledger.systemsCharted = 14;
    ledger.signalsFound = 3;
    ledger.resources.he3 = 480; ledger.resources.titanium = 340; ledger.resources.xeno = 132; ledger.resources.ice = 210;
    ledger.solsLeft = 11;
    ship.x = world.home.x + 200; ship.y = world.home.y - 160;
    ship.fuel = 58;
    world.pale.hidden = false;
    for (const s of world.systems) s.charted = true;
    setLog(game, [
      [28, 'Anomaly at Corvus — signal 3/3'],
      [31, 'PALE SIGNAL VAULT opened — xenocrystal cache +2500 cr'],
      [34, 'Surveyed Pale Signal I — Vault: +110 Xenocrystals'],
      [35, 'Every system charted — the Reach is mapped'],
    ]);
    game.end = { over: true, won: true, reason: 'Grand Survey complete — 10,240 credits banked.' };
  }
}
