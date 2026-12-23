import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { h } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HwAppShellComponent, HwPortalHeaderComponent, HwPortalLayoutComponent, HwSkipLinkComponent, provideHawiyah } from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import { AppShell as ReactShell } from '../packages/react/src/app-shell';
import { PortalLayout as ReactLayout } from '../packages/react/src/portal';
import { PortalHeader as ReactHeader } from '../packages/react/src/portal-header';
import { HawiyahProvider as ReactProvider } from '../packages/react/src/provider';
import { SkipLink as ReactSkipLink } from '../packages/react/src/skip-link';
import { AppShell as VueShell } from '../packages/vue/src/app-shell';
import { PortalHeader as VueHeader } from '../packages/vue/src/portal-header';
import { PortalLayout as VueLayout } from '../packages/vue/src/portal-layout';
import { HawiyahProvider as VueProvider } from '../packages/vue/src/provider';
import { SkipLink as VueSkipLink } from '../packages/vue/src/skip-link';
import { adapters, show, warnings, type Adapter, type Props, type Subject } from './adapters';

/* SkipLink in React, Vue and Angular, on its own and in the components that start with one. */

const subject: Subject = { react: ReactSkipLink, vue: VueSkipLink, angular: HwSkipLinkComponent, tag: 'a hwSkipLink' };
/** Stands inside a provider that holds the common text. */
const texts = { skipLabel: 'Skip to content' };
const provided: Subject = {
  ...subject,
  react: (props: Props) => createElement(ReactProvider, { texts }, createElement(ReactSkipLink, props as never)),
  vue: (props: Props, { slots }: { slots: never }) => h(VueProvider, { texts }, () => h(VueSkipLink, props as never, slots)),
};
async function skip(adapter: Adapter, targetId: string, text?: string, from = subject) {
  if (from === provided && adapter === 'angular') TestBed.resetTestingModule().configureTestingModule({ providers: [provideHawiyah({ texts })] });
  const view = await show(adapter, from, { targetId, ...(adapter === 'react' && text ? { children: text } : {}) }, { slots: text ? { default: () => text } : {}, content: text ?? '' });
  return { ...view, link: view.host.querySelector<HTMLAnchorElement>('a.hw-skip-link')! };
}
const page = (...ids: string[]) => { for (const id of ids) document.body.insertAdjacentHTML('beforeend', `<section id="${id}"></section>`); return ids.map(id => document.getElementById(id)!); };
/** The address and the history as they were, whatever the links do. */
const history = () => { const { href } = window.location, { length } = window.history; return () => { expect(window.location.href).toBe(href); expect(window.history.length).toBe(length); }; };
let position: ReturnType<typeof vi.fn>;
beforeEach(() => { position = vi.fn(); Element.prototype.scrollIntoView = position as never; });

describe.each(adapters)('%s', adapter => {
  it('[sk-focus] a press moves the focus to the target and leaves the address and the history as they are', async () => {
    const { link, run } = await skip(adapter, 'search', 'Skip to the search'), [search] = page('search'), unchanged = history();
    expect(link.getAttribute('href')).toBe('#search'); expect(link.textContent).toBe('Skip to the search'); link.focus();
    const press = new MouseEvent('click', { bubbles: true, cancelable: true }); await run(() => link.dispatchEvent(press));
    expect(press.defaultPrevented).toBe(true); expect(document.activeElement).toBe(search); expect(position).toHaveBeenCalled(); unchanged(); expect(warnings()).toEqual([]);
    // The temporary place in the tab order goes with the focus.
    expect(search!.getAttribute('tabindex')).toBe('-1'); search!.blur(); expect(search!.hasAttribute('tabindex')).toBe(false);
  });
  it('[sk-focus] a new target is the next one, and the focus that has moved is not taken back', async () => {
    const { link, run, set } = await skip(adapter, 'main', 'Skip'), [main, search] = page('main', 'search');
    await run(() => link.click()); expect(document.activeElement).toBe(main); await set({ targetId: 'search' }); expect(document.activeElement).toBe(main);
    expect(link.getAttribute('href')).toBe('#search'); await run(() => link.click()); expect(document.activeElement).toBe(search);
  });
  it('[sk-text] the text is its own, else that of the provider, and a missing one is reported once', async () => {
    expect((await skip(adapter, 'main', undefined, provided)).link.textContent).toBe('Skip to content'); expect((await skip(adapter, 'main', 'To the form', provided)).link.textContent).toBe('To the form'); expect(warnings()).toEqual([]);
    TestBed.resetTestingModule(); expect((await skip(adapter, 'main')).link.textContent).toBe(''); await skip(adapter, 'search');
    expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain(`${adapter === 'angular' ? 'hwSkipLink' : 'SkipLink'} requires "skipLabel" when it has no text of its own`);
  });
  it('[sk-used] the shell, the header and the layout start with it, and report its text under their own name', async () => {
    const parts: [string, Subject, Props][] = [
      ['AppShell', { react: ReactShell, vue: VueShell, angular: HwAppShellComponent, tag: 'hw-app-shell' }, { mainId: 'content' }],
      ['PortalHeader', { react: ReactHeader, vue: VueHeader, angular: HwPortalHeaderComponent, tag: 'hw-portal-header' }, { mainId: 'content', brand: 'Portal' }],
      ['PortalLayout', { react: ReactLayout, vue: VueLayout, angular: HwPortalLayoutComponent, tag: 'hw-portal-layout' }, { mainId: 'content', brand: 'Portal' }],
    ];
    for (const [name, part, props] of parts) {
      const view = await show(adapter, part, { ...props, skipLabel: 'Skip to content', ...(name !== 'AppShell' ? { menuLabel: 'Menu', navigationLabel: 'Main' } : {}) }), link = view.host.querySelector<HTMLAnchorElement>('a[href]')!, unchanged = history();
      const target = document.getElementById('content') ?? page('content')[0]!;
      expect(link.classList.contains('hw-skip-link'), name).toBe(true); expect(link.textContent, name).toBe('Skip to content'); expect(view.host.querySelectorAll('.hw-skip-link'), name).toHaveLength(1);
      await view.run(() => link.click()); expect(document.activeElement, name).toBe(target); unchanged(); expect(warnings(), name).toEqual([]);
      if (name !== 'PortalLayout') {
        await view.set({ skipLabel: undefined }); expect(view.host.querySelector('.hw-skip-link')!.textContent, name).toBe('');
        const tag = part.tag, asks = adapter === 'angular' ? tag : name; expect(warnings().filter(message => message.includes('"skipLabel"')), name).toEqual([expect.stringContaining(`${asks} requires "skipLabel"`)]);
      }
      (console.warn as never as ReturnType<typeof vi.fn>).mockClear(); target.remove();
    }
  });
});
it('[sk-ref] react: a new ref with each render does not take the focus from the target', async () => {
  const host = document.createElement('div'); document.body.append(host); const [main] = page('main'), root = createRoot(host), given: unknown[] = [];
  const draw = () => act(() => root.render(createElement(ReactSkipLink, { targetId: 'main', ref: (link: HTMLAnchorElement | null) => { given.push(link); }, children: 'Skip' })));
  await draw(); const link = host.querySelector('a')!; await act(() => link.click()); expect(document.activeElement).toBe(main);
  await draw(); expect(given).toEqual([link, null, link]); expect(document.activeElement).toBe(main); expect(main!.getAttribute('tabindex')).toBe('-1'); await act(() => root.unmount());
});
