import { vi } from 'vitest';
import type { Fixture } from './support';

const names = { a: 'One', b: 'Two', c: 'Three' };
const items = Object.entries(names).map(([value, label]) => ({ value, label, content: label }));

export default {
  // jsdom has no layout: the third tab finds no room and stands in the menu.
  before: () => {
    const box = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) { return new DOMRect(0, 0, this.matches('[role="tab"]') ? 100 : 0, 40); });
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(250);
    return () => { box.mockRestore(); width.mockRestore(); };
  },
  show: () => new Promise(done => setTimeout(done, 40)),
  vanilla: `<div class="hw-tabs" data-hw="tabs" data-hw-overflow-label="More"><div class="hw-tab-list" role="tablist" aria-label="Sections" aria-orientation="horizontal">
    ${items.map(({ value, label }) => `<button class="hw-tab" type="button" role="tab" id="tab-${value}" aria-controls="panel-${value}" aria-selected="${value === 'c'}" data-hw-value="${value}">${label}</button>`).join('')}</div>
    ${items.map(({ value, content }) => `<section class="hw-tab-panel" id="panel-${value}" role="tabpanel" aria-labelledby="tab-${value}"${value === 'c' ? '' : ' hidden'}>${content}</section>`).join('')}</div>`,
  react: ({ Tabs }, h) => [h(Tabs, { label: 'Sections', overflowLabel: 'More', items, defaultValue: 'c' })],
  vue: ({ Tabs }, h) => [h(Tabs, { label: 'Sections', overflowLabel: 'More', items, defaultValue: 'c' })],
  angular: `<hw-tabs label="Sections" overflowLabel="More" value="c">${items.map(({ value, label, content }) => `<hw-tab value="${value}" label="${label}">${content}</hw-tab>`).join('')}</hw-tabs>`,
} satisfies Fixture;
