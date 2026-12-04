// Letterloom's hand-in program (Node 22, standard library only): it copies
// game/ and screenshots/ from beside this file into /output (or the directory
// named by MAKEFUN_OUTPUT_DIR) and writes /output/dossier.json with the
// vendored make.fun library, so the gate can rebuild the same dossier byte
// for byte. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Empty a directory's contents one entry at a time, never the directory itself. */
function emptyDir(dir: string): void {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

/** Copy a tree and make every copied file writable (cpSync keeps read-only modes). */
function copyWritable(src: string, dest: string): void {
  cpSync(src, dest, { recursive: true });
  const stack = [dest];
  while (stack.length > 0) {
    const current = stack.pop()!;
    const st = lstatSync(current);
    if (st.isDirectory()) {
      for (const name of readdirSync(current)) stack.push(join(current, name));
    } else if (st.isFile()) {
      chmodSync(current, st.mode | 0o200);
    }
  }
}

mkdirSync(outDir, { recursive: true });
emptyDir(outDir);
copyWritable(join(here, 'game'), join(outDir, 'game'));
if (existsSync(join(here, 'screenshots'))) {
  copyWritable(join(here, 'screenshots'), join(outDir, 'screenshots'));
}

try {
  writeFileSync(
    join(outDir, 'dossier.json'),
    buildDossier(outDir, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    }),
  );
  console.log(`Letterloom dossier written to ${join(outDir, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; name the likely cause plainly.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error('main.ts: check game/ (at most 993 files, 48 MiB, index.html at most 1 MiB), screenshots/ (3-4 images, each at most 256 KiB) and the dossier cap (1.5 MiB).');
  process.exitCode = 1;
}
