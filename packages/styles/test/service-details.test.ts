// @vitest-environment jsdom
// The look of ServiceDetails that can be read from the sheet: spaces, sizes of the title, and where the two columns start.
import { afterEach, describe, expect, it } from 'vitest';
import { cascade, sheet } from './cascade.js';
import { columnsHtml, todayHtml } from '../../core/test/fixtures/service-details.js';

const css = sheet('service-details.css');
const mount = (html: string) => { document.body.innerHTML = html; return (selector: string) => document.querySelector(selector)!; };
const read = (element: Element, property: string, media?: readonly string[]) => cascade(css, element, property, media);
afterEach(() => { document.body.replaceChildren(); });

describe('ServiceDetails', () => {
  it('[service-details-space] a part stands 24px below the last one, and its list 12px below its heading', () => {
    for (const html of [todayHtml, columnsHtml]) {
      const find = mount(html);
      expect(read(find('article'), 'gap')).toBe('var(--hw-space-6)'); expect(read(find('section'), 'gap')).toBe('var(--hw-space-3)');
      expect(read(find('section > ul:not([class])'), 'margin')).toBe('0'); expect(read(find('section > ul:not([class]) > li + li'), 'margin-block-start')).toBe('var(--hw-space-2)'); expect(read(find('section > ul:not([class]) > li'), 'margin-block-start')).toBeUndefined();
    }
  });
  it('[service-details-title] the title has the sizes of PageHeader: those of the page as an h1, else those of a section', () => {
    const wide = ['(min-width: 48rem)'], size = (tag: string, media?: string[]) => { const title = mount(`<article class="hw-service-details"><header><${tag}>x</${tag}></header></article>`)(tag); return [read(title, 'font-size', media), read(title, 'line-height', media)]; };
    expect(size('h1')).toEqual(['var(--hw-text-2xl)', 'calc(32 / 24)']); expect(size('h1', wide)).toEqual(['var(--hw-text-3xl)', 'calc(38 / 30)']);
    for (const tag of ['h2', 'h3', 'h6']) { expect(size(tag)).toEqual(['var(--hw-text-xl)', 'calc(30 / 20)']); expect(size(tag, wide)).toEqual(['var(--hw-text-2xl)', 'calc(32 / 24)']); }
  });
  it('[service-details-columns] the width of the component decides about two columns, and a page of before gets no containment', () => {
    expect(read(mount(todayHtml)('article'), 'container')).toBeUndefined();
    const find = mount(columnsHtml), layout = find('.hw-service-layout'), wide = ['hw-service-details (min-width: 60rem)'];
    expect(read(find('article'), 'container')).toBe('hw-service-details / inline-size');
    expect(read(layout, 'grid-template-columns')).toBe('minmax(0, 1fr)'); expect(read(layout, 'grid-auto-flow')).toBeUndefined();
    expect(['grid-template-columns', 'grid-auto-columns', 'grid-auto-flow'].map(property => read(layout, property, wide))).toEqual(['minmax(0, 2fr)', 'minmax(0, 1fr)', 'column']);
  });
  it('[service-details-own] a list of the package keeps its own look in a section of the application', () => {
    const list = mount('<article class="hw-service-details"><section><h3>x</h3><ul class="hw-list-icon"><li>x</li></ul></section></article>')('ul');
    expect(read(list, 'padding-inline-start')).toBeUndefined(); expect(read(list, 'color')).toBeUndefined();
  });
});
