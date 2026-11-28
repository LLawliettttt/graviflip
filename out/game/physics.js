// Collision and falling: an axis-aligned body moving through the block grid, stopped a tile face at
// a time, plus the checks for the void beyond the islands and for where a block may be placed.
import { WORLD } from './world.js';

const EPS = 1e-4;

/** Whether an axis-aligned box overlaps any solid cell. */
export function boxHitsSolid(world, x, y, w, h) {
  const x0 = Math.floor(x);
  const x1 = Math.floor(x + w - EPS);
  const y0 = Math.floor(y);
  const y1 = Math.floor(y + h - EPS);
  for (let cy = y0; cy <= y1; cy += 1) {
    for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
  }
  return false;
}

/**
 * Move `body` (tiles, tiles per second) by its velocity for `dt`, resolving each axis against the
 * grid. Returns which faces it landed on: `ground` below, `ceiling` above, `wall` to a side.
 */
export function stepBody(world, body, dt) {
  const hit = { ground: false, ceiling: false, wall: false };

  const nx = body.x + body.vx * dt;
  if (boxHitsSolid(world, nx, body.y, body.w, body.h)) {
    body.vx = 0;
    hit.wall = true;
  } else body.x = nx;

  const ny = body.y + body.vy * dt;
  if (boxHitsSolid(world, body.x, ny, body.w, body.h)) {
    if (body.vy > 0) {
      body.y = Math.floor(ny + body.h) - body.h - EPS;
      hit.ground = true;
    } else if (body.vy < 0) {
      body.y = Math.floor(ny) + 1 + EPS;
      hit.ceiling = true;
    }
    body.vy = 0;
  } else body.y = ny;

  return hit;
}

/** Whether the body has fallen clear of both islands and into the sky beyond them. */
export function inVoid(world, body) {
  const cx = body.x + body.w / 2;
  const cy = body.y + body.h / 2;
  return cy < WORLD.voidTop || cy > WORLD.voidBottom || cx < -2 || cx > world.width + 2;
}

/** Whether a cell has a solid neighbour: blocks are placed against something, never in empty sky. */
export function touchesSolid(world, x, y) {
  return world.solid(x - 1, y) || world.solid(x + 1, y) || world.solid(x, y - 1) || world.solid(x, y + 1);
}
