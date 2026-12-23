import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, ref } from 'vue';
import type { App, VNode } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { FeaturedIcon, Icon } from '../src/index.js';
import type { IconName } from '../src/index.js';

const apps: App[] = [];
function mount(render: () => VNode) { const root = document.createElement('div'); document.body.append(root); const app = createApp({ render }); apps.push(app); app.mount(root); return root; }
const html = (node: VNode) => mount(() => node).innerHTML;

beforeEach(() => resetTextWarnings());
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });

it('[ICON-04] Icon writes the markup of the stylesheet: hidden without a name, an image with one', () => {
  expect(html(h(Icon, { name: 'home-01' }))).toBe('<span class="hw-icon" data-icon="home-01" aria-hidden="true"></span>');
  expect(html(h(Icon, { name: 'home-01', size: 'sm' }))).toBe('<span class="hw-icon" data-icon="home-01" data-size="sm" aria-hidden="true"></span>');
  expect(html(h(Icon, { name: 'download-01', label: 'Download' }))).toBe('<span class="hw-icon" data-icon="download-01" role="img" aria-label="Download"></span>');
  // A blank name is none.
  expect(html(h(Icon, { name: 'download-01', label: ' ' }))).toBe('<span class="hw-icon" data-icon="download-01" aria-hidden="true"></span>');
});
it('[ICON-04] a name that the application writes as an attribute makes the icon an image too, and wins over label', () => {
  const icon = (attributes: Record<string, unknown>) => mount(() => h(Icon, { name: 'download-01', label: 'Download', ...attributes })).firstElementChild!;
  const given = icon({ 'aria-label': 'Get the file' }); expect([given.getAttribute('role'), given.getAttribute('aria-label'), given.hasAttribute('aria-hidden')]).toEqual(['img', 'Get the file', false]);
  const referred = icon({ label: undefined, 'aria-labelledby': 'title' }); expect([referred.getAttribute('role'), referred.getAttribute('aria-labelledby'), referred.hasAttribute('aria-label'), referred.hasAttribute('aria-hidden')]).toEqual(['img', 'title', false, false]);
});
it('[ICON-05] the five arrows turn with the direction, unless directional is false; another icon turns when it is asked to', () => {
  const turning = (name: IconName, directional?: boolean) => html(h(Icon, { name, directional })).includes('data-directional="true"');
  for (const name of ['arrow-left-01', 'arrow-left-02', 'arrow-right-01', 'arrow-right-02', 'arrow-up-right-01']) { expect(turning(name), name).toBe(true); expect(turning(name, false), name).toBe(false); }
  expect(html(h(Icon, { name: 'arrow-left-01', directional: false }))).toBe('<span class="hw-icon" data-icon="arrow-left-01" aria-hidden="true"></span>');
  for (const name of ['arrow-down-01', 'home-01', 'own-arrow']) expect(turning(name), name).toBe(false);
  expect(turning('own-arrow', true)).toBe(true);
});
it('[ICON-04] takes the class, the attributes, the size of authored markup and the listeners of the application', () => {
  const click = vi.fn(), icon = mount(() => h(Icon, { name: 'own-icon', id: 'own', class: 'own-artwork', style: { color: 'red' }, 'data-size': '2xl', onClick: click })).querySelector('span')!;
  icon.click(); expect(click).toHaveBeenCalledOnce();
  expect([icon.id, [...icon.classList].sort(), icon.style.color, icon.dataset.size, icon.dataset.icon]).toEqual(['own', ['hw-icon', 'own-artwork'], 'red', '2xl', 'own-icon']);
});
it('[ICON-06] FeaturedIcon writes the recipe of the stylesheet, and only what the application asks for', () => {
  expect(html(h(FeaturedIcon, { icon: 'home-01', size: 'lg', tone: 'primary', iconStyle: 'light', shape: 'square' }))).toBe('<span class="hw-icon-background" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" data-shape="square" aria-hidden="true"><span class="hw-icon" data-icon="home-01"></span></span>');
  expect(html(h(FeaturedIcon, { icon: 'arrow-right-01', class: 'own' }))).toBe('<span class="own hw-icon-background" data-variant="featured" aria-hidden="true"><span class="hw-icon" data-icon="arrow-right-01" data-directional="true"></span></span>');
  const named = mount(() => h(FeaturedIcon, { icon: 'alert-02', tone: 'danger', 'aria-label': 'Failed' })).firstElementChild!;
  expect([named.getAttribute('role'), named.getAttribute('aria-label'), named.hasAttribute('aria-hidden')]).toEqual(['img', 'Failed', false]);
});
it('[ICON-05] the icon of a tile turns as Icon does', () => {
  const turning = (icon: IconName, directional?: boolean) => html(h(FeaturedIcon, { icon, directional })).includes('data-directional="true"');
  expect([turning('arrow-right-01'), turning('arrow-right-01', false), turning('own-arrow', true)]).toEqual([true, false, true]);
});
it('[ICON-04] hydrates the server markup as it is, and follows a new name', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined), warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const name = ref<IconName>('clock-01'), page = { render: () => h('p', [h(Icon, { name: name.value, label: 'State', size: 'lg' }), h(FeaturedIcon, { icon: name.value, tone: 'info' })]) };
  const root = document.createElement('div'); document.body.append(root); root.innerHTML = await renderToString(createSSRApp(page)); const nodes = [...root.querySelectorAll('span')];
  const app = createSSRApp(page); apps.push(app); app.mount(root);
  expect([...root.querySelectorAll('span')]).toEqual(nodes); expect(error).not.toHaveBeenCalled();
  name.value = 'tick-02'; await nextTick(); expect([...root.querySelectorAll('.hw-icon')].map(icon => icon.getAttribute('data-icon'))).toEqual(['tick-02', 'tick-02']);
  // A unit test draws nothing, so the check of the artwork stays silent there.
  expect(warn).not.toHaveBeenCalled();
});
