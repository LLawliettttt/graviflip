// The player: a little prospector box that walks, jumps and falls through the grid, whose gravity
// can point down or up, and who can reach a few tiles to mine and build.
import { REACH } from './world.js';
import { stepBody } from './physics.js';

const SPEED = 7.6;
const ACCEL = 78;
const AIR_ACCEL = 48;
const JUMP = 11.8;
/** A second jump is a little softer than the first, so the pair reads as one motion. */
const AIR_JUMP = 0.94;
const MAX_AIR_JUMPS = 1;
const GRAVITY = 30;
const MAX_FALL = 36;
const COYOTE = 0.09;

function approach(value, target, amount) {
  if (value < target) return Math.min(value + amount, target);
  return Math.max(value - amount, target);
}

export function createPlayer(world) {
  const body = {
    x: 0,
    y: 0,
    w: 0.84,
    h: 1.78,
    vx: 0,
    vy: 0,
    dir: 1,
    facing: 1,
    onGround: false,
    coyote: 0,
    stride: 0,
  };
  let airJumps = MAX_AIR_JUMPS;
  let jumpHeld = true;

  /** Put the player on the island their gravity pulls them onto, near column `x`. */
  function spawn(x = world.spawn.x, dir = body.dir) {
    const row = world.standRow(Math.max(1, Math.min(world.width - 2, Math.floor(x))), dir);
    body.dir = dir;
    body.x = row.x + 0.5 - body.w / 2;
    body.y = dir > 0 ? row.y - body.h - 0.01 : row.y + 0.01;
    body.vx = 0;
    body.vy = 0;
    body.onGround = false;
    body.coyote = 0;
    body.facing = 1;
    airJumps = MAX_AIR_JUMPS;
    jumpHeld = true;
    return row;
  }

  /** Reverse gravity in place: the player is now pulled the other way and will fall to that island. */
  function flip() {
    body.dir *= -1;
    body.vx *= 0.55;
    body.vy = 0;
    body.onGround = false;
    body.coyote = 0;
    // Turning the world over hands the player a fresh mid-air jump to steer with.
    airJumps = MAX_AIR_JUMPS;
    jumpHeld = true;
  }

  /**
   * Advance one step. `move` is -1, 0 or 1; `jump` is whether the jump control is held. A press (a
   * fresh hold, not the key staying down) jumps off the ground, or once more in mid-air. Returns
   * the faces hit plus which jump went off, for the sound.
   */
  function update(dt, move, jump) {
    const accel = body.onGround ? ACCEL : AIR_ACCEL;
    body.vx = approach(body.vx, move * SPEED, accel * dt);
    if (move !== 0) body.facing = move;

    const pressed = jump && !jumpHeld;
    jumpHeld = jump;
    let jumped = null;
    if (pressed && (body.onGround || body.coyote > 0)) {
      body.vy = -body.dir * JUMP;
      body.onGround = false;
      body.coyote = 0;
      jumped = 'ground';
    } else if (pressed && airJumps > 0) {
      airJumps -= 1;
      body.vy = -body.dir * JUMP * AIR_JUMP;
      jumped = 'air';
    }

    body.vy = Math.max(-MAX_FALL, Math.min(MAX_FALL, body.vy + GRAVITY * body.dir * dt));
    const hit = stepBody(world, body, dt);

    const landed = body.dir > 0 ? hit.ground : hit.ceiling;
    body.onGround = landed;
    if (landed) airJumps = MAX_AIR_JUMPS;
    body.coyote = landed ? COYOTE : Math.max(0, body.coyote - dt);
    if (Math.abs(body.vx) > 0.2 && body.onGround) body.stride += Math.abs(body.vx) * dt;
    return { ...hit, jumped };
  }

  /** Whether a cell's centre is within reach of the player's middle. */
  function reaches(cx, cy) {
    const mx = body.x + body.w / 2;
    const my = body.y + body.h / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= REACH;
  }

  /** Whether a cell would overlap the player's box (never build inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + body.w && cy + 1 > body.y && cy < body.y + body.h;
  }

  return { body, spawn, flip, update, reaches, overlaps };
}
