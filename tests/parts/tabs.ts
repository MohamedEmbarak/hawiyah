import { vi } from 'vitest';
import type { Fixture } from './support';

const names = { a: 'One', b: 'Two', c: 'Three', d: 'Four' };
const items = Object.entries(names).map(([value, label]) => ({ value, label, content: label, icon: value === 'a' || value === 'c' ? 'home-01' as const : undefined, disabled: value === 'b' || value === 'd' }));

/** The same tabs in a row, whose end has no room for all of them, and in a column. */
const vanilla = (orientation: 'horizontal' | 'vertical') => `<div class="hw-tabs" data-hw="tabs" data-hw-overflow-label="More"${orientation === 'horizontal' ? ' data-align="end"' : ''}><div class="hw-tab-list" role="tablist" aria-label="Sections" aria-orientation="${orientation}">
    ${items.map(({ value, label, icon, disabled }) => `<button class="hw-tab" type="button" role="tab" id="${orientation}-${value}" aria-controls="${orientation}-panel-${value}" aria-selected="${value === 'c'}"${disabled ? ' aria-disabled="true"' : ''} data-hw-value="${value}">${icon ? `<span class="hw-icon" data-icon="${icon}" data-size="sm" aria-hidden="true"></span><span class="hw-tab-label">${label}</span>` : label}</button>`).join('')}</div>
    <div class="hw-tab-actions">Add</div>
    ${items.map(({ value, content }) => `<section class="hw-tab-panel" id="${orientation}-panel-${value}" role="tabpanel" aria-labelledby="${orientation}-${value}"${value === 'c' ? '' : ' hidden'}>${content}</section>`).join('')}</div>`;
const angular = (attributes: string) => `<hw-tabs label="Sections" overflowLabel="More" value="c" ${attributes}>${items.map(({ value, label, content, icon, disabled }) => `<hw-tab value="${value}" label="${label}"${icon ? ` icon="${icon}"` : ''}${disabled ? ' disabled' : ''}>${content}</hw-tab>`).join('')}<span hwTabsActions>Add</span></hw-tabs>`;
const row = { label: 'Sections', overflowLabel: 'More', items, defaultValue: 'c', align: 'end' as const }, column = { label: 'Sections', overflowLabel: 'More', items, defaultValue: 'c', orientation: 'vertical' as const };

export default {
  // jsdom has no layout: the third and the fourth tab find no room and stand in the menu.
  before: () => {
    const box = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) { return new DOMRect(0, 0, this.matches('[role="tab"]') ? 100 : 0, 40); });
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(250);
    return () => { box.mockRestore(); width.mockRestore(); };
  },
  show: () => new Promise(done => setTimeout(done, 40)),
  vanilla: vanilla('horizontal') + vanilla('vertical'),
  react: ({ Tabs }, h) => [h(Tabs, { ...row, actions: 'Add' }), h(Tabs, { ...column, actions: 'Add' })],
  vue: ({ Tabs }, h) => [h(Tabs, row, { actions: () => 'Add' }), h(Tabs, column, { actions: () => 'Add' })],
  angular: angular('align="end"') + angular('orientation="vertical"'),
} satisfies Fixture;
