#!/usr/bin/env node
// Checks the component pages of docs/unreleased/components/ against the packages
// of the working tree, without a build of the guide:
//
//   npm run check:unreleased -- [<id> …]
//
// Needs 'pnpm build:packages' at the repository root and 'npm ci' in guide/. The
// repository is copied to .artifacts/unreleased/ with the drafts in place; the copy
// uses the built packages of the working tree and the other modules of guide/. Each
// page then runs check:page --static: content, glossary, the examples of the four
// frameworks and the API tables. The comparison in a browser is left to the preview
// build of the pull request.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, unlinkSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NAMES, copyGuide, copyRepositoryFiles, repositoryFiles } from '../preview/build-preview.mjs';
import { stageDrafts } from './drafts.mjs';

const guideDir = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const repoDir = resolve(guideDir, '..');

/** Links the modules of guide/ into the copy; a scope directory is made so that @hawiyah can hold the working tree's packages. */
export function linkModules(source, target, link = (from, to) => symlinkSync(from, to, 'junction')) {
  mkdirSync(target, { recursive: true });
  for (const name of readdirSync(source)) {
    if (name === '@hawiyah' || name.startsWith('.')) continue;
    link(join(source, name), join(target, name));
  }
}

/** Copies the published files of the seven built packages. */
export function copyPackages(target) {
  for (const name of NAMES) {
    const from = join(repoDir, 'packages', name);
    if (!existsSync(join(from, 'dist'))) throw new Error(`packages/${name}/dist does not exist; run pnpm build:packages first`);
    const { files } = JSON.parse(readFileSync(join(from, 'package.json'), 'utf8'));
    for (const file of ['package.json', ...files]) if (existsSync(join(from, file))) cpSync(join(from, file), join(target, name, file), { recursive: true });
  }
}

function main(argv) {
  const root = join(repoDir, '.artifacts', 'unreleased');
  if (!existsSync(join(guideDir, 'node_modules'))) throw new Error('guide/node_modules does not exist; run npm ci in guide/ first');
  // The links go first: removing the copy must never reach the modules they point at.
  const modules = join(root, 'guide', 'node_modules');
  if (existsSync(modules)) for (const name of readdirSync(modules)) if (name !== '@hawiyah') unlinkSync(join(modules, name));
  rmSync(root, { recursive: true, force: true });
  const listing = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: repoDir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (listing.status !== 0) throw new Error('git ls-files failed; the check needs a git working tree');
  copyRepositoryFiles(repoDir, root, repositoryFiles(listing.stdout, repoDir).filter((file) => !file.startsWith('apps/playground/src/generated/')));
  copyGuide(guideDir, join(root, 'guide'));
  const drafts = stageDrafts(repoDir, root);
  const unknown = argv.filter((id) => !drafts.includes(id));
  if (unknown.length) throw new Error(`docs/unreleased/components has no page ${unknown.join(', ')}; it has ${drafts.join(', ') || 'none'}`);
  linkModules(join(guideDir, 'node_modules'), modules);
  copyPackages(join(modules, '@hawiyah'));
  const failed = [];
  for (const id of argv.length ? argv : drafts) {
    const result = spawnSync(process.execPath, [join('scripts', 'check-page.mjs'), id, '--static'], { cwd: join(root, 'guide'), stdio: 'inherit' });
    if (result.status !== 0) failed.push(id);
  }
  console.log(failed.length ? `check:unreleased: ${failed.length} page(s) failed: ${failed.join(', ')}` : `check:unreleased: ${(argv.length ? argv : drafts).length} page(s) passed in ${relative(repoDir, root)}`);
  return failed.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.log(`check:unreleased: ${error.message}`);
    process.exitCode = 1;
  }
}
