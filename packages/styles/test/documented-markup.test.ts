import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { sheet } from './cascade.js';

const src = resolve(import.meta.dirname, '../src');
/** The classes of the markup that the header comment of a stylesheet shows. */
const documented = (name: string) => [...new Set([.../^\/\*[\s\S]*?\*\//.exec(readFileSync(resolve(src, name), 'utf8'))![0].matchAll(/class="([^"]+)"/g)].flatMap(([, classes]) => classes!.split(' ')))];

it.each(['summary-list.css', 'confirmation-panel.css', 'step-progress.css'])('[documented-markup] every class of the markup that %s shows in its header has a rule', name => {
  const css = readdirSync(src).filter(file => file.endsWith('.css')).map(sheet).join('\n'), classes = documented(name);
  expect(classes.length).toBeGreaterThan(5); expect(classes.filter(value => !new RegExp(`\\.${value}(?![\\w-])`).test(css))).toEqual([]);
});
