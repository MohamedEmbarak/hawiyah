import { act } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { ContentNavigation } from './src/index.js';
import type { ContentNavigationProps } from './src/index.js';
import { linkTo, layPage, navigationLabel, nextFrames, pressLink, sectionItems, testContentNavigation, toggleOf } from '../core/test/fixtures/content-navigation.js';
import type { NavigationGiven } from '../core/test/fixtures/content-navigation.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots: Root[] = [];
afterEach(() => { for (const root of roots.splice(0)) act(() => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const place = () => { const container = document.createElement('div'); document.body.prepend(container); return container; };
const settled = () => act(nextFrames);

testContentNavigation(async given => {
  const container = place(), root = createRoot(container), opened: boolean[] = [], current: string[] = []; roots.push(root); let props: NavigationGiven = given;
  const draw = () => act(() => root.render(<ContentNavigation label={navigationLabel} items={sectionItems} {...props} onOpenChange={next => { opened.push(next); }} onCurrentChange={id => { current.push(id); }} />)); draw(); await settled();
  return { nav: container.querySelector<HTMLElement>('.hw-content-nav')!, opened, current, update: async next => { props = { ...props, ...next }; draw(); await settled(); }, run: async step => { await act(async () => step()); await settled(); }, end: () => act(() => root.unmount()) };
});

it('[content-navigation-collapsed] a list that the application keeps open stays open, and the page still scrolls', async () => {
  const { page } = layPage(), container = place(), root = createRoot(container), onOpenChange = vi.fn(); roots.push(root); act(() => root.render(<ContentNavigation label={navigationLabel} items={sectionItems} collapsible open onOpenChange={onOpenChange} />)); await settled();
  const nav = container.querySelector<HTMLElement>('.hw-content-nav')!; await act(async () => { pressLink(linkTo(nav, 'use')); }); await settled(); expect(onOpenChange.mock.calls).toEqual([[false]]); expect(nav.dataset.open).toBe('true'); expect(page.scrolls).toHaveLength(1);
});

it('[content-navigation-collapsed] renders the folded list on the server and hydrates without a mismatch; a nameless button warns once', async () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {}), warnings = vi.spyOn(console, 'warn').mockImplementation(() => {}), node = <ContentNavigation label={navigationLabel} items={sectionItems} collapsible />;
  const container = place(); container.innerHTML = renderToString(node); const nav = container.querySelector<HTMLElement>('.hw-content-nav')!, before = nav.outerHTML; expect([nav.dataset.open, toggleOf(nav).getAttribute('aria-expanded')]).toEqual(['false', 'false']);
  await act(async () => { roots.push(hydrateRoot(container, node)); }); expect(container.querySelector('.hw-content-nav')).toBe(nav); expect(nav.outerHTML).toBe(before); expect(errors).not.toHaveBeenCalled(); expect(warnings).not.toHaveBeenCalled();
  const unnamed = document.createElement('div'); for (let time = 0; time < 2; time += 1) unnamed.innerHTML = renderToString(<ContentNavigation aria-label="Contents" items={sectionItems} collapsible />);
  expect(warnings.mock.calls.map(([message]) => String(message))).toEqual([expect.stringMatching(/ContentNavigation requires "label" when collapsible is set/)]); expect(unnamed.querySelector('h2')).toBeNull(); expect(toggleOf(unnamed).textContent).toBe('');
});

// @ts-expect-error the state of the list is a boolean.
export const wrong: ContentNavigationProps = { label: 'Contents', items: [], open: 'true' };
