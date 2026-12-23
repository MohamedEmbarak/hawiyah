import { afterEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, defineComponent, h, nextTick, ref, shallowRef } from 'vue';
import { renderToString } from '@vue/server-renderer';
import type { App } from 'vue';
import { Accordion } from '../src/accordion.js';
import { Collapsible } from '../src/collapsible.js';
import { accordionCases, accordionItems, accordionMarkupCases, type MountAccordion } from '../../core/test/fixtures/accordion.js';

const apps: App[] = [];
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });
it('supports controlled changes without duplicate native toggle notifications', async () => {
  const container = document.createElement('div'); document.body.append(container);
  const expanded = ref<readonly string[]>([]); const changed = vi.fn();
  const app = createApp(defineComponent(() => () => h(Accordion, {
    items: [{ value: 'one', title: 'Heading', content: 'Content' }],
    expanded: expanded.value, 'onUpdate:expanded': next => { changed(next); expanded.value = next; },
  }))); apps.push(app); app.mount(container);
  container.querySelector('summary')!.click(); await nextTick();
  expect(container.querySelector('details')!.open).toBe(true);
  container.querySelector('details')!.dispatchEvent(new Event('toggle')); await nextTick();
  expect(changed).toHaveBeenCalledExactlyOnceWith(['one']);
  expanded.value = []; await nextTick();
  expect(container.querySelector('details')!.open).toBe(false);
  expect(container.querySelector('summary')!.getAttribute('aria-expanded')).toBe('false');
  expect(changed).toHaveBeenCalledOnce();
});

it('keeps native disclosure interactive with open:false and no update listener', async () => {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp(Accordion, { items: [{ value: 'one', title: 'Heading', content: 'Content', open: false }] });
  apps.push(app); app.mount(container);
  container.querySelector('summary')!.click(); await nextTick();
  expect(container.querySelector('details')!.open).toBe(true);
});

it('[acc-early] a section that the reader or a link opened before the script ran stays open and is reported once; one that is disabled closes', async () => {
  const container = document.createElement('div'); document.body.append(container); const changes: unknown[] = [], warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const page = { render: () => [h(Accordion, { exclusive: true, items: accordionItems.map(item => ({ ...item, open: item.value === 'fees', disabled: item.value === 'docs' })), 'onUpdate:expanded': (next: string[]) => { changes.push(next); } }), h(Collapsible, { label: 'More', 'onUpdate:open': (next: boolean) => { changes.push(next); } }, () => 'Text')] };
  container.innerHTML = await renderToString(createSSRApp(page)); const details = [...container.querySelectorAll('details')], state = () => details.map(part => part.open); expect(state()).toEqual([true, false, false, false]);
  // What the browser does with two sections of one name, and with the part that has none.
  details[0]!.open = false; for (const part of details.slice(1)) part.open = true;
  const app = createSSRApp(page); apps.push(app); app.mount(container); await nextTick(); for (const part of details) part.dispatchEvent(new Event('toggle')); await nextTick();
  expect(state()).toEqual([false, true, false, true]); expect(changes).toEqual([['time'], true]); warn.mockRestore(); error.mockRestore();
});

const mount: MountAccordion = async props => {
  const container = document.createElement('div'); document.body.append(container);
  const changes: string[][] = [], current = shallowRef({ items: accordionItems, ...props });
  const app = createApp({ render: () => h(Accordion, { ...current.value, 'onUpdate:expanded': (next: string[]) => { changes.push(next); } }) }); apps.push(app); app.mount(container);
  return { root: container.querySelector<HTMLElement>('.hw-accordion')!, changes, act: async run => { run(); await nextTick(); }, update: async next => { current.value = { ...current.value, ...next }; await nextTick(); } };
};
accordionCases(mount);
accordionMarkupCases(mount);
