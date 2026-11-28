// Boot and the loop: one seeded world, the title screen, a fixed-step simulation and the renderer.
// Mining, building, the gravity clock, flip fruit, hearts and the win and loss conditions all live
// here; world.js generates the land, player.js moves the prospector, hud.js draws the screens.
import {
  AIR,
  BLOCKS,
  BEDROCK,
  COAL,
  CRYSTAL,
  FLIP_PERIOD,
  FRUIT,
  GOAL_CRYSTALS,
  HOTBAR,
  IRON,
  MAX_HEARTS,
  STAR,
  STAR_COUNT,
  STAR_SCORE,
  STARTING_BLOCKS,
  TILE,
  VIEW,
  WORLD,
  createWorld,
  flipPeriodFor,
} from './world.js';
import { createPlayer } from './player.js';
import { inVoid, touchesSolid } from './physics.js';
import { ACTION_CONFIRM, ACTION_FLIP, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { createEffects } from './effects.js';
import { loadSave, storeSave } from './save.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const MINING_RATE = 0.17;
const BUILDING_RATE = 0.15;
const CYAN = '#6ff0ff';
const PINK = '#ff7ab8';
const RED = '#ff5d73';
const CREAM = '#fff6e2';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) && seedParam >= 0 ? seedParam : Math.floor(Math.random() * 1000000);

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const audio = createAudio();
const save = loadSave();
audio.setMuted(save.muted);

function freshRun() {
  return {
    crystals: 0,
    stars: 0,
    hearts: MAX_HEARTS,
    timer: FLIP_PERIOD,
    fruit: 1,
    time: 0,
    score: 0,
    mined: 0,
    placed: 0,
    falls: 0,
    iron: 0,
    coal: 0,
    flipBanner: 0,
    warned: false,
    newBest: false,
  };
}

const game = {
  seed,
  world: createWorld(seed),
  player: null,
  mode: 'title',
  time: 0,
  skyMix: 0,
  camera: { x: (WORLD.width / 2) * TILE, y: 37 * TILE, zoom: 0.42 },
  hotbar: HOTBAR,
  slot: 0,
  inv: { ...STARTING_BLOCKS },
  run: freshRun(),
  fx: createEffects(),
  trail: [],
  save,
  muted: save.muted,
  message: null,
  mineClock: 0,
  buildClock: 0,
  stagedMouse: null,
};

game.player = createPlayer(game.world);
game.player.spawn(game.world.spawn.x, 1);

function clampCamera(camera) {
  const halfW = VIEW.width / (2 * camera.zoom);
  const halfH = VIEW.height / (2 * camera.zoom);
  const worldW = WORLD.width * TILE;
  const worldH = WORLD.height * TILE;
  camera.x = worldW < halfW * 2 ? worldW / 2 : Math.max(halfW, Math.min(camera.x, worldW - halfW));
  camera.y = worldH < halfH * 2 ? worldH / 2 : Math.max(halfH, Math.min(camera.y, worldH - halfH));
  return camera;
}

function moveCamera(targetX, targetY, zoom, dt, snap = false) {
  const camera = game.camera;
  const blend = snap ? 1 : Math.min(1, dt * 7.5);
  camera.x += (targetX - camera.x) * blend;
  camera.y += (targetY - camera.y) * blend;
  camera.zoom += (zoom - camera.zoom) * (snap ? 1 : Math.min(1, dt * 3.5));
  clampCamera(camera);
}

function cameraOnPlayer(dt, snap = false) {
  const body = game.player.body;
  moveCamera((body.x + body.w / 2) * TILE, (body.y + body.h / 2) * TILE, 1, dt, snap);
}

function cameraOverview(dt, snap = false) {
  moveCamera((WORLD.width / 2) * TILE, 37 * TILE, 0.42, dt, snap);
}

/** Start playing the generated world: fresh kit, fresh clock, the player on the ground island. */
function startPlay() {
  const { world, player } = game;
  player.spawn(world.spawn.x, 1);
  player.body.dir = 1;
  game.inv = { ...STARTING_BLOCKS };
  game.slot = 0;
  game.run = freshRun();
  game.fx = createEffects();
  game.skyMix = 0;
  game.message = null;
  game.mode = 'play';
  game.mineClock = 0;
  game.buildClock = 0;
  game.trail = [];
  // The click that started the run belongs to the menu, not to a block under the pointer.
  input.takeMineClick();
  input.takePlaceClick();
  cameraOnPlayer(0, true);
  // A staged screenshot is painted without a click, so there is no gesture to start WebAudio with.
  if (!shot) {
    audio.play('start');
    audio.startMusic();
  }
  say('MINE 6 SKY CRYSTALS', CYAN, 2.6);
}

/** A whole new seeded world, and play it at once. */
function newWorld(nextSeed = Math.floor(Math.random() * 1000000)) {
  game.seed = nextSeed;
  game.world = createWorld(nextSeed);
  game.player = createPlayer(game.world);
  startPlay();
}

function say(text, color = CREAM, life = 2) {
  game.message = { text, color, life };
}

function computeScore() {
  const r = game.run;
  const total =
    r.crystals * 700 +
    r.stars * STAR_SCORE +
    r.hearts * 250 +
    r.iron * 60 +
    r.coal * 20 +
    r.placed * 6 +
    400 -
    Math.floor(r.time) * 3;
  return Math.max(0, total);
}

/** Turn gravity over: the player leaves the floor they had and falls toward the other island. */
function flipGravity(manual) {
  if (game.mode !== 'play') return;
  const { player, fx } = game;
  player.flip();
  game.run.timer = flipPeriodFor(game.run.crystals);
  game.run.warned = false;
  game.run.flipBanner = 1.9;
  audio.play('flip');
  fx.addShake(1.1);
  fx.addFlash(0.6);
  fx.flipWave(player.body.x + player.body.w / 2, player.body.y + player.body.h / 2);
  const up = player.body.dir < 0;
  say(up ? 'YOU FALL UP — THE CEILING IS YOUR FLOOR' : 'YOU FALL DOWN — THE GROUND IS YOUR FLOOR', up ? PINK : CYAN, 2.4);
  if (manual) fx.popup(player.body.x, player.body.y - 0.4, up ? 'GRAVITY UP!' : 'GRAVITY DOWN!', up ? PINK : CYAN);
}

function eatFruit() {
  if (game.mode !== 'play') return;
  if (game.run.fruit <= 0) {
    say('NO FLIP FRUIT — MINE IT FROM THE CEILING ISLAND', RED, 2.4);
    return;
  }
  game.run.fruit -= 1;
  audio.play('fruit');
  game.fx.sparkle(game.player.body.x, game.player.body.y, PINK, 14);
  flipGravity(true);
}

function winRun() {
  if (game.mode !== 'play') return;
  game.run.score = computeScore();
  game.mode = 'win';
  game.save.plays += 1;
  game.run.newBest = game.run.score > game.save.bestScore;
  if (game.run.newBest) game.save.bestScore = game.run.score;
  if (game.save.bestTime === 0 || game.run.time < game.save.bestTime) game.save.bestTime = Math.floor(game.run.time);
  storeSave(game.save);
  audio.play('win');
  game.fx.addFlash(0.65);
  game.fx.addShake(0.5);
}

function loseRun() {
  game.run.score = computeScore();
  game.mode = 'lost';
  game.save.plays += 1;
  game.run.newBest = game.run.score > game.save.bestScore;
  if (game.run.newBest) game.save.bestScore = game.run.score;
  storeSave(game.save);
  audio.play('lose');
}

/** One heart gone to the void; respawn on the island gravity is pointing at, or end the run. */
function fallIntoVoid() {
  const { player, fx, run } = game;
  run.hearts -= 1;
  audio.play('hurt');
  fx.addShake(1.3);
  fx.addFlash(0.35);
  fx.popup(player.body.x + 0.3, player.body.y, '-1 HEART', RED);
  if (run.hearts <= 0) {
    run.hearts = 0;
    loseRun();
    return;
  }
  player.spawn(player.body.x + player.body.w / 2, player.body.dir);
  run.timer = Math.max(run.timer, 8);
  cameraOnPlayer(0, true);
  say('THE VOID SPITS YOU BACK — ' + run.hearts + ' HEART' + (run.hearts === 1 ? '' : 'S') + ' LEFT', RED, 2.6);
}

/** Aimed cell under the mouse, or null. */
function aimedCell() {
  const mouse = game.stagedMouse ?? input.mouse;
  return renderer.screenToCell(game, mouse.x, mouse.y);
}

/** Mine the block under the pointer; returns whether one broke. */
function mineAt(cx, cy) {
  const { world, player, run, fx } = game;
  if (!player.reaches(cx, cy)) return false;
  const id = world.get(cx, cy);
  if (id === AIR) return false;
  if (id === BEDROCK) {
    say('BEDROCK — THE ISLAND HOLDS', '#ffb0b0', 1.4);
    return false;
  }
  const dug = world.dig(cx, cy);
  if (dug === AIR) return false;
  run.mined += 1;
  fx.burst(cx, cy, BLOCKS[dug].palette, 12, 5.2);
  audio.play('break');

  // The freed cell collapses: every loose block on the side gravity falls from drops into it,
  // like sand, until the stack rests on bedrock or on something solid. The player is not crushed;
  // the stack simply piles up against them.
  const moved = world.settleFalling(cx, cy, player.body.dir, (sx, sy) => player.overlaps(sx, sy));
  if (moved.length > 0) {
    run.falls += moved.length;
    audio.play('fall');
    moved.forEach((block, index) => {
      fx.fall(cx, block.from, block.to);
      if (index < 4) fx.burst(cx, block.to, BLOCKS[block.id].palette, 3, 3.4);
    });
  }

  if (dug === CRYSTAL) {
    run.crystals += 1;
    audio.play('crystal');
    fx.sparkle(cx, cy, CYAN, 20);
    fx.popup(cx, cy - 0.2, 'SKY CRYSTAL +1', CYAN);
    fx.addFlash(0.22);
    say(`SKY CRYSTAL ${run.crystals} / ${GOAL_CRYSTALS}`, CYAN, 2);
    if (run.crystals >= GOAL_CRYSTALS) winRun();
    return true;
  }
  if (dug === STAR) {
    run.stars += 1;
    audio.play('star');
    fx.sparkle(cx, cy, '#ffe9a0', 22);
    fx.popup(cx, cy - 0.2, `STAR SHARD +${STAR_SCORE}`, '#ffe9a0');
    fx.addFlash(0.18);
    say(`STAR SHARD ${run.stars} / ${STAR_COUNT}`, '#ffe9a0', 2);
    return true;
  }
  if (dug === FRUIT) {
    run.fruit += 1;
    audio.play('fruit');
    fx.sparkle(cx, cy, PINK, 16);
    fx.popup(cx, cy - 0.2, 'FLIP FRUIT +1', PINK);
    say('FLIP FRUIT — PRESS F TO TURN GRAVITY', PINK, 2.2);
    return true;
  }
  if (dug === IRON) {
    run.iron += 1;
    audio.play('pickup');
    fx.sparkle(cx, cy, '#ffd9a0', 10);
    fx.popup(cx, cy - 0.2, '+1 IRON', '#ffd9a0');
    return true;
  }
  if (dug === COAL) {
    run.coal += 1;
    game.inv[COAL] = Math.min(99, (game.inv[COAL] ?? 0) + 1);
    audio.play('pickup');
    fx.sparkle(cx, cy, '#9aa3b0', 8);
    fx.popup(cx, cy - 0.2, '+1 COAL', '#c7d0da');
    return true;
  }
  const drop = BLOCKS[dug].drop;
  if (drop !== null && drop !== undefined) {
    game.inv[drop] = Math.min(99, (game.inv[drop] ?? 0) + 1);
    audio.play('pickup');
  }
  return true;
}

/** Build the selected block under the pointer; returns whether one was placed. */
function placeAt(cx, cy) {
  const { world, player, run, inv, fx } = game;
  const id = game.hotbar[game.slot];
  if ((inv[id] ?? 0) <= 0) return false;
  if (!player.reaches(cx, cy)) return false;
  if (world.get(cx, cy) !== AIR) return false;
  if (player.overlaps(cx, cy)) return false;
  if (!touchesSolid(world, cx, cy)) return false;
  if (!world.place(cx, cy, id)) return false;
  inv[id] -= 1;
  run.placed += 1;
  audio.play('place');
  fx.sparkle(cx, cy, BLOCKS[id].glow || '#e8d9b8', 5);
  return true;
}

function loseHeartOnVoid() {
  if (inVoid(game.world, game.player.body)) fallIntoVoid();
}

function updatePlay(dt) {
  const { run, player } = game;
  run.time += dt;
  run.timer -= dt;
  if (run.flipBanner > 0) run.flipBanner -= dt;
  if (run.timer <= 3 && !run.warned) {
    run.warned = true;
    audio.play('warning');
  }
  if (run.timer <= 0) flipGravity(false);

  const motion = player.update(dt, input.move(), input.jump());
  if (motion.jumped === 'ground') audio.play('jump');
  else if (motion.jumped === 'air') audio.play('jump2');

  // A click that began and ended between two frames still mines or builds once; holding either
  // button keeps going at a steady rate.
  game.mineClock -= dt;
  const clicked = input.takeMineClick();
  if (clicked) game.mineClock = 0;
  if ((clicked || input.mouse.left) && game.mineClock <= 0) {
    const cell = aimedCell();
    if (mineAt(cell.x, cell.y)) game.mineClock = MINING_RATE;
    else game.mineClock = 0.06;
  }
  game.buildClock -= dt;
  const clickedPlace = input.takePlaceClick();
  if (clickedPlace) game.buildClock = 0;
  if ((clickedPlace || input.placeHeld()) && game.buildClock <= 0) {
    const cell = aimedCell();
    if (placeAt(cell.x, cell.y)) game.buildClock = BUILDING_RATE;
    else game.buildClock = 0.06;
  }

  updateTrail(dt);
  loseHeartOnVoid();
  run.score = computeScore();
}

/** A short trail of soft sparks behind the player while they fall, so the fall reads on screen. */
function updateTrail(dt) {
  for (const dot of game.trail) dot.life -= dt;
  while (game.trail.length > 0 && game.trail[0].life <= 0) game.trail.shift();
  const body = game.player.body;
  if (game.mode === 'play' && !body.onGround && Math.abs(body.vy) > 6) {
    game.trail.push({ x: body.x + body.w / 2, y: body.y + body.h / 2, life: 0.34, max: 0.34 });
    if (game.trail.length > 24) game.trail.shift();
  }
}

function step(dt) {
  game.time += dt;
  if (game.mode === 'paused') {
    game.fx.update(dt, game.player.body.dir);
    return;
  }
  if (game.mode === 'play') updatePlay(dt);
  if (game.message) {
    game.message.life -= dt;
    if (game.message.life <= 0) game.message = null;
  }
  const skyTarget = game.player.body.dir < 0 ? 1 : 0;
  game.skyMix += (skyTarget - game.skyMix) * Math.min(1, dt * 3.2);
  game.fx.update(dt, game.player.body.dir);
  if (game.mode === 'title') cameraOverview(dt);
  else cameraOnPlayer(dt);
}

function handleActions(actions) {
  if (actions & ACTION_MUTE) {
    game.muted = audio.toggle();
    game.save.muted = game.muted;
    storeSave(game.save);
  }
  if (actions & ACTION_RESTART) {
    newWorld();
    return;
  }
  if (game.mode === 'title') {
    if (actions & (ACTION_CONFIRM | ACTION_PAUSE)) startPlay();
    return;
  }
  if (game.mode === 'win' || game.mode === 'lost') {
    if (actions & ACTION_CONFIRM) newWorld();
    return;
  }
  if (actions & ACTION_PAUSE) {
    game.mode = game.mode === 'paused' ? 'play' : 'paused';
    return;
  }
  if (game.mode === 'paused') {
    if (actions & ACTION_CONFIRM) game.mode = 'play';
    return;
  }
  if (actions & ACTION_FLIP) eatFruit();
}

const input = createInput(canvas, VIEW);

/** Stage one of the screenshot scenes, paint it twice, and tell the capture it is ready. */
function runShot(name) {
  const staged = stageShot(name, game, { start: startPlay, flip: flipGravity, mine: mineAt, place: placeAt, score: computeScore, say });
  if (staged?.mouseCell && staged?.camera) {
    const point = renderer.toScreen(staged.camera, (staged.mouseCell.x + 0.5) * TILE, (staged.mouseCell.y + 0.5) * TILE);
    game.stagedMouse = { x: point.x, y: point.y };
  }
  let painted = 0;
  function paint() {
    renderer.draw(game, game.stagedMouse ?? { x: VIEW.width / 2, y: VIEW.height / 2 }, game.save);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions(input.takeActions());
    const slot = input.takeSlot();
    if (slot >= 0 && slot < HOTBAR.length) game.slot = slot;
    const wheel = input.takeWheel();
    if (wheel !== 0) game.slot = (game.slot + wheel + HOTBAR.length * 3) % HOTBAR.length;
    while (accumulator >= STEP) {
      step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(game, game.stagedMouse ?? input.mouse, game.save);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.mode === 'play') game.mode = 'paused';
  });
  requestAnimationFrame(frame);
}

// A handle for the browser console and for tests; nothing in the game reads it back.
window.__graviflip = game;

if (shot) runShot(shot);
else runGame();
