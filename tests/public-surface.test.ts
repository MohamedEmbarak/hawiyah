// @vitest-environment node
// Every name that an application can import stays for a whole major version, so a change of the list has to be seen in
// review. The list is public-surface.txt; types are not in it. packages/{react,vue,angular} hold tests of their types.
import '@angular/compiler';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, it } from 'vitest';

const packages = ['tokens', 'styles', 'core', 'vanilla', 'react', 'vue', 'angular'];
const intro = `The entry points of the packages and the names each exports at run time.
tests/public-surface.test.ts compares this file with the builds. After an intended change, build the package and run:
pnpm exec vitest run tests/public-surface.test.ts -u`;

it('[SURFACE-01] the packages export the names of public-surface.txt', async () => {
  const lines: string[] = [intro];
  for (const name of packages) {
    const directory = resolve('packages', name), { exports } = JSON.parse(readFileSync(resolve(directory, 'package.json'), 'utf8')) as { exports: Record<string, string | { import?: string; default?: string }> };
    lines.push('', `@hawiyah/${name}`);
    for (const [entry, target] of Object.entries(exports).sort(([a], [b]) => a < b ? -1 : 1)) {
      if (entry === './internal') { lines.push(`  ${entry} (for the adapters of the same version; its names are not part of the promise)`); continue; }
      const module = typeof target === 'string' ? undefined : target.import ?? target.default;
      lines.push(`  ${entry}`); if (!module) continue;
      const names = Object.keys(await import(/* @vite-ignore */ pathToFileURL(resolve(directory, module)).href) as object).sort();
      expect(names, `${name} ${entry}`).not.toEqual([]); lines.push(...names.map(exported => `    ${exported}`));
    }
  }
  await expect(`${lines.join('\n')}\n`).toMatchFileSnapshot('public-surface.txt');
}, 120_000);
