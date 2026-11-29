// render.js — draws fighters, HUD, sparks and banners. Fighters are drawn
// procedurally from their silhouette: KIRA is slim with a flame crest and a
// scarf; NOX is broad with a horned helm and a heavy belt. Poses change with
// state (walk, jump, crouch, attack, block, hurt, KO, win) so the action reads
// at a glance even when the contact sheet shrinks it.

import { MOVES } from './fighters.js';

const GROUND_Y = 560;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFighter(ctx, f, t) {
  const def = f.def;
  const h = def.height;
  const w = def.width;
  const x = f.x;
  const y = GROUND_Y - f.y; // feet baseline; all body parts are drawn upward from here
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(t * 0.09 + (f.defKey === 'kira' ? 0 : 2)) * 1.5 : 0;
  const crouch = f.crouching || f.state === 'attack' && f.move === 'sweep' ? 26 : 0;
  const flash = f.hurtFlash > 0;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(dir, 1);
  if (crouch > 0) ctx.scale(1, 0.82); // squash down, feet stay on the ground

  const body = flash ? '#ffffff' : def.color;
  const dark = flash ? '#dddddd' : def.dark;
  const accent = flash ? '#ffffff' : def.accent;

  // Shadow on the ground.
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 8, w * 0.75, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(dir, 1);
  if (crouch > 0) ctx.scale(1, 0.82);

  if (f.state === 'ko') {
    // Lying flat, knocked out.
    ctx.fillStyle = dark;
    rr(ctx, -w * 0.9, -26, w * 1.8, 26, 10);
    ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(w * 0.95, -18, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const lean = f.state === 'walk' ? 5 : f.state === 'attack' && f.move === 'heavy' ? 12 : 0;
  const jumpTilt = f.y > 0 ? -8 : 0;

  ctx.rotate((lean + jumpTilt) * Math.PI / 180);

  // Legs.
  const step = f.state === 'walk' ? Math.sin(f.walkCycle) * 10 : 0;
  ctx.fillStyle = dark;
  if (f.state === 'jump' || f.state === 'jumpAttack' || f.y > 0) {
    rr(ctx, -16, -58, 14, 58, 6); ctx.fill();
    rr(ctx, 4, -52, 14, 52, 6); ctx.fill();
  } else if (crouch > 0) {
    rr(ctx, -20, -34, 18, 34, 7); ctx.fill();
    rr(ctx, 6, -34, 18, 34, 7); ctx.fill();
  } else {
    rr(ctx, -16 + step, -64, 14, 64, 6); ctx.fill();
    rr(ctx, 4 - step, -64, 14, 64, 6); ctx.fill();
  }

  // Torso.
  ctx.fillStyle = body;
  const torsoH = def.silhouette === 'bulky' ? 78 : 70;
  const torsoW = def.silhouette === 'bulky' ? 52 : 42;
  rr(ctx, -torsoW / 2, -64 - torsoH + 14, torsoW, torsoH, 10);
  ctx.fill();
  // Belt / sash.
  ctx.fillStyle = accent;
  ctx.fillRect(-torsoW / 2, -66, torsoW, 9);

  // Head.
  const headR = def.silhouette === 'bulky' ? 21 : 18;
  const headY = -64 - torsoH + 2;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(4, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#fff';
  ctx.fillRect(12, headY - 5, 8, 4);
  ctx.fillStyle = '#14101f';
  ctx.fillRect(16, headY - 5, 3, 4);

  if (def.silhouette === 'slim') {
    // Flame crest.
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-6, headY - headR + 4);
    ctx.quadraticCurveTo(2, headY - headR - 22, 12, headY - headR - 8);
    ctx.quadraticCurveTo(20, headY - headR - 4, 14, headY - headR + 4);
    ctx.closePath();
    ctx.fill();
    // Scarf trailing behind.
    ctx.fillStyle = accent;
    const wave = Math.sin(t * 0.15) * 4;
    ctx.beginPath();
    ctx.moveTo(-torsoW / 2 + 4, headY + 16);
    ctx.quadraticCurveTo(-44, headY + 26 + wave, -58, headY + 14 + wave);
    ctx.quadraticCurveTo(-40, headY + 34 + wave, -torsoW / 2 + 6, headY + 26);
    ctx.closePath();
    ctx.fill();
  } else {
    // Horned helm.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 10);
    ctx.quadraticCurveTo(-34, headY - 34, -30, headY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, headY - 12);
    ctx.quadraticCurveTo(38, headY - 36, 34, headY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-14, headY - headR - 2, 34, 7);
  }

  // Arms and the active attack limb.
  drawArms(ctx, f, body, dark, accent, torsoW, headY, torsoH);
  ctx.restore();
}

function drawArms(ctx, f, body, dark, accent, torsoW, headY, torsoH) {
  const shoulderY = headY + 26;
  const blocking = f.state === 'block' || f.state === 'blockstun';
  if (blocking) {
    // Guard up in front of the face.
    ctx.fillStyle = dark;
    rr(ctx, torsoW / 2 - 6, shoulderY - 6, 30, 13, 6); ctx.fill();
    rr(ctx, torsoW / 2 - 2, shoulderY + 10, 28, 12, 6); ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(torsoW / 2 + 18, shoulderY - 8, 5, 34);
    return;
  }
  if (f.state === 'attack' || f.state === 'jumpAttack') {
    const move = MOVES[f.move];
    const progress = move ? Math.min(1, f.moveTime / (move.startup + move.active)) : 1;
    const ext = f.move === 'heavy' ? 96 : f.move === 'sweep' ? 78 : f.move === 'super' ? 118 : 62;
    const armLen = 16 + ext * Math.min(1, progress * 1.6);
    ctx.fillStyle = body;
    rr(ctx, torsoW / 2 - 4, shoulderY, armLen, 15, 7);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(torsoW / 2 + armLen, shoulderY + 7, 11, 0, Math.PI * 2);
    ctx.fill();
    if (f.move === 'sweep') {
      // Low leg extended instead of the arm.
      ctx.fillStyle = dark;
      rr(ctx, torsoW / 2 - 8, -58, 84, 14, 7);
      ctx.fill();
    }
    if (f.move === 'super') {
      ctx.fillStyle = 'rgba(255, 210, 63, 0.85)';
      ctx.beginPath();
      ctx.arc(torsoW / 2 + armLen + 8, shoulderY + 7, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rear arm tucked.
    ctx.fillStyle = dark;
    rr(ctx, -torsoW / 2 - 8, shoulderY + 4, 24, 12, 6);
    ctx.fill();
    return;
  }
  if (f.state === 'hurt') {
    ctx.fillStyle = dark;
    rr(ctx, -torsoW / 2 - 18, shoulderY - 14, 26, 12, 6); ctx.fill();
    rr(ctx, torsoW / 2 - 2, shoulderY + 12, 24, 12, 6); ctx.fill();
    return;
  }
  if (f.state === 'win') {
    // Fist raised in victory.
    ctx.fillStyle = body;
    rr(ctx, torsoW / 2 - 4, shoulderY - 58, 14, 62, 7); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(torsoW / 2 + 3, shoulderY - 62, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    rr(ctx, -torsoW / 2 - 8, shoulderY + 4, 24, 12, 6); ctx.fill();
    return;
  }
  // Idle / walk guard.
  const swing = f.state === 'walk' ? Math.sin(f.walkCycle) * 5 : 0;
  ctx.fillStyle = dark;
  rr(ctx, torsoW / 2 - 4, shoulderY + swing, 30, 12, 6); ctx.fill();
  rr(ctx, -torsoW / 2 - 10, shoulderY - swing, 26, 12, 6); ctx.fill();
}

function drawBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 5);
  ctx.fill();
  ctx.fillStyle = '#2a1428';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd23f');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

export function drawHUD(ctx, p1, p2, timer, round) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.name, 44, 52);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1236, 52);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = p1.def.accent;
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.title, 44, 74);
  ctx.fillStyle = p2.def.accent;
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.title, 1236, 74);

  // Health bars.
  drawBar(ctx, 44, 84, 500, 22, p1.hp / 100, p1.def.color, false);
  drawBar(ctx, 736, 84, 500, 22, p2.hp / 100, p2.def.color, true);

  // Round-win pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(56 + i * 26, 126, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1224 - i * 26, 126, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer.
  ctx.fillStyle = '#14101f';
  ctx.beginPath();
  ctx.arc(640, 104, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer / 60))), 640, 116);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('ROUND ' + round, 640, 158);

  // Super meters.
  drawBar(ctx, 44, 640, 300, 12, p1.meter / 100, '#ff7a2f', false);
  drawBar(ctx, 936, 640, 300, 12, p2.meter / 100, '#3fc4ff', true);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = p1.meter >= 100 ? '#ffd23f' : 'rgba(255,255,255,0.6)';
  ctx.textAlign = 'left';
  ctx.fillText(p1.meter >= 100 ? 'SUPER READY — press T' : 'SUPER', 44, 632);
  ctx.fillStyle = p2.meter >= 100 ? '#ffd23f' : 'rgba(255,255,255,0.6)';
  ctx.textAlign = 'right';
  ctx.fillText(p2.meter >= 100 ? "SUPER READY — press '" : 'SUPER', 1236, 632);
  ctx.restore();
}

export function drawEffects(ctx, effects) {
  for (const e of effects) {
    const a = Math.max(0, e.life / e.maxLife);
    if (e.kind === 'spark') {
      ctx.fillStyle = e.color;
      ctx.globalAlpha = a;
      ctx.fillRect(e.x - e.size / 2, e.y - e.size / 2, e.size, e.size);
      ctx.globalAlpha = 1;
    } else if (e.kind === 'flash') {
      ctx.fillStyle = e.color;
      ctx.globalAlpha = a * 0.8;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size * (1.6 - a * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 6, 18, 0.55)';
  ctx.fillRect(0, 250, 1280, 170);
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 34;
  ctx.fillText(text, 640, 350);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(sub, 640, 398);
  ctx.restore();
}

export function drawTitleScreen(ctx, t) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 6, 18, 0.6)';
  ctx.fillRect(0, 130, 1280, 300);
  ctx.font = 'bold 110px system-ui, sans-serif';
  const grad = ctx.createLinearGradient(340, 180, 940, 300);
  grad.addColorStop(0, '#ff7a2f');
  grad.addColorStop(0.5, '#ffd23f');
  grad.addColorStop(1, '#3fc4ff');
  ctx.fillStyle = grad;
  ctx.shadowColor = '#ff7a2f';
  ctx.shadowBlur = 30;
  ctx.fillText('EMBER CLASH', 640, 270);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('KIRA  vs  NOX  —  a two-player duel on the lantern rooftop', 640, 322);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  const blink = Math.sin(t * 0.08) > 0 ? 1 : 0.25;
  ctx.globalAlpha = blink;
  ctx.fillText('Press ENTER to fight  •  best of 3 rounds', 640, 372);
  ctx.globalAlpha = 1;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G heavy · H sweep · T super', 640, 408);
  ctx.fillText("P2 — ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / sweep · ' super", 640, 436);
  ctx.restore();
}

export { drawFighter, GROUND_Y };
