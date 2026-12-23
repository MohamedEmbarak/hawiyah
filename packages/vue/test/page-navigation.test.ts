import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { PageNavigation } from '../src/index.js';
import { guidePages, testPageNavigation } from '../../core/test/fixtures/page-navigation.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
function mount(render: () => VNodeChild) { const container = document.createElement('div'); document.body.append(container); const app = createApp({ render }); apps.push(app); app.mount(container); return container; }

testPageNavigation(pages => mount(() => h(PageNavigation, pages)));

it('[pagination-neighbour-titles] an aria-label or aria-labelledby names the landmark too, and a missing name is asked for once, only where links show', () => {
  const { label: _, ...links } = guidePages, name = (props: object) => { const nav = mount(() => h(PageNavigation, { ...links, ...props })).querySelector('nav')!; return [nav.getAttribute('aria-label'), nav.getAttribute('aria-labelledby'), nav.id, nav.className]; };
  expect(name({ 'aria-label': 'Guide', id: 'pages', class: 'own' })).toEqual(['Guide', null, 'pages', 'own hw-page-navigation']); expect(name({ 'aria-labelledby': 'heading' })).toEqual([null, 'heading', '', 'hw-page-navigation']);
  mount(() => h(PageNavigation)); expect(warn).not.toHaveBeenCalled(); expect(name({})).toEqual([null, null, '', 'hw-page-navigation']); name({}); expect(warn).toHaveBeenCalledTimes(1); expect(warn.mock.calls[0]!.join(' ')).toContain('PageNavigation requires "label"');
});

it('[pagination-neighbour-titles] renders the same links on the server and hydrates without a mismatch', async () => {
  const render = () => h('div', [h(PageNavigation, guidePages), h(PageNavigation, { label: 'Empty' })]), container = document.createElement('div'); container.innerHTML = await renderToString(createSSRApp({ render })); document.body.append(container);
  const served = container.innerHTML, app = createSSRApp({ render }), error = vi.spyOn(console, 'error').mockImplementation(() => {}); apps.push(app); app.mount(container); expect(warn).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(container.innerHTML).toBe(served); expect(container.querySelectorAll('a')).toHaveLength(2);
});
