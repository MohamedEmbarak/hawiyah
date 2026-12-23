// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { Badge } from '../src/index.js';
import { badgeMarkup, contentMarkup } from '../../core/test/fixtures/content-markup.js';

const apps: App[] = []; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
const mount = (render: () => VNodeChild) => { const container = document.createElement('div'); document.body.append(container); const app = createApp({ render }); apps.push(app); app.mount(container); return contentMarkup(container.firstElementChild!); };

it('[BADGE-05] an icon stands before or after the text and is hidden from a screen reader; without one the markup is what it was', () => {
  expect(mount(() => h(Badge, { tone: 'success', icon: 'checkmark-circle-02' }, { default: () => 'Verified' }))).toBe(badgeMarkup.before);
  expect(mount(() => h(Badge, { tone: 'primary', variant: 'outline', iconEnd: 'link-square-02' }, { default: () => 'Opens the municipality site' }))).toBe(badgeMarkup.after);
  expect(mount(() => h(Badge, null, { default: () => 'Draft' }))).toBe(badgeMarkup.plain); expect(warn).not.toHaveBeenCalled();
});
it('[BADGE-06] an icon without words is reported once', () => {
  mount(() => h(Badge, { icon: 'checkmark-circle-02' })); mount(() => h(Badge, { icon: 'alert-02' }, { default: () => ' ' }));
  expect(warn).toHaveBeenCalledTimes(1); expect(String(warn.mock.calls[0]![0])).toMatch(/^Hawiyah: Badge has an icon and no text/);
});
it('[BADGE-07] the server prints the same markup, and hydration changes nothing', async () => {
  const render = () => h(Badge, { tone: 'success', icon: 'checkmark-circle-02' }, { default: () => 'Verified' }), host = document.createElement('div'); document.body.append(host); host.innerHTML = await renderToString(createSSRApp({ render }));
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined), app = createSSRApp({ render }); apps.push(app); app.mount(host); await nextTick();
  expect(contentMarkup(host.firstElementChild!)).toBe(badgeMarkup.before); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled();
});
