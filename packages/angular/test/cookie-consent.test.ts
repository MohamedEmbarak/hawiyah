import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { provideHawiyah } from '@hawiyah/angular';
import { attributesOf, contentOf, page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const texts = 'title="Cookies" description="We use cookies to improve the service." acceptLabel="Accept" rejectLabel="Reject"';

// The Angular side of tests/cookie-consent-parity.test.ts: the same case ids and assertions on the DOM.
describe('CookieConsent', () => {
  it('[CONSENT-01][service-patterns-19] the buttons are inside div.hw-button-group in the order Accept, Reject, Preferences (only with a listener)', () => {
    const { root } = page(`<hw-cookie-consent ${texts} policyHref="/cookies" policyLabel="Cookie policy" preferencesLabel="Preferences" (preferencesRequested)="seen = true"><p id="extra">More</p></hw-cookie-consent>`, { seen: false });
    const region = root.querySelector('.hw-cookie-consent')!;
    expect(contentOf(region).map(node => (node as Element).localName)).toEqual(['h2', 'p', 'a', 'p', 'div']); expect(region.querySelector('p')!.textContent).toBe('We use cookies to improve the service.');
    expect(attributesOf(region.querySelector('a')!)).toEqual({ class: 'hw-link', href: '/cookies' }); expect(region.querySelector('a')!.textContent).toBe('Cookie policy');
    const group = region.lastElementChild!; expect(attributesOf(group)).toEqual({ class: 'hw-button-group' });
    expect([...group.children].map(button => [button.localName, button.getAttribute('type'), button.className, button.getAttribute('data-variant'), button.textContent])).toEqual([['button', 'button', 'hw-button', 'primary', 'Accept'], ['button', 'button', 'hw-button', 'primary', 'Reject'], ['button', 'button', 'hw-button', 'secondary', 'Preferences']]);
    // Tab order is the document order: the policy link, then the three buttons; nothing carries a tabindex.
    expect([...region.querySelectorAll('a, button')].map(control => control.textContent)).toEqual(['Cookie policy', 'Accept', 'Reject', 'Preferences']); expect(region.querySelector('[tabindex]')).toBeNull();
  });

  it('[CONSENT-18] accept and reject have one look, which choiceVariant sets for both; the way to the preferences is quieter', () => {
    const { root } = page(['', 'choiceVariant="primary"', 'choiceVariant="secondary"'].map(look => `<hw-cookie-consent ${texts} ${look} preferencesLabel="Choose in detail" (preferencesRequested)="seen = true" />`).join(''), { seen: false });
    expect([...root.querySelectorAll('hw-cookie-consent')].map(region => [...region.querySelectorAll('button')].map(button => button.dataset['variant']))).toEqual([['primary', 'primary', 'secondary'], ['primary', 'primary', 'secondary'], ['secondary', 'secondary', 'ghost']]);
  });

  it('[CONSENT-02][R04] the region is labelled by its h2 and carries no aria-label; an application aria-label replaces the reference', () => {
    const { root } = page(`<hw-cookie-consent ${texts} /><hw-cookie-consent ${texts} aria-label="Cookie choices" />`);
    const [region, named] = [...root.querySelectorAll('hw-cookie-consent')];
    const heading = region!.querySelector('h2')!; expect(heading.textContent).toBe('Cookies'); expect(heading.id).not.toBe('');
    expect(region!.getAttribute('aria-labelledby')).toBe(heading.id); expect(region!.className).toBe('hw-cookie-consent'); expect(region!.getAttribute('role')).toBe('region'); expect(region!.hasAttribute('aria-label')).toBe(false); expect(region!.hasAttribute('title')).toBe(false);
    expect(named!.getAttribute('aria-label')).toBe('Cookie choices'); expect(named!.hasAttribute('aria-labelledby')).toBe(false); expect(named!.querySelector('h2')!.textContent).toBe('Cookies');
    expect(heading.id).not.toBe(named!.querySelector('h2')!.id);
  });

  it('[STATE-01] Reject notifies consent(\'rejected\') once, then open false once, and the region is hidden', () => {
    const { root, state, update } = page(`<hw-cookie-consent ${texts} (consent)="events.push($event)" (openChange)="events.push($event)" />`, { events: [] as unknown[] });
    const region = root.querySelector<HTMLElement>('hw-cookie-consent')!; expect(region.hidden).toBe(false);
    [...region.querySelectorAll('button')].find(button => button.textContent === 'Reject')!.click(); update();
    expect(state.events).toEqual(['rejected', false]); expect(region.hasAttribute('hidden')).toBe(true); expect(region.isConnected).toBe(true);
  });

  it('[STATE-01] Accept notifies consent(\'accepted\'); Preferences only notifies and keeps the region open', () => {
    const { root, state, update } = page(`<hw-cookie-consent ${texts} preferencesLabel="Preferences" (consent)="events.push($event)" (openChange)="events.push($event)" (preferencesRequested)="events.push('preferences')" />`, { events: [] as unknown[] });
    const region = root.querySelector<HTMLElement>('hw-cookie-consent')!, button = (name: string) => [...region.querySelectorAll('button')].find(entry => entry.textContent === name)!;
    button('Preferences').click(); update(); expect(state.events).toEqual(['preferences']); expect(region.hasAttribute('hidden')).toBe(false);
    button('Accept').click(); update(); expect(state.events).toEqual(['preferences', 'accepted', false]); expect(region.hasAttribute('hidden')).toBe(true);
  });

  // Convention controlled-and-observable-state for Angular: a written value is the initial state and the component then
  // updates its own field, so an open that the application does not write back still closes with the choice.
  it('[STATE-02] a bound open that the application keeps is the initial state: consent and open false are each reported once and the region closes', () => {
    const { root, state, update } = page(`<hw-cookie-consent ${texts} [open]="open" (openChange)="events.push($event)" (consent)="events.push($event)" />`, { open: true, events: [] as unknown[] });
    const region = root.querySelector<HTMLElement>('hw-cookie-consent')!;
    region.querySelectorAll('button')[1]!.click(); update();
    expect(state.events).toEqual(['rejected', false]); expect(state.open).toBe(true); expect(region.hasAttribute('hidden')).toBe(true);
  });

  it('[STATE-03][STATE-04] setting open from the application does not notify; [(open)] round-trips', () => {
    const { root, state, update } = page(`<hw-cookie-consent ${texts} [(open)]="open" (openChange)="events.push($event)" (consent)="events.push($event)" />`, { open: false, events: [] as unknown[] });
    const region = root.querySelector<HTMLElement>('hw-cookie-consent')!;
    expect(region.hasAttribute('hidden')).toBe(true); expect(region.querySelector('h2')!.textContent).toBe('Cookies');
    update({ open: true }); expect(region.hasAttribute('hidden')).toBe(false); expect(state.events).toEqual([]);
    region.querySelector('button')!.click(); update(); expect(state.open).toBe(false); expect(state.events).toEqual(['accepted', false]); expect(region.hasAttribute('hidden')).toBe(true);
    update({ open: true }); expect(region.hasAttribute('hidden')).toBe(false); expect(state.events).toHaveLength(2);
  });

  it('[TEXT-03] no Preferences button and no policy link without their switch; their texts are then not required', () => {
    const { root, update } = page(`<hw-cookie-consent ${texts} />`); update();
    expect(root.querySelectorAll('button')).toHaveLength(2); expect(root.querySelector('a')).toBeNull();
  });

  it('[TEXT-01] title, description, acceptLabel and rejectLabel missing: nothing in their place and one warning each; policyLabel and preferencesLabel only under their condition', () => {
    const warnings = missingTextWarnings();
    const { root, update } = page(`<hw-cookie-consent [title]="''" [description]="''" [acceptLabel]="''" [rejectLabel]="''" policyHref="/cookies" (preferencesRequested)="seen = true" />`, { seen: false }); update();
    const region = root.querySelector('hw-cookie-consent')!;
    expect(region.textContent).toBe(''); expect(region.querySelector('h2')).toBeNull(); expect(region.hasAttribute('aria-labelledby')).toBe(false); expect(region.querySelectorAll('button')).toHaveLength(3);
    expect(warnings.map(warning => warning.split('.')[0])).toEqual(['title', 'description', 'acceptLabel', 'rejectLabel', 'policyLabel" when policyHref is set', 'preferencesLabel" when a preferencesRequested listener is bound'].map(name => `Hawiyah: hw-cookie-consent requires "${name}${name.includes('"') ? '' : '"'}`));
  });

  it('[CONSENT-04][service-patterns-21] variant=banner writes data-variant on .hw-cookie-consent; no attribute without it', () => {
    const { root } = page(`<hw-cookie-consent ${texts} variant="banner" /><hw-cookie-consent ${texts} />`);
    expect([...root.querySelectorAll('.hw-cookie-consent')].map(region => region.getAttribute('data-variant'))).toEqual(['banner', null]);
  });
});

// What the component does after the choice: saving, the message, the way back and the focus.
describe('CookieConsent after the choice', () => {
  const labels = 'title="Cookies on this service" description="We use optional cookies." acceptLabel="Accept all" rejectLabel="Reject all"';
  const answer = 'successMessage="You rejected the optional cookies." hideLabel="Hide" undoLabel="Undo"', message = 'You rejected the optional cookies.';
  const question = ['Cookies on this service', 'We use optional cookies.', ['Accept all', 'Reject all']];
  const region = () => document.querySelector<HTMLElement>('hw-cookie-consent')!;
  const button = (text: string) => [...document.querySelectorAll<HTMLButtonElement>('button')].find(item => item.textContent === text)!;
  /** The parts of the region that a reader finds, in order. */
  const shown = () => [...region().children].filter(part => !(part as HTMLElement).hidden).map(part => part.matches('.hw-button-group') ? [...part.children].map(item => item.textContent) : part.textContent);
  const spoken = () => document.querySelector('[data-hw-announcer][role="status"]')?.textContent;
  function open<T extends object>(template: string, state: T = {} as T) {
    const host = page(template, state); host.update();
    return { ...host, press(text: string) { button(text).focus(); button(text).click(); host.update(); } };
  }

  it('[CONSENT-07] with successMessage the region stays open after the choice: the message replaces the question and takes the focus, with Undo and Hide in one group', () => {
    const { state, press } = open(`<hw-cookie-consent ${labels} ${answer} (consent)="events.push($event)" (openChange)="events.push($event)" (undone)="events.push('undo')"><p>More about cookies</p></hw-cookie-consent>`, { events: [] as unknown[] });
    const title = region().querySelector('h2')!; press('Reject all');
    expect(state.events).toEqual(['rejected']); expect(region().hasAttribute('hidden')).toBe(false); expect(shown()).toEqual([message, ['Undo', 'Hide']]);
    const text = region().querySelector<HTMLElement>('p.hw-cookie-consent-message')!;
    expect(text.getAttribute('tabindex')).toBe('-1'); expect(document.activeElement).toBe(text);
    expect(text.nextElementSibling!.className).toBe('hw-button-group'); expect([...text.nextElementSibling!.children].map(item => (item as HTMLElement).dataset.variant)).toEqual(['secondary', 'secondary']);
    // The title is hidden and still names the region.
    expect(region().querySelector('h2')).toBe(title); expect(title.hidden).toBe(true); expect(region().getAttribute('aria-labelledby')).toBe(title.id);
  });

  it('[CONSENT-08] Hide closes the region, reports open false once and gives the focus to finalFocus; a focus elsewhere stays', () => {
    const named = open(`<button #menu>Menu</button><input><hw-cookie-consent ${labels} ${answer} [finalFocus]="menu" (openChange)="events.push($event)" />`, { events: [] as unknown[] });
    named.press('Accept all'); expect(button('Undo')).toBeUndefined(); named.press('Hide'); expect(region().hasAttribute('hidden')).toBe(true); expect(named.state.events).toEqual([false]); expect(document.activeElement).toBe(button('Menu'));
    document.body.replaceChildren(); const plain = open(`<button>Menu</button><hw-cookie-consent ${labels} ${answer} />`); plain.press('Accept all'); plain.press('Hide'); expect(region().hasAttribute('hidden')).toBe(true); expect(document.activeElement).not.toBe(button('Menu'));
    // The application closes it while the reader is somewhere else.
    document.body.replaceChildren(); const other = open(`<button #menu>Menu</button><input><hw-cookie-consent ${labels} [open]="open" [finalFocus]="menu" />`, { open: true });
    document.querySelector('input')!.focus(); other.update({ open: false }); expect(region().hasAttribute('hidden')).toBe(true); expect(document.activeElement).toBe(document.querySelector('input'));
  });

  it('[CONSENT-08] without a message the choice closes the region at once, also when the application takes it off the page, and finalFocus receives the focus', () => {
    const removed = open(`<button #menu>Menu</button>@if (asked) {<hw-cookie-consent ${labels} [finalFocus]="menu" (consent)="asked = false" />}`, { asked: true });
    removed.press('Accept all'); expect(region()).toBeNull(); expect(document.activeElement).toBe(button('Menu'));
    document.body.replaceChildren(); const hidden = open(`<button #menu>Menu</button><hw-cookie-consent ${labels} [finalFocus]="menu" />`); hidden.press('Reject all'); expect(region().hasAttribute('hidden')).toBe(true); expect(document.activeElement).toBe(button('Menu'));
  });

  it('[CONSENT-17] the settings that the question opened close together with it: the focus, which is lost with them, goes to finalFocus', () => {
    const view = open(`<button #menu>Menu</button><hw-cookie-consent ${labels} [open]="open" (preferencesRequested)="asked = true" preferencesLabel="Settings" [finalFocus]="menu" />`, { open: true, asked: false });
    view.update({ open: false }); expect(document.activeElement).toBe(document.body);
    view.update({ open: true }); view.press('Settings'); view.update({ open: false }); expect(document.activeElement).toBe(button('Menu'));
  });

  it('[CONSENT-09] Undo shows the question again with the focus on its title, as often as the reader wants; without a listener there is no such button', () => {
    const { state, press } = open(`<hw-cookie-consent ${labels} ${answer} (consent)="events.push($event)" (undone)="events.push('undo')" />`, { events: [] as unknown[] });
    for (const choice of ['Accept all', 'Reject all']) {
      press(choice); press('Undo'); expect(shown()).toEqual(question); expect(document.activeElement).toBe(region().querySelector('h2')); expect(region().hasAttribute('hidden')).toBe(false);
    }
    expect(state.events).toEqual(['accepted', 'undo', 'rejected', 'undo']);
    // The title takes the focus for this once.
    button('Accept all').focus(); expect(region().querySelector('h2')!.hasAttribute('tabindex')).toBe(false);
    document.body.replaceChildren(); open(`<hw-cookie-consent ${labels} ${answer} />`).press('Accept all'); expect(shown()).toEqual([message, ['Hide']]);
  });

  it('[CONSENT-10] with status the application decides: the pressed button is busy and keeps the focus, no button does anything, an error stands above the buttons and they work again', async () => {
    const { state, update, press } = open(`<hw-cookie-consent ${labels} ${answer} [status]="status" loadingMessage="Saving your choice" errorMessage="Your choice was not saved." preferencesLabel="Manage" (consent)="events.push($event)" (openChange)="events.push($event)" (preferencesRequested)="events.push('manage')" />`, { status: 'idle', events: [] as unknown[] });
    press('Reject all'); expect(state.events).toEqual(['rejected']); expect(shown()).toEqual([question[0], question[1], ['Accept all', 'Reject all', 'Manage']]);
    update({ status: 'loading' });
    const buttons = () => [...region().querySelectorAll('button')].map(item => [item.getAttribute('aria-busy'), item.getAttribute('aria-disabled'), item.disabled]);
    expect(buttons()).toEqual([[null, 'true', false], ['true', 'true', false], [null, 'true', false]]); expect(document.activeElement).toBe(button('Reject all'));
    await vi.waitFor(() => expect(spoken()).toBe('Saving your choice'));
    for (const text of ['Accept all', 'Reject all', 'Manage']) press(text); expect(state.events).toEqual(['rejected']);
    update({ status: 'error' });
    const alert = region().querySelector('p.hw-error')!; expect(alert.getAttribute('role')).toBe('alert'); expect(alert.textContent).toBe('Your choice was not saved.'); expect(alert.nextElementSibling!.className).toBe('hw-button-group');
    expect(buttons()).toEqual([[null, null, false], [null, null, false], [null, null, false]]); press('Reject all'); press('Manage'); expect(state.events).toEqual(['rejected', 'rejected', 'manage']);
    update({ status: 'success' }); expect(shown()).toEqual([message, ['Hide']]); expect(document.activeElement).toBe(region().querySelector('.hw-cookie-consent-message')); expect(region().querySelector('.hw-error')).toBeNull(); expect(state.events).toHaveLength(3);
    update({ status: 'idle' }); expect(document.activeElement).toBe(region().querySelector('h2'));
  });

  it('[CONSENT-11] status success without a message leaves nothing to read, so the region is gone', () => {
    const { update } = open(`<hw-cookie-consent ${labels} [status]="status" loadingMessage="Saving" />`, { status: 'loading' }); expect(region().hasAttribute('hidden')).toBe(false); update({ status: 'success' }); expect(region().hasAttribute('hidden')).toBe(true);
  });

  it('[CONSENT-12] a missing text renders nothing and is reported once; hideLabel is never the common text for a password', () => {
    const warnings = missingTextWarnings(), names = () => warnings.splice(0).map(warning => /requires "(\w+)"/.exec(warning)![1]);
    TestBed.configureTestingModule({ providers: [provideHawiyah({ texts: { hideLabel: 'Hide password' } })] });
    open(`<hw-cookie-consent ${labels} successMessage="Saved" (undone)="seen = true" />`, { seen: false }).press('Accept all'); expect(shown()).toEqual(['Saved', []]); expect(names().sort()).toEqual(['hideLabel', 'undoLabel']);
    document.body.replaceChildren(); open(`<hw-cookie-consent ${labels} hideLabel="Hide" />`).press('Accept all'); expect(shown()).toEqual([['Hide']]); expect(names()).toEqual(['successMessage']);
    document.body.replaceChildren(); const { update } = open(`<hw-cookie-consent ${labels} [status]="status" />`, { status: 'loading' }); update({ status: 'error' }); expect(region().querySelector('.hw-error')).toBeNull(); expect(names()).toEqual(['loadingMessage', 'errorMessage']);
  });

  it('[CONSENT-12] the message may depend on the choice: the label of the button says beforehand that there will be one', () => {
    open(`<hw-cookie-consent ${labels} hideLabel="Hide" [successMessage]="choice ? 'You ' + choice + ' the optional cookies.' : ''" (consent)="choice = $event" />`, { choice: '' }).press('Accept all'); expect(shown()).toEqual(['You accepted the optional cookies.', ['Hide']]);
  });

  it('[CONSENT-13] a reader who has gone on while the choice was saved keeps the focus and hears the message', async () => {
    const { update, press } = open(`<input><hw-cookie-consent ${labels} ${answer} [status]="status" loadingMessage="Saving" />`, { status: 'idle' }); press('Accept all'); update({ status: 'loading' }); document.querySelector('input')!.focus();
    update({ status: 'success' }); expect(document.activeElement).toBe(document.querySelector('input')); expect(shown()).toEqual([message, ['Hide']]); await vi.waitFor(() => expect(spoken()).toContain(message));
  });

  it('[CONSENT-14] a region that opens again asks again', () => {
    const { press } = open(`<button (click)="open = true">Cookie settings</button><hw-cookie-consent ${labels} ${answer} [(open)]="open" />`, { open: true }); press('Accept all'); press('Hide'); expect(region().hasAttribute('hidden')).toBe(true);
    press('Cookie settings'); expect(region().hasAttribute('hidden')).toBe(false); expect(shown()).toEqual(question);
  });

  it('[CONSENT-20] variant top and banner are said to the stylesheet; what a fixed banner covers stands on the root element until it leaves the page', () => {
    const size = () => document.documentElement.style.getPropertyValue('--hw-cookie-consent-size'), box = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 200 } as DOMRect);
    open(`<hw-cookie-consent ${labels} variant="top" />`); expect(region().dataset['variant']).toBe('top'); expect(size()).toBe(''); document.body.replaceChildren();
    const { fixture } = open(`<hw-cookie-consent ${labels} variant="banner" style="position: fixed; bottom: 16px" />`); expect(region().dataset['variant']).toBe('banner'); expect(size()).toBe('216px');
    fixture.destroy(); expect(document.documentElement.hasAttribute('style')).toBe(false); box.mockRestore();
  });
});
