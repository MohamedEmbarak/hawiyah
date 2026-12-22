// @vitest-environment node
import { expect, it } from 'vitest';
import { sheet, sheets } from './cascade';

const selectors = sheets.flatMap(file => [...sheet(file).matchAll(/([^{};]+)\{/g)].map(match => ({ file, selector: match[1].trim().replace(/\s+/g, ' ') })));
// Prose styles each element of authored text; these components hold headings that the application writes.
const authored = /^prose\.css$/;
const written = /\.hw-(?:alert|toast|popover-panel|service-aside|search-terms)\b/;

it('[HEADING-05] a rule for the heading of a component names all six heading elements, so its look does not depend on the level', () => {
  const headings = selectors.filter(({ file, selector }) => !authored.test(file) && !written.test(selector)).map(entry => ({ ...entry, levels: [...new Set(entry.selector.match(/(?<![\w-])h[1-6](?![\w-])/g) ?? [])].sort() })).filter(({ levels }) => levels.length > 0);
  expect(headings.length).toBeGreaterThan(20);
  expect(headings.filter(({ levels }) => levels.join() !== 'h1,h2,h3,h4,h5,h6')).toEqual([]);
});

it('[LEGACY-01] a step is complete, current, upcoming or error, and a link has no subtle variant', () => {
  const states = selectors.filter(({ selector }) => selector.includes('.hw-step')).flatMap(({ selector }) => [...selector.matchAll(/data-state=["']?([\w-]+)/g)].map(match => match[1]));
  // An upcoming step has the look of the base rule.
  expect([...new Set(states)].sort()).toEqual(['complete', 'current', 'error']);
  expect(selectors.filter(({ selector }) => /\.hw-link\b.*subtle/.test(selector))).toEqual([]);
});
