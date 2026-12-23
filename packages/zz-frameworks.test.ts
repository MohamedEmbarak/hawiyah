// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';

it.each(['for name in react vue angular; do pnpm exec vite build --config "examples/$name/vite.config.ts"; done', 'pnpm exec playwright install --with-deps chromium', 'pnpm test:portals', 'node tests/browser/framework-calendars.mjs'])('%s', command => {
  let code = 0, out = '';
  try { out = execFileSync('bash', ['-c', command], { encoding: 'utf8', maxBuffer: 1e8, stdio: 'pipe', env: { ...process.env, NODE_ENV: undefined, VITEST: undefined } }); }
  catch (error) { const { status, stdout, stderr } = error as { status: number; stdout: string; stderr: string }; code = status || 1; out = `${stdout}\n${stderr}`; }
  expect(code, out.slice(-6000)).toBe(0);
}, 1_200_000);
