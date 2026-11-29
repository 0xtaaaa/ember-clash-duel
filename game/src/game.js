// game.js — main loop, rounds, timer, physics, AI demo and staging hooks.
// The match is best of 3 rounds, 60 seconds a round. Hitstop freezes both
// fighters for a few frames on a clean hit; a KO slows time and shows the
// winner banner. URL params are for staging real screenshots of real states:
//   ?demo=1            both fighters AI-controlled (attract mode)
//   ?scene=fight       demo fight, mid-round action
//   ?scene=block       P2 holds block while P1 attacks
//   ?scene=ko          P2 starts the round at 8 HP; P1 finishes it fast
//   ?seed=N            deterministic demo randomness

import { installKeyboard, readPlayer, endFrame, wasPressed, P1_KEYS, P2_KEYS } from './input.js';
import { ensureAudio, sfx } from './audio.js';
import { createFighter, startMove, tickFighter, isBusy, MOVES } from './fighters.js';
import { resolveHitActive, tickEffects } from './combat.js';
import { drawStage } from './stage.js';
import { drawFighter, drawHUD, drawEffects, drawBanner, drawTitleScreen, GROUND_Y } from './render.js';

const W = 1280;
const GRAVITY = 0.9;
const ROUND_TIME = 60 * 60; // frames
const params = new URLSearchParams(location.search);
const DEMO = params.get('demo') === '1' || params.has('scene');
const SCENE = params.get('scene') || '';
const SEED = Number(params.get('seed') || '7');

// Deterministic RNG for the demo so a staged screenshot is reproducible.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  phase: 'title', // title | intro | fight | roundEnd | matchEnd
  phaseTime: 0,
  round: 1,
  timer: ROUND_TIME,
  p1: createFighter('kira', 420, 1),
  p2: createFighter('nox', 860, -1),
  effects: [],
  hitstop: 0,
  shake: 0,
  slowmo: 0,
  banner: null,
  winner: null,
  ai: { p1: { next: 0, plan: 'idle' }, p2: { next: 0, plan: 'idle' } },
};

installKeyboard();

function resetRound() {
  state.p1 = createFighter('kira', 420, 1);
  state.p2 = createFighter('nox', 860, -1);
  state.p1.roundsWon = state.roundWins?.p1 ?? 0;
  state.p2.roundsWon = state.roundWins?.p2 ?? 0;
  state.timer = ROUND_TIME;
  state.effects = [];
  state.hitstop = 0;
  state.shake = 0;
  state.slowmo = 0;
  state.banner = null;
  state.winner = null;
  state.phase = 'intro';
  state.phaseTime = 0;
  if (SCENE === 'ko') state.p2.hp = 8;
}

function startMatch() {
  state.roundWins = { p1: 0, p2: 0 };
  state.round = 1;
  resetRound();
  sfx.round();
}

function endRound(winner, byKo) {
  const loser = winner === state.p1 ? state.p2 : state.p1;
  winner.roundsWon += 1;
  state.roundWins = { p1: state.p1.roundsWon, p2: state.p2.roundsWon };
  loser.state = 'ko';
  loser.stateTime = 0;
  loser.hp = 0;
  loser.hurtFlash = 0; // show the fighter's own colours while down, not the hit flash
  winner.state = 'win';
  winner.stateTime = 0;
  state.winner = winner;
  state.phase = 'roundEnd';
  state.phaseTime = 0;
  state.banner = byKo
    ? { text: 'K.O.', sub: winner.def.name + ' takes round ' + state.round, color: '#ffd23f' }
    : { text: 'TIME UP', sub: winner.def.name + ' takes round ' + state.round + ' on health', color: '#ffd23f' };
  if (byKo) {
    state.slowmo = 70;
    sfx.ko();
  }
}

function endMatch() {
  state.phase = 'matchEnd';
  state.phaseTime = 0;
  const winner = state.p1.roundsWon > state.p2.roundsWon ? state.p1 : state.p2;
  state.banner = {
    text: winner.def.name + ' WINS',
    sub: 'Ember Clash — press R to fight again',
    color: winner.def.color,
  };
  state.winner = winner;
}

// ---- AI (demo / attract mode) ---------------------------------------------
// A simple, readable opponent: close distance, strike in range, sometimes
// block or jump. Decisions are re-rolled every few frames from the seeded RNG.

function aiInput(fighter, foe, slot) {
  const brain = state.ai[slot];
  const dist = Math.abs(fighter.x - foe.x);
  const out = { dir: 0, jump: false, block: false, jab: false, heavy: false, sweep: false, super: false };
  if (state.phaseTime % 24 === 0 || brain.next <= 0) {
    const r = rand();
    if (SCENE === 'block' && slot === 'p2') brain.plan = 'block';
    else if (SCENE === 'ko' && slot === 'p1') brain.plan = dist > 110 ? 'approach' : 'heavy';
    else if (dist > 130) brain.plan = r < 0.88 ? 'approach' : r < 0.94 ? 'jump' : 'idle';
    else if (dist > 95) brain.plan = r < 0.4 ? 'approach' : r < 0.6 ? 'jab' : r < 0.8 ? 'sweep' : 'block';
    else brain.plan = r < 0.4 ? 'jab' : r < 0.65 ? 'heavy' : r < 0.82 ? 'sweep' : 'block';
    brain.next = 18 + Math.floor(rand() * 20);
  }
  brain.next -= 1;
  const toward = foe.x > fighter.x ? 1 : -1;
  switch (brain.plan) {
    case 'approach': out.dir = toward; break;
    case 'jump': out.dir = toward; out.jump = true; break;
    case 'block': out.block = true; break;
    case 'jab': out.jab = true; break;
    case 'heavy': out.heavy = true; break;
    case 'sweep': out.sweep = true; break;
    default: break;
  }
  if (fighter.meter >= 100 && rand() < 0.02) out.super = true;
  return out;
}

// ---- per-fighter update -----------------------------------------------------

function updateFighter(fighter, foe, input) {
  if (fighter.state === 'ko' || fighter.state === 'win') return;

  // Face the opponent when free.
  if (!isBusy(fighter) && fighter.y === 0) {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  // Blocking: hold block on the ground, not mid-attack.
  const wantBlock = input.block && fighter.y === 0 && !isBusy(fighter);
  fighter.blocking = wantBlock;
  if (wantBlock) {
    fighter.state = 'block';
    fighter.vx = 0;
  } else if (fighter.state === 'block') {
    fighter.state = 'idle';
  }

  // Attacks (buffered: one press starts the move if free).
  if (!isBusy(fighter) && !wantBlock) {
    if (input.super && fighter.meter >= 100 && fighter.y === 0) {
      startMove(fighter, 'super');
      sfx.super();
    } else if (input.jab) {
      startMove(fighter, fighter.y > 0 ? 'jumpAttack' : 'jab');
      sfx.jab();
    } else if (input.heavy) {
      startMove(fighter, fighter.y > 0 ? 'jumpAttack' : 'heavy');
      sfx.heavy();
    } else if (input.sweep && fighter.y === 0) {
      startMove(fighter, 'sweep');
      sfx.sweep();
    }
  }

  // Movement and jumping.
  if (!isBusy(fighter) && !wantBlock) {
    const speed = fighter.def.speed;
    fighter.vx = input.dir * speed;
    if (input.dir !== 0) {
      fighter.state = 'walk';
      fighter.walkCycle += 0.35;
    } else if (fighter.state === 'walk') {
      fighter.state = 'idle';
    }
    if (input.jump && fighter.y === 0) {
      fighter.vy = fighter.def.jumpVel;
      fighter.state = 'jump';
      sfx.jump();
    }
  } else if (isBusy(fighter)) {
    fighter.vx *= 0.7;
  }

  // Physics.
  fighter.x += fighter.vx;
  if (fighter.y > 0 || fighter.vy !== 0) {
    fighter.y -= fighter.vy;
    fighter.vy += GRAVITY;
    if (fighter.y <= 0) {
      fighter.y = 0;
      fighter.vy = 0;
      if (fighter.state === 'jump' || fighter.state === 'jumpAttack') {
        fighter.state = 'idle';
        fighter.move = null;
      }
    }
  }
  // Keep fighters on the roof and apart.
  fighter.x = Math.max(70, Math.min(W - 70, fighter.x));
  const minGap = (fighter.def.width + foe.def.width) / 2 - 6;
  const gap = foe.x - fighter.x;
  if (Math.abs(gap) < minGap && fighter.y === 0 && foe.y === 0) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    fighter.x -= dir * push;
    foe.x += dir * push;
  }

  tickFighter(fighter);
}

function resolveCombat() {
  const p1 = state.p1;
  const p2 = state.p2;
  for (const [atk, def] of [[p1, p2], [p2, p1]]) {
    const outcome = resolveHitActive(atk, def, state.effects, state);
    if (!outcome) continue;
    state.hitstop = Math.max(state.hitstop, outcome.hitstop);
    state.shake = Math.max(state.shake, outcome.shake);
    if (outcome.result === 'blocked') sfx.block();
    else if (outcome.result === 'hit') sfx.heavy();
    else if (outcome.result === 'ko') {
      endRound(atk, true);
      return;
    }
  }
}

// ---- main loop --------------------------------------------------------------

let last = 0;
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  if (!last) last = now;
  let dt = now - last;
  last = now;
  if (dt > 100) dt = 100;
  // Fixed 60fps steps so demo replays are deterministic.
  acc += dt;
  let steps = 0;
  while (acc >= 1000 / 60 && steps < 4) {
    step();
    acc -= 1000 / 60;
    steps += 1;
  }
}

function step() {
  const t = state.phaseTime;
  state.phaseTime += 1;

  if (state.phase === 'title') {
    if (wasPressed('Enter') || DEMO) {
      ensureAudio();
      startMatch();
    }
    endFrame();
    return;
  }

  if (state.phase === 'intro') {
    if (state.phaseTime > 70) {
      state.phase = 'fight';
      state.phaseTime = 0;
    }
    endFrame();
    return;
  }

  if (state.phase === 'fight') {
    if (state.hitstop > 0) {
      state.hitstop -= 1;
      tickEffects(state.effects);
      endFrame();
      return;
    }
    const p1in = DEMO ? aiInput(state.p1, state.p2, 'p1') : readPlayer(P1_KEYS);
    const p2in = DEMO ? aiInput(state.p2, state.p1, 'p2') : readPlayer(P2_KEYS);
    updateFighter(state.p1, state.p2, p1in);
    updateFighter(state.p2, state.p1, p2in);
    resolveCombat();
    tickEffects(state.effects);
    if (state.shake > 0) state.shake -= 0.4;

    state.timer -= 1;
    if (state.timer <= 0) {
      const winner = state.p1.hp === state.p2.hp
        ? (state.p1.meter >= state.p2.meter ? state.p1 : state.p2)
        : (state.p1.hp > state.p2.hp ? state.p1 : state.p2);
      endRound(winner, false);
    }
    endFrame();
    return;
  }

  if (state.phase === 'roundEnd') {
    tickEffects(state.effects);
    if (state.slowmo > 0) {
      state.slowmo -= 1;
      // During slow-mo the fighters barely move; just count the banner time down slowly.
      if (state.phaseTime % 3 !== 0) { endFrame(); return; }
    }
    if (state.phaseTime > 150) {
      if (state.p1.roundsWon >= 2 || state.p2.roundsWon >= 2) endMatch();
      else {
        state.round += 1;
        resetRound();
      }
    }
    endFrame();
    return;
  }

  if (state.phase === 'matchEnd') {
    tickEffects(state.effects);
    if (wasPressed('KeyR')) {
      startMatch();
    }
    endFrame();
  }
}

function render(now) {
  requestAnimationFrame(render);
  const t = state.phaseTime;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawStage(ctx, t);
  if (state.phase !== 'title') {
    drawFighter(ctx, state.p2, t);
    drawFighter(ctx, state.p1, t);
    drawEffects(ctx, state.effects);
    drawHUD(ctx, state.p1, state.p2, state.timer, state.round);
  }
  if (state.phase === 'title') drawTitleScreen(ctx, t);
  if (state.phase === 'intro') {
    drawBanner(ctx, 'ROUND ' + state.round, state.p1.def.name + '  vs  ' + state.p2.def.name, '#ffd23f');
  }
  if ((state.phase === 'roundEnd' || state.phase === 'matchEnd') && state.banner) {
    drawBanner(ctx, state.banner.text, state.banner.sub, state.banner.color);
  }
  ctx.restore();
}

requestAnimationFrame(frame);
requestAnimationFrame(render);

// Debug handle for play-testing: window.__ember exposes the live match state.
window.__ember = state;
