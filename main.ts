// STELLAR DRIFT — the hand-in program (Node 22, standard library only).
//
// The game is this directory's game/ folder: plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library, no network
// request). This program copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library.
//
// The output folder itself is never removed — the grader mounts it, so only its
// contents are cleared before the copy, which also keeps two runs byte-identical.
// Every file written is set to mode 0644 (directories 0755), so the grader, which
// runs as another user, can read them.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { createHash } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';
import { clearContents, normalizeModes } from './output.ts';
import { listRefusals } from './refusals.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this bounty: only text_max_bytes shapes the bytes;
// the others refuse an entry the scorer would refuse.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

clearContents(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
const gameStats = normalizeModes(join(out, 'game'));
normalizeModes(join(out, 'screenshots'));

let dossier: Uint8Array;
try {
  dossier = buildDossier(out, CAPS);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const refusals = listRefusals(out, CAPS);
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry:');
  for (const line of refusals) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
  process.exit(1);
}

writeFileSync(join(out, 'dossier.json'), dossier);
chmodSync(join(out, 'dossier.json'), 0o644);
const sha = createHash('sha256').update(dossier).digest('hex');
console.log(`game/: ${gameStats.files} files, ${gameStats.bytes} bytes`);
console.log(`dossier.json: ${dossier.length} bytes, sha256 ${sha}`);
