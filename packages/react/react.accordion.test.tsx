import { act, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { Accordion } from './src/accordion.js';
import { Collapsible } from './src/collapsible.js';
import { accordionCases, accordionItems, accordionMarkupCases, type MountAccordion } from '../core/test/fixtures/accordion.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: ReturnType<typeof createRoot>[] = [];
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); });

it('honors controlled disclosure and calls its change callback only once per request', async () => {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  const changed = vi.fn();
  function Example() {
    const [expanded, setExpanded] = useState<readonly string[]>([]);
    return <Accordion expanded={expanded} onExpandedChange={next => { changed(next); setExpanded(next); }} items={[{ value: 'one', title: 'Heading', content: <button>Action</button> }]} />;
  }
  await act(() => root.render(<Example />));
  const details = container.querySelector('details')!;
  const summary = container.querySelector('summary')!;
  await act(() => summary.click());
  expect(details.open).toBe(true); expect(changed).toHaveBeenCalledExactlyOnceWith(['one']);
  await act(() => details.dispatchEvent(new Event('toggle')));
  expect(changed).toHaveBeenCalledOnce();
  await act(() => summary.click());
  expect(details.open).toBe(false); expect(changed).toHaveBeenCalledTimes(2); expect(changed).toHaveBeenLastCalledWith([]);
  expect(summary.getAttribute('aria-expanded')).toBe('false');
});

it('closes an uncontrolled exclusive peer and preserves its logical state after rerender', async () => {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  const items = [{ value: 'one', title: 'First', content: 'First body', open: true }, { value: 'two', title: 'Second', content: 'Second body' }];
  await act(() => root.render(<Accordion exclusive items={items} />));
  await act(() => container.querySelectorAll('summary')[1]!.click());
  expect([...container.querySelectorAll('details')].map(item => item.open)).toEqual([false, true]);
  await act(() => root.render(<Accordion exclusive items={[...items]} />));
  expect([...container.querySelectorAll('details')].map(item => item.open)).toEqual([false, true]);
});

it('removes the previous group when exclusive changes from true to false', async () => {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  const items = [{ value: 'one', title: 'First', content: 'First body', open: true }, { value: 'two', title: 'Second', content: 'Second body' }];
  await act(() => root.render(<Accordion exclusive items={items} />));
  await act(() => root.render(<Accordion exclusive={false} items={items} />));
  await act(() => container.querySelectorAll('summary')[1]!.click());
  expect([...container.querySelectorAll('details')].map(item => item.open)).toEqual([true, true]);
  expect([...container.querySelectorAll('details')].every(item => !item.hasAttribute('name'))).toBe(true);
});

it('[acc-early] a section that the reader or a link opened before the script ran stays open and is reported once; one that is disabled closes', async () => {
  const container = document.createElement('div'); document.body.append(container); const changes: unknown[] = [], error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const page = <><Accordion exclusive items={accordionItems.map(item => ({ ...item, open: item.value === 'fees', disabled: item.value === 'docs' }))} onExpandedChange={next => changes.push(next)} /><Collapsible label="More" onOpenChange={next => changes.push(next)}>Text</Collapsible></>;
  container.innerHTML = renderToString(page); const details = [...container.querySelectorAll('details')], state = () => details.map(part => part.open); expect(state()).toEqual([true, false, false, false]);
  // What the browser does with two sections of one name, and with the part that has none.
  details[0]!.open = false; for (const part of details.slice(1)) part.open = true;
  await act(async () => { roots.push(hydrateRoot(container, page)); }); await act(async () => { for (const part of details) part.dispatchEvent(new Event('toggle')); });
  expect(state()).toEqual([false, true, false, true]); expect(changes).toEqual([['time'], true]); expect(error).not.toHaveBeenCalled(); error.mockRestore();
});

const mount: MountAccordion = async props => {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  const changes: string[][] = []; let current = { items: accordionItems, ...props };
  const render = () => act(async () => root.render(<Accordion {...current} onExpandedChange={next => { changes.push(next); }} />));
  await render();
  return { root: container.querySelector<HTMLElement>('.hw-accordion')!, changes, act: run => act(async () => run()), update: async next => { current = { ...current, ...next }; await render(); } };
};
accordionCases(mount);
accordionMarkupCases(mount);
