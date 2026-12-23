// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { documented, read } from '../../core/test/fixtures/page-navigation.js';

// Without a framework the links are HTML of the application, so the example that it copies is what can be tested.
it('[pagination-neighbour-titles] the example of the README is the markup that the framework adapters render', () => {
  const example = /#### PageNavigation\n[\s\S]*?```html\n([\s\S]*?)```/.exec(readFileSync(resolve(import.meta.dirname, '../README.md'), 'utf8'))!; document.body.innerHTML = example[1]!;
  expect(read(document.body.firstElementChild!)).toBe(read(documented())); expect([...document.querySelectorAll('a')].map(link => link.textContent)).toEqual(['Previous page Conditions', 'Next page Fees']);
});
