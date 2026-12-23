import './fixtures/texts';
import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HwButtonComponent, HwIconButtonComponent } from '@hawiyah/angular';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { attributesOf, page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const click = (element: Element, type = 'click') => { const event = new MouseEvent(type, { bubbles: true, cancelable: true }); element.dispatchEvent(event); return event; };

// The Angular side of tests/button-parity.test.ts and tests/link-parity.test.ts: the same case ids and assertions on the DOM.
describe('button[hwButton]', () => {
  it('[BUTTON-01][actions-6] a button without type inside a form has type=button and does not submit; type="submit" submits', () => {
    const { root, state } = page(`<form (submit)="submitted = submitted + 1; $event.preventDefault()"><button hwButton id="plain">Save draft</button><button hwButton id="submit" type="submit">Send</button><button hwButton id="reset" [type]="kind">Reset</button></form>`, { submitted: 0, kind: 'reset' });
    const button = (id: string) => root.querySelector<HTMLButtonElement>(`#${id}`)!;
    expect(attributesOf(button('plain'))).toEqual({ class: 'hw-button', 'data-size': 'md', 'data-variant': 'primary', hwbutton: '', id: 'plain', type: 'button' });
    expect(button('submit').type).toBe('submit'); expect(button('reset').type).toBe('reset');
    button('plain').click(); expect(state.submitted).toBe(0);
    button('submit').click(); expect(state.submitted).toBe(1);
  });

  it('[BUTTON-02] loading: aria-disabled and aria-busy=true in place of disabled, no click and no submit; clearing loading removes both', () => {
    const { root, state, update } = page(`<form (submit)="submitted = submitted + 1; $event.preventDefault()"><button hwButton type="submit" [loading]="loading" loadingMessage="Sending" (click)="clicked = clicked + 1">Send</button></form>`, { loading: true, submitted: 0, clicked: 0 });
    const button = root.querySelector<HTMLButtonElement>('button')!;
    expect(button.disabled).toBe(false); expect(button.getAttribute('aria-disabled')).toBe('true'); expect(button.getAttribute('aria-busy')).toBe('true'); expect(button.textContent).toBe('Send');
    button.click(); expect(state.clicked).toBe(0); expect(state.submitted).toBe(0);
    update({ loading: false }); expect(button.hasAttribute('aria-disabled')).toBe(false); expect(button.hasAttribute('aria-busy')).toBe(false);
    button.click(); expect(state.clicked).toBe(1); expect(state.submitted).toBe(1);
  });
});

describe('button[hwIconButton]', () => {
  // RouterLink of @angular/router writes the address as a host binding and navigates in a host listener.
  const heard: string[] = [];
  const RouterLinkStandIn = Directive({ selector: '[routerLink]', standalone: true, inputs: ['routerLink'], host: { '[attr.href]': 'routerLink', '(click)': 'go()' } })(class { routerLink = ''; go() { heard.push(this.routerLink); } });

  it('[ICON-BUTTON-05][NAME-01][NAME-02][NAME-03] an aria-label or aria-labelledby on the button wins over label, and a bound one follows', () => {
    const { root, update } = page(`<h2 id="heading">Heading</h2><button hwIconButton icon="search-01" label="By label"></button><button hwIconButton icon="search-01" aria-label="Static name" label="Unused"></button>
      <button hwIconButton icon="search-01" aria-labelledby="heading"></button><button hwIconButton icon="search-01" [attr.aria-label]="name"></button>`, { name: 'Bound name' });
    const buttons = [...root.querySelectorAll('button')], names = () => buttons.map(button => button.getAttribute('aria-label')), bubbles = () => buttons.map(button => button.querySelector('.hw-tooltip')?.textContent ?? null);
    expect(names()).toEqual(['By label', 'Static name', null, 'Bound name']); expect(buttons[2]!.getAttribute('aria-labelledby')).toBe('heading');
    update({ name: 'Other name' }); expect(names()[3]).toBe('Other name'); expect(bubbles()).toEqual(['By label', 'Unused', null, 'Other name']);
  });

  it('[ICON-BUTTON-06] stands with hwMenuTrigger and hwPopoverTrigger on one element: a press opens, and disabled or loading stops it', () => {
    const { root, update } = page(`<hw-menu label="Actions" [items]="items"><button hwMenuTrigger hwIconButton icon="menu-01" label="Actions" loadingMessage="Loading" [disabled]="disabled" [loading]="loading"></button></hw-menu>
      <hw-popover label="Filters"><button hwIconButton hwPopoverTrigger icon="search-01" label="Filters" variant="outline"></button></hw-popover>`, { items: [{ value: 'open', label: 'Open' }], disabled: false, loading: false });
    for (const button of root.querySelectorAll<HTMLButtonElement>('.hw-icon-button')) {
      expect(button.getAttribute('aria-expanded')).toBe('false'); button.click(); update(); expect(button.getAttribute('aria-expanded')).toBe('true'); button.click(); update(); expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.getAttribute('aria-label')).toBe(button.closest('hw-menu') ? 'Actions' : 'Filters');
    }
    const trigger = root.querySelector<HTMLButtonElement>('hw-menu .hw-icon-button')!;
    update({ loading: true }); expect(trigger.disabled).toBe(false); trigger.click(); trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })); update(); expect(trigger.getAttribute('aria-expanded')).toBe('false');
    update({ loading: false, disabled: true }); expect(trigger.disabled).toBe(true); update({ disabled: false }); trigger.click(); update(); expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('[ICON-BUTTON-07] stands with a router link on one element: an unavailable one has no address and does not navigate', () => {
    class Host { to = '/home'; disabled = false; }
    Component({ standalone: true, changeDetection: ChangeDetectionStrategy.Default, imports: [HwIconButtonComponent, HwButtonComponent, RouterLinkStandIn], template: `<a hwIconButton icon="home-01" label="Home" [routerLink]="to" [disabled]="disabled"></a><a hwButton [routerLink]="to" [disabled]="disabled">Home</a>` })(Host);
    const fixture = TestBed.createComponent(Host); document.body.append(fixture.nativeElement); fixture.detectChanges();
    const update = (changes: Partial<Host>) => { Object.assign(fixture.componentInstance, changes); fixture.changeDetectorRef.markForCheck(); fixture.detectChanges(); };
    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')], addresses = () => links.map(link => link.getAttribute('href')), press = () => links.map(link => click(link).defaultPrevented);
    expect(addresses()).toEqual(['/home', '/home']); expect(press()).toEqual([false, false]); expect(heard.splice(0)).toEqual(['/home', '/home']);
    update({ disabled: true }); expect(addresses()).toEqual([null, null]); expect(press()).toEqual([true, true]); expect(heard.splice(0)).toEqual([]);
    update({ to: '/start' }); expect(addresses()).toEqual([null, null]); update({ disabled: false }); expect(addresses()).toEqual(['/start', '/start']); expect(press()).toEqual([false, false]); expect(heard.splice(0)).toEqual(['/start', '/start']);
  });

  it('[ICON-BUTTON-08] a template reference is the component: its element takes the focus back from a dialog', () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value() { this.open = true; } });
    const { root, update } = page(`<button #trigger hwIconButton icon="search-01" label="Search" (click)="dialog.show(trigger.element)"></button><hw-dialog #dialog title="Search" closeLabel="Close"><p>Body</p></hw-dialog>`);
    const button = root.querySelector<HTMLButtonElement>('button.hw-icon-button')!; button.click(); update(); const dialog = root.querySelector('dialog')!; expect(dialog.open).toBe(true);
    dialog.open = false; dialog.dispatchEvent(new Event('close')); update(); expect(document.activeElement).toBe(button);
  });
});

describe('a[hwLink]', () => {
  it('[LINK-01][actions-7] the attributes of the anchor stay on a.hw-link; variant, current and external are written on it', () => {
    const { root, update } = page(`<a hwLink id="plain" class="mine" href="/guide" aria-label="Guide" hreflang="ar" download>Guide</a><a hwLink id="variant" href="/x" variant="neutral" current>Here</a>
      <a hwLink id="external" href="https://example.org/" rel="author" [external]="external">Out</a><a hwLink id="bare" href="https://example.org/" external>Out</a>`, { external: true });
    const link = (id: string) => root.querySelector<HTMLAnchorElement>(`#${id}`)!;
    expect(attributesOf(link('plain'))).toEqual({ 'aria-label': 'Guide', class: 'hw-link mine', download: '', href: '/guide', hreflang: 'ar', hwlink: '', id: 'plain' });
    expect(attributesOf(link('variant'))).toEqual({ 'aria-current': 'page', class: 'hw-link', current: '', 'data-variant': 'neutral', href: '/x', hwlink: '', id: 'variant', variant: 'neutral' });
    expect(link('external').target).toBe('_blank'); expect(link('external').rel).toBe('author noopener noreferrer'); expect(link('bare').rel).toBe('noopener noreferrer');
    update({ external: false }); expect(link('external').hasAttribute('target')).toBe(false); expect(link('external').rel).toBe('author');
    expect(root.querySelector('hw-link')).toBeNull();
  });

  it('[LINK-02] disabled: no href, role=link, aria-disabled=true, tabindex=-1; click and auxclick are cancelled and no listener of the application runs; enabling restores the href', () => {
    const { root, state, update } = page(`<a hwLink id="link" [href]="href" [disabled]="disabled" (click)="clicks = clicks + 1" (auxclick)="clicks = clicks + 1"><span>Next</span></a><a hwLink id="static" href="/static" disabled>Static</a>`, { href: '/next', disabled: true, clicks: 0 });
    const link = root.querySelector<HTMLAnchorElement>('#link')!, fixed = root.querySelector<HTMLAnchorElement>('#static')!;
    for (const anchor of [link, fixed]) { expect(anchor.hasAttribute('href')).toBe(false); expect(anchor.getAttribute('role')).toBe('link'); expect(anchor.getAttribute('aria-disabled')).toBe('true'); expect(anchor.getAttribute('tabindex')).toBe('-1'); }
    const outside: Event[] = []; link.addEventListener('click', event => outside.push(event));
    for (const target of [link, link.querySelector('span')!]) for (const type of ['click', 'auxclick']) expect(click(target, type).defaultPrevented, type).toBe(true);
    expect(state.clicks).toBe(0); expect(outside).toEqual([]);
    // An href the application changes while the link is disabled is the one that comes back.
    update({ href: '/later' }); expect(link.hasAttribute('href')).toBe(false);
    update({ disabled: false });
    expect(link.getAttribute('href')).toBe('/later'); for (const name of ['role', 'aria-disabled', 'tabindex']) expect(link.hasAttribute(name), name).toBe(false);
    const event = click(link); expect(event.defaultPrevented).toBe(false); expect(state.clicks).toBe(1); expect(outside).toHaveLength(1);
    update({ disabled: true }); expect(link.hasAttribute('href')).toBe(false); update({ disabled: false }); expect(link.getAttribute('href')).toBe('/later');
  });
});
