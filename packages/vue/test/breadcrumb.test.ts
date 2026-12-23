import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, shallowReactive } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { Breadcrumb } from '../src/index.js';
import type { BreadcrumbItem } from '../src/index.js';
import { mixedTrail, readTrail, shownTrails, trailOf, trailTexts } from '../../core/test/fixtures/breadcrumb.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
function mount(render: () => VNodeChild) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render }); apps.push(app); app.mount(container); return container;
}
const shows = (container: ParentNode) => { const { truncated, items } = readTrail(container); return { truncated, items }; };
/** Props that change while the trail is shown. */
function live(initial: Record<string, unknown>) { const props = shallowReactive(initial) as Record<string, unknown>; const container = mount(() => h(Breadcrumb, { ...props } as never)); return { container, async update(next: Record<string, unknown>) { Object.assign(props, next); await nextTick(); await nextTick(); } }; }

it('[breadcrumb-truncation] keeps every item in the list and marks the middle of a trail of more than three', async () => {
  const { container, update } = live({ ...trailTexts, items: trailOf(3) }); expect(shows(container)).toEqual(shownTrails.three);
  await update({ items: trailOf(5) }); expect(shows(container)).toEqual(shownTrails.five); await update({ items: trailOf(6) }); expect(shows(container)).toEqual(shownTrails.six);
  await update({ visibleItems: 6 }); expect(readTrail(container).truncated).toBe('no'); await update({ visibleItems: false, expandLabel: undefined }); expect(shows(container)).toEqual(shownTrails.whole); expect(warn).not.toHaveBeenCalled();
});

it('[breadcrumb-truncation] the button brings every item back, reports it once and hands the focus to the first of them', async () => {
  const changed = vi.fn(); const container = mount(() => h(Breadcrumb, { ...trailTexts, items: trailOf(6), 'onUpdate:expanded': changed })); const { more, link } = readTrail(container);
  more!.focus(); more!.click(); await nextTick(); await nextTick(); expect(shows(container)).toEqual(shownTrails.whole); expect(changed.mock.calls).toEqual([[true]]); expect(document.activeElement).toBe(link('Page 2'));
});

it('[breadcrumb-truncation] a bound trail opens when the application agrees, and never takes the focus from elsewhere', async () => {
  const asked = vi.fn(); const { container, update } = live({ ...trailTexts, items: trailOf(6), expanded: false, 'onUpdate:expanded': asked });
  readTrail(container).more!.focus(); readTrail(container).more!.click(); await nextTick(); expect(asked.mock.calls).toEqual([[true]]); expect(shows(container)).toEqual(shownTrails.six); expect(document.activeElement).toBe(readTrail(container).more);
  await update({ expanded: true }); expect(shows(container)).toEqual(shownTrails.whole); expect(document.activeElement).toBe(readTrail(container).link('Page 2'));
  (document.activeElement as HTMLElement).blur(); await update({ expanded: false }); await update({ expanded: true }); expect(document.activeElement).toBe(document.body); expect(asked).toHaveBeenCalledTimes(1);
  const bound = live({ ...trailTexts, items: trailOf(6), expanded: false, 'onUpdate:expanded': (open: boolean) => void bound.update({ expanded: open }) }); readTrail(bound.container).more!.click(); await nextTick(); await nextTick(); expect(document.activeElement).toBe(readTrail(bound.container).link('Page 2'));
});

it('[breadcrumb-truncation] without a name for the button the whole trail shows, and the text is asked for once', async () => {
  const { container, update } = live({ label: 'Breadcrumb', items: trailOf(6) }); await update({ items: trailOf(7) });
  expect(readTrail(container).more).toBeNull(); expect(readTrail(container).truncated).toBe('no'); expect(warn).toHaveBeenCalledTimes(1); expect(warn.mock.calls[0]!.join(' ')).toContain('expandLabel');
});

it('[breadcrumb-back-link] the link back leads to the nearest page above that has a link, in the words of the application', async () => {
  const { container, update } = live({ ...trailTexts, items: mixedTrail }); expect([readTrail(container).back, readTrail(container).backIsFirst]).toEqual(['/services [arrow-left-01 turns sm true]Services', true]);
  await update({ getBackLabel: (item: BreadcrumbItem) => `Back to ${item.label}` }); expect(readTrail(container).back).toBe('/services [arrow-left-01 turns sm true]Back to Services'); await update({ getBackLabel: 'To {label}' }); expect(readTrail(container).back).toBe('/services [arrow-left-01 turns sm true]To Services');
  await update({ items: [{ label: 'Archive' }, { label: 'Off', href: '/off', disabled: true }, { label: 'Renewal' }] }); expect(readTrail(container).back).toBeNull(); await update({ items: trailOf(1) }); expect(readTrail(container).back).toBeNull();
});

it('[breadcrumb-item-content] an icon stands before the label, and the slot fills the link or the text with the item, its index and whether it is the current page', async () => {
  const container = mount(() => h(Breadcrumb, { ...trailTexts, items: mixedTrail })); expect(readTrail(container).items).toEqual(shownTrails.mixed);
  const own = mount(() => h(Breadcrumb, { ...trailTexts, items: mixedTrail }, { item: ({ item, index, current }: { item: BreadcrumbItem; index: number; current: boolean }) => [h('b', `${index} ${item.label}${current ? ' (here)' : ''}`)] }));
  expect(readTrail(own).items).toEqual(['link / 0 Home', shownTrails.mixed[1], '- link /services 1 Services', '- off link 2 Licences', '- text 3 Archive', 'page 4 Renewal (here)']); expect(readTrail(own).back).toBe('/services [arrow-left-01 turns sm true]Services');
});

it('[breadcrumb-on-color] the trail says that it stands on a coloured surface', async () => {
  const { container, update } = live({ ...trailTexts, items: trailOf(3), onColor: true, class: 'own' }); const { nav } = readTrail(container); expect([[...nav.classList].sort().join(' '), nav.dataset.onColor, nav.getAttribute('aria-label')]).toEqual(['hw-breadcrumb own', 'true', 'Breadcrumb']);
  await update({ onColor: false }); expect(nav.hasAttribute('data-on-color')).toBe(false); await update({ 'data-on-color': 'false' }); expect(nav.dataset.onColor).toBe('false');
});

it('[breadcrumb-ssr] renders the same trail on the server and hydrates without a mismatch', async () => {
  const render = () => h(Breadcrumb, { ...trailTexts, items: trailOf(6) }); const container = document.createElement('div'); container.innerHTML = await renderToString(createSSRApp({ render })); document.body.append(container); const served = container.innerHTML; expect(shows(container)).toEqual(shownTrails.six); expect(readTrail(container).back).toBe('/page-5 [arrow-left-01 turns sm true]Page 5');
  const error = vi.spyOn(console, 'error').mockImplementation(() => {}); const app = createSSRApp({ render }); apps.push(app); app.mount(container); await nextTick(); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled(); expect(container.innerHTML).toBe(served);
});
