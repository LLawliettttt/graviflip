// Feedback: chip particles when a block breaks, sparkles when one is placed, floating score popups,
// the expanding ring of a gravity flip, a white flash and screen shake. Purely visual, in world tiles.

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function createEffects() {
  const particles = [];
  const popups = [];
  const rings = [];
  const falls = [];
  let shake = 0;
  let flash = 0;

  /** A burst of block-coloured chips at a cell's centre. */
  function burst(cx, cy, palette, count = 10, speed = 5) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const power = (0.25 + Math.random()) * speed;
      particles.push({
        x: cx + 0.5,
        y: cy + 0.5,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power - 1.2,
        life: 0.45 + Math.random() * 0.5,
        max: 0.95,
        size: 0.12 + Math.random() * 0.16,
        color: pick(palette),
        drag: 0.94,
      });
    }
  }

  /** A few upward sparkles in one colour, for a pickup or a place. */
  function sparkle(cx, cy, color, count = 8) {
    for (let i = 0; i < count; i += 1) {
      particles.push({
        x: cx + 0.2 + Math.random() * 0.6,
        y: cy + 0.2 + Math.random() * 0.6,
        vx: (Math.random() - 0.5) * 3,
        vy: -1 - Math.random() * 2.5,
        life: 0.5 + Math.random() * 0.6,
        max: 1.1,
        size: 0.08 + Math.random() * 0.1,
        color,
        drag: 0.96,
      });
    }
  }

  /** A short drop animation for a block that settled: drawn from `fromY` toward its new row. */
  function fall(cx, fromY, toY) {
    falls.push({ x: cx, y: toY, from: fromY, life: 0.18, max: 0.18 });
  }

  function popup(cx, cy, text, color = '#ffffff') {
    popups.push({ x: cx + 0.5, y: cy, text, color, life: 1.35, max: 1.35 });
  }

  function flipWave(cx, cy) {
    rings.push({ x: cx, y: cy, life: 0.85, max: 0.85, color: '#8ff0ff' });
    rings.push({ x: cx, y: cy, life: 1.15, max: 1.15, color: '#ff9de2' });
  }

  function addShake(amount) {
    shake = Math.min(1.4, shake + amount);
  }

  function addFlash(amount) {
    flash = Math.min(1, Math.max(flash, amount));
  }

  function update(dt, gravityDir) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += 13 * gravityDir * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = popups.length - 1; i >= 0; i -= 1) {
      const p = popups[i];
      p.life -= dt;
      p.y -= dt * 1.5;
      if (p.life <= 0) popups.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i -= 1) {
      rings[i].life -= dt;
      if (rings[i].life <= 0) rings.splice(i, 1);
    }
    for (let i = falls.length - 1; i >= 0; i -= 1) {
      falls[i].life -= dt;
      if (falls[i].life <= 0) falls.splice(i, 1);
    }
    shake = Math.max(0, shake - dt * 2.2);
    flash = Math.max(0, flash - dt * 2.6);
  }

  return { particles, popups, rings, falls, burst, sparkle, fall, popup, flipWave, addShake, addFlash, update, get shake() { return shake; }, get flash() { return flash; } };
}
