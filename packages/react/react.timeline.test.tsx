import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { HawiyahProvider, Timeline } from './src/index.js';
import { contentMarkup, requestHandling, requestHandlingMarkup, requestHistory, requestHistoryMarkup } from '../core/test/fixtures/content-markup.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.restoreAllMocks(); });
const render = (node: ReactNode) => act(async () => root.render(node));
const list = () => container.querySelector('ol')!;
const warnings = () => (warn.mock.calls as unknown[][]).map(([message]) => String(message));

it('[TIMELINE-04] the state of a complete and an upcoming item is a hidden text in its heading; aria-current says the current one', async () => {
  await render(<Timeline {...requestHistory} />);
  expect(contentMarkup(list())).toBe(requestHistoryMarkup); expect(warn).not.toHaveBeenCalled();
});

it('[TIMELINE-05] without the texts nothing is printed and one warning names each; an item without a status needs none', async () => {
  const { completeLabel: _, upcomingLabel: __, ...rest } = requestHistory;
  await render(<Timeline {...rest} items={[{ id: 'a', title: 'Sent' }, { id: 'b', title: 'Read', status: 'current' }]} />); expect(warn).not.toHaveBeenCalled();
  await render(<Timeline {...rest} items={[...rest.items, { id: 'second', title: 'Paid', status: 'complete' }]} />);
  expect(container.querySelector('[data-hw-timeline-status]')).toBeNull(); expect(list().querySelector('h3')!.textContent).toBe('Received');
  expect(warnings()).toHaveLength(2); expect(warnings()[0]).toContain('"completeLabel"'); expect(warnings()[1]).toContain('"upcomingLabel"');
});

it('[TIMELINE-06] the root says that it is a list, takes native attributes and reads the texts of the provider', async () => {
  const { completeLabel: _, upcomingLabel: __, ...rest } = requestHistory;
  await render(<HawiyahProvider texts={{ completeLabel: 'Done', upcomingLabel: 'Later' }}><Timeline {...rest} id="history" className="own" /></HawiyahProvider>);
  expect([list().getAttribute('role'), list().id, list().className]).toEqual(['list', 'history', 'hw-timeline own']);
  expect([...container.querySelectorAll('h3')].map(title => title.textContent)).toEqual(['Received Done', 'In review', 'Decision Later']);
});

it('[TIMELINE-07] the server prints the same markup, and hydration changes nothing', async () => {
  for (const [node, markup] of [[<Timeline {...requestHistory} />, requestHistoryMarkup], [<Timeline {...requestHandling} />, requestHandlingMarkup]] as const) {
    const host = document.createElement('div'); host.innerHTML = renderToString(node); document.body.append(host);
    expect(contentMarkup(host.firstElementChild!)).toBe(markup);
    const errors = vi.fn(), error = vi.spyOn(console, 'error').mockImplementation(() => undefined); let hydrated: Root;
    await act(async () => { hydrated = hydrateRoot(host, node, { onRecoverableError: errors }); });
    expect(errors).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(contentMarkup(host.firstElementChild!)).toBe(markup);
    await act(async () => hydrated!.unmount()); host.remove();
  }
});

it('[TIMELINE-09] an entry shows its icon, the word of its tone as a badge and the office before the date; a word without a tone is hidden and replaces the general one', async () => {
  await render(<Timeline {...requestHandling} />);
  expect(contentMarkup(list())).toBe(requestHandlingMarkup); expect(list().querySelector('li')!.textContent).toBe('Returned Papers missingLicensing office 29 October 2026Add the lease.'); expect(warn).not.toHaveBeenCalled();
});

it('[TIMELINE-10] a tone that says something needs a word, and without it the general text stays; neutral and primary need none', async () => {
  const entry = (tone: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info') => ({ id: tone, title: tone, tone, status: 'complete' as const });
  await render(<Timeline {...requestHistory} items={[entry('neutral'), entry('primary')]} />); expect(warn).not.toHaveBeenCalled();
  await render(<Timeline {...requestHistory} items={[entry('success'), entry('warning'), entry('danger'), entry('info'), { ...entry('info'), id: 'again' }]} />);
  expect([...list().querySelectorAll('h3')].map(title => title.textContent)).toEqual(['success Complete', 'warning Complete', 'danger Complete', 'info Complete', 'info Complete']); expect(list().querySelector('.hw-badge')).toBeNull();
  expect(warnings()).toEqual(['success', 'warning', 'danger', 'info'].map(tone => expect.stringContaining(`Timeline requires "statusLabel" when an item has the tone "${tone}"`)));
});

it('[TIMELINE-11] without an icon only an entry with a tone has a marker of its own, and the size is written when it is given', async () => {
  await render(<Timeline {...requestHistory} items={[{ id: 'a', title: 'Sent' }, { id: 'b', title: 'Returned', tone: 'danger', statusLabel: 'Papers missing' }]} />);
  expect([...list().children].map(item => item.firstElementChild!.className)).toEqual(['', 'hw-timeline-marker']); expect([list().hasAttribute('data-size'), list().hasAttribute('data-markers')]).toEqual([false, false]);
  await render(<Timeline {...requestHistory} size="md" items={[{ id: 'a', title: 'Sent', byline: <b>Sara</b>, icon: 'upload-01' }]} />); expect(list().dataset).toMatchObject({ size: 'md', markers: 'icon' }); expect(list().querySelector('.hw-timeline-byline > b')!.textContent).toBe('Sara');
});
