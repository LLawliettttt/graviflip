// The scenes behind ?shot=start|flipped|build|win (and play, an alias of flipped): each one starts
// from the seed's real world, then plays the real rules forward a little so the camera has something
// honest to show. Nothing here draws; main.js paints the frame and sets window.__shotReady.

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
  // The ceiling crystal closest to the underside: least stone to tunnel before it glows.
  const depth = ([x, y]) => game.world.ceilingUnder[x] - y;
  const ceilingCrystals = game.world.crystals.slice(3).sort((a, b) => depth(a) - depth(b));
  const [cx, cy] = ceilingCrystals[0] ?? game.world.crystals.at(-1);
  api.flip();
  const body = game.player.body;
  const under = game.world.ceilingUnder[cx];
  body.dir = -1;
  body.x = cx + 0.5 - body.w / 2;
  body.y = under + 1.001;
  body.vx = 0;
  body.vy = 0;
  body.onGround = false;
  play(game, 0.2);

  // Tunnel straight up from the island underside to just below the crystal, as the player would.
  for (let i = 0; i < 12; i += 1) {
    const px = Math.floor(body.x + body.w / 2);
    const headRow = Math.floor(body.y) - 1;
    if (headRow <= cy) break;
    if (!api.mine(px, headRow)) break;
    play(game, 0.16);
  }
  game.run.mined = Math.max(game.run.mined, 7);
  game.run.flipBanner = 0;
  game.run.crystals = 2;
  game.run.hearts = 3;
  game.run.fruit = 2;
  game.run.coal = 2;
  game.run.iron = 1;
  game.run.timer = 13.2;
  game.run.time = 71;
  game.fx.sparkle(cx + 0.5, cy + 0.5, '#7bf0ff', 10);

  game.run.score = api.score();
  game.save.bestScore = 0;
  game.skyMix = 1;
  game.time = 5.4;
  api.say('GRAVITY UP · FLOOR IS ABOVE', '#ff7ab8', 3);
  putCamera(game, (body.x + body.w / 2) * 32 + 2 * 32, (body.y + body.h / 2 + 4.2) * 32, 0.74);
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
  game.inv[2] = 26;
  game.inv[3] = 14;
  game.inv[4] = 9;
  game.inv[5] = 8;
  game.run.crystals = 2;
  game.run.hearts = 2;
  game.run.time = 118;
  game.run.timer = 8.4;
  game.run.fruit = 2;
  game.run.mined = 37;
  game.run.coal = 3;
  game.run.iron = 2;

  // Stand on the island edge, reach out one block at a time, and bridge into the void.
  const body = game.player.body;
  body.x = edge + 0.5 - body.w / 2;
  body.y = deck - body.h - 0.02;
  body.vx = 0;
  body.vy = 0;
  body.onGround = true;
  body.dir = 1;
  body.facing = 1;
  for (let i = 1; i <= 8; i += 1) {
    body.x = edge + i - 1.5 - body.w / 2;
    game.slot = i % 3 === 0 ? 2 : i % 2 === 0 ? 1 : 0;
    api.place(edge + i, deck);
  }
  // A cloud block at the far end, and a dirt step up to catch the eye.
  body.x = edge + 6 - body.w / 2;
  game.slot = 5;
  api.place(edge + 8, deck - 1);
  game.slot = 1;
  api.place(edge + 6, deck - 1);

  body.x = edge + 6.5 - body.w / 2;
  body.y = deck - body.h - 0.02;
  body.onGround = true;
  body.facing = 1;
  play(game, 0.25);

  game.run.placed = Math.max(game.run.placed, 10);
  game.run.score = api.score();
  game.skyMix = 0;
  game.time = 6.8;
  api.say('BRIDGE THE VOID · 2 / 6 CRYSTALS', '#6ff0ff', 3);
  putCamera(game, (edge + 3) * 32, (deck - 4) * 32, 0.8);
  return { mouseCell: { x: edge + 9, y: deck }, camera: game.camera };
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
