// The four adapters write the same links to the previous and the next page, so their tests share these checks. What they
// are compared with is the markup in the header of page-navigation.css, which an application writes by hand without a
// framework.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

export interface PageLink { href: string; label: string; title?: string }
export interface Pages { label?: string; previous?: PageLink; next?: PageLink }
export const guidePages = {
  label: 'Pages of the guide',
  previous: { href: '/guide/conditions', label: 'Previous page', title: 'Conditions' },
  next: { href: '/guide/fees', label: 'Next page', title: 'Fees' },
} satisfies Pages;

/** An element in words, without the order of its attributes, line breaks between elements and the name of the tag that holds an icon. */
export const read = (element: Element): string => {
  const attributes = [...element.attributes].filter(({ name }) => !/^(ng-|_ng|ngh$|data-v-)/.test(name)).map(({ name, value }) => value === '' ? name : `${name}=${value}`).sort().join(' ');
  const content = [...element.childNodes].map(node => node instanceof Element ? read(node) : node.nodeType === Node.TEXT_NODE ? node.textContent!.replace(/\s*\n\s*/g, '') : '').join('');
  return `<${element.classList.contains('hw-icon') ? 'icon' : element.localName} ${attributes}>${content}</>`;
};
export const documented = () => {
  const [, markup] = /^\/\*[\s\S]*?(<nav[\s\S]*<\/nav>)/.exec(readFileSync(resolve(import.meta.dirname, '../../../styles/src/components/page-navigation.css'), 'utf8'))!;
  const holder = document.createElement('div'); holder.innerHTML = markup!; return holder.firstElementChild!;
};
const links = (container: ParentNode) => [...container.querySelectorAll('a')].map(link => `${link.rel} ${link.getAttribute('href')} ${link.textContent}`);

export function testPageNavigation(mount: (pages: Pages) => ParentNode | Promise<ParentNode>): void {
  it('[pagination-neighbour-titles] writes the documented links, and the direction and the title name each of them', async () => {
    const nav = (await mount(guidePages)).querySelector('nav')!; expect(read(nav)).toBe(read(documented()));
    expect(links(nav)).toEqual(['prev /guide/conditions Previous page Conditions', 'next /guide/fees Next page Fees']); expect(nav.querySelectorAll('[aria-label], [title]')).toHaveLength(0);
  });
  it('[pagination-neighbour-titles] leaves out the side without a page and a title that is not given, and is nothing without pages', async () => {
    const { label, previous, next } = guidePages, first = await mount({ label, next }), last = await mount({ label, previous: { ...previous, title: undefined } });
    expect(links(first)).toEqual(['next /guide/fees Next page Fees']); expect(first.querySelector('a')!.hasAttribute('data-hw-next')).toBe(true); expect(links(last)).toEqual(['prev /guide/conditions Previous page']); expect(last.querySelector('.hw-page-navigation-title')).toBeNull();
    expect((await mount({ label })).querySelector('nav')).toBeNull();
  });
}
