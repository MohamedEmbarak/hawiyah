// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { sheets } from './cascade';

const read = (name: string) => readFileSync(fileURLToPath(new URL(`../src/components/${name}`, import.meta.url)), 'utf8');
const rules = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const physical = /(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|text-align:\s*(?:left|right))\s*:/;

it('[rg-css][cg-css] both groups share one set of rules: logical properties, semantic tokens, and a reset of the native fieldset', () => {
  const css = [...rules(read('choice-control.css')).matchAll(/[^{}]*\.hw-(?:radio-group|checkbox-group|choice-list|choice-description)[^{}]*\{[^{}]*\}/g)].map(String).join('\n');
  expect(css).toContain(':is(.hw-radio-group, .hw-checkbox-group) { margin: 0; padding: 0; border: 0; }');
  expect(css).toContain("[data-orientation='horizontal'] > .hw-choice-list { display: flex; flex-wrap: wrap;");
  expect(css).not.toMatch(physical); expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  // The markup of a checkbox group is documented beside the rules.
  expect(read('choice-control.css')).toContain('<fieldset class="hw-field hw-checkbox-group"');
});
it('[rg-css][es-css] the groups and the error summary follow the rules they adjust, and prose.css is the last of the screen', () => {
  const choices = rules(read('choice-control.css'));
  expect(choices.indexOf(':is(.hw-radio-group, .hw-checkbox-group) {')).toBeGreaterThan(choices.indexOf('.hw-choice {'));
  expect(sheets.indexOf('error-summary.css')).toBeGreaterThan(sheets.indexOf('choice-control.css')); expect(sheets.slice(-2)).toEqual(['prose.css', 'print.css']);
});
