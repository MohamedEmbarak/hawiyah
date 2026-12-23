import { afterEach, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h, nextTick, ref, shallowRef } from 'vue';
import type { App } from 'vue';
import { Accordion } from '../src/accordion.js';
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
  expect(container.querySelector('.hw-accordion-content')!.hasAttribute('inert')).toBe(true);
  expect(changed).toHaveBeenCalledOnce();
});

it('keeps native disclosure interactive with open:false and no update listener', async () => {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp(Accordion, { items: [{ value: 'one', title: 'Heading', content: 'Content', open: false }] });
  apps.push(app); app.mount(container);
  container.querySelector('summary')!.click(); await nextTick();
  expect(container.querySelector('details')!.open).toBe(true);
});

const mount: MountAccordion = async props => {
  const container = document.createElement('div'); document.body.append(container);
  const changes: string[][] = [], current = shallowRef({ items: accordionItems, ...props });
  const app = createApp({ render: () => h(Accordion, { ...current.value, 'onUpdate:expanded': (next: string[]) => { changes.push(next); } }) }); apps.push(app); app.mount(container);
  return { root: container.querySelector<HTMLElement>('.hw-accordion')!, changes, act: async run => { run(); await nextTick(); }, update: async next => { current.value = { ...current.value, ...next }; await nextTick(); } };
};
accordionCases(mount);
accordionMarkupCases(mount);
