import { afterEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, shallowReactive } from 'vue';
import type { App } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { ContentNavigation } from '../src/index.js';
import { layPage, linkTo, navigationLabel, nextFrames, pressLink, sectionItems, testContentNavigation, toggleOf } from '../../core/test/fixtures/content-navigation.js';

const apps: App[] = [];
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const place = () => { const container = document.createElement('div'); document.body.prepend(container); return container; };
const settled = async () => { await nextFrames(); await nextTick(); };

testContentNavigation(async given => {
  const container = place(), opened: boolean[] = [], current: string[] = [], props = shallowReactive({ ...given });
  const app = createApp({ render: () => h(ContentNavigation, { label: navigationLabel, items: sectionItems, ...props, 'onUpdate:open': (next: boolean) => { opened.push(next); }, 'onUpdate:current': (id: string) => { current.push(id); } }) }); apps.push(app); app.mount(container); await settled();
  return { nav: container.querySelector<HTMLElement>('.hw-content-nav')!, opened, current, update: async next => { Object.assign(props, next); await settled(); }, run: async step => { step(); await settled(); }, end: () => { apps.splice(apps.indexOf(app), 1); app.unmount(); } };
});

it('[content-navigation-collapsed] a list that the application keeps open stays open, and the page still scrolls', async () => {
  const { page } = layPage(), container = place(), changed = vi.fn(), app = createApp({ render: () => h(ContentNavigation, { label: navigationLabel, items: sectionItems, collapsible: true, open: true, 'onUpdate:open': changed }) }); apps.push(app); app.mount(container); await settled();
  const nav = container.querySelector<HTMLElement>('.hw-content-nav')!; pressLink(linkTo(nav, 'use')); await settled(); expect(changed.mock.calls).toEqual([[false]]); expect(nav.dataset.open).toBe('true'); expect(page.scrolls).toHaveLength(1);
});

it('[content-navigation-collapsed] renders the folded list on the server and hydrates without a mismatch; a nameless button warns once', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), errors = vi.spyOn(console, 'error').mockImplementation(() => {}), make = () => createSSRApp({ render: () => h(ContentNavigation, { label: navigationLabel, items: sectionItems, collapsible: true }) });
  const container = place(); container.innerHTML = await renderToString(make()); const nav = container.querySelector<HTMLElement>('.hw-content-nav')!, before = nav.outerHTML; expect([nav.dataset.open, toggleOf(nav).getAttribute('aria-expanded')]).toEqual(['false', 'false']);
  const app = make(); apps.push(app); app.mount(container); await nextTick(); expect(container.querySelector('.hw-content-nav')).toBe(nav); expect(nav.outerHTML).toBe(before); expect([...warn.mock.calls, ...errors.mock.calls]).toEqual([]);
  const unnamed = document.createElement('div'); for (let time = 0; time < 2; time += 1) unnamed.innerHTML = await renderToString(createSSRApp({ render: () => h(ContentNavigation, { 'aria-label': 'Contents', items: sectionItems, collapsible: true }) }));
  expect(warn.mock.calls.map(([message]) => String(message))).toEqual([expect.stringMatching(/ContentNavigation requires "label" when collapsible is set/)]); expect(unnamed.querySelector('h2')).toBeNull(); expect(toggleOf(unnamed).textContent).toBe('');
});
