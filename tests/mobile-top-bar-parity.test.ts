import '@angular/compiler';
import { h } from 'vue';
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { HwMobileTopBarComponent } from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import { MobileTopBar as ReactBar } from '../packages/react/src/mobile-top-bar';
import { MobileTopBar as VueBar } from '../packages/vue/src/mobile-top-bar';
import { adapters, contentName, markup, show, warnings, type Adapter, type Inside, type Props } from './adapters';

/* The back control of MobileTopBar in React, Vue and Angular: a link while it has an address, a button while the application
   listens, nothing otherwise. */

const subject = { react: ReactBar, vue: VueBar, angular: HwMobileTopBarComponent, tag: 'hw-mobile-top-bar', events: { back: ['onBack', 'onBack', 'backRequested'] } } as const;
async function bar(adapter: Adapter, props: Props = {}, inside?: Inside) {
  const view = await show(adapter, subject, { title: 'Request 12', ...props }, inside), header = view.host.querySelector<HTMLElement>('header.hw-mobile-top-bar')!;
  return { ...view, header, back: () => header.querySelector<HTMLElement>('.hw-mobile-top-bar-back') };
}

it('[tb-markup] the back control has one markup in every adapter', async () => {
  for (const props of [{ backHref: '/requests', backLabel: 'Back to requests' }, { backLabel: 'Back to requests', showBackLabel: true }]) {
    const written: string[] = []; for (const adapter of adapters) written.push(markup((await bar(adapter, props)).back()!));
    expect(written[1]).toBe(written[0]); expect(written[2]).toBe(written[0]);
  }
  expect(warnings()).toEqual([]);
});
describe.each(adapters)('%s', adapter => {
  it('[tb-back] an address gives a link, also while the application listens, and the bar does not touch the history', async () => {
    const history = [vi.spyOn(window.history, 'back'), vi.spyOn(window.history, 'pushState')].map(spy => spy.mockImplementation(() => {})), { back, reports, run } = await bar(adapter, { backHref: '#requests', backLabel: 'Back to requests' });
    expect(back()!.localName).toBe('a'); expect(back()!.getAttribute('href')).toBe('#requests'); expect(back()!.getAttribute('aria-label')).toBe('Back to requests');
    expect(back()!.querySelector('.hw-icon')!.getAttribute('data-icon')).toBe('arrow-left-01'); expect(back()!.querySelector('.hw-icon')!.getAttribute('aria-hidden')).toBe('true');
    await run(() => back()!.click()); expect(reports).toEqual([]); for (const spy of history) { expect(spy).not.toHaveBeenCalled(); spy.mockRestore(); }
  });
  it('[tb-back] a listener gives a button, which reports each press and does nothing else', async () => {
    const goBack = vi.spyOn(window.history, 'back').mockImplementation(() => {}), { back, reports, run } = await bar(adapter, { backLabel: 'Back' });
    expect(back()!.localName).toBe('button'); expect((back() as HTMLButtonElement).type).toBe('button'); expect(back()!.getAttribute('aria-label')).toBe('Back');
    await run(() => back()!.click()); await run(() => back()!.click()); expect(reports.map(([name]) => name)).toEqual(['back', 'back']); expect(reports.every(([, value]) => value === undefined)).toBe(true); expect(goBack).not.toHaveBeenCalled(); goBack.mockRestore();
  });
  it('[tb-back] without either there is no control, and an empty place is not a box', async () => {
    const { back, header } = await bar(adapter, { back: undefined }); expect(back()).toBeNull(); expect(header.querySelector('button, a')).toBeNull();
    // Angular keeps the element that takes projected content; its sheet gives an empty one no box.
    const leading = header.querySelector('.hw-mobile-top-bar-leading'); if (adapter === 'angular') expect(leading!.children).toHaveLength(0); else expect(leading).toBeNull();
    expect(warnings()).toEqual([]);
  });
  it('[tb-label] the printed word is the name, and the arrow stands before it', async () => {
    const { back, set } = await bar(adapter, { backHref: '#requests', backLabel: 'Requests', showBackLabel: true });
    expect(back()!.hasAttribute('aria-label')).toBe(false); expect(contentName(back()!)).toBe('Requests'); expect([...back()!.querySelectorAll('.hw-icon, .hw-mobile-top-bar-back-label')].map(part => part.className)).toEqual(['hw-icon', 'hw-mobile-top-bar-back-label']);
    await set({ showBackLabel: false }); expect(back()!.getAttribute('aria-label')).toBe('Requests'); expect(back()!.textContent).toBe('');
  });
  it('[tb-label] a missing name is reported once, with its condition', async () => {
    const { back } = await bar(adapter, { showBackLabel: true }); expect(back()!.localName).toBe('button'); expect(back()!.querySelector('.hw-mobile-top-bar-back-label')).toBeNull(); await bar(adapter);
    expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain(`${adapter === 'angular' ? 'hw-mobile-top-bar' : 'MobileTopBar'} requires "backLabel" when ${adapter === 'react' ? 'onBack is given' : 'a back listener is bound'}`);
  });
  it('[tb-leading] content of the application takes the place of the control', async () => {
    const menu = adapter === 'react' ? { leading: createElement('button', { type: 'button', id: 'menu' }, 'Menu') } : {};
    const { back, header } = await bar(adapter, { backHref: '#requests', ...menu }, { slots: { leading: () => h('button', { type: 'button', id: 'menu' }, 'Menu') }, content: '<button hwTopBarLeading type="button" id="menu">Menu</button>' });
    expect(back()).toBeNull(); expect(header.querySelector('.hw-mobile-top-bar-leading > #menu')).not.toBeNull(); expect(warnings()).toEqual([]);
  });
  it('[tb-variant] the variant is written when it is given, and otherwise not', async () => {
    const { header, set } = await bar(adapter, { variant: undefined }); expect(header.hasAttribute('data-variant')).toBe(false); await set({ variant: 'main' }); expect(header.dataset.variant).toBe('main');
  });
});
