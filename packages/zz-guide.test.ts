// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';

const run = (command: string, args: string[]) => {
  try { return { code: 0, out: execFileSync(command, args, { cwd: 'guide', encoding: 'utf8', maxBuffer: 1e8, stdio: 'pipe' }) }; }
  catch (error) { const { status, stdout, stderr } = error as { status: number; stdout: string; stderr: string }; return { code: status, out: `${stdout}\n${stderr}` }; }
};

it('checks the waiting guide', () => {
  const install = run('npm', ['ci', '--no-audit', '--no-fund']); expect(install.code, install.out.slice(-1500)).toBe(0);
  const check = run('npm', ['run', 'check:unreleased', '--', 'guide:extending', 'guide:theming']); expect(check.code, check.out.slice(-7000)).toBe(0);
}, 1_200_000);
