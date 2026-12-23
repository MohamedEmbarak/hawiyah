// guide/build-inputs.json is the single source of the repository paths the guide
// build reads: the sparse checkout of the guide workflow (in every job) must list
// exactly these paths (decision E-F).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { BUILD_INPUTS } from '../content/config.mjs';

const guideDir = fileURLToPath(new URL('../../', import.meta.url));
const workflow = parse(readFileSync(join(guideDir, '..', '.github', 'workflows', 'guide.yml'), 'utf8'));
const inputs = JSON.parse(readFileSync(join(guideDir, 'build-inputs.json'), 'utf8')).inputs;

describe('build inputs', () => {
  it('each input has a reason, and the guide and the docs are inputs', () => {
    for (const entry of inputs) expect(entry.reason.length, entry.path).toBeGreaterThan(10);
    expect(BUILD_INPUTS).toEqual(inputs.map((entry) => entry.path));
    expect(BUILD_INPUTS).toEqual(expect.arrayContaining(['guide/', 'docs/', '.github/workflows/guide.yml']));
  });

  it('guide.yml starts by hand only: this guide is not deployed', () => {
    expect(Object.keys(workflow.on)).toEqual(['workflow_dispatch']);
  });

  it('every job of guide.yml checks out the list sparsely and fails when the package sources are present', () => {
    const jobs = Object.entries(workflow.jobs);
    expect(jobs.length).toBeGreaterThan(1);
    for (const [name, job] of jobs) {
      const checkouts = job.steps.filter((step) => typeof step.uses === 'string' && step.uses.startsWith('actions/checkout@'));
      expect(checkouts.length, name).toBe(1);
      const [checkout] = checkouts;
      expect(checkout.with['sparse-checkout-cone-mode'], name).toBe(false);
      const sparse = checkout.with['sparse-checkout'].split('\n').map((line) => line.trim()).filter(Boolean);
      expect(sparse, name).toEqual(BUILD_INPUTS.map((path) => `/${path}`));
      // Right after the checkout, before anything else runs.
      const absent = job.steps[job.steps.indexOf(checkout) + 1];
      expect(absent.name, name).toBe('The package sources are absent');
      for (const dir of ['packages', 'apps', 'examples']) expect(absent.run, name).toContain(dir);
      expect(absent.run, name).toContain('exit 1');
    }
  });
});
