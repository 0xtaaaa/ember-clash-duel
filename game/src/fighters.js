// fighters.js — fighter definitions, move data and the per-fighter state machine.
// Two original fighters: KIRA, a quick ember brawler, and NOX, a heavy frost
// grappler. Each move has distinct reach, startup and recovery so the match-up
// is about spacing and reading the opponent, not mashing one button.

export const MOVES = {
  jab:   { startup: 4,  active: 3,  recovery: 9,  range: 78,  damage: 5,  hitstop: 4,  knockback: 4,  meter: 8,  height: 'mid' },
  heavy: { startup: 13, active: 4,  recovery: 19, range: 104, damage: 12, hitstop: 9,  knockback: 11, meter: 16, height: 'mid' },
  sweep: { startup: 9,  active: 4,  recovery: 17, range: 88,  damage: 8,  hitstop: 7,  knockback: 8,  meter: 12, height: 'low' },
  jumpAttack: { startup: 2, active: 8, recovery: 6, range: 84, damage: 8, hitstop: 6, knockback: 7, meter: 10, height: 'mid' },
  super: { startup: 10, active: 6,  recovery: 24, range: 130, damage: 24, hitstop: 14, knockback: 18, meter: -100, height: 'mid' },
};

export const FIGHTER_DEFS = {
  kira: {
    name: 'KIRA', title: 'Ember Brawler',
    color: '#ff7a2f', dark: '#c33d12', accent: '#ffd23f',
    speed: 4.6, jumpVel: -13.5, width: 62, height: 168,
    silhouette: 'slim', // slim build, flame crest, scarf
  },
  nox: {
    name: 'NOX', title: 'Frost Grappler',
    color: '#3fc4ff', dark: '#1668c9', accent: '#bfefff',
    speed: 3.6, jumpVel: -12.5, width: 78, height: 188,
    silhouette: 'bulky', // broad shoulders, horned helm, heavy belt
  },
};

export function createFighter(defKey, x, facing) {
  const def = FIGHTER_DEFS[defKey];
  return {
    defKey, def,
    x, y: 0, vx: 0, vy: 0, facing, // facing: 1 right, -1 left; y is height above ground
    hp: 100, meter: 0,
    state: 'idle', stateTime: 0,
    move: null, moveTime: 0, hasHit: false,
    blocking: false, crouching: false,
    roundsWon: 0, wins: 0,
    walkCycle: 0, hurtFlash: 0, ko: false,
  };
}

export function startMove(fighter, moveName) {
  const move = MOVES[moveName];
  fighter.move = moveName;
  fighter.moveTime = 0;
  fighter.hasHit = false;
  fighter.state = moveName === 'jumpAttack' ? 'jumpAttack' : 'attack';
  fighter.stateTime = 0;
  if (moveName === 'super') fighter.meter = 0;
}

// Advance one fighter's state timers. Returns true when a move just finished.
export function tickFighter(fighter) {
  fighter.stateTime += 1;
  if (fighter.move) fighter.moveTime += 1;
  if (fighter.hurtFlash > 0) fighter.hurtFlash -= 1;
  if (fighter.state === 'attack' || fighter.state === 'jumpAttack') {
    const move = MOVES[fighter.move];
    const total = move.startup + move.active + move.recovery;
    if (fighter.moveTime >= total) {
      fighter.move = null;
      fighter.state = fighter.y > 0 ? 'jump' : 'idle';
      fighter.stateTime = 0;
      return true;
    }
  }
  if (fighter.state === 'hurt' && fighter.stateTime >= 12) {
    fighter.state = 'idle';
    fighter.stateTime = 0;
  }
  if (fighter.state === 'blockstun' && fighter.stateTime >= 9) {
    fighter.state = 'idle';
    fighter.stateTime = 0;
  }
  return false;
}

export function isAttackActive(fighter) {
  if (!fighter.move) return false;
  const move = MOVES[fighter.move];
  return fighter.moveTime >= move.startup && fighter.moveTime < move.startup + move.active;
}

export function isBusy(fighter) {
  return fighter.state === 'attack' || fighter.state === 'jumpAttack'
    || fighter.state === 'hurt' || fighter.state === 'blockstun'
    || fighter.state === 'ko' || fighter.state === 'win';
}

export function attackReach(fighter) {
  if (!fighter.move) return 0;
  return MOVES[fighter.move].range;
}
