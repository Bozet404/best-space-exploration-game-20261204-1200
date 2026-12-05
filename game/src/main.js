// main.js — boots Pale Signal: builds the world, runs the loop, wires the
// HUD and every button. One file, one job: the game itself.
import { CONFIG } from './config.js';
import { buildWorld, systemAt, planetPos } from './world.js';
import { makeShip, updateShip, updateAsteroids, cameraFor } from './physics.js';
import { makeLedger, addLog, scanSystem, surveyNearest, refuel, checkEnd, solNow } from './resources.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { drawWorld } from './render.js';
import { applyShot } from './shots.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

const params = new URLSearchParams(location.search);
const shotParam = parseInt(params.get('shot') || '0', 10);
const seed = shotParam ? 20261204 : (Date.now() % 2147483647);

const world = buildWorld(seed);
const ship = makeShip(world.home.x + 60, world.home.y + 40);
const ledger = makeLedger();
const audio = makeAudio();
const input = makeInput();
input.attach(canvas);

const game = {
  world, ship, ledger, audio,
  time: 0, camera: { x: 0, y: 0 },
  selected: world.home,
  started: false, paused: false, end: null,
  scanFx: { active: false, start: 0, x: 0, y: 0 },
  surveyFx: { active: false, until: 0, text: '' },
  banner: null,
  lastSolTick: 0,
};
// Debug hook for local play-testing (read state, teleport the skiff).
window.__game = game;

addLog(ledger, 1, 'Left Port Vela — the Reach is waiting');

function fmt(n) { return Math.floor(n).toLocaleString('en-US'); }

function updateHud() {
  $('sols').textContent = Math.ceil(ledger.solsLeft);
  $('fuel-num').textContent = fmt(ship.fuel) + ' / ' + CONFIG.fuelMax;
  $('fuel-bar').style.width = (ship.fuel / CONFIG.fuelMax * 100) + '%';
  $('hull-num').textContent = fmt(ship.hull) + ' / ' + CONFIG.hullMax;
  $('hull-bar').style.width = (ship.hull / CONFIG.hullMax * 100) + '%';
  $('hull-bar').className = 'bar-fill' + (ship.hull < 35 ? ' low' : '');
  $('credits').textContent = fmt(ledger.credits) + ' cr';
  $('goal').textContent = 'Goal ' + fmt(CONFIG.creditsToWin) + ' cr · ' + ledger.systemsCharted + '/' + world.systems.length + ' systems';
  $('res-he3').textContent = fmt(ledger.resources.he3);
  $('res-ti').textContent = fmt(ledger.resources.titanium);
  $('res-xeno').textContent = fmt(ledger.resources.xeno);
  $('res-ice').textContent = fmt(ledger.resources.ice);
  $('sig').textContent = ledger.signalsFound + '/3 signals';
  // Target panel.
  const s = game.selected;
  if (s) {
    $('target-name').textContent = s.name;
    const d = Math.hypot(ship.x - s.x, ship.y - s.y);
    $('target-dist').textContent = s.isHome ? 'Docked here' : 'Distance ' + fmt(d / 10) + ' km';
    $('target-planets').innerHTML = s.planets.map((p) => {
      const mark = p.surveyed ? '✓ ' : (p.revealed ? '' : '? ');
      const what = p.surveyed ? 'surveyed' : (p.revealed ? CONFIG.resourceNames[p.type] + ' ×' + p.amount : 'unscanned');
      return '<div class="planet-row"><span>' + mark + p.name + '</span><span class="planet-res">' + what + '</span></div>';
    }).join('');
    $('btn-scan').disabled = s.scanned || d > CONFIG.scanRange;
    $('btn-scan').textContent = s.scanned ? 'SCANNED ✓' : 'SCAN  (S)  −4 fuel';
  }
  $('btn-refuel').disabled = !ship.docked;
  // Log.
  $('log').innerHTML = ledger.log.slice(0, 8).map((e) =>
    '<div class="log-row"><span class="log-sol">Sol ' + e.sol + '</span><span>' + e.text + '</span></div>').join('');
  // Banner.
  const banner = $('banner');
  if (game.banner && game.time < game.banner.until) {
    banner.textContent = game.banner.text;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
  $('btn-pause').textContent = game.paused ? 'RESUME  (P)' : 'PAUSE  (P)';
  $('btn-mute').textContent = audio.isMuted() ? 'SOUND OFF  (M)' : 'SOUND ON  (M)';
}

function showEnd(end, silent = false) {
  game.end = end;
  $('end-title').textContent = end.won ? 'GRAND SURVEY COMPLETE' : 'MISSION OVER';
  $('end-title').className = end.won ? 'win' : 'lose';
  $('end-reason').textContent = end.reason;
  $('end-stats').innerHTML =
    '<div><b>' + fmt(ledger.credits) + '</b> credits</div>' +
    '<div><b>' + ledger.surveyedCount + '</b> planets surveyed</div>' +
    '<div><b>' + ledger.systemsCharted + '/' + world.systems.length + '</b> systems charted</div>' +
    '<div><b>' + ledger.signalsFound + '/3</b> signals found</div>';
  $('end-overlay').classList.remove('hidden');
  if (!silent) { if (end.won) audio.win(); else audio.lose(); }
}

function doScan() {
  if (!game.started || game.end) return;
  const s = game.selected;
  if (!s || s.scanned) return;
  const d = Math.hypot(ship.x - s.x, ship.y - s.y);
  if (d > CONFIG.scanRange || ship.fuel < CONFIG.scanFuelCost) return;
  ship.fuel -= CONFIG.scanFuelCost;
  game.scanFx = { active: true, start: game.time, x: s.x, y: s.y };
  audio.scan();
  setTimeout(() => {
    const found = scanSystem(world, ledger, s);
    if (s.anomaly && ledger.signalsFound >= 3) {
      game.banner = { text: '◈ PALE SIGNAL LOCATED — north-east rim', until: game.time + 4 };
      audio.discovery();
    } else if (s.anomaly) {
      game.banner = { text: '◈ Anomaly signal ' + ledger.signalsFound + '/3', until: game.time + 3 };
      audio.discovery();
    } else {
      game.banner = { text: s.name + ' scanned — ' + found.length + ' planets revealed', until: game.time + 3 };
    }
    updateHud();
  }, CONFIG.scanTimeSec * 1000);
}

function doSurvey() {
  if (!game.started || game.end) return;
  const got = surveyNearest(world, ledger, ship, game.time);
  if (!got) {
    game.banner = { text: 'No revealed planet in survey range — fly closer', until: game.time + 2.5 };
    return;
  }
  audio.survey();
  game.banner = { text: '+' + got.planet.amount + ' ' + CONFIG.resourceNames[got.planet.type] + '  ·  +' + got.value + ' cr', until: game.time + 3 };
  if (got.sys.id === 'pale-signal') audio.discovery();
  updateHud();
}

function doRefuel() {
  if (!game.started || game.end) return;
  if (!ship.docked) return;
  const r = refuel(ship, ledger);
  if (r.broke) {
    game.banner = { text: 'Not enough credits to refuel', until: game.time + 2.5 };
  } else if (r.filled > 0) {
    audio.dock();
    game.banner = { text: 'Refuelled +' + r.filled + ' fuel (−' + r.cost + ' cr)', until: game.time + 3 };
  }
  updateHud();
}

function restart() {
  location.href = location.pathname;
}

function togglePause() {
  if (!game.started || game.end) return;
  game.paused = !game.paused;
  $('pause-overlay').classList.toggle('hidden', !game.paused);
  updateHud();
}

function toggleMute() {
  audio.setMuted(!audio.isMuted());
  updateHud();
}

function showHelp(show) {
  $('help-overlay').classList.toggle('hidden', !show);
}

// Buttons — every one of them has to work.
$('btn-start').addEventListener('click', () => {
  audio.unlock();
  audio.click();
  game.started = true;
  $('start-overlay').classList.add('hidden');
  addLog(ledger, solNow(ledger), 'Survey under way — scan a system, then survey its planets');
  updateHud();
});
$('btn-scan').addEventListener('click', () => { audio.click(); doScan(); });
$('btn-survey').addEventListener('click', () => { audio.click(); doSurvey(); });
$('btn-refuel').addEventListener('click', () => { audio.click(); doRefuel(); });
$('btn-pause').addEventListener('click', () => { audio.click(); togglePause(); });
$('btn-resume').addEventListener('click', () => { audio.click(); togglePause(); });
$('btn-mute').addEventListener('click', () => { audio.click(); toggleMute(); });
$('btn-restart').addEventListener('click', () => { audio.click(); restart(); });
$('btn-again').addEventListener('click', () => { audio.click(); restart(); });
$('btn-help').addEventListener('click', () => { audio.click(); showHelp(true); });
$('btn-help-close').addEventListener('click', () => { audio.click(); showHelp(false); });

// Keyboard shortcuts.
function handleKeys(pressed) {
  for (const k of pressed) {
    if (k === 's') doScan();
    else if (k === 'e') doSurvey();
    else if (k === 'f') doRefuel();
    else if (k === 'p') togglePause();
    else if (k === 'm') toggleMute();
    else if (k === 'h') showHelp(!$('help-overlay').classList.contains('hidden') ? false : true);
    else if (k === 'r' && game.end) restart();
  }
}

// Deterministic screenshot states: draw once and stop — a frozen frame
// keeps the scan pulse and banner exactly where the shot needs them.
if (shotParam >= 1 && shotParam <= 4) {
  applyShot(game, shotParam);
  game.camera = cameraFor(ship);
  drawWorld(ctx, game, game.time);
  updateHud();
  if (game.end) showEnd(game.end, true);
} else {
  updateHud();
  requestAnimationFrame(frame);
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;

  // Mouse: click a system to select it.
  const click = input.consumeClick();
  if (click && game.started && !game.end) {
    const wx = click.x + game.camera.x, wy = click.y + game.camera.y;
    const sys = systemAt(world, wx, wy, 220);
    if (sys) { game.selected = sys; audio.click(); updateHud(); }
  }
  handleKeys(input.consumePressed());

  if (game.started && !game.paused && !game.end) {
    // Mission clock.
    ledger.solsLeft -= dt / CONFIG.solSeconds;
    const result = updateShip(ship, input, dt, game.time, world);
    if (result.hit) {
      audio.hit();
      addLog(ledger, solNow(ledger), 'Asteroid strike — hull −' + result.damage + '%');
      game.banner = { text: '⚠ Asteroid strike — hull ' + Math.floor(ship.hull) + '%', until: game.time + 2.5 };
    }
    if (ship.thrusting) audio.startThrust(); else audio.stopThrust();
    updateAsteroids(world, dt);
    if (game.scanFx.active && game.time - game.scanFx.start > CONFIG.scanTimeSec + 0.2) game.scanFx.active = false;
    const end = checkEnd(world, ledger, ship);
    if (end.over) showEnd(end);
    updateHud();
  } else if (!game.started) {
    // Idle drift behind the title screen.
    updateAsteroids(world, dt);
  }

  game.camera = cameraFor(ship);
  drawWorld(ctx, game, game.time);
  requestAnimationFrame(frame);
}
