import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { giveShellLayout, keptInView, watched } from '../core/test/fixtures/layout';
import { layoutAttributes, shellCases, shellParts } from '../core/test/fixtures/layout-cases';
import { AppShell, type AppShellProps } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement, root: Root;
beforeEach(() => { resetTextWarnings(); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.head.replaceChildren(); document.body.replaceChildren(); });
const show = (props: AppShellProps) => act(async () => root.render(<AppShell skipLabel="Skip" {...props}>Main</AppShell>));

it.each(shellCases.map((entry, index) => [index, entry] as const))('[SHELL-03] shell case %i writes the same attributes and parts as in Vue and Angular', (_, { props, regions, written, parts }) => {
  const html = renderToString(<AppShell skipLabel="Skip" {...props} {...Object.fromEntries(regions.map(region => [region, region]))}>Main</AppShell>);
  expect(layoutAttributes(html)[0]).toEqual(written);
  expect(shellParts(html)).toEqual(parts);
});

it('[SHELL-04] keeps in view what `sticky` names, follows the regions, and leaves nothing behind', async () => {
  giveShellLayout();
  const all: AppShellProps = { header: 'Header', sidebar: 'Side', sidebarLabel: 'Sections', aside: 'Aside', asideLabel: 'Help' };
  await show(all); expect(keptInView()).toEqual(['', null, null]);
  await show({ ...all, sticky: 'all' }); expect(keptInView()).toEqual(['72px', '0', '0']);
  await show({ ...all, sticky: 'header' }); expect(keptInView()).toEqual(['72px', null, null]);
  await show({ ...all, sticky: 'sidebar' }); expect(keptInView()).toEqual(['', '0', '0']);
  await show({ ...all, sticky: 'all', header: undefined, aside: undefined }); expect(keptInView()).toEqual(['', '0']);
  await show({ ...all, sticky: 'all' }); expect(keptInView()).toEqual(['72px', '0', '0']);
  await act(async () => root.render(null)); expect(document.documentElement.hasAttribute('style')).toBe(false); expect(watched()).toBe(0);
});

it('[SHELL-05] asks for the names of two side areas, and for none of a sidebar alone', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); const missing = () => warn.mock.calls.map(([message]) => /"(\w+)" when (.*?)\./.exec(String(message))?.slice(1));
  await show({ sidebar: 'Side', aside: false }); expect(missing()).toEqual([]); expect(container.querySelector('aside')!.hasAttribute('aria-label')).toBe(false);
  await show({ aside: 'Aside' }); expect(missing()).toEqual([['asideLabel', 'there is an aside']]);
  await show({ sidebar: 'Side', sidebarLabel: ' ', aside: 'Aside', asideLabel: 'Help' }); expect(missing()).toEqual([['asideLabel', 'there is an aside'], ['sidebarLabel', 'there is an aside as well']]);
  expect([...container.querySelectorAll('aside')].map(side => side.getAttribute('aria-label'))).toEqual([null, 'Help']);
});
