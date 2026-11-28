// Original pixel art for every block, drawn in code at 16 by 16 and scaled up on screen: grass with
// blades, banded dirt, cracked stone, bark, leaves, glowing ore and crystals, bedrock, cloud blocks.
// Nothing is loaded; the textures are painted from each block's palette when the game boots.
import { AIR, BLOCKS, createRandom } from './world.js';

const SIZE = 16;
const VARIANTS = 3;

function paintStone(g, rnd, base) {
  const p = base.palette;
  g.fillStyle = p[2];
  g.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 46; i += 1) {
    g.fillStyle = p[Math.floor(rnd() * p.length)];
    g.fillRect(Math.floor(rnd() * SIZE), Math.floor(rnd() * SIZE), rnd() > 0.8 ? 2 : 1, 1);
  }
  for (let i = 0; i < 3; i += 1) {
    g.fillStyle = p[4];
    const x = Math.floor(rnd() * (SIZE - 4));
    const y = Math.floor(rnd() * (SIZE - 3));
    g.fillRect(x, y, 3, 1);
    g.fillRect(x + 1, y + 1, 2, 1);
  }
}

function paintDirt(g, rnd, base) {
  const p = base.palette;
  g.fillStyle = p[2];
  g.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 52; i += 1) {
    g.fillStyle = p[Math.floor(rnd() * p.length)];
    const s = rnd() > 0.78 ? 2 : 1;
    g.fillRect(Math.floor(rnd() * (SIZE - s + 1)), Math.floor(rnd() * SIZE), s, s);
  }
}

function paintGrass(g, rnd) {
  paintDirt(g, rnd, BLOCKS[2]);
  const p = BLOCKS[1].palette;
  g.fillStyle = p[1];
  g.fillRect(0, 0, SIZE, 5);
  for (let x = 0; x < SIZE; x += 1) {
    g.fillStyle = rnd() > 0.5 ? p[2] : p[1];
    const height = 3 + Math.floor(rnd() * 3);
    g.fillRect(x, 0, 1, height);
  }
  for (let i = 0; i < 10; i += 1) {
    g.fillStyle = p[2];
    g.fillRect(Math.floor(rnd() * SIZE), 3 + Math.floor(rnd() * 2), 1, 1);
  }
}

function paintWood(g, rnd) {
  const p = BLOCKS[4].palette;
  g.fillStyle = p[1];
  g.fillRect(0, 0, SIZE, SIZE);
  for (let x = 0; x < SIZE; x += 1) {
    const shade = p[Math.floor(rnd() * 3)];
    g.fillStyle = shade;
    g.fillRect(x, 0, 1, SIZE);
    if (rnd() > 0.6) {
      g.fillStyle = p[0];
      g.fillRect(x, Math.floor(rnd() * SIZE), 1, 2 + Math.floor(rnd() * 4));
    }
  }
  g.fillStyle = p[4];
  g.fillRect(4, 5, 3, 2);
  g.fillStyle = p[3];
  g.fillRect(4, 5, 2, 1);
}

function paintLeaves(g, rnd) {
  const p = BLOCKS[5].palette;
  g.fillStyle = p[2];
  g.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 60; i += 1) {
    g.fillStyle = p[Math.floor(rnd() * p.length)];
    g.fillRect(Math.floor(rnd() * SIZE), Math.floor(rnd() * SIZE), 1, 1);
  }
  for (let i = 0; i < 7; i += 1) {
    g.fillStyle = p[0];
    g.fillRect(Math.floor(rnd() * (SIZE - 1)), Math.floor(rnd() * (SIZE - 1)), 2, 1);
  }
  g.fillStyle = p[3];
  g.fillRect(2, 2, 2, 1);
  g.fillRect(10, 8, 1, 2);
}

function paintOre(g, rnd, id) {
  paintStone(g, rnd, BLOCKS[3]);
  const p = BLOCKS[id].palette;
  const nodes = [[3, 4], [9, 6], [6, 11], [11, 12], [12, 3]];
  for (const [nx, ny] of nodes) {
    if (rnd() > 0.72) continue;
    g.fillStyle = p[1];
    g.fillRect(nx - 1, ny - 1, 3, 3);
    g.fillStyle = p[2];
    g.fillRect(nx - 1, ny - 1, 2, 2);
    g.fillStyle = p[3];
    g.fillRect(nx, ny, 1, 1);
  }
}

function paintCrystal(g, rnd) {
  paintStone(g, rnd, BLOCKS[3]);
  const p = BLOCKS[8].palette;
  const shards = [[4, 11, 3], [10, 12, 4], [8, 6, 3], [12, 4, 2]];
  for (const [x, y, len] of shards) {
    for (let i = 0; i < len; i += 1) {
      g.fillStyle = i < len - 1 ? p[2] : p[3];
      g.fillRect(x + (i % 2 === 0 ? 0 : 1), y - i, 2, 1);
    }
    g.fillStyle = p[3];
    g.fillRect(x, y - len + 1, 2, 1);
    g.fillStyle = p[1];
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = p[3];
  g.fillRect(2, 2, 1, 1);
}

function paintFruit(g, rnd) {
  paintStone(g, rnd, BLOCKS[3]);
  const p = BLOCKS[9].palette;
  for (const [x, y] of [[4, 4], [9, 3], [7, 9], [12, 10], [3, 11]]) {
    g.fillStyle = p[1];
    g.fillRect(x - 1, y - 1, 4, 4);
    g.fillStyle = p[2];
    g.fillRect(x, y, 2, 2);
    g.fillStyle = p[3];
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = p[4];
  g.fillRect(7, 9, 1, 1);
  g.fillRect(4, 4, 1, 1);
}

function paintStar(g, rnd) {
  paintStone(g, rnd, BLOCKS[3]);
  const p = BLOCKS[12].palette;
  // A small four-pointed sparkle, cut into the stone.
  g.fillStyle = p[1];
  g.fillRect(6, 2, 4, 12);
  g.fillRect(2, 6, 12, 4);
  g.fillStyle = p[2];
  g.fillRect(7, 4, 2, 8);
  g.fillRect(4, 7, 8, 2);
  g.fillStyle = p[3];
  g.fillRect(7, 6, 2, 2);
  g.fillRect(6, 7, 1, 1);
  g.fillStyle = p[4];
  g.fillRect(3, 3, 1, 1);
  g.fillRect(11, 12, 1, 1);
}

function paintBedrock(g, rnd) {
  const p = BLOCKS[10].palette;
  g.fillStyle = p[1];
  g.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 26; i += 1) {
    g.fillStyle = p[Math.floor(rnd() * 3)];
    const s = 1 + Math.floor(rnd() * 3);
    g.fillRect(Math.floor(rnd() * (SIZE - s)), Math.floor(rnd() * (SIZE - s)), s, s);
  }
  g.fillStyle = p[4];
  g.fillRect(2, 6, 6, 1);
  g.fillRect(9, 11, 4, 1);
  g.fillRect(5, 2, 1, 5);
}

function paintCloud(g, rnd) {
  const p = BLOCKS[11].palette;
  g.fillStyle = p[2];
  g.fillRect(0, 0, SIZE, SIZE);
  g.fillStyle = p[3];
  g.fillRect(2, 2, 7, 4);
  g.fillRect(7, 4, 7, 4);
  g.fillRect(4, 8, 8, 3);
  g.fillStyle = p[4];
  for (let i = 0; i < 12; i += 1) g.fillRect(Math.floor(rnd() * SIZE), Math.floor(rnd() * SIZE), 1, 1);
  g.fillStyle = p[1];
  g.fillRect(2, 12, 10, 2);
  g.fillRect(11, 8, 3, 3);
}

const painters = {
  [1]: paintGrass,
  [2]: (g, rnd) => paintDirt(g, rnd, BLOCKS[2]),
  [3]: (g, rnd) => paintStone(g, rnd, BLOCKS[3]),
  [4]: paintWood,
  [5]: paintLeaves,
  [6]: (g, rnd) => paintOre(g, rnd, 6),
  [7]: (g, rnd) => paintOre(g, rnd, 7),
  [8]: paintCrystal,
  [9]: paintFruit,
  [10]: paintBedrock,
  [11]: paintCloud,
  [12]: paintStar,
};

/** Build every block's texture variants once; `draw` blits one. */
export function createTextures() {
  const map = new Map();
  for (const id of Object.keys(painters).map(Number)) {
    const variants = [];
    for (let v = 0; v < VARIANTS; v += 1) {
      const canvas = document.createElement('canvas');
      canvas.width = SIZE;
      canvas.height = SIZE;
      const g = canvas.getContext('2d');
      painters[id](g, createRandom(id * 7919 + v * 104729 + 17));
      variants.push(canvas);
    }
    map.set(id, variants);
  }

  function get(id, variant = 0) {
    const list = map.get(id);
    if (!list) return null;
    return list[variant % list.length];
  }

  function draw(ctx, id, px, py, size, variant = 0, flipY = false) {
    if (id === AIR) return;
    const texture = get(id, variant);
    if (!texture) return;
    if (flipY) {
      ctx.save();
      ctx.translate(px, py + size);
      ctx.scale(1, -1);
      ctx.drawImage(texture, 0, 0, size, size);
      ctx.restore();
    } else ctx.drawImage(texture, px, py, size, size);
  }

  return { get, draw, variants: VARIANTS };
}
