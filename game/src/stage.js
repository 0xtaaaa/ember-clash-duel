// stage.js — the arena: a lantern-lit rooftop at dusk, drawn procedurally.
// Flat silhouettes and warm lantern glow keep the fighters readable; the stage
// never fights the sprites. Lanterns sway gently with the clock.

const LANTERNS = [
  { x: 90, y: 150, r: 26, hue: '#ff9d3c' },
  { x: 250, y: 110, r: 20, hue: '#ff6b6b' },
  { x: 470, y: 170, r: 24, hue: '#ffd23f' },
  { x: 820, y: 120, r: 20, hue: '#ff6b6b' },
  { x: 1010, y: 165, r: 26, hue: '#ff9d3c' },
  { x: 1190, y: 120, r: 20, hue: '#ffd23f' },
];

export function drawStage(ctx, t) {
  const W = 1280, H = 720;
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1b1030');
  sky.addColorStop(0.45, '#3d1e4d');
  sky.addColorStop(0.75, '#7a2e3f');
  sky.addColorStop(1, '#2a1428');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Low sun and drifting clouds.
  ctx.fillStyle = '#ff8c42';
  ctx.beginPath();
  ctx.arc(640, 330, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 190, 120, 0.25)';
  ctx.beginPath();
  ctx.arc(640, 330, 84, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(40, 24, 60, 0.55)';
  for (let i = 0; i < 4; i++) {
    const cx = ((t * 0.12 + i * 340) % 1500) - 120;
    const cy = 120 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 130, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant rooftops.
  ctx.fillStyle = '#241533';
  ctx.fillRect(0, 380, 220, 180);
  ctx.fillRect(180, 410, 260, 150);
  ctx.fillRect(880, 400, 240, 160);
  ctx.fillRect(1080, 370, 200, 190);
  ctx.fillStyle = '#ffd23f';
  for (let i = 0; i < 26; i++) {
    const wx = (i * 97) % 1280;
    const wy = 400 + ((i * 53) % 110);
    if ((i % 3) !== 0) ctx.fillRect(wx, wy, 10, 14);
  }

  // String of lanterns across the sky.
  ctx.strokeStyle = 'rgba(20, 10, 20, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 90);
  ctx.quadraticCurveTo(640, 210, 1280, 90);
  ctx.stroke();
  for (const l of LANTERNS) {
    const sway = Math.sin(t * 0.02 + l.x) * 5;
    const lx = l.x + sway;
    const ly = 90 + Math.sin((l.x / 1280) * Math.PI) * 105 + 14;
    ctx.strokeStyle = 'rgba(20, 10, 20, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 14);
    ctx.lineTo(lx, ly - l.r);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, l.r * 2.4);
    glow.addColorStop(0, l.hue);
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, l.r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = l.hue;
    ctx.beginPath();
    ctx.ellipse(lx, ly, l.r * 0.72, l.r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
    ctx.fillRect(lx - 2, ly - l.r * 0.55, 4, l.r * 1.1);
  }

  // Rooftop floor.
  ctx.fillStyle = '#3a2440';
  ctx.fillRect(0, 560, W, 160);
  ctx.fillStyle = '#4a2d4d';
  ctx.fillRect(0, 560, W, 10);
  ctx.fillStyle = 'rgba(255, 157, 60, 0.12)';
  ctx.fillRect(0, 570, W, 4);
  // Floor tiles.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 570);
    ctx.lineTo(x - 24, H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.lineTo(W, 640);
  ctx.stroke();

  // Paper lanterns resting on the floor edges.
  for (const fx of [60, 1220]) {
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.ellipse(fx, 545, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(fx - 2, 528, 4, 34);
  }
}
