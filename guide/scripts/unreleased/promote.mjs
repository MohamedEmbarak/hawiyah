#!/usr/bin/env node
// Moves the pages of docs/unreleased/ into docs/ and their entries into
// components.json, once the version that they describe is published:
//
//   node scripts/unreleased/promote.mjs
import { rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { draftFiles, stageDrafts } from './drafts.mjs';

export function promote(repoDir) {
  const { files, entryFiles } = draftFiles(repoDir);
  const keys = stageDrafts(repoDir, repoDir);
  for (const file of [...files.map(({ from }) => from), ...entryFiles]) rmSync(join(repoDir, file));
  return keys;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const guideDir = fileURLToPath(new URL('../..', import.meta.url));
  const keys = promote(resolve(guideDir, '..'));
  console.log(keys.length ? `promoted ${keys.length} pages: ${keys.join(', ')}` : 'docs/unreleased has no page to promote');
}
