import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { createApp, createCommentVNode, createSSRApp, h, nextTick, shallowRef, type App } from 'vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { giveShellLayout, keptInView, watched } from '../../core/test/fixtures/layout';
import { layoutAttributes, shellCases, shellParts } from '../../core/test/fixtures/layout-cases';
import { AppShell } from '../src/index.js';

type Regions = Partial<Record<'header' | 'sidebar' | 'aside' | 'footer', string | null>>;
let app: App | undefined; let show: (props: object, regions: Regions) => Promise<void>;
/** A slot that renders nothing leaves a comment, as `v-if` does. */
const node = (props: object, regions: Regions) => h(AppShell, { skipLabel: 'Skip', ...props }, { default: () => 'Main', ...Object.fromEntries(Object.entries(regions).map(([region, content]) => [region, () => content ?? createCommentVNode('v-if')])) });
beforeEach(() => {
  resetTextWarnings();
  const container = document.createElement('div'); document.body.append(container);
  show = async (props, regions) => {
    if (app) state.value = [props, regions];
    else { state.value = [props, regions]; app = createApp({ render: () => node(...state.value) }); app.mount(container); }
    await nextTick();
  };
});
const state = shallowRef<[object, Regions]>([{}, {}]);
afterEach(() => { app?.unmount(); app = undefined; vi.unstubAllGlobals(); vi.restoreAllMocks(); document.head.replaceChildren(); document.body.replaceChildren(); });

it.each(shellCases.map((entry, index) => [index, entry] as const))('[SHELL-03] shell case %i writes the same attributes and parts as in React and Angular', async (_, { props, regions, written, parts }) => {
  const html = await renderToString(createSSRApp({ render: () => node(props, Object.fromEntries(regions.map(region => [region, region]))) }));
  expect(layoutAttributes(html)[0]).toEqual(written);
  expect(shellParts(html)).toEqual(parts);
});

it('[SHELL-04] keeps in view what `sticky` names, follows the regions, and leaves nothing behind', async () => {
  giveShellLayout();
  const names = { sidebarLabel: 'Sections', asideLabel: 'Help' }, all = { header: 'Header', sidebar: 'Side', aside: 'Aside' };
  await show(names, all); expect(keptInView()).toEqual(['', null, null]);
  await show({ ...names, sticky: 'all' }, all); expect(keptInView()).toEqual(['72px', '0', '0']);
  await show({ ...names, sticky: 'header' }, all); expect(keptInView()).toEqual(['72px', null, null]);
  await show({ ...names, sticky: 'sidebar' }, all); expect(keptInView()).toEqual(['', '0', '0']);
  await show({ ...names, sticky: 'all' }, { sidebar: 'Side', aside: null }); expect(keptInView()).toEqual(['', '0']);
  await show({ ...names, sticky: 'all' }, all); expect(keptInView()).toEqual(['72px', '0', '0']);
  app!.unmount(); app = undefined; expect(document.documentElement.hasAttribute('style')).toBe(false); expect(watched()).toBe(0);
});

it('[SHELL-05] asks for the names of two side areas, and for none of a sidebar alone', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); const missing = () => warn.mock.calls.map(([message]) => /"(\w+)" when (.*?)\./.exec(String(message))?.slice(1));
  await show({}, { sidebar: 'Side', aside: null }); expect(missing()).toEqual([]); expect(document.querySelector('aside')!.hasAttribute('aria-label')).toBe(false);
  await show({}, { aside: 'Aside' }); expect(missing()).toEqual([['asideLabel', 'there is an aside']]);
  await show({ sidebarLabel: ' ', asideLabel: 'Help' }, { sidebar: 'Side', aside: 'Aside' }); expect(missing()).toEqual([['asideLabel', 'there is an aside'], ['sidebarLabel', 'there is an aside as well']]);
  expect([...document.querySelectorAll('aside')].map(side => side.getAttribute('aria-label'))).toEqual([null, 'Help']);
});
