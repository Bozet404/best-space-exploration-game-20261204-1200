// physics.js — the skiff flies with thrust and drift: no brakes, only
// counter-thrust. Speed, fuel burn and collisions all live here.
import { CONFIG } from './config.js';

export function makeShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    thrusting: false, flame: 0,
    fuel: CONFIG.fuelMax, hull: CONFIG.hullMax,
    invulnerableUntil: 0, docked: true,
  };
}

export function updateShip(ship, input, dt, now, world) {
  // Thrust: WASD or arrows. Burning fuel is what makes a route expensive.
  // Thrust also breaks the dock: a docked skiff that wants to fly, flies.
  let ax = 0, ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  const mag = Math.hypot(ax, ay);
  const wantsThrust = mag > 0 && ship.fuel > 0;
  if (wantsThrust) ship.docked = false;
  ship.thrusting = wantsThrust && !ship.docked;
  if (ship.thrusting) {
    ax /= mag; ay /= mag;
    ship.vx += ax * CONFIG.thrustAccel * dt;
    ship.vy += ay * CONFIG.thrustAccel * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - CONFIG.thrustFuelPerSec * dt);
    ship.flame = 1;
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 4);
  }
  // Drag keeps the skiff controllable, drift keeps it honest.
  const drag = Math.exp(-CONFIG.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = ship.vx / speed * CONFIG.maxSpeed;
    ship.vy = ship.vy / speed * CONFIG.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(CONFIG.worldWidth - 40, ship.x));
  ship.y = Math.max(40, Math.min(CONFIG.worldHeight - 40, ship.y));

  // Docking: slow near home and you are docked; refuel and repair are here.
  // The dock brake only holds a coasting skiff — never one under thrust.
  const dHome = Math.hypot(ship.x - world.home.x, ship.y - world.home.y);
  ship.docked = dHome < 130 && speed < 60;
  if (ship.docked && !ship.thrusting) { ship.vx *= 0.8; ship.vy *= 0.8; }

  // Asteroids: a hit costs hull, knocks the skiff away, and grants a
  // short invulnerability window so one belt cannot end a run in a second.
  let hit = null;
  if (now > ship.invulnerableUntil) {
    for (const a of world.asteroids) {
      const d = Math.hypot(ship.x - a.x, ship.y - a.y);
      if (d < ship.radius + a.radius) { hit = a; break; }
    }
  }
  if (hit) {
    ship.hull = Math.max(0, ship.hull - CONFIG.asteroidDamage);
    const d = Math.hypot(ship.x - hit.x, ship.y - hit.y) || 1;
    ship.vx += (ship.x - hit.x) / d * 260;
    ship.vy += (ship.y - hit.y) / d * 260;
    ship.invulnerableUntil = now + 1.2;
    return { hit: true, damage: CONFIG.asteroidDamage };
  }
  return { hit: false };
}

export function updateAsteroids(world, dt) {
  for (const a of world.asteroids) {
    a.angle += a.speed * dt;
    a.rot += a.spin * dt;
    a.x = a.sys.x + Math.cos(a.angle) * a.beltR;
    a.y = a.sys.y + Math.sin(a.angle) * a.beltR;
  }
}

export function cameraFor(ship) {
  const cx = Math.max(CONFIG.viewWidth / 2, Math.min(CONFIG.worldWidth - CONFIG.viewWidth / 2, ship.x));
  const cy = Math.max(CONFIG.viewHeight / 2, Math.min(CONFIG.worldHeight - CONFIG.viewHeight / 2, ship.y));
  return { x: cx - CONFIG.viewWidth / 2, y: cy - CONFIG.viewHeight / 2 };
}
