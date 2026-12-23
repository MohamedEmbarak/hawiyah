import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { Indicator } from './src/index.js';
import { contentMarkup, indicatorMarkup } from '../core/test/fixtures/content-markup.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.restoreAllMocks(); });
const render = async (node: ReactNode) => { await act(async () => root.render(node)); return contentMarkup(container.firstElementChild!); };
const person = <b>SA</b>;

it('[INDICATOR-04] a count or a dot stands on the corner of the element, with its meaning in words after it', async () => {
  expect(await render(<Indicator count={3} anchor="circle" label="3 open requests">{person}</Indicator>)).toBe(indicatorMarkup.count);
  expect(await render(<Indicator dot tone="success" placement="bottom-start" label="Online">{person}</Indicator>)).toBe(indicatorMarkup.dot);
  expect(await render(<Indicator count={3}>{person}</Indicator>)).toBe(indicatorMarkup.silent); expect(await render(<Indicator count={0} label="0 open requests">{person}</Indicator>)).toBe(indicatorMarkup.nothing);
  expect(warn).not.toHaveBeenCalled();
});

it('[INDICATOR-05] alone in a line the number is read as it stands, or its words in its place, and nothing to tell writes nothing', async () => {
  expect(await render(<Indicator count={12} />)).toBe(indicatorMarkup.alone); expect(await render(<Indicator count={12} tone="neutral" label="12 open requests" />)).toBe(indicatorMarkup.aloneWords);
  expect(await render(<Indicator count={0} label="No open requests" />)).toBe(indicatorMarkup.empty); expect(await render(<Indicator count={0} />)).toBe(indicatorMarkup.empty);
});

it('[INDICATOR-06] a dot without words is reported, but not on a button, whose name says it', async () => {
  await render(<Indicator dot><button aria-label="Messages, 3 new" /></Indicator>); expect(warn).not.toHaveBeenCalled();
  await render(<Indicator dot key="person" id="own" className="mine">{person}</Indicator>); expect(warn).toHaveBeenCalledTimes(1); expect(String(warn.mock.calls[0]![0])).toContain('Indicator requires "label"');
  expect([container.firstElementChild!.id, container.firstElementChild!.className]).toEqual(['own', 'hw-indicator mine']);
});

it('[INDICATOR-07] the server prints the same markup, and hydration changes nothing', async () => {
  const node = <h2>Requests <Indicator count={12} /></h2>, host = document.createElement('div'); host.innerHTML = renderToString(node); document.body.append(host);
  const errors = vi.fn(), error = vi.spyOn(console, 'error').mockImplementation(() => undefined); let hydrated: Root;
  await act(async () => { hydrated = hydrateRoot(host, node, { onRecoverableError: errors }); });
  expect(errors).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(contentMarkup(host.querySelector('.hw-indicator')!)).toBe(indicatorMarkup.alone); expect(host.textContent).toBe('Requests 12');
  await act(async () => hydrated!.unmount()); host.remove();
});
