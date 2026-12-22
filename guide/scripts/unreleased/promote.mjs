#!/usr/bin/env node
// Moves the pages of docs/unreleased/components/ into docs/components/ and their
// entries into components.json, once the version that contains them is published:
//
//   node scripts/unreleased/promote.mjs
import { rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DRAFTS_DIR, stageDrafts } from './drafts.mjs';

export function promote(repoDir) {
  const ids = stageDrafts(repoDir, repoDir);
  for (const id of ids) for (const suffix of ['.json', '.md', '.ar.md']) rmSync(join(repoDir, DRAFTS_DIR, `${id}${suffix}`));
  return ids;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ids = promote(fileURLToPath(new URL('../../..', import.meta.url)));
  console.log(ids.length ? `promoted ${ids.length} component pages: ${ids.join(', ')}` : 'docs/unreleased/components has no page to promote');
}
