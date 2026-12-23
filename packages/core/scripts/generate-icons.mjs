// Writes packages/core/src/icon-names.ts from the artwork of @hawiyah/styles, so that the type IconName holds each packaged
// icon and no other. scripts/build.mjs runs it before core is built; the file it writes is committed.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const assets = new URL('../../styles/src/assets/', import.meta.url);
const { icons } = JSON.parse(readFileSync(new URL('icons/provenance.json', assets), 'utf8'));
const files = readdirSync(new URL('icons/', assets)).filter((file) => file.endsWith('.svg')).map((file) => file.slice(0, -4));
const recorded = icons.map(({ name }) => name);
const wrong = [...files.filter((name) => !recorded.includes(name)).map((name) => `${name} has no entry`), ...recorded.filter((name) => !files.includes(name)).map((name) => `${name} has no file`)];
if (wrong.length) throw new Error(`packages/styles/src/assets/icons: the files and provenance.json differ: ${wrong.join(', ')}`);

// The sign of the riyal is drawn from its font, so its file stands beside the set (riyal.css).
const names = [...files, 'saudi-riyal'].sort();
const directional = icons.filter(({ directionalOptIn }) => directionalOptIn).map(({ name }) => name).sort();
writeFileSync(new URL('../src/icon-names.ts', import.meta.url), `// Written by packages/core/scripts/generate-icons.mjs from the artwork in packages/styles/src/assets. Do not edit it.

/** The icons that @hawiyah/styles packages. Each has a file, and a rule in icons.css or riyal.css. */
export type PackagedIconName =
${names.map((name) => `  | '${name}'`).join('\n')};

/** The arrows that turn in a right-to-left page: \`directionalOptIn\` in the provenance record of the artwork. */
export const directionalIcons: readonly string[] = [${directional.map((name) => `'${name}'`).join(', ')}];
`);
