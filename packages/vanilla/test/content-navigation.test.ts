import { afterEach, expect, it, vi } from 'vitest';
import { createContentNavigation } from '../src/index.js';
import type { ContentNavigationOptions } from '../src/index.js';
import { layPage, navigationLabel, nextFrames, sectionItems, testContentNavigation, toggleOf } from '../../core/test/fixtures/content-navigation.js';
import type { NavigationGiven } from '../../core/test/fixtures/content-navigation.js';

const ends: Array<() => void> = [];
afterEach(() => { for (const end of ends.splice(0)) end(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

/** The markup an author writes: the title and the button in the heading, or the button alone, and the nested lists. */
function authored({ collapsible, showHeading = true, defaultOpen, items = sectionItems }: NavigationGiven = {}) {
  const list = (entries: typeof items, nested = false): string => `<ul class="${nested ? 'hw-content-nav-sublist' : 'hw-content-nav-list'}">${entries.map(({ id, label, children }) => `<li><a class="hw-content-nav-link" href="#${id}" data-hw-section="${id}"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">${label}</span></a>${children?.length ? list(children, true) : ''}</li>`).join('')}</ul>`;
  const button = collapsible ? `<button class="hw-content-nav-toggle">${navigationLabel}<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></button>` : '';
  const heading = showHeading ? `<h2 class="hw-content-nav-heading">${button ? `<span class="hw-content-nav-title">${navigationLabel}</span>${button}` : navigationLabel}</h2>` : button;
  return `<nav class="hw-content-nav" data-hw="content-navigation" aria-label="${navigationLabel}"${defaultOpen ? ' data-open="true"' : ''}>${heading}${list(items)}</nav>`;
}
function setup(given: NavigationGiven, options: ContentNavigationOptions = {}) {
  const holder = document.createElement('div'); holder.innerHTML = authored(given); document.body.prepend(holder); const nav = holder.querySelector<HTMLElement>('nav')!, before = nav.outerHTML, controller = createContentNavigation(nav, options); ends.push(() => controller.destroy()); return { nav, controller, before };
}

testContentNavigation(async given => {
  const opened: boolean[] = [], current: string[] = [], options = ({ updateHash }: NavigationGiven): ContentNavigationOptions => ({ updateHash, onOpenChange: next => { opened.push(next); }, onCurrentChange: id => { current.push(id); } });
  let { nav, controller } = setup(given, options(given)), props = given; await nextFrames();
  return {
    get nav() { return nav; }, opened, current, run: async step => { step(); await nextFrames(); }, end: () => controller.destroy(),
    // The application writes other markup and starts the controller again.
    update: async next => { props = { ...props, ...next }; controller.destroy(); const holder = document.createElement('div'); holder.innerHTML = authored(props); nav.replaceChildren(...holder.firstElementChild!.childNodes); controller = createContentNavigation(nav, options(props)); ends.push(() => controller.destroy()); await nextFrames(); },
  } as Awaited<ReturnType<Parameters<typeof testContentNavigation>[0]>>;
});

it('[content-navigation-collapsed] the controller opens and folds, hw:change carries the state, and destroy gives the markup back', async () => {
  layPage(); const details: unknown[] = [], { nav, controller, before } = setup({ collapsible: true }); nav.addEventListener('hw:change', event => details.push(event.detail)); await nextFrames(); details.length = 0;
  expect(controller.open).toBe(false); controller.setOpen(true); controller.setOpen(true); expect([controller.open, nav.dataset.open, toggleOf(nav).getAttribute('aria-expanded'), details]).toEqual([true, 'true', 'true', [{ open: true }]]);
  controller.destroy(); controller.setOpen(false); expect(nav.outerHTML).toBe(before); expect(details).toHaveLength(1);
  const plain = setup({}); expect([plain.controller.open, plain.nav.hasAttribute('data-open')]).toEqual([true, false]);
});
