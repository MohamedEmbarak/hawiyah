import { afterEach, expect, it } from 'vitest';
import { cascade, sheet } from './cascade.js';

afterEach(() => { document.body.replaceChildren(); });

it('[sl-stack] term, value and actions share one row and stack below 40rem, with and without actions', () => {
  document.body.innerHTML = '<dl class="hw-summary-list"><div class="hw-summary-row"><dd class="hw-summary-actions"></dd></div></dl><dl class="hw-summary-list"><div class="hw-summary-row"></div></dl>';
  const columns = (...media: string[]) => [...document.querySelectorAll('.hw-summary-row')].map(row => cascade(sheet('summary-list.css'), row, 'grid-template-columns', media)!.match(/minmax/g)!.length);
  expect(columns()).toEqual([3, 2]); expect(columns('(max-width: 39.999rem)')).toEqual([1, 1]);
});
