// The block world of Graviflip: a floating island, a mirrored island above it, the void between,
// the block kinds, and generation from a seed. Tiles are the unit of length; one tile is TILE pixels.

/** One tile on screen, in pixels. */
export const TILE = 32;
/** The drawing surface, in pixels; the canvas is scaled to fit the window. */
export const VIEW = { width: 1280, height: 720 };
/** The sky world, in tiles. The islands live inside it with room to fall past their edges. */
export const WORLD = {
  width: 104,
  height: 78,
  center: 52,
  halfWidth: 35,
  groundTop: 45,
  ceilingUnder: 29,
  /** Falling past these rows is falling into the void. */
  voidTop: 5,
  voidBottom: 74,
};
/** Gravity reverses every this many seconds at the start; the last few flash a warning. */
export const FLIP_PERIOD = 20;
/** Each sky crystal pulled shortens the wait by this much, down to FLIP_MIN_PERIOD. */
export const FLIP_STEP = 2;
export const FLIP_MIN_PERIOD = 12;
export const FLIP_WARNING = 3;
/** The shortest flip period the clock can reach once every crystal is in. */
export function flipPeriodFor(crystals) {
  return Math.max(FLIP_MIN_PERIOD, FLIP_PERIOD - FLIP_STEP * Math.max(0, crystals));
}
export const GOAL_CRYSTALS = 6;
/** How many star shards are buried in a world, and what each is worth. */
export const STAR_COUNT = 3;
export const STAR_SCORE = 300;
export const MAX_HEARTS = 3;
/** How far, in tiles, the player reaches to mine or build. */
export const REACH = 5.4;

export const AIR = 0;
export const GRASS = 1;
export const DIRT = 2;
export const STONE = 3;
export const WOOD = 4;
export const LEAVES = 5;
export const COAL = 6;
export const IRON = 7;
export const CRYSTAL = 8;
export const FRUIT = 9;
export const BEDROCK = 10;
export const CLOUD = 11;
export const STAR = 12;

/**
 * Every block kind: its name, whether it stops the player, its pixel palette (from dark to light),
 * what it drops when mined, and whether it glows. `null` drops mean the block is scenery only.
 */
export const BLOCKS = [
  { name: 'air', solid: false, palette: [], drop: null },
  { name: 'grass', solid: true, palette: ['#3f6b26', '#5c8f34', '#79b045', '#8a5a36', '#6d4629', '#a97a4d'], drop: DIRT },
  { name: 'dirt', solid: true, palette: ['#5f3d24', '#7c5130', '#8f6039', '#a97a4d', '#6d4629'], drop: DIRT },
  { name: 'stone', solid: true, palette: ['#5b6068', '#6e747d', '#808893', '#939ba6', '#4b4f57'], drop: STONE },
  { name: 'wood', solid: true, palette: ['#5a3a22', '#7b4f2c', '#956335', '#b07b45', '#4a2f1b'], drop: WOOD },
  { name: 'leaves', solid: true, palette: ['#2e6b38', '#3d8445', '#4f9d53', '#64b564', '#245a2f'], drop: LEAVES },
  { name: 'coal', solid: true, palette: ['#22242a', '#33363d', '#4a4e57', '#6b707a', '#1a1b20'], drop: COAL, glow: '#ffb45a' },
  { name: 'iron', solid: true, palette: ['#6a5a4c', '#93775f', '#c39d78', '#e2c29a', '#4e4238'], drop: IRON, glow: '#ffcf9a' },
  { name: 'crystal', solid: true, palette: ['#123d52', '#176079', '#27a6bd', '#7bf0ff', '#0c2d3d'], drop: null, glow: '#7bf0ff' },
  { name: 'fruit', solid: true, palette: ['#3a1c3f', '#5f2a55', '#a6316f', '#ff7ab8', '#ffc4e2'], drop: null, glow: '#ff6fb5' },
  { name: 'bedrock', solid: true, palette: ['#1d2026', '#2b2f37', '#3b4049', '#31353d', '#14161a'], drop: null },
  { name: 'cloud', solid: true, palette: ['#8fa9c9', '#b7cbe4', '#d6e4f4', '#f2f7ff', '#9fb6d2'], drop: CLOUD, glow: '#dff2ff' },
  { name: 'star shard', solid: true, palette: ['#5a4416', '#b0801f', '#ffd166', '#fff4c2', '#2c210b'], drop: null, glow: '#ffe9a0' },
];

/**
 * The loose blocks: dig the cell under one and it drops into the hole like sand, in whichever
 * direction gravity currently points. Bedrock, crystals, flip fruit, grass and star shards hold.
 */
export const FALLING_BLOCKS = new Set([DIRT, STONE, WOOD, LEAVES, COAL, IRON, CLOUD]);

/** The blocks the player can place, in hotbar order (keys 1 to 6 and the wheel). */
export const HOTBAR = [DIRT, STONE, WOOD, LEAVES, COAL, CLOUD];
/** What the player starts carrying, enough to bridge a little before the first harvest. */
export const STARTING_BLOCKS = { [DIRT]: 15, [STONE]: 9, [WOOD]: 6, [LEAVES]: 8, [COAL]: 3, [CLOUD]: 5 };

/** A small seeded random number generator (mulberry32): one seed, one identical world. */
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 1D value noise over a 256-value table, for hills and ragged island edges. */
function createNoise(seed) {
  const random = createRandom(seed);
  const table = new Float32Array(256);
  for (let i = 0; i < 256; i += 1) table[i] = random();
  return function noise(x) {
    const i = Math.floor(x);
    const f = x - i;
    const t = f * f * (3 - 2 * f);
    const a = table[((i % 256) + 256) % 256];
    const b = table[(((i + 1) % 256) + 256) % 256];
    return a + (b - a) * t;
  };
}

/**
 * Generate the world from `seed`: two lens-shaped islands of grass, dirt, stone and a bedrock rim,
 * trees on the ground and hanging under the ceiling, coal and iron veins, three sky crystals buried
 * in each island, and flip fruit growing only in the ceiling island's stone.
 */
export function createWorld(seed) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const groundTop = new Int16Array(w).fill(-1);
  const ceilingUnder = new Int16Array(w).fill(-1);
  const random = createRandom(seed);
  const noiseTop = createNoise(seed ^ 0x9e3779b9);
  const noiseEdge = createNoise(seed ^ 0x51ed270b);
  const noiseThick = createNoise(seed ^ 0x2545f491);
  const crystals = [];
  const fruits = [];
  const stars = [];
  const columns = [];

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const isStone = (x, y) => get(x, y) === STONE;

  /** A blob of `id` through stone, centred on a cell. */
  function vein(cx, cy, id, size) {
    const spots = [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [1, -1], [-1, 1]];
    const take = spots.sort(() => random() - 0.5).slice(0, size);
    for (const [dx, dy] of take) if (isStone(cx + dx, cy + dy)) set(cx + dx, cy + dy, id);
  }

  /** Choose a column with ground island, `bias` picking a part of its span (0..1). */
  function groundColumn(bias) {
    let first = -1;
    let last = -1;
    for (let x = 0; x < w; x += 1) {
      if (groundTop[x] >= 0) {
        if (first < 0) first = x;
        last = x;
      }
    }
    return Math.round(first + (last - first) * bias);
  }

  function ceilingColumn(bias) {
    let first = -1;
    let last = -1;
    for (let x = 0; x < w; x += 1) {
      if (ceilingUnder[x] >= 0) {
        if (first < 0) first = x;
        last = x;
      }
    }
    return Math.round(first + (last - first) * bias);
  }

  function generate() {
    cells.fill(AIR);
    crystals.length = 0;
    fruits.length = 0;
    stars.length = 0;
    columns.length = 0;

    for (let x = 0; x < w; x += 1) {
      groundTop[x] = -1;
      ceilingUnder[x] = -1;
      const dx = Math.abs(x - (w / 2 - 0.5));
      const edge = WORLD.halfWidth + (noiseEdge(x * 0.33) - 0.5) * 8;
      if (dx > edge) continue;
      const u = dx / edge;
      const thickness = Math.max(2, Math.round((1 - u * u) * 15 * (0.8 + 0.34 * noiseThick(x * 0.41))));

      const top = WORLD.groundTop + Math.round((noiseTop(x * 0.21) - 0.5) * 7);
      const bottom = top + thickness;
      groundTop[x] = top;
      columns.push(x);
      for (let y = top; y <= bottom; y += 1) set(x, y, STONE);
      set(x, top, GRASS);
      set(x, top + 1, DIRT);
      set(x, top + 2, DIRT);
      set(x, bottom, BEDROCK);
      if (thickness > 5) set(x, bottom - 1, BEDROCK);

      // The ceiling island is the ground island mirrored, with its own hills and the same thickness.
      const under = WORLD.ceilingUnder - Math.round((noiseTop(x * 0.21 + 47) - 0.5) * 7);
      const ctop = under - thickness;
      ceilingUnder[x] = under;
      for (let y = ctop; y <= under; y += 1) set(x, y, STONE);
      set(x, under, GRASS);
      set(x, under - 1, DIRT);
      set(x, under - 2, DIRT);
      set(x, ctop, BEDROCK);
      if (thickness > 5) set(x, ctop + 1, BEDROCK);
    }

    // Coal and iron veins in both islands.
    for (let i = 0; i < 34; i += 1) {
      const x = groundColumn(random());
      const top = groundTop[x];
      if (top < 0) continue;
      vein(x, top + 4 + Math.floor(random() * 8), i % 3 === 0 ? IRON : COAL, 3 + Math.floor(random() * 4));
    }
    for (let i = 0; i < 26; i += 1) {
      const x = ceilingColumn(random());
      if (ceilingUnder[x] < 0) continue;
      vein(x, ceilingUnder[x] - 4 - Math.floor(random() * 8), i % 3 === 0 ? IRON : COAL, 3 + Math.floor(random() * 4));
    }

    // Three sky crystals low in the ground island, three high in the ceiling island. The random
    // attempts find a natural spot; the sweep after them guarantees a winnable world even when a
    // thin island leaves a bias column with no room.
    function placeCrystal(ceiling, bias) {
      const column = ceiling ? ceilingColumn(bias) : groundColumn(bias);
      for (let attempt = 0; attempt < 24; attempt += 1) {
        const x = column + (attempt % 5) - 2;
        if (ceiling ? ceilingUnder[x] < 0 : groundTop[x] < 0) continue;
        const edgeRow = ceiling ? ceilingUnder[x] - 3 : groundTop[x] + 3;
        const y = ceiling
          ? edgeRow - Math.floor(random() * 9)
          : edgeRow + Math.floor(random() * 9);
        if (isStone(x, y) && solid(x, y + (ceiling ? -1 : 1))) {
          set(x, y, CRYSTAL);
          crystals.push([x, y]);
          return true;
        }
      }
      for (let x = 0; x < w; x += 1) {
        if (ceiling ? ceilingUnder[x] < 0 : groundTop[x] < 0) continue;
        for (let d = 3; d < 14; d += 1) {
          const y = ceiling ? ceilingUnder[x] - d : groundTop[x] + d;
          if (isStone(x, y) && solid(x, y + (ceiling ? -1 : 1))) {
            set(x, y, CRYSTAL);
            crystals.push([x, y]);
            return true;
          }
        }
      }
      return false;
    }

    for (const bias of [0.22, 0.5, 0.78]) placeCrystal(false, bias + (random() - 0.5) * 0.08);
    for (const bias of [0.22, 0.5, 0.78]) placeCrystal(true, bias + (random() - 0.5) * 0.08);

    // Flip fruit grows only in the ceiling island: the ore that makes the twist renewable.
    for (let i = 0; i < 6; i += 1) {
      const x = ceilingColumn(0.12 + random() * 0.76);
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const y = ceilingUnder[x] - 3 - Math.floor(random() * 6);
        if (isStone(x, y)) {
          set(x, y, FRUIT);
          fruits.push([x, y]);
          break;
        }
      }
    }

    // Trees on the ground, and upside-down trees hanging from the ceiling.
    for (let i = 0; i < 10; i += 1) {
      const x = groundColumn(0.1 + random() * 0.8);
      if (groundTop[x] < 0) continue;
      const base = groundTop[x];
      const tall = 3 + Math.floor(random() * 3);
      if (groundTop[x - 2] < 0 || groundTop[x + 2] < 0) continue;
      for (let k = 1; k <= tall; k += 1) set(x, base - k, WOOD);
      for (let dy = -2; dy <= 1; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          if (Math.abs(dx) === 2 && dy === 1) continue;
          if (get(x + dx, base - tall + dy) === AIR && random() > 0.12) set(x + dx, base - tall + dy, LEAVES);
        }
      }
    }
    for (let i = 0; i < 7; i += 1) {
      const x = ceilingColumn(0.12 + random() * 0.76);
      if (ceilingUnder[x] < 0) continue;
      if (ceilingUnder[x - 2] < 0 || ceilingUnder[x + 2] < 0) continue;
      const base = ceilingUnder[x];
      const tall = 3 + Math.floor(random() * 3);
      for (let k = 1; k <= tall; k += 1) set(x, base + k, WOOD);
      for (let dy = -1; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          if (Math.abs(dx) === 2 && dy === -1) continue;
          if (get(x + dx, base + tall + dy) === AIR && random() > 0.12) set(x + dx, base + tall + dy, LEAVES);
        }
      }
    }

    /**
     * Three star shards, buried in stone with no glow to give them away from the surface. They go
     * in last, after trees, so nothing grows over them.
     */
    function placeStar(ceiling, bias, depth) {
      const column = ceiling ? ceilingColumn(bias) : groundColumn(bias);
      for (let attempt = 0; attempt < 30; attempt += 1) {
        const x = column + (attempt % 7) - 3;
        if (ceiling ? ceilingUnder[x] < 0 : groundTop[x] < 0) continue;
        const base = ceiling ? ceilingUnder[x] - 3 : groundTop[x] + 3;
        const y = ceiling ? base - depth - (attempt % 3) : base + depth + (attempt % 3);
        if (isStone(x, y) && get(x, y - 1) !== STAR && get(x, y + 1) !== STAR) {
          set(x, y, STAR);
          stars.push([x, y]);
          return true;
        }
      }
      for (let x = 0; x < w; x += 1) {
        if (ceiling ? ceilingUnder[x] < 0 : groundTop[x] < 0) continue;
        for (let d = depth; d < 14; d += 1) {
          const y = ceiling ? ceilingUnder[x] - d : groundTop[x] + d;
          if (isStone(x, y) && get(x, y - 1) !== STAR && get(x, y + 1) !== STAR) {
            set(x, y, STAR);
            stars.push([x, y]);
            return true;
          }
        }
      }
      return false;
    }

    for (const [ceiling, bias, depth] of [[false, 0.34, 6], [true, 0.62, 5], [false, 0.72, 9]]) {
      placeStar(ceiling, bias + (random() - 0.5) * 0.1, depth);
    }
  }

  /** Dig a cell; returns the block that was there, or AIR when it cannot be dug. */
  function dig(x, y) {
    const id = get(x, y);
    if (id === AIR || id === BEDROCK) return AIR;
    set(x, y, AIR);
    return id;
  }

  /**
   * Let the loose blocks on the side gravity falls from drop into the cell just dug, the way sand
   * settles: each one falls until the stack rests on solid ground or bedrock. `dir` is the gravity
   * direction (+1 down, -1 up); `blocked` names cells the falling stack must not fill (the player).
   * Returns the moves made, so the caller can animate them. Mining does not call this itself:
   * main.js settles after a dig so it can also react to what moved.
   */
  function settleFalling(x, y, dir, blocked = null) {
    if (!inside(x, y) || get(x, y) !== AIR) return [];
    const step = -dir; // the side the loose blocks come from: the player's "above"
    const column = [];
    for (let i = 1; i < h; i += 1) {
      const cy = y + step * i;
      if (!inside(x, cy)) break;
      const id = get(x, cy);
      if (id === AIR) continue;
      if (!FALLING_BLOCKS.has(id)) break; // bedrock, crystal, fruit, grass and shards hold the stack
      column.push({ from: cy, id });
    }
    if (column.length === 0) return [];
    const moves = [];
    let target = y;
    for (const block of column) {
      if (blocked !== null && blocked(x, target)) break;
      moves.push({ id: block.id, from: block.from, to: target });
      target += step;
    }
    if (moves.length === 0) return [];
    for (const move of moves) set(x, move.from, AIR);
    for (const move of moves) set(x, move.to, move.id);
    return moves;
  }

  /** Place `id` in an empty cell; false when the cell is taken. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /**
   * The nearest standable surface in column `x` for gravity `dir`: a row for feet (1) or a row for the
   * head (-1). The scan starts at that island's face, never above it, so a spawn cannot land on a
   * hanging tree or on the far island.
   */
  function standRow(x, dir) {
    for (let step = 0; step < 16; step += 1) {
      const cx = x + step;
      if (dir > 0 && groundTop[cx] >= 0) {
        for (let y = groundTop[cx]; y < h; y += 1) if (solid(cx, y)) return { x: cx, y };
      }
      if (dir < 0 && ceilingUnder[cx] >= 0) {
        for (let y = ceilingUnder[cx]; y >= 0; y -= 1) if (solid(cx, y)) return { x: cx, y: y + 1 };
      }
      const cx2 = x - step;
      if (dir > 0 && groundTop[cx2] >= 0) {
        for (let y = groundTop[cx2]; y < h; y += 1) if (solid(cx2, y)) return { x: cx2, y };
      }
      if (dir < 0 && ceilingUnder[cx2] >= 0) {
        for (let y = ceilingUnder[cx2]; y >= 0; y -= 1) if (solid(cx2, y)) return { x: cx2, y: y + 1 };
      }
    }
    return { x: WORLD.center, y: dir > 0 ? WORLD.groundTop - 2 : WORLD.ceilingUnder + 2 };
  }

  generate();
  const centerColumn = Math.round(WORLD.center);
  const spawn = { x: centerColumn + 0.5, y: groundTop[centerColumn] - 0.2 };

  return {
    seed,
    width: w,
    height: h,
    cells,
    groundTop,
    ceilingUnder,
    columns,
    crystals,
    fruits,
    stars,
    spawn,
    get,
    set,
    solid,
    dig,
    place,
    settleFalling,
    standRow,
    generate,
  };
}
