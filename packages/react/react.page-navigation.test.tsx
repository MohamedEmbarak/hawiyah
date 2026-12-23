import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { PageNavigation } from './src/index.js';
import type { PageNavigationProps } from './src/index.js';
import { guidePages, testPageNavigation } from '../core/test/fixtures/page-navigation.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: { unmount(): void }[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
async function mount(node: ReactNode) { const container = document.createElement('div'), root = createRoot(container); document.body.append(container); roots.push(root); await act(() => root.render(node)); return container; }

testPageNavigation(pages => mount(<PageNavigation {...pages as PageNavigationProps} />));

it('[pagination-neighbour-titles] an aria-label or aria-labelledby names the landmark too, and a missing name is asked for once, only where links show', async () => {
  const { label: _, ...links } = guidePages, name = async (props: object) => { const nav = (await mount(<PageNavigation {...{ ...links, ...props } as PageNavigationProps} />)).querySelector('nav')!; return [nav.getAttribute('aria-label'), nav.getAttribute('aria-labelledby'), nav.id, nav.className]; };
  expect(await name({ 'aria-label': 'Guide', id: 'pages', className: 'own' })).toEqual(['Guide', null, 'pages', 'hw-page-navigation own']); expect(await name({ 'aria-labelledby': 'heading' })).toEqual([null, 'heading', '', 'hw-page-navigation']);
  await mount(<PageNavigation {...{} as PageNavigationProps} />); expect(warn).not.toHaveBeenCalled(); expect(await name({})).toEqual([null, null, '', 'hw-page-navigation']); await name({}); expect(warn).toHaveBeenCalledTimes(1); expect(warn.mock.calls[0]!.join(' ')).toContain('PageNavigation requires "label"');
});

it('[pagination-neighbour-titles] renders the same links on the server and hydrates without a mismatch', async () => {
  const node = <><PageNavigation {...guidePages} /><PageNavigation label="Empty" /></>, served = renderToString(node), container = document.createElement('div'); container.innerHTML = served; document.body.append(container);
  const error = vi.spyOn(console, 'error').mockImplementation(() => {}); await act(() => { roots.push(hydrateRoot(container, node)); }); expect(error).not.toHaveBeenCalled(); expect(container.innerHTML).toBe(served); expect(container.querySelectorAll('a')).toHaveLength(2);
});
