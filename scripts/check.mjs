// Quick sanity check for the Resuground static site. Not needed for deployment.
// Usage: node scripts/check.mjs
import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const jsDir = join(root, 'js');
let failed = false;

for (const f of readdirSync(jsDir).filter((f) => f.endsWith('.js'))) {
  try {
    execFileSync(process.execPath, ['--check', join(jsDir, f)], { stdio: 'pipe' });
    console.log(`syntax ok   js/${f}`);
  } catch (err) {
    failed = true;
    console.error(`syntax FAIL js/${f}\n${err.stderr}`);
  }
}

const { verify } = await import(join(jsDir, 'checker.js'));
const { runEval } = await import(join(jsDir, 'evaluate.js'));
const { EVAL_SET } = await import(join(jsDir, 'evalset.js'));
const { EXAMPLES } = await import(join(jsDir, 'examples.js'));

for (const ex of EXAMPLES) {
  const r = verify(ex.original, ex.rewritten);
  console.log(`example     ${ex.id.padEnd(9)} score=${String(r.score).padStart(3)}  flagged=[${r.unsupported.map((c) => c.text).join(', ')}]`);
}

const r = runEval(EVAL_SET);
console.log(`eval        cases=${r.cases} precision=${r.precision.toFixed(3)} recall=${r.recall.toFixed(3)} f1=${r.f1.toFixed(3)}`);

const clean = EXAMPLES.find((e) => e.id === 'clean');
if (clean && verify(clean.original, clean.rewritten).unsupported.length) {
  failed = true;
  console.error('clean example unexpectedly flagged');
}
console.log(failed ? 'resuground-site check: FAILED' : 'resuground-site check: all passed');
process.exit(failed ? 1 : 0);
