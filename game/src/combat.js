// combat.js — hit resolution, blocking, chip damage, meter gain, hitstop and
// screen shake. Pure logic: it mutates fighters and pushes particles/sparks
// into the effects list the renderer draws.

import { MOVES } from './fighters.js';

export function spawnSpark(effects, x, y, color, big) {
  const count = big ? 16 : 9;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const speed = (big ? 7 : 4.5) * (0.5 + Math.random() * 0.8);
    effects.push({
      kind: 'spark', x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.5,
      life: big ? 22 : 14, maxLife: big ? 22 : 14,
      color, size: big ? 5 : 3.5,
    });
  }
  effects.push({ kind: 'flash', x, y, life: 5, maxLife: 5, color, size: big ? 46 : 28 });
}

export function tickEffects(effects) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.life -= 1;
    if (e.kind === 'spark') {
      e.x += e.vx;
      e.y += e.vy;
      e.vy += 0.35;
      e.vx *= 0.94;
    }
    if (e.life <= 0) effects.splice(i, 1);
  }
}

// Resolve one attacker's active hit against the defender. Returns an outcome
// object ('hit', 'blocked' or 'ko') or null (attack not active, already
// landed, or out of range).
export function resolveHitActive(attacker, defender, effects, shake) {
  // Only one hit per swing.
  if (attacker.hasHit) return null;
  const move = attacker.move ? MOVES[attacker.move] : null;
  if (!move) return null;
  const active = attacker.moveTime >= move.startup && attacker.moveTime < move.startup + move.active;
  if (!active) return null;

  const reach = move.range + attacker.def.width / 2 + defender.def.width / 2;
  const gap = Math.abs(attacker.x - defender.x);
  const verticalOk = Math.abs(attacker.y - defender.y) < 110;
  if (gap > reach || !verticalOk) return null;

  attacker.hasHit = true;
  const facing = Math.sign(defender.x - attacker.x) || attacker.facing;
  const hitX = attacker.x + facing * (attacker.def.width / 2 + 26);
  const hitY = 560 - attacker.y - attacker.def.height * 0.62;

  // A guard blocks every height while held on the ground and free; the
  // attacker still chips 1 HP through it and builds the defender's meter.
  const defenderBlocking = defender.blocking
    && defender.state !== 'attack'
    && defender.state !== 'hurt'
    && defender.state !== 'ko';

  if (defenderBlocking) {
    defender.hp = Math.max(0, defender.hp - 1); // chip damage
    defender.meter = Math.min(100, defender.meter + 4);
    defender.state = 'blockstun';
    defender.stateTime = 0;
    defender.vx = facing * 2.5;
    spawnSpark(effects, hitX, hitY, '#9fd8ff', false);
    return { result: 'blocked', hitstop: 5, shake: 3, damage: 1 };
  }

  defender.hp = Math.max(0, defender.hp - move.damage);
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  defender.meter = Math.min(100, defender.meter + move.meter / 2);
  defender.state = 'hurt';
  defender.stateTime = 0;
  defender.hurtFlash = 10;
  defender.vx = facing * move.knockback;
  if (defender.y > 0) defender.vy = Math.max(defender.vy, 2);
  spawnSpark(effects, hitX, hitY, attacker.def.accent, move.damage >= 12);
  const died = defender.hp <= 0;
  return { result: died ? 'ko' : 'hit', hitstop: move.hitstop, shake: move.damage >= 12 ? 9 : 4, damage: move.damage };
}
