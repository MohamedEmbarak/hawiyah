#!/usr/bin/env node
// Moves the pages of docs/unreleased/ into docs/, their entries into components.json
// and the changes of the lead's lists into the lists, once the version that they
// describe is published. The lead then renews the pins of the changed lists in
// scripts/test/lead-lists.test.mjs:
//
//   node scripts/unreleased/promote.mjs
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { draftFiles, stageDrafts } from './drafts.mjs';

/** A difference of the coming version cites "CHANGELOG.md, Unreleased, Known defects"; with the release that section has its number. */
function numberSources(repoDir) {
  const file = join(repoDir, 'guide', 'scripts', 'equivalence', 'known-differences.json');
  if (!existsSync(file)) return;
  const text = readFileSync(file, 'utf8'), waiting = 'CHANGELOG.md, Unreleased, Known defects: ';
  if (!text.includes(waiting)) return;
  const version = JSON.parse(readFileSync(join(repoDir, 'guide', 'package.json'), 'utf8')).dependencies['@hawiyah/styles'];
  writeFileSync(file, text.replaceAll(waiting, `CHANGELOG.md, ${version}, Known defects in ${version}: `));
}

export function promote(repoDir) {
  const { files, entryFiles, lists } = draftFiles(repoDir);
  const keys = stageDrafts(repoDir, repoDir);
  numberSources(repoDir);
  for (const file of [...[...files, ...lists].map(({ from }) => from), ...entryFiles]) rmSync(join(repoDir, file));
  return keys;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const guideDir = fileURLToPath(new URL('../..', import.meta.url));
  const keys = promote(resolve(guideDir, '..'));
  console.log(keys.length ? `promoted ${keys.length} pages: ${keys.join(', ')}` : 'docs/unreleased has no page to promote');
}
