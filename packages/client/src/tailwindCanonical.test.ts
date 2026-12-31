import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, '../../..');
const scriptPath = path.join(repoRoot, 'scripts', 'check-tailwind-canonical.mjs');

test('packages/client/src uses only canonical Tailwind v4 classes', () => {
  try {
    const stdout = execFileSync(process.execPath, [scriptPath], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    assert.match(stdout, /0 warnings/);
  } catch (err) {
    const details =
      err instanceof Error && 'stdout' in err && 'stderr' in err
        ? `${String(err.stdout)}\n${String(err.stderr)}`
        : String(err);
    assert.fail(
      `Non-canonical Tailwind v4 classes detected.\n` +
        `Run: node scripts/check-tailwind-canonical.mjs --fix\n\n${details}`
    );
  }
});
