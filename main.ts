// main.ts — the grader entrypoint. It copies the game and its screenshots
// into the output directory and writes the dossier the judges read.
// Pure file work, no network, no clocks: run it twice and the bytes match.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The grader mounts the output directory: create it only if it is missing,
// never delete it.
if (!existsSync(out)) mkdirSync(out, { recursive: true });

cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

writeFileSync(join(out, 'dossier.json'), dossier);

// Verify the output before declaring success: a silent partial copy is
// worse than a loud failure, and the grader's run must not hide one.
if (!existsSync(join(out, 'game', 'index.html'))) {
  throw new Error('main.ts: game/index.html missing from output');
}
const shots = readdirSync(join(out, 'screenshots')).filter((f) => /\.(png|jpe?g)$/i.test(f));
if (shots.length === 0) {
  throw new Error('main.ts: no screenshots in output');
}
console.log('Pale Signal: ' + shots.length + ' screenshots, dossier ' + dossier.length + ' bytes');
