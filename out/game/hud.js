// The HUD and every screen: hearts and sky crystals, the gravity clock, score and clock, the hotbar
// of blocks, flip fruit; then the title, pause, win and loss cards drawn over the world.
import { BLOCKS, GOAL_CRYSTALS, HOTBAR, MAX_HEARTS, STAR_COUNT, VIEW, flipPeriodFor } from './world.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const INK = '#06101b';
const CREAM = '#fff6e2';
const CYAN = '#6ff0ff';
const AMBER = '#ffd166';
const PINK = '#ff7ab8';
const RED = '#ff5d73';
const GREEN = '#8bf0a8';

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function font(size, weight = 'bold') {
  return `${weight} ${size}px ${FONT}`;
}

function panel(g, x, y, w, h, options = {}) {
  const { fill = 'rgba(5,13,24,0.74)', stroke = 'rgba(120,220,255,0.32)', radius = 12, line = 2, shadow = true } = options;
  g.save();
  if (shadow) {
    g.shadowColor = 'rgba(0,0,0,0.35)';
    g.shadowBlur = 18;
    g.shadowOffsetY = 5;
  }
  g.beginPath();
  g.moveTo(x + radius, y);
  g.arcTo(x + w, y, x + w, y + h, radius);
  g.arcTo(x + w, y + h, x, y + h, radius);
  g.arcTo(x, y + h, x, y, radius);
  g.arcTo(x, y, x + w, y, radius);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.shadowColor = 'transparent';
  g.strokeStyle = stroke;
  g.lineWidth = line;
  g.stroke();
  g.restore();
}

function label(g, text, x, y, size, color = CREAM, align = 'left', weight = 'bold') {
  g.font = font(size, weight);
  g.textAlign = align;
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.fillText(text, x + 2, y + 2);
  g.fillStyle = color;
  g.fillText(text, x, y);
  g.textAlign = 'left';
}

/** A 7-by-6 pixel heart, filled or empty. */
function heart(g, x, y, scale, filled) {
  const rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
  g.save();
  for (let ry = 0; ry < rows.length; ry += 1) {
    for (let rx = 0; rx < rows[ry].length; rx += 1) {
      if (rows[ry][rx] !== '1') continue;
      g.fillStyle = filled ? (ry < 2 ? '#ff8fa3' : RED) : 'rgba(255,255,255,0.11)';
      g.fillRect(x + rx * scale, y + ry * scale, scale, scale);
    }
  }
  if (filled) {
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.fillRect(x + scale, y + scale, scale, scale);
  }
  g.restore();
}

/** The sky crystal: a diamond with an inner highlight. */
export function crystalIcon(g, x, y, size, filled) {
  const half = size / 2;
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.moveTo(half, 0);
  g.lineTo(size, half * 0.66);
  g.lineTo(half, size);
  g.lineTo(0, half * 0.66);
  g.closePath();
  if (filled) {
    const grad = g.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, '#9ff8ff');
    grad.addColorStop(1, '#28b4cf');
    g.fillStyle = grad;
    g.shadowColor = CYAN;
    g.shadowBlur = size * 0.8;
  } else {
    g.fillStyle = 'rgba(255,255,255,0.10)';
  }
  g.fill();
  g.shadowColor = 'transparent';
  g.strokeStyle = filled ? '#ffffff' : 'rgba(255,255,255,0.3)';
  g.lineWidth = Math.max(1, size * 0.08);
  g.stroke();
  if (filled) {
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath();
    g.moveTo(half, size * 0.14);
    g.lineTo(half + size * 0.17, half * 0.6);
    g.lineTo(half, size * 0.48);
    g.closePath();
    g.fill();
  }
  g.restore();
}

/** A four-pointed star shard, for the hidden collectibles. */
function starIcon(g, x, y, size, filled) {
  const h = size / 2;
  g.save();
  g.translate(x + h, y + h);
  g.beginPath();
  g.moveTo(0, -h);
  g.quadraticCurveTo(h * 0.22, -h * 0.22, h, 0);
  g.quadraticCurveTo(h * 0.22, h * 0.22, 0, h);
  g.quadraticCurveTo(-h * 0.22, h * 0.22, -h, 0);
  g.quadraticCurveTo(-h * 0.22, -h * 0.22, 0, -h);
  g.closePath();
  if (filled) {
    const grad = g.createLinearGradient(0, -h, 0, h);
    grad.addColorStop(0, '#fff8d6');
    grad.addColorStop(0.5, '#ffd166');
    grad.addColorStop(1, '#c98a1e');
    g.fillStyle = grad;
    g.shadowColor = '#ffd166';
    g.shadowBlur = size * 0.7;
  } else {
    g.fillStyle = 'rgba(255,255,255,0.09)';
  }
  g.fill();
  g.shadowColor = 'transparent';
  g.strokeStyle = filled ? '#fff6d8' : 'rgba(255,255,255,0.25)';
  g.lineWidth = Math.max(1, size * 0.07);
  g.stroke();
  g.restore();
}

function fruitIcon(g, x, y, size, glow = true) {
  g.save();
  g.translate(x + size / 2, y + size / 2);
  if (glow) {
    const halo = g.createRadialGradient(0, 0, 2, 0, 0, size * 0.75);
    halo.addColorStop(0, 'rgba(255,122,184,0.55)');
    halo.addColorStop(1, 'rgba(255,122,184,0)');
    g.fillStyle = halo;
    g.fillRect(-size, -size, size * 2, size * 2);
  }
  g.fillStyle = '#b52f6c';
  g.beginPath();
  g.arc(0, size * 0.08, size * 0.34, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PINK;
  g.beginPath();
  g.arc(-size * 0.06, size * 0.03, size * 0.24, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffd7ea';
  g.beginPath();
  g.arc(-size * 0.12, -size * 0.04, size * 0.07, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#4fd18a';
  g.beginPath();
  g.moveTo(0, -size * 0.24);
  g.quadraticCurveTo(size * 0.3, -size * 0.52, size * 0.42, -size * 0.36);
  g.quadraticCurveTo(size * 0.14, -size * 0.34, 0, -size * 0.24);
  g.fill();
  g.restore();
}

/** An arrow pointing with gravity: down, or up when the world has turned over. */
function gravityArrow(g, x, y, size, dir, color) {
  g.save();
  g.translate(x, y);
  g.fillStyle = color;
  g.shadowColor = color;
  g.shadowBlur = size * 0.45;
  g.beginPath();
  if (dir > 0) {
    g.moveTo(-size * 0.52, -size * 0.38);
    g.lineTo(size * 0.52, -size * 0.38);
    g.lineTo(0, size * 0.56);
  } else {
    g.moveTo(-size * 0.52, size * 0.38);
    g.lineTo(size * 0.52, size * 0.38);
    g.lineTo(0, -size * 0.56);
  }
  g.closePath();
  g.fill();
  g.restore();
}

function button(g, cx, cy, w, h, text, time, color = AMBER) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.4);
  g.save();
  g.shadowColor = color;
  g.shadowBlur = 22 + pulse * 26;
  panel(g, cx - w / 2, cy - h / 2, w, h, {
    fill: 'rgba(8,18,30,0.9)',
    stroke: color,
    radius: 14,
    line: 3,
  });
  g.shadowColor = 'transparent';
  label(g, text, cx, cy + 9, 24, color, 'center');
  g.restore();
}

/** Top-left hearts and crystal progress. */
function drawStatus(g, game) {
  const { run } = game;
  panel(g, 18, 16, 252, 132, { stroke: 'rgba(255,209,102,0.35)' });
  label(g, 'HEARTS', 34, 42, 12, 'rgba(255,246,226,0.6)');
  for (let i = 0; i < MAX_HEARTS; i += 1) heart(g, 34 + i * 32, 50, 4, i < run.hearts);
  label(g, 'SKY CRYSTALS', 34, 88, 12, 'rgba(255,246,226,0.6)');
  for (let i = 0; i < GOAL_CRYSTALS; i += 1) crystalIcon(g, 150 + i * 17, 78, 15, i < run.crystals);
  label(g, `${run.crystals}/${GOAL_CRYSTALS}`, 238, 96, 14, run.crystals >= GOAL_CRYSTALS ? GREEN : CYAN, 'right');
  label(g, 'STAR SHARDS', 34, 122, 11, 'rgba(255,246,226,0.6)');
  for (let i = 0; i < STAR_COUNT; i += 1) starIcon(g, 116 + i * 18, 110, 15, i < run.stars);
  label(g, `${run.stars}/${STAR_COUNT}`, 238, 129, 14, run.stars > 0 ? '#ffd166' : 'rgba(255,246,226,0.4)', 'right');
}

/** Top-centre gravity clock: direction, bar, seconds to the next automatic flip. */
function drawGravityClock(g, game) {
  const { run } = game;
  const up = game.player.body.dir < 0;
  const period = flipPeriodFor(run.crystals);
  const t = Math.max(0, Math.min(1, run.timer / period));
  const warning = run.timer <= 3.05;
  const pulse = 0.5 + 0.5 * Math.sin(game.time * 14);
  const accent = warning ? RED : up ? PINK : CYAN;
  const w = 396;
  const x = VIEW.width / 2 - w / 2;
  panel(g, x, 16, w, 74, { stroke: warning ? `rgba(255,93,115,${0.5 + pulse * 0.5})` : 'rgba(111,240,255,0.4)' });
  g.save();
  g.beginPath();
  g.arc(x + 40, 53, 24, 0, Math.PI * 2);
  g.fillStyle = warning ? 'rgba(255,93,115,0.16)' : 'rgba(111,240,255,0.12)';
  g.fill();
  g.strokeStyle = accent;
  g.lineWidth = 2;
  g.stroke();
  g.restore();
  gravityArrow(g, x + 40, 53, 26, up ? -1 : 1, accent);
  label(g, up ? 'GRAVITY · UP' : 'GRAVITY · DOWN', x + 76, 42, 15, accent);
  const barX = x + 76;
  const barY = 53;
  const barW = w - 96;
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.fillRect(barX, barY, barW, 14);
  const grad = g.createLinearGradient(barX, 0, barX + barW, 0);
  if (warning) {
    grad.addColorStop(0, '#ff8a6b');
    grad.addColorStop(1, RED);
  } else {
    grad.addColorStop(0, up ? PINK : CYAN);
    grad.addColorStop(1, warning ? RED : up ? '#ffb86b' : '#7bffc8');
  }
  g.fillStyle = grad;
  g.shadowColor = accent;
  g.shadowBlur = 10;
  g.fillRect(barX, barY, barW * t, 14);
  g.shadowColor = 'transparent';
  label(g, warning ? `FLIP IN ${Math.max(1, Math.ceil(run.timer))}` : `NEXT FLIP ${Math.ceil(run.timer)}s`, x + w - 16, 42, 15, warning ? RED : 'rgba(255,246,226,0.8)', 'right');
  label(g, `FLIP EVERY ${period}s  ·  EVERY CRYSTAL −2s`, x + w - 16, 80, 10, 'rgba(255,246,226,0.5)', 'right', 'normal');
  g.fillStyle = 'rgba(255,255,255,0.2)';
  g.fillRect(barX, barY + 14, barW, 1);
}

/** Top-right score and clock. */
function drawScore(g, game) {
  panel(g, VIEW.width - 250, 16, 232, 104, { stroke: 'rgba(255,209,102,0.35)' });
  label(g, 'SCORE', VIEW.width - 232, 42, 12, 'rgba(255,246,226,0.6)');
  label(g, String(game.run.score), VIEW.width - 34, 66, 28, AMBER, 'right');
  label(g, 'TIME', VIEW.width - 232, 92, 12, 'rgba(255,246,226,0.6)');
  label(g, formatTime(game.run.time), VIEW.width - 34, 112, 20, CREAM, 'right');
  if (game.save.bestScore > 0) {
    label(g, `BEST ${game.save.bestScore}`, VIEW.width - 34, 138, 11, 'rgba(255,246,226,0.45)', 'right');
  }
}

/** Bottom-centre hotbar with counts and the selected block's name. */
function drawHotbar(g, game, skin) {
  const size = 58;
  const gap = 8;
  const count = HOTBAR.length;
  const width = count * size + (count - 1) * gap;
  const x0 = VIEW.width / 2 - width / 2;
  const y = VIEW.height - size - 22;
  panel(g, x0 - 12, y - 40, width + 24, size + 52, { fill: 'rgba(5,13,24,0.62)', stroke: 'rgba(120,220,255,0.18)' });

  HOTBAR.forEach((id, index) => {
    const selected = index === game.slot;
    const x = x0 + index * (size + gap);
    const offset = selected ? -8 : 0;
    panel(g, x, y + offset, size, size, {
      fill: selected ? 'rgba(255,209,102,0.16)' : 'rgba(255,255,255,0.06)',
      stroke: selected ? AMBER : 'rgba(255,255,255,0.14)',
      radius: 8,
      line: selected ? 3 : 1,
      shadow: selected,
    });
    if (selected) {
      g.save();
      g.shadowColor = AMBER;
      g.shadowBlur = 16;
      g.strokeStyle = AMBER;
      g.lineWidth = 2;
      g.strokeRect(x + 1, y + offset + 1, size - 2, size - 2);
      g.restore();
    }
    skin.textures.draw(g, id, x + 9, y + offset + 9, size - 18, 1);
    label(g, String(index + 1), x + 5, y + offset + 14, 11, 'rgba(255,246,226,0.7)', 'left', 'normal');
    const held = game.inv[id] ?? 0;
    label(g, String(held), x + size - 5, y + offset + size - 5, 15, held > 0 ? CREAM : 'rgba(255,120,120,0.8)', 'right');
    if (held === 0) {
      g.fillStyle = 'rgba(4,10,18,0.45)';
      g.fillRect(x + 3, y + offset + 3, size - 6, size - 6);
    }
  });

  const selectedId = HOTBAR[game.slot];
  label(g, BLOCKS[selectedId].name.toUpperCase(), VIEW.width / 2, y - 14, 14, AMBER, 'center');
}

/** Bottom-right flip fruit stock. */
function drawFruit(g, game) {
  const x = VIEW.width - 186;
  const y = VIEW.height - 118;
  panel(g, x, y, 168, 88, { stroke: 'rgba(255,122,184,0.45)' });
  fruitIcon(g, x + 18, y + 22, 44, game.run.fruit > 0);
  label(g, `× ${game.run.fruit}`, x + 74, y + 50, 26, game.run.fruit > 0 ? PINK : 'rgba(255,255,255,0.3)');
  label(g, 'FLIP FRUIT', x + 18, y + 28, 11, 'rgba(255,246,226,0.6)');
  label(g, 'PRESS F', x + 18, y + 76, 12, game.run.fruit > 0 ? AMBER : 'rgba(255,246,226,0.3)');
}

/** The big flip moment: a banner as gravity turns, and a warning while it winds down. */
function drawFlipBanner(g, game) {
  const { run } = game;
  if (run.flipBanner > 0) {
    const t = Math.min(1, run.flipBanner / 0.4);
    const up = game.player.body.dir < 0;
    g.save();
    g.globalAlpha = t;
    const w = 620;
    const x = VIEW.width / 2 - w / 2;
    g.shadowColor = up ? PINK : CYAN;
    g.shadowBlur = 30;
    panel(g, x, 210, w, 100, { fill: 'rgba(6,14,26,0.82)', stroke: up ? PINK : CYAN, line: 3, radius: 16 });
    g.shadowColor = 'transparent';
    gravityArrow(g, x + 70, 260, 44, up ? -1 : 1, up ? PINK : CYAN);
    label(g, up ? 'YOU FALL UP' : 'YOU FALL DOWN', VIEW.width / 2 + 30, 256, 34, up ? PINK : CYAN, 'center');
    label(g, up ? 'the ceiling is your floor' : 'the ground is your floor', VIEW.width / 2 + 30, 284, 15, CREAM, 'center', 'normal');
    g.restore();
    g.globalAlpha = 1;
  } else if (run.timer <= 3.05 && game.mode === 'play') {
    const pulse = 0.55 + 0.45 * Math.sin(game.time * 16);
    g.save();
    g.globalAlpha = pulse;
    g.font = font(26);
    g.textAlign = 'center';
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fillText(`GRAVITY FLIPS IN ${Math.max(1, Math.ceil(run.timer))}`, VIEW.width / 2 + 3, 123);
    g.fillStyle = RED;
    g.fillText(`GRAVITY FLIPS IN ${Math.max(1, Math.ceil(run.timer))}`, VIEW.width / 2, 120);
    g.restore();
    g.textAlign = 'left';
    const edge = g.createLinearGradient(0, 0, 0, 90);
    edge.addColorStop(0, `rgba(255,60,90,${0.28 * pulse})`);
    edge.addColorStop(1, 'rgba(255,60,90,0)');
    g.fillStyle = edge;
    g.fillRect(0, 0, VIEW.width, 90);
  }
}

/** A short event message under the gravity clock. */
function drawMessage(g, game) {
  const { message } = game;
  if (!message || message.life <= 0) return;
  const alpha = Math.min(1, message.life * 1.6);
  g.save();
  g.globalAlpha = alpha;
  label(g, message.text, VIEW.width / 2, 150, 18, message.color || CREAM, 'center');
  g.restore();
}

export function drawHud(g, game, skin) {
  drawStatus(g, game);
  drawGravityClock(g, game);
  drawScore(g, game);
  drawHotbar(g, game, skin);
  drawFruit(g, game);
  drawMessage(g, game);
  label(g, game.muted ? 'M · SOUND OFF' : 'M · SOUND ON', 24, VIEW.height - 70, 11, 'rgba(255,246,226,0.35)', 'left', 'normal');
  drawFlipBanner(g, game);
}

/** The title screen: logo, goal, controls, and a pulsing start button over the live world. */
function drawTitle(g, game) {
  const t = game.time;
  const wash = g.createLinearGradient(0, 0, 0, VIEW.height);
  wash.addColorStop(0, 'rgba(3,7,18,0.48)');
  wash.addColorStop(0.45, 'rgba(4,10,24,0.24)');
  wash.addColorStop(1, 'rgba(2,5,14,0.62)');
  g.fillStyle = wash;
  g.fillRect(0, 0, VIEW.width, VIEW.height);

  // Twinkling crystal shards drifting behind the logo.
  for (let i = 0; i < 14; i += 1) {
    const phase = (t * (0.06 + (i % 4) * 0.02) + i * 0.37) % 1;
    const x = (i * 97 + 40) % VIEW.width;
    const y = VIEW.height * (0.12 + ((i * 53) % 100) / 100 * 0.72) - phase * 40;
    g.save();
    g.globalAlpha = 0.18 + 0.22 * Math.sin(t * 2 + i);
    crystalIcon(g, x, y, 10 + (i % 3) * 6, true);
    g.restore();
  }

  // The logo, a letter at a time, so it can breathe and carry a gradient.
  const word = 'GRAVIFLIP';
  g.font = font(104, '900');
  const widths = [...word].map((ch) => g.measureText(ch).width + 2);
  const total = widths.reduce((a, b) => a + b, 0);
  let x = VIEW.width / 2 - total / 2;
  const logoGrad = g.createLinearGradient(x, 0, x + total, 0);
  logoGrad.addColorStop(0, '#8bf6ff');
  logoGrad.addColorStop(0.45, '#ffe9a8');
  logoGrad.addColorStop(0.75, '#ff9ad0');
  logoGrad.addColorStop(1, '#a98bff');
  g.textAlign = 'left';
  [...word].forEach((ch, i) => {
    const y = 138 + Math.sin(t * 1.8 + i * 0.5) * 5;
    g.font = font(104, '900');
    g.lineWidth = 14;
    g.strokeStyle = 'rgba(4,10,20,0.9)';
    g.strokeText(ch, x, y);
    g.lineWidth = 6;
    g.strokeStyle = 'rgba(10,25,45,0.9)';
    g.strokeText(ch, x, y);
    g.fillStyle = logoGrad;
    g.shadowColor = 'rgba(111,240,255,0.55)';
    g.shadowBlur = 26;
    g.fillText(ch, x, y);
    g.shadowColor = 'transparent';
    x += widths[i];
  });

  const subtitleBand = g.createLinearGradient(0, 154, 0, 218);
  subtitleBand.addColorStop(0, 'rgba(3,8,18,0)');
  subtitleBand.addColorStop(0.5, 'rgba(3,8,18,0.62)');
  subtitleBand.addColorStop(1, 'rgba(3,8,18,0)');
  g.fillStyle = subtitleBand;
  g.fillRect(0, 154, VIEW.width, 64);
  label(g, 'A voxel world that cannot decide which way is up.', VIEW.width / 2, 192, 22, CREAM, 'center', 'normal');

  // Goal card.
  const cardW = 640;
  const cardX = VIEW.width / 2 - cardW / 2;
  panel(g, cardX, 222, cardW, 108, { fill: 'rgba(6,16,30,0.8)', stroke: 'rgba(111,240,255,0.5)' });
  label(g, 'MINE 6 SKY CRYSTALS', VIEW.width / 2, 254, 26, CYAN, 'center');
  for (let i = 0; i < GOAL_CRYSTALS; i += 1) crystalIcon(g, VIEW.width / 2 - 96 + i * 34, 270, 24, true);
  label(g, '3 buried below  ·  3 buried above  ·  only flip fruit grows on the ceiling', VIEW.width / 2, 316, 13, 'rgba(255,246,226,0.72)', 'center', 'normal');

  // The twist, loud and clear.
  panel(g, VIEW.width / 2 - 300, 348, 600, 70, { fill: 'rgba(30,10,40,0.66)', stroke: 'rgba(255,122,184,0.55)', radius: 12 });
  gravityArrow(g, VIEW.width / 2 - 252, 383, 30, 1, CYAN);
  gravityArrow(g, VIEW.width / 2 + 252, 383, 30, -1, PINK);
  label(g, 'GRAVITY FLIPS EVERY 20 SECONDS', VIEW.width / 2, 378, 20, PINK, 'center');
  label(g, 'flip fruit lets you turn it right now', VIEW.width / 2 - 2, 402, 14, CREAM, 'center', 'normal');

  button(g, VIEW.width / 2, 478, 340, 62, 'CLICK TO START', t);

  // Controls, in a readable three-column strip.
  panel(g, 96, 538, VIEW.width - 192, 112, { fill: 'rgba(4,11,22,0.72)', stroke: 'rgba(120,220,255,0.22)' });
  const col = VIEW.width / 2;
  label(g, 'A / D  or  ← →', col - 490, 566, 14, AMBER);
  label(g, 'move', col - 380, 566, 14, 'rgba(255,246,226,0.75)', 'left', 'normal');
  label(g, 'W / SPACE', col - 490, 594, 14, AMBER);
  label(g, 'jump (with gravity)', col - 380, 594, 14, 'rgba(255,246,226,0.75)', 'left', 'normal');
  label(g, 'LEFT CLICK', col - 490, 622, 14, AMBER);
  label(g, 'mine a block', col - 380, 622, 14, 'rgba(255,246,226,0.75)', 'left', 'normal');

  label(g, 'RIGHT CLICK / E', col - 160, 566, 14, AMBER);
  label(g, 'build a block', col - 38, 566, 14, 'rgba(255,246,226,0.75)', 'left', 'normal');
  label(g, '1 – 6  /  WHEEL', col - 160, 594, 14, AMBER);
  label(g, 'choose a block', col - 18, 594, 14, 'rgba(255,246,226,0.75)', 'left', 'normal');
  label(g, 'F', col - 160, 622, 14, AMBER);
  label(g, 'eat flip fruit', col - 132, 622, 14, 'rgba(255,246,226,0.75)', 'left', 'normal');

  label(g, 'R', col + 190, 566, 14, AMBER);
  label(g, 'new world', col + 218, 566, 14, 'rgba(255,246,226,0.75)', 'left', 'normal');
  label(g, 'P', col + 190, 594, 14, AMBER);
  label(g, 'pause', col + 218, 594, 14, 'rgba(255,246,226,0.75)', 'left', 'normal');
  label(g, 'M', col + 190, 622, 14, AMBER);
  label(g, 'sound', col + 218, 622, 14, 'rgba(255,246,226,0.75)', 'left', 'normal');

  label(g, `WORLD SEED ${game.world.seed}`, 40, VIEW.height - 24, 12, 'rgba(255,246,226,0.35)', 'left', 'normal');
  if (game.save.bestScore > 0) label(g, `BEST SCORE ${game.save.bestScore}`, VIEW.width - 40, VIEW.height - 24, 12, 'rgba(255,209,102,0.7)', 'right');
}

/** Win and loss cards, drawn over the world that shows how the run went. */
function drawEnd(g, game, won) {
  const t = game.time;
  const wash = g.createLinearGradient(0, 0, 0, VIEW.height);
  wash.addColorStop(0, won ? 'rgba(4,16,30,0.78)' : 'rgba(20,4,14,0.84)');
  wash.addColorStop(0.5, won ? 'rgba(8,20,36,0.62)' : 'rgba(24,4,14,0.7)');
  wash.addColorStop(1, won ? 'rgba(4,12,24,0.88)' : 'rgba(10,2,8,0.9)');
  g.fillStyle = wash;
  g.fillRect(0, 0, VIEW.width, VIEW.height);

  for (let i = 0; i < 18; i += 1) {
    const x = (i * 151 + Math.sin(t * 0.8 + i) * 26) % VIEW.width;
    const y = (i * 83 + t * (won ? 22 : 9)) % VIEW.height;
    g.save();
    g.globalAlpha = 0.25 + 0.25 * Math.sin(t * 2 + i * 0.8);
    crystalIcon(g, x, y, won ? 14 : 9, won);
    g.restore();
  }

  const cardW = 600;
  const cardX = VIEW.width / 2 - cardW / 2;
  panel(g, cardX, 74, cardW, 570, {
    fill: 'rgba(5,12,24,0.88)',
    stroke: won ? 'rgba(255,209,102,0.75)' : 'rgba(255,93,115,0.65)',
    radius: 20,
    line: 3,
  });

  if (won) {
    label(g, 'SKY CLEARED', VIEW.width / 2, 154, 56, AMBER, 'center');
    label(g, 'all six crystals pulled from both islands', VIEW.width / 2, 186, 16, CREAM, 'center', 'normal');
  } else {
    label(g, 'SWALLOWED BY THE VOID', VIEW.width / 2, 154, 44, RED, 'center');
    label(g, 'your last heart is lost to the sky below', VIEW.width / 2, 186, 16, 'rgba(255,246,226,0.75)', 'center', 'normal');
  }

  for (let i = 0; i < GOAL_CRYSTALS; i += 1) crystalIcon(g, VIEW.width / 2 - 100 + i * 34, 208, 24, i < game.run.crystals);

  label(g, 'SCORE', VIEW.width / 2, 288, 14, 'rgba(255,246,226,0.55)', 'center');
  g.save();
  g.textAlign = 'center';
  g.font = font(78, '900');
  const scoreGrad = g.createLinearGradient(VIEW.width / 2 - 160, 0, VIEW.width / 2 + 160, 0);
  scoreGrad.addColorStop(0, CYAN);
  scoreGrad.addColorStop(1, AMBER);
  g.fillStyle = 'rgba(0,0,0,0.5)';
  g.fillText(String(game.run.score), VIEW.width / 2 + 4, 360);
  g.fillStyle = scoreGrad;
  g.fillText(String(game.run.score), VIEW.width / 2, 356);
  g.restore();

  const rows = [
    ['TIME', formatTime(game.run.time)],
    ['CRYSTALS', `${game.run.crystals} / ${GOAL_CRYSTALS}`],
    ['STAR SHARDS', `${game.run.stars} / ${STAR_COUNT}`],
    ['HEARTS LEFT', `${game.run.hearts} / ${MAX_HEARTS}`],
    ['BLOCKS MINED / PLACED', `${game.run.mined} / ${game.run.placed}`],
    ['ORE HAULED', `${game.run.iron} iron · ${game.run.coal} coal`],
  ];
  rows.forEach(([key, value], i) => {
    const y = 394 + i * 28;
    label(g, key, cardX + 60, y, 14, 'rgba(255,246,226,0.55)', 'left', 'normal');
    label(g, value, cardX + cardW - 60, y, 16, CREAM, 'right');
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(cardX + 60, y + 8, cardW - 120, 1);
  });

  if (game.save.bestScore > 0) {
    label(g, `BEST SCORE ${game.save.bestScore}${game.run.newBest ? '  ·  NEW BEST!' : ''}`, VIEW.width / 2, 572, 16, game.run.newBest ? GREEN : 'rgba(255,209,102,0.85)', 'center');
  }
  button(g, VIEW.width / 2, 618, 380, 52, won ? 'CLICK / R  ·  NEW WORLD' : 'CLICK / R  ·  TRY AGAIN', t, won ? AMBER : RED);
}

function drawPause(g, game) {
  g.fillStyle = 'rgba(4,10,20,0.62)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(g, VIEW.width / 2 - 220, 250, 440, 210, { stroke: 'rgba(111,240,255,0.5)' });
  label(g, 'PAUSED', VIEW.width / 2, 320, 44, CYAN, 'center');
  label(g, 'P or Esc to go on', VIEW.width / 2, 362, 18, CREAM, 'center', 'normal');
  label(g, 'R starts a new world', VIEW.width / 2, 394, 15, 'rgba(255,246,226,0.6)', 'center', 'normal');
  button(g, VIEW.width / 2, 438, 200, 40, 'RESUME', game.time, CYAN);
}

export function drawScreens(g, game, save) {
  if (game.mode === 'title') drawTitle(g, game);
  else if (game.mode === 'win') drawEnd(g, game, true);
  else if (game.mode === 'lost') drawEnd(g, game, false);
  else if (game.mode === 'paused') drawPause(g, game);
  void save;
}
