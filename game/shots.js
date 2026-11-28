// The scenes behind ?shot=start|flipped|build|win (and play, an alias of flipped): each one starts
// from the seed's real world, then plays the real rules forward a little so the camera has something
// honest to show. Nothing here draws; main.js paints the frame and sets window.__shotReady.
import { AIR, CRYSTAL } from './world.js';

const STEP = 1 / 60;

function play(game, seconds, move = 0, jump = false) {
  for (let t = 0; t < seconds; t += STEP) game.player.update(STEP, move, jump);
}

/** Aim the camera at a world-pixel point without the smoothing the loop uses. */
function putCamera(game, x, y, zoom) {
  game.camera.x = x;
  game.camera.y = y;
  game.camera.zoom = zoom;
}

function titleShot(game) {
  game.mode = 'title';
  game.time = 4.6;
  game.skyMix = 0;
  game.player.spawn(game.world.spawn.x, 1);
  putCamera(game, (game.world.width / 2) * 32, 37 * 32, 0.42);
  return null;
}

function flippedShot(game, api) {
  api.start();
  const world = game.world;
  const body = game.player.body;
  // The ceiling crystal nearest the island underside: the shortest shaft to tunnel up.
  const depth = ([x, y]) => world.ceilingUnder[x] - y;
  const ceilingCrystals = world.crystals.slice(3).sort((a, b) => depth(a) - depth(b));
  const [cx, cy] = ceilingCrystals[0] ?? world.crystals.at(-1);
  const under = world.ceilingUnder[cx];

  // The real flip: gravity up, banner, rings, flash, shake. Then the player is put mid-fall in the
  // void between the islands, on their way up to the ceiling.
  api.flip();
  body.dir = -1;
  body.x = cx + 0.5 - body.w / 2;
  body.y = under + 1.05;
  body.vx = 0;
  body.vy = 0;
  body.onGround = false;
  play(game, 0.12);

  // The shaft the player dug: one row at a time from the underside up to just below the crystal.
  const px = Math.floor(body.x + body.w / 2);
  let row = Math.floor(body.y) - 1;
  for (let i = 0; i < 18 && row > cy; i += 1) {
    if (!api.mine(px, row)) break;
    body.y = row + 0.05;
    row -= 1;
  }
  // Loose stone settled back into the shaft as it was dug; the two-wide tunnel is cleared and kept
  // open, with the crystal left exposed at its top.
  for (let y = cy; y <= under + 1; y += 1) {
    for (const sx of [px, px + 1]) {
      if (world.get(sx, y) !== AIR && world.get(sx, y) !== CRYSTAL) world.set(sx, y, AIR);
    }
  }

  // Mid-fall pose: rising through the void a few tiles below the island, trail behind.
  body.y = under + 2;
  body.vy = -14;
  body.vx = 1.1;
  body.dir = -1;
  body.facing = 1;
  body.onGround = false;
  game.trail = [];
  for (let i = 0; i < 9; i += 1) {
    game.trail.push({
      x: body.x + body.w / 2,
      y: body.y + body.h / 2 + i * 0.42,
      life: 0.34 * (1 - i / 10),
      max: 0.34,
    });
  }

  game.run.crystals = 2;
  game.run.stars = 1;
  game.run.hearts = 3;
  game.run.fruit = 2;
  game.run.coal = 2;
  game.run.iron = 1;
  game.run.mined = Math.max(game.run.mined, 9);
  game.run.falls = 3;
  game.run.timer = 10.4;
  game.run.time = 71;
  game.run.flipBanner = 1.6;
  game.run.score = api.score();
  game.message = null;
  game.save.bestScore = 0;
  game.skyMix = 1;
  game.time = 5.4;

  // Let the flip's white flash cool to a glow, so the action stays readable.
  for (let i = 0; i < 9; i += 1) game.fx.update(1 / 60, -1);

  const zoom = 1.12;
  const crystalX = (cx + 0.5) * 32;
  const crystalY = (cy + 0.5) * 32;
  // The crystal sits low enough to stay clear of the flip banner, the player below it clear of the
  // hotbar, with the tunnel and the void between them.
  putCamera(game, crystalX + 200 / zoom, crystalY + 12 / zoom, zoom);
  return { mouseCell: { x: cx, y: cy }, camera: game.camera };
}

function buildShot(game, api) {
  api.start();
  const world = game.world;
  const center = Math.round(world.width / 2);
  // Find the ground island's right-hand edge near the middle of the world.
  let edge = center + 12;
  for (let x = center + 8; x < world.width - 2; x += 1) {
    if (world.groundTop[x] >= 0 && world.groundTop[x + 1] < 0) {
      edge = x;
      break;
    }
  }
  const deck = world.groundTop[edge];
  const LEN = 13;
  game.inv[2] = 34;
  game.inv[3] = 12;
  game.inv[4] = 7;
  game.inv[5] = 8;
  game.run.crystals = 2;
  game.run.stars = 1;
  game.run.hearts = 2;
  game.run.time = 118;
  game.run.timer = 8.4;
  game.run.fruit = 2;
  game.run.mined = 37;
  game.run.falls = 6;
  game.run.coal = 3;
  game.run.iron = 2;

  // Walk out block by block; the bridge runs LEN cells into the void, a stone deck over nothing.
  const body = game.player.body;
  body.x = edge + 0.5 - body.w / 2;
  body.y = deck - body.h - 0.02;
  body.vx = 0;
  body.vy = 0;
  body.onGround = true;
  body.dir = 1;
  body.facing = 1;
  for (let i = 1; i <= LEN; i += 1) {
    body.x = edge + i - 1.5 - body.w / 2;
    game.slot = i % 3 === 0 ? 2 : i % 2 === 0 ? 1 : 0;
    api.place(edge + i, deck);
  }

  // The player stands back from the growing end and has just placed the next block: the placement
  // sparkle is still in the air. A sky crystal glows at the far end of the bridge.
  const placedX = edge + LEN + 1;
  body.x = edge + LEN - 2.5 - body.w / 2;
  body.y = deck - body.h - 0.02;
  body.onGround = true;
  body.facing = 1;
  game.slot = 2;
  api.place(placedX, deck);
  game.fx.sparkle(placedX + 0.5, deck + 0.5, '#ffe08a', 18);
  game.fx.burst(placedX, deck, ['#ffe08a', '#fff6d8', '#ffd166'], 10, 3.6);
  world.set(edge + LEN + 2, deck, CRYSTAL);
  game.fx.sparkle(edge + LEN + 2.5, deck + 0.5, '#7bf0ff', 14);
  play(game, 0.2);

  game.run.placed = Math.max(game.run.placed, 15);
  game.run.score = api.score();
  game.skyMix = 0;
  game.time = 6.8;
  game.message = null;
  const ceiling = world.ceilingUnder[edge] >= 0 ? world.ceilingUnder[edge] : 29;
  // Both islands and the whole bridge, framed with the deck high enough to clear the hotbar.
  putCamera(game, (edge + 15) * 32, (deck - 8.05) * 32, 0.66);
  return { mouseCell: { x: edge + LEN + 2, y: deck }, camera: game.camera };
}

function winShot(game, api) {
  api.start();
  game.run.crystals = 6;
  game.run.hearts = 2;
  game.run.time = 213;
  game.run.mined = 141;
  game.run.placed = 63;
  game.run.iron = 7;
  game.run.coal = 19;
  game.run.fruit = 3;
  game.run.score = api.score();
  game.run.newBest = true;
  game.save.bestScore = Math.max(0, game.run.score - 340);
  game.save.bestTime = 305;
  game.mode = 'win';
  game.skyMix = 0.5;
  game.time = 4.2;
  const ceiling = game.world.ceilingUnder[Math.round(game.world.width / 2)];
  game.player.spawn(game.world.spawn.x + 12, 1);
  putCamera(game, (game.world.width / 2) * 32, (ceiling + 14) * 32, 0.6);
  return null;
}

/**
 * Stage `name` (start, play, flipped, build, win, end) on `game` through `api` (start, flip, mine,
 * place, score), returning the aimed cell and camera for the screenshot if one is wanted.
 */
export function stageShot(name, game, api) {
  if (name === 'start' || name === 'title') return titleShot(game);
  if (name === 'build') return buildShot(game, api);
  if (name === 'win') return winShot(game, api);
  if (name === 'end' || name === 'lost') {
    api.start();
    game.run.crystals = 2;
    game.run.hearts = 0;
    game.run.time = 96;
    game.run.mined = 44;
    game.run.placed = 18;
    game.run.iron = 2;
    game.run.coal = 6;
    game.run.score = api.score();
    game.mode = 'lost';
    game.skyMix = 0.3;
    game.time = 4.2;
    putCamera(game, (game.world.width / 2) * 32, 44 * 32, 0.8);
    return null;
  }
  return flippedShot(game, api);
}
