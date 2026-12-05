// resources.js — the survey economy: what a planet pays, what the log
// remembers, and what ends the mission — in victory or in defeat.
import { CONFIG } from './config.js';
import { planetPos } from './world.js';

export function makeLedger() {
  return {
    credits: 0,
    resources: { he3: 0, titanium: 0, xeno: 0, ice: 0 },
    solsLeft: CONFIG.missionSols,
    surveyedCount: 0,
    systemsCharted: 0,
    signalsFound: 0,
    log: [],
  };
}

export function addLog(ledger, sol, text) {
  ledger.log.unshift({ sol, text });
  if (ledger.log.length > 40) ledger.log.length = 40;
}

export function solNow(ledger) {
  return Math.max(1, Math.ceil(CONFIG.missionSols - ledger.solsLeft + 1));
}

// A scan reveals a system's planets and, on anomaly systems, a signal.
// Three signals unhide the Pale Signal system.
export function scanSystem(world, ledger, system) {
  system.scanned = true;
  for (const p of system.planets) p.revealed = true;
  const found = [];
  for (const p of system.planets) {
    found.push(CONFIG.resourceNames[p.type] + ' ×' + p.amount);
  }
  if (system.anomaly) {
    ledger.signalsFound += 1;
    addLog(ledger, solNow(ledger), 'Anomaly at ' + system.name + ' — signal ' + ledger.signalsFound + '/3');
    if (ledger.signalsFound >= 3 && world.pale.hidden) {
      world.pale.hidden = false;
      addLog(ledger, solNow(ledger), 'PALE SIGNAL located — uncharted system, north-east rim');
    }
  } else {
    addLog(ledger, solNow(ledger), 'Scanned ' + system.name + ': ' + found.join(', '));
  }
  return found;
}

// Survey the nearest revealed, unsurveved planet within range.
export function surveyNearest(world, ledger, ship, t) {
  let best = null, bestD = 260;
  for (const sys of world.systems) {
    if (sys.hidden) continue;
    for (const p of sys.planets) {
      if (p.surveyed || !p.revealed) continue;
      const pos = planetPos(sys, p, t);
      const d = Math.hypot(ship.x - pos.x, ship.y - pos.y);
      if (d < bestD) { best = { sys, planet: p, pos }; bestD = d; }
    }
  }
  if (!best) return null;
  const p = best.planet;
  p.surveyed = true;
  ledger.surveyedCount += 1;
  ledger.resources[p.type] += p.amount;
  const value = p.amount * CONFIG.resourceValues[p.type];
  let bonus = 0;
  if (best.sys.id === 'pale-signal') {
    bonus = CONFIG.paleSignalBonus;
    addLog(ledger, solNow(ledger), 'PALE SIGNAL VAULT opened — xenocrystal cache +' + bonus + ' cr');
  }
  ledger.credits += value + bonus;
  if (!best.sys.charted) {
    best.sys.charted = true;
    ledger.systemsCharted += 1;
  }
  addLog(ledger, solNow(ledger),
    'Surveyed ' + p.name + ': +' + p.amount + ' ' + CONFIG.resourceNames[p.type] +
    ' (' + (value + bonus) + ' cr)');
  return { sys: best.sys, planet: p, value: value + bonus, pos: best.pos };
}

export function refuel(ship, ledger) {
  const missing = CONFIG.fuelMax - ship.fuel;
  if (missing <= 0) return { filled: 0, cost: 0 };
  const affordable = Math.min(missing, Math.floor(ledger.credits / CONFIG.refuelCostPerUnit));
  if (affordable <= 0) return { filled: 0, cost: 0, broke: true };
  ship.fuel += affordable;
  ledger.credits -= affordable * CONFIG.refuelCostPerUnit;
  addLog(ledger, solNow(ledger), 'Refuelled at Port Vela: +' + affordable + ' fuel (−' + affordable + ' cr)');
  return { filled: affordable, cost: affordable };
}

export function checkEnd(world, ledger, ship) {
  const totalSystems = world.systems.length;
  if (ledger.credits >= CONFIG.creditsToWin) {
    return { over: true, won: true, reason: 'Grand Survey complete — ' + ledger.credits.toLocaleString() + ' credits banked.' };
  }
  if (ledger.systemsCharted >= totalSystems) {
    return { over: true, won: true, reason: 'Every system charted — the Reach is mapped.' };
  }
  if (ledger.solsLeft <= 0) {
    return { over: true, won: false, reason: 'The mission clock ran out at ' + ledger.credits.toLocaleString() + ' credits.' };
  }
  if (ship.hull <= 0) {
    return { over: true, won: false, reason: 'Hull breached in the asteroid belt. The Lumen is lost.' };
  }
  if (ship.fuel <= 0 && !ship.docked) {
    return { over: true, won: false, reason: 'Stranded — tanks dry, far from Port Vela.' };
  }
  return { over: false };
}
