// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const read = (name: string) => readFileSync(fileURLToPath(new URL(`../src/${name}`, import.meta.url)), 'utf8');
const rules = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const physical = /(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|text-align:\s*(?:left|right))\s*:/;

it('[rg-css][cg-css] both groups share one set of rules: logical properties, semantic tokens, and a reset of the native fieldset', () => {
  const css = rules(read('radio-group.css'));
  expect(css).toContain(':is(.hw-radio-group, .hw-checkbox-group) { margin: 0; padding: 0; border: 0; }');
  expect(css).toContain("[data-orientation='horizontal'] > .hw-choice-list { display: flex; flex-wrap: wrap;");
  expect(css).not.toMatch(physical); expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  // The markup of a checkbox group is documented in its own file, which adds no rule.
  expect(read('checkbox-group.css')).toContain('<fieldset class="hw-field hw-checkbox-group"'); expect(rules(read('checkbox-group.css')).trim()).toBe('');
});
it('[rg-css][es-css] the new files are imported after the rules they adjust and before prose.css', () => {
  const order = [...read('styles.css').matchAll(/@import '\.\/([\w-]+)\.css';/g)].map(match => match[1]!);
  for (const name of ['radio-group', 'checkbox-group', 'error-summary']) { expect(order.indexOf(name), name).toBeGreaterThan(order.indexOf('nic-choices')); expect(order.indexOf(name), name).toBeLessThan(order.indexOf('prose')); }
  expect(order.at(-1)).toBe('prose');
});
