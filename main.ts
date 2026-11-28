// Graviflip's hand-in program (Node 22, standard library only).
//
// The game is game/: plain static files a desktop browser opens offline, with no build step and no
// network request. This program copies game/ and screenshots/ beside it into the output directory
// (/output under the grader, or MAKEFUN_OUTPUT_DIR when run by hand) and writes dossier.json from
// them with make.fun's vendored dossier library, under the scorer's own caps.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Play it locally with `node serve.ts` and open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repo = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(output, { recursive: true });

for (const folder of ['game', 'screenshots']) {
  const source = join(repo, folder);
  const target = join(output, folder);
  rmSync(target, { recursive: true, force: true });
  if (existsSync(source)) cpSync(source, target, { recursive: true });
}

const dossier = buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(output, 'dossier.json'), dossier);
console.log(`Graviflip handed in: ${dossier.length} bytes of dossier in ${output}`);
