// Draws one picture of the example story: proof that everything works.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..', '..'), ex = fs.readdirSync(path.join(root, 'My Cartoons')).find(d => d.startsWith('Example')) ;
if (!ex) { console.log('No example story here, so the test picture is skipped.'); process.exit(0); }
const r = spawnSync(process.execPath, [path.join(root, 'engine', 'cartoon.mjs'), 'board', ex, '4'], {stdio: ['ignore', 'ignore', 'inherit'], cwd: root});
if (r.status === 0) console.log('The test picture works.'); process.exit(r.status ?? 1);
