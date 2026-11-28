// Drawing the world: a gradient sky that turns over with gravity, drifting parallax clouds and stars,
// the visible blocks in their pixel textures (with a halo on ore), the prospector, the aimed cell,
// particles and popups. The HUD and screens live in hud.js; this file owns the camera and the world.
import { AIR, BLOCKS, GRASS, TILE, VIEW, WORLD, createRandom } from './world.js';
import { createTextures } from './textures.js';
import { drawHud, drawScreens } from './hud.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const SKY_DOWN = ['#0b1738', '#21436d', '#4f86b3', '#a9d3e6', '#ffe1b3'];
const SKY_UP = ['#150b2c', '#391b52', '#6c326e', '#b25c85', '#ffb08e'];

function mixColor(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Draw the six-pip crystal counter icon; also used by the HUD. */
export function drawCrystalIcon(g, x, y, size, filled) {
  g.save();
  g.translate(x, y);
  const half = size / 2;
  g.beginPath();
  g.moveTo(half, 0);
  g.lineTo(size, half * 0.7);
  g.lineTo(half, size);
  g.lineTo(0, half * 0.7);
  g.closePath();
  g.fillStyle = filled ? '#6ff0ff' : 'rgba(255,255,255,0.16)';
  g.fill();
  g.strokeStyle = filled ? '#e6ffff' : 'rgba(255,255,255,0.35)';
  g.lineWidth = Math.max(1, size * 0.09);
  g.stroke();
  if (filled) {
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.beginPath();
    g.moveTo(half, size * 0.12);
    g.lineTo(half + size * 0.2, half * 0.62);
    g.lineTo(half, size * 0.5);
    g.lineTo(half - size * 0.2, half * 0.62);
    g.closePath();
    g.fill();
  }
  g.restore();
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  const textures = createTextures();
  const starRandom = createRandom(20261128);
  const stars = Array.from({ length: 90 }, () => ({
    x: starRandom(),
    y: starRandom() * 0.7,
    r: 0.6 + starRandom() * 1.6,
    tw: starRandom() * Math.PI * 2,
  }));
  const rockRandom = createRandom(424242);
  const rocks = Array.from({ length: 4 }, () => ({
    x: rockRandom(),
    y: 0.12 + rockRandom() * 0.75,
    s: 0.5 + rockRandom() * 1.1,
  }));

  /** Screen position of a world-pixel point through the current camera. */
  function toScreen(camera, wx, wy) {
    return {
      x: VIEW.width / 2 + (wx - camera.x) * camera.zoom,
      y: VIEW.height / 2 + (wy - camera.y) * camera.zoom,
    };
  }

  /** The cell under a screen point. */
  function screenToCell(game, sx, sy) {
    const { camera } = game;
    const wx = (sx - VIEW.width / 2) / camera.zoom + camera.x;
    const wy = (sy - VIEW.height / 2) / camera.zoom + camera.y;
    return { x: Math.floor(wx / TILE), y: Math.floor(wy / TILE) };
  }

  function drawSky(game, time) {
    const mix = game.skyMix;
    const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
    for (let i = 0; i < 5; i += 1) grad.addColorStop(i / 4, mixColor(SKY_DOWN[i], SKY_UP[i], mix));
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // Slow shafts of light from the sun's corner: a little drama over the islands.
    const rayX = mix < 0.5 ? VIEW.width * 0.82 : VIEW.width * 0.16;
    const rayY = mix < 0.5 ? VIEW.height * 0.12 : VIEW.height * 0.82;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i += 1) {
      const angle = -2.3 + i * 0.22 + Math.sin(time * 0.12 + i) * 0.02;
      const spread = 0.05 + i * 0.012;
      const length = 1500;
      const shaft = g.createLinearGradient(rayX, rayY, rayX + Math.cos(angle) * length, rayY + Math.sin(angle) * length);
      shaft.addColorStop(0, mix < 0.5 ? 'rgba(255,226,170,0.14)' : 'rgba(255,170,220,0.12)');
      shaft.addColorStop(1, 'rgba(255,226,170,0)');
      g.fillStyle = shaft;
      g.beginPath();
      g.moveTo(rayX, rayY);
      g.lineTo(rayX + Math.cos(angle - spread) * length, rayY + Math.sin(angle - spread) * length);
      g.lineTo(rayX + Math.cos(angle + spread) * length, rayY + Math.sin(angle + spread) * length);
      g.closePath();
      g.fill();
    }
    g.restore();

    // The sun (or, with gravity up, the pale moon on the opposite side).
    const sunX = mix < 0.5 ? VIEW.width * 0.82 : VIEW.width * 0.16;
    const sunY = mix < 0.5 ? VIEW.height * 0.16 : VIEW.height * 0.8;
    const sun = g.createRadialGradient(sunX, sunY, 6, sunX, sunY, 150);
    sun.addColorStop(0, mix < 0.5 ? 'rgba(255,244,210,0.95)' : 'rgba(199,221,255,0.9)');
    sun.addColorStop(0.14, mix < 0.5 ? 'rgba(255,214,140,0.7)' : 'rgba(160,180,255,0.55)');
    sun.addColorStop(1, 'rgba(255,200,140,0)');
    g.fillStyle = sun;
    g.fillRect(sunX - 160, sunY - 160, 320, 320);
    g.fillStyle = mix < 0.5 ? '#fff6d8' : '#dbe6ff';
    g.beginPath();
    g.arc(sunX, sunY, mix < 0.5 ? 30 : 22, 0, Math.PI * 2);
    g.fill();

    // Stars fade in while gravity points up.
    if (mix > 0.05) {
      g.save();
      g.globalAlpha = Math.min(1, mix * 1.2);
      for (const star of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + star.tw);
        g.fillStyle = `rgba(220,235,255,${twinkle * 0.85})`;
        g.fillRect(star.x * VIEW.width, star.y * VIEW.height, star.r, star.r);
      }
      g.restore();
    }

    // Distant floating rocks, slower than the world: depth.
    const cam = game.camera;
    g.fillStyle = mix < 0.5 ? 'rgba(12,24,48,0.35)' : 'rgba(30,12,40,0.4)';
    for (const rock of rocks) {
      const px = ((rock.x * VIEW.width - cam.x * 0.06) % (VIEW.width + 300) + VIEW.width + 300) % (VIEW.width + 300) - 150;
      const py = rock.y * VIEW.height - cam.y * 0.04;
      g.beginPath();
      g.moveTo(px - 30 * rock.s, py);
      g.lineTo(px - 16 * rock.s, py - 14 * rock.s);
      g.lineTo(px + 8 * rock.s, py - 18 * rock.s);
      g.lineTo(px + 28 * rock.s, py - 4 * rock.s);
      g.lineTo(px + 12 * rock.s, py + 10 * rock.s);
      g.lineTo(px - 12 * rock.s, py + 8 * rock.s);
      g.closePath();
      g.fill();
    }

    // Slow cloud banks: soft, translucent, and drifting.
    for (let i = 0; i < 5; i += 1) {
      const drift = (time * (5 + i * 2)) % (VIEW.width + 420);
      const cx = ((i * 320 + VIEW.width - cam.x * 0.12 + drift) % (VIEW.width + 420)) - 210;
      const cy = 70 + i * 105 - cam.y * 0.08;
      const width = 120 + i * 42;
      g.fillStyle = mix < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(255,190,230,0.09)';
      g.beginPath();
      g.ellipse(cx, cy, width, width * 0.24, 0, 0, Math.PI * 2);
      g.ellipse(cx + width * 0.3, cy - width * 0.12, width * 0.55, width * 0.22, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  function drawWorld(game) {
    const { world, camera, fx } = game;
    // Blocks that just settled are drawn a little way back along their fall, then snap into place.
    const falling = new Map();
    for (const f of fx.falls) falling.set(f.x * 10000 + f.y, f);
    const zoom = camera.zoom;
    const halfW = VIEW.width / (2 * zoom);
    const halfH = VIEW.height / (2 * zoom);
    const x0 = Math.floor((camera.x - halfW) / TILE) - 1;
    const x1 = Math.ceil((camera.x + halfW) / TILE) + 1;
    const y0 = Math.floor((camera.y - halfH) / TILE) - 1;
    const y1 = Math.ceil((camera.y + halfH) / TILE) + 1;

    // Haloes behind glowy blocks.
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        const glow = BLOCKS[id]?.glow;
        if (!glow) continue;
        const px = x * TILE + TILE / 2;
        const py = y * TILE + TILE / 2;
        const radius = TILE * (id === 8 ? 1.7 : id === 12 ? 1.5 : 1.25);
        const halo = g.createRadialGradient(px, py, TILE * 0.15, px, py, radius);
        halo.addColorStop(0, glow);
        halo.addColorStop(0.35, `${glow}66`);
        halo.addColorStop(1, `${glow}00`);
        g.fillStyle = halo;
        g.fillRect(px - radius, py - radius, radius * 2, radius * 2);
      }
    }

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        const variant = ((x * 73856093) ^ (y * 19349663)) % textures.variants;
        const px = x * TILE;
        const settle = falling.get(x * 10000 + y);
        const py = y * TILE + (settle ? (settle.from - y) * TILE * (settle.life / settle.max) : 0);
        const upsideDownGrass = id === GRASS && world.solid(x, y - 1) && !world.solid(x, y + 1);
        textures.draw(g, id, px, py, TILE, Math.abs(variant), upsideDownGrass);
        // A soft rim so tiles read as blocks rather than flat colour.
        g.fillStyle = 'rgba(8,14,24,0.16)';
        g.fillRect(px, py + TILE - 2, TILE, 2);
        g.fillRect(px + TILE - 2, py, 2, TILE);
        g.fillStyle = 'rgba(255,255,255,0.06)';
        g.fillRect(px, py, TILE, 1);

        // A sky crystal pulses at its core, so an exposed one reads as a prize from across the gap.
        if (id === 8) {
          const pulse = 0.76 + 0.24 * Math.sin(game.time * 2.6 + x * 0.8 + y * 1.1);
          const cx = px + TILE / 2;
          const cy = py + TILE / 2;
          const radius = TILE * 0.9 * pulse;
          const shine = g.createRadialGradient(cx, cy, 1, cx, cy, radius);
          shine.addColorStop(0, 'rgba(210,255,255,0.6)');
          shine.addColorStop(0.45, 'rgba(96,226,255,0.3)');
          shine.addColorStop(1, 'rgba(40,180,220,0)');
          g.save();
          g.globalCompositeOperation = 'lighter';
          g.fillStyle = shine;
          g.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
          g.restore();
        }
      }
    }

    // The expanding rings of a flip.
    for (const ring of fx.rings) {
      const t = 1 - ring.life / ring.max;
      g.strokeStyle = ring.color;
      g.globalAlpha = (1 - t) * 0.7;
      g.lineWidth = 4 + t * 10;
      g.beginPath();
      g.arc(ring.x * TILE, ring.y * TILE, t * TILE * 11, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
    }
  }

  /** Soft sparks left behind while the prospector is in the air: the fall reads at a glance. */
  function drawTrail(game) {
    const dots = game.trail ?? [];
    if (dots.length === 0) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const dot of dots) {
      const life = Math.max(0, Math.min(1, dot.life / (dot.max ?? 0.34)));
      const radius = TILE * (0.22 + 0.62 * life);
      const x = dot.x * TILE;
      const y = dot.y * TILE;
      const halo = g.createRadialGradient(x, y, 1, x, y, radius);
      halo.addColorStop(0, `rgba(190,244,255,${0.34 * life})`);
      halo.addColorStop(0.45, `rgba(130,220,255,${0.14 * life})`);
      halo.addColorStop(1, 'rgba(110,200,255,0)');
      g.fillStyle = halo;
      g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    g.restore();
  }

  function drawPlayer(game) {
    const { body } = game.player;
    const w = body.w * TILE;
    const h = body.h * TILE;
    const px = body.x * TILE;
    const py = body.y * TILE;
    const facing = body.facing;
    const walking = Math.abs(body.vx) > 0.4 && body.onGround;
    const swing = walking ? Math.sin(body.stride * 11) : 0;

    // A soft glow around the prospector, brighter while they are in the air, so they always read.
    const falling = !body.onGround;
    const glowR = TILE * (falling ? 1.95 : 1.3);
    const glowX = px + w / 2;
    const glowY = py + h / 2;
    const glow = g.createRadialGradient(glowX, glowY, 2, glowX, glowY, glowR);
    glow.addColorStop(0, `rgba(165,244,255,${falling ? 0.26 : 0.15})`);
    glow.addColorStop(0.45, `rgba(120,224,255,${falling ? 0.14 : 0.07})`);
    glow.addColorStop(1, 'rgba(120,220,255,0)');
    g.fillStyle = glow;
    g.fillRect(glowX - glowR, glowY - glowR, glowR * 2, glowR * 2);

    g.save();
    g.translate(px + w / 2, py);
    if (body.dir < 0) {
      g.translate(0, h);
      g.scale(1, -1);
    }

    // A soft drop glow under the boots, on whatever side the ground is.
    if (body.onGround) {
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.beginPath();
      g.ellipse(0, h - 1, w * 0.6, 2.5, 0, 0, Math.PI * 2);
      g.fill();
    }

    const outline = '#0a111c';
    const bootY = h - 10;
    g.save();
    g.translate(swing * 1.6, 0);
    // Backpack.
    g.fillStyle = '#a85b2f';
    g.fillRect(-facing * 12 - 5, 16, 10, 22);
    g.fillStyle = '#7a3f1f';
    g.fillRect(-facing * 12 - 5, 30, 10, 5);

    // Legs and boots.
    g.fillStyle = outline;
    g.fillRect(-9, h - 26, 18, 18);
    g.fillStyle = '#2b3542';
    g.fillRect(-8, h - 25, 7, 13);
    g.fillRect(1, h - 25, 7, 13);
    g.fillStyle = '#d06a37';
    g.fillRect(-9 + swing * 1.5, bootY, 8, 7);
    g.fillRect(1 - swing * 1.5, bootY, 8, 7);

    // Torso.
    g.fillStyle = outline;
    g.fillRect(-13, h - 43, 26, 20);
    g.fillStyle = '#2f7f8a';
    g.fillRect(-12, h - 42, 24, 19);
    g.fillStyle = '#46a3ad';
    g.fillRect(-12, h - 42, 24, 5);
    g.fillStyle = '#1f5b64';
    g.fillRect(-12, h - 26, 24, 3);
    // Chest lamp.
    g.fillStyle = '#ffe08a';
    g.fillRect(facing * 2 - 2, h - 38, 4, 4);

    // Arms.
    g.fillStyle = '#2f7f8a';
    g.fillRect(-14 + facing * 1, h - 40, 5, 14);
    g.fillRect(9 + facing * 1, h - 40, 5, 14);
    g.fillStyle = '#e8d9b8';
    g.fillRect(-14 + facing * 1, h - 28, 5, 5);
    g.fillRect(9 + facing * 1, h - 28, 5, 5);

    // Head, helmet and visor.
    g.fillStyle = outline;
    g.fillRect(-11, h - 60, 22, 19);
    g.fillStyle = '#e8d9b8';
    g.fillRect(-10, h - 59, 20, 17);
    g.fillStyle = '#c8b48e';
    g.fillRect(-10, h - 45, 20, 3);
    g.fillStyle = '#3c6b78';
    g.fillRect(-11, h - 61, 22, 6);
    g.fillStyle = '#6ff0ff';
    g.fillRect(-10, h - 60, 20, 2);
    // Visor, shifted toward the direction walked.
    g.fillStyle = '#1a2a35';
    g.fillRect(-8 + facing * 2, h - 53, 14, 8);
    g.fillStyle = '#ffe08a';
    g.fillRect(-7 + facing * 2, h - 52, 11, 5);
    g.fillStyle = '#fff6c8';
    g.fillRect(-6 + facing * 2, h - 52, 4, 2);
    g.restore();
    g.restore();

    // A little head lamp beam in the dark of the void.
    const lampX = px + w / 2 + facing * 9;
    const lampY = body.dir > 0 ? py + 12 : py + h - 12;
    const beam = g.createRadialGradient(lampX, lampY, 2, lampX, lampY, 42);
    beam.addColorStop(0, 'rgba(255,240,170,0.35)');
    beam.addColorStop(1, 'rgba(255,240,170,0)');
    g.fillStyle = beam;
    g.fillRect(lampX - 42, lampY - 42, 84, 84);
  }

  function drawAim(game, mouse) {
    if (game.mode !== 'play') return;
    const cell = screenToCell(game, mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const id = game.world.get(cell.x, cell.y);
    const px = cell.x * TILE;
    const py = cell.y * TILE;
    const sx = px - game.camera.x + VIEW.width / 2;
    const sy = py - game.camera.y + VIEW.height / 2;
    g.save();
    g.translate(sx, sy);
    g.scale(game.camera.zoom, game.camera.zoom);
    if (id === AIR) {
      const selected = game.hotbar[game.slot];
      const count = game.inv[selected] ?? 0;
      g.globalAlpha = count > 0 ? 0.42 : 0.16;
      textures.draw(g, selected, 0, 0, TILE, 1);
      g.globalAlpha = 1;
      g.strokeStyle = count > 0 ? 'rgba(255,236,160,0.9)' : 'rgba(255,120,120,0.7)';
      g.lineWidth = 2;
      g.setLineDash([5, 4]);
      g.strokeRect(1, 1, TILE - 2, TILE - 2);
      g.setLineDash([]);
    } else {
      g.strokeStyle = id === 10 ? 'rgba(255,120,120,0.65)' : 'rgba(255,255,255,0.92)';
      g.lineWidth = 2;
      g.strokeRect(1, 1, TILE - 2, TILE - 2);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(1, 1, TILE - 2, TILE - 2);
    }
    g.restore();
  }

  function drawParticles(game) {
    const { fx } = game;
    for (const p of fx.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.max));
      g.globalAlpha = alpha;
      g.fillStyle = p.color;
      const size = Math.max(2, p.size * TILE);
      g.fillRect(p.x * TILE - size / 2, p.y * TILE - size / 2, size, size);
    }
    g.globalAlpha = 1;
  }

  function drawPopups(game) {
    const { fx, camera } = game;
    g.textAlign = 'center';
    for (const popup of fx.popups) {
      const p = toScreen(camera, popup.x * TILE, popup.y * TILE);
      const t = popup.life / popup.max;
      g.globalAlpha = Math.min(1, t * 2);
      g.font = `bold 18px ${FONT}`;
      g.fillStyle = '#08121c';
      g.fillText(popup.text, p.x + 2, p.y + 2);
      g.fillStyle = popup.color;
      g.fillText(popup.text, p.x, p.y);
    }
    g.globalAlpha = 1;
    g.textAlign = 'left';
  }

  /** The first moments after a flip: coloured rays, a hot horizon and an edge glow. */
  function drawFlipEnergy(game) {
    const t = Math.max(0, Math.min(1, game.run.flipBanner / 1.9));
    if (t <= 0) return;
    const up = game.player.body.dir < 0;
    const color = up ? '255,122,184' : '111,240,255';
    const alpha = t * t * 0.42;
    const cx = VIEW.width / 2;
    const cy = VIEW.height / 2;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 20; i += 1) {
      const angle = (i / 20) * Math.PI * 2 + game.time * 0.9;
      const length = 240 + (i % 4) * 120;
      const ray = g.createLinearGradient(cx, cy, cx + Math.cos(angle) * length, cy + Math.sin(angle) * length);
      ray.addColorStop(0, `rgba(${color},${alpha * 0.55})`);
      ray.addColorStop(1, `rgba(${color},0)`);
      g.strokeStyle = ray;
      g.lineWidth = 8 + (i % 3) * 10;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(angle) * length, cy + Math.sin(angle) * length);
      g.stroke();
    }
    const band = g.createLinearGradient(0, 0, 0, VIEW.height);
    band.addColorStop(0, `rgba(${color},${t * 0.3})`);
    band.addColorStop(0.35, 'rgba(0,0,0,0)');
    band.addColorStop(0.65, 'rgba(0,0,0,0)');
    band.addColorStop(1, `rgba(${color},${t * 0.16})`);
    g.fillStyle = band;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.restore();
  }

  function drawAtmosphere(game) {
    const { fx } = game;
    const turn = game.skyMix;
    if (turn > 0.02) {
      const tint = g.createLinearGradient(0, 0, 0, VIEW.height);
      tint.addColorStop(0, `rgba(110,60,170,${turn * 0.1})`);
      tint.addColorStop(1, `rgba(255,120,180,${turn * 0.04})`);
      g.fillStyle = tint;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (fx.shake > 0) {
      g.fillStyle = `rgba(0,0,0,${0.18 * fx.shake})`;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (fx.flash > 0.01) {
      g.fillStyle = `rgba(220,250,255,${fx.flash * 0.55})`;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    const vignette = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.32, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(2,6,16,0.42)');
    g.fillStyle = vignette;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function draw(game, mouse, save) {
    drawSky(game, game.time);
    const { camera, fx } = game;
    const shakeX = fx.shake > 0 ? (Math.random() - 0.5) * 14 * fx.shake : 0;
    const shakeY = fx.shake > 0 ? (Math.random() - 0.5) * 14 * fx.shake : 0;

    g.save();
    g.translate(VIEW.width / 2 + shakeX, VIEW.height / 2 + shakeY);
    g.scale(camera.zoom, camera.zoom);
    g.translate(-camera.x, -camera.y);
    drawWorld(game);
    drawParticles(game);
    drawTrail(game);
    drawPlayer(game);
    drawAim(game, mouse);
    drawPopups(game);
    g.restore();

    drawAtmosphere(game);
    drawFlipEnergy(game);
    if (game.mode !== 'title') drawHud(g, game, { textures });
    drawScreens(g, game, save);
  }

  return { draw, screenToCell, textures, toScreen };
}
