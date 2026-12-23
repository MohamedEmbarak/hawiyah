import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { sheet, sheets } from './cascade.js';

const src = resolve(import.meta.dirname, '../src/components');
/** The classes of the markup that the header comment of a stylesheet shows. */
const documented = (name: string) => [...new Set([.../^\/\*[\s\S]*?\*\//.exec(readFileSync(resolve(src, name), 'utf8'))![0].matchAll(/class="([^"]+)"/g)].flatMap(([, classes]) => classes!.split(' ')))];

it.each(['summary-list.css', 'confirmation-panel.css', 'step-progress.css', 'code-snippet.css', 'result-list.css', 'indicator.css', 'stat.css', 'timeline.css'])('[documented-markup] every class of the markup that %s shows in its header has a rule', name => {
  const css = sheets.map(sheet).join('\n'), classes = documented(name);
  expect(classes.length).toBeGreaterThan(4); expect(classes.filter(value => !new RegExp(`\\.${value}(?![\\w-])`).test(css))).toEqual([]);
});
