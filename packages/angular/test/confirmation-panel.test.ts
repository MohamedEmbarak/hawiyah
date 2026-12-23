import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { HwConfirmationPanelComponent } from '@hawiyah/angular';
import { By } from '@angular/platform-browser';
import { markup, page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); delete (navigator as { clipboard?: unknown }).clipboard; vi.restoreAllMocks(); });

const reference = 'referenceLabel="Reference number" reference="HW-1024"';
const copy = 'copyLabel="Copy the reference number" copiedMessage="Copied" failedMessage="Copy failed"';
const copyMarkup = '<span class="hw-copy" data-state="idle"><button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="md" aria-label="Copy the reference number"><hw-icon class="hw-icon" data-icon="copy-01" aria-hidden="true"></hw-icon></button><span class="hw-copy-message" role="status" aria-live="polite" aria-atomic="true"></span></span>';

it('[cp-markup] renders the documented section, named by its heading', () => {
  const { root } = page(`<hw-confirmation-panel title="Request sent" description="We sent a copy to your email." ${reference} ${copy}><p>We reply within three days.</p><a hwConfirmationActions href="/requests">My requests</a></hw-confirmation-panel>`);
  const id = root.querySelector('h1')!.id; expect(id).not.toBe('');
  // The host of the copy button is the root of CopyButton: it stands where the other adapters render span.hw-copy.
  expect(markup(root.querySelector('section')!).replace(/<hw-copy-button( [^>]*)>/, '<span class="hw-copy" data-state="idle">').replace('</hw-copy-button>', '</span>')).toBe(markup(
    `<section class="hw-confirmation" data-tone="success" aria-labelledby="${id}"><span class="hw-confirmation-icon"><hw-icon class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></hw-icon></span>`
    + `<h1 class="hw-confirmation-title" id="${id}" tabindex="-1">Request sent</h1><p class="hw-confirmation-description">We sent a copy to your email.</p>`
    + `<p class="hw-confirmation-reference"><span>Reference number</span> <bdi class="hw-confirmation-reference-value">HW-1024</bdi>${copyMarkup}</p>`
    + '<div class="hw-confirmation-content"><p>We reply within three days.</p></div><div class="hw-confirmation-actions"><a hwconfirmationactions="" href="/requests">My requests</a></div></section>'));
  const button = root.querySelector('hw-copy-button')!; expect([button.className, button.getAttribute('data-state')]).toEqual(['hw-copy', 'idle']); expect(root.querySelector('hw-confirmation-panel')!.hasAttribute('title')).toBe(false);
});

it('[cp-optional] renders only what is given; an empty region matches :empty, which the stylesheet hides', () => {
  const { root } = page(`<hw-confirmation-panel title="Request sent" [headingLevel]="2" />`); const section = root.querySelector('section')!;
  expect([...section.children].filter(child => !child.matches(':empty')).map(child => child.localName)).toEqual(['span', 'h2']); expect([...section.querySelectorAll('.hw-confirmation-content, .hw-confirmation-actions')].map(region => region.matches(':empty'))).toEqual([true, true]);
  expect(section.getAttribute('aria-labelledby')).toBe(section.querySelector('h2')!.id);
});

it('[cp-tone] the tone sets data-tone and the decorative icon', () => {
  const { root, update } = page(`<hw-confirmation-panel title="Received" [tone]="tone" />`, { tone: 'info' });
  const shown = () => [root.querySelector<HTMLElement>('section')!.dataset['tone'], root.querySelector<HTMLElement>('.hw-icon')!.dataset['icon']];
  expect(shown()).toEqual(['info', 'information-circle']); update({ tone: 'warning' }); expect(shown()).toEqual(['warning', 'alert-02']);
});

it('[cp-focus] takes no focus by itself; focus() moves it to the heading of every level, which is outside the tab order', () => {
  const { fixture, root, update } = page(`<hw-confirmation-panel title="Request sent" [headingLevel]="level" />`, { level: 1 });
  expect(document.activeElement).toBe(document.body);
  for (const level of [1, 2, 3, 4, 5, 6]) {
    update({ level }); (fixture.debugElement.query(By.directive(HwConfirmationPanelComponent)).componentInstance as HwConfirmationPanelComponent).focus();
    expect(document.activeElement).toBe(root.querySelector(`h${level}`)); expect((document.activeElement as HTMLElement).tabIndex).toBe(-1);
  }
});

it('[cp-copy] the button copies the reference and reports in its own status; it needs all three texts', async () => {
  const warnings = missingTextWarnings();
  const writeText = vi.fn(async () => {}); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  const { root } = page(`<hw-confirmation-panel title="Request sent" ${reference} ${copy} />`); root.querySelector('button')!.click();
  await vi.waitFor(() => expect(root.querySelector('[role=status]')!.textContent).toBe('Copied')); expect(writeText).toHaveBeenCalledWith('HW-1024');
  expect(page(`<hw-confirmation-panel title="Request sent" ${reference} />`).root.querySelector('button')).toBeNull(); expect(warnings).toEqual([]);
  expect(page(`<hw-confirmation-panel title="Request sent" ${reference} copyLabel="Copy" copiedMessage="Copied" />`).root.querySelector('button')).toBeNull();
  expect(warnings).toEqual([expect.stringMatching(/^Hawiyah: hw-confirmation-panel requires "failedMessage" when copyLabel is given/)]);
});

it('[cp-copy-alone] a panel without a reference has no copy button and asks for none of its texts', () => {
  const warnings = missingTextWarnings();
  const { root } = page(`<hw-confirmation-panel title="Request sent" copyLabel="Copy" />`);
  expect(root.querySelector('button, .hw-confirmation-reference')).toBeNull(); expect(warnings).toEqual([]);
});

it('[cp-missing-text] a missing title or half of the reference renders nothing in its place and warns once', () => {
  const warnings = missingTextWarnings();
  const { root, update } = page(`<hw-confirmation-panel referenceLabel="Reference number" />`); update();
  expect(root.querySelector('h1, .hw-confirmation-reference')).toBeNull(); expect(root.querySelector('section')!.hasAttribute('aria-labelledby')).toBe(false);
  expect(warnings).toEqual([expect.stringMatching(/requires "title"/), expect.stringMatching(/requires "reference" when referenceLabel is given/)]);
  // A blank title is a missing one: the section refers to no heading that does not exist.
  expect(page(`<hw-confirmation-panel title=" " />`).root.querySelector('section')!.hasAttribute('aria-labelledby')).toBe(false);
  // The reference itself is never dropped.
  expect(markup(page(`<hw-confirmation-panel title="Request sent" reference="HW-1024" />`).root.querySelector('.hw-confirmation-reference')!)).toBe('<p class="hw-confirmation-reference"><bdi class="hw-confirmation-reference-value">HW-1024</bdi></p>');
  expect(warnings).toHaveLength(3); expect(warnings[2]).toMatch(/requires "referenceLabel" when reference is given/);
});

it('[cp-name] an aria-label or aria-labelledby written on the host replaces the reference to the heading', () => {
  const { root } = page(`<hw-confirmation-panel title="One" aria-label="Own" /><hw-confirmation-panel title="Two" aria-labelledby="page" />`);
  expect([...root.querySelectorAll('section')].map(section => [section.getAttribute('aria-label'), section.getAttribute('aria-labelledby')])).toEqual([['Own', null], [null, 'page']]);
  for (const host of root.querySelectorAll('hw-confirmation-panel')) expect(host.hasAttribute('aria-label') || host.hasAttribute('aria-labelledby')).toBe(false);
});

it('[cp-rtl] an Arabic panel isolates the reference and sets no direction', () => {
  const { root } = page(`<div dir="rtl"><hw-confirmation-panel title="تم إرسال الطلب" referenceLabel="رقم الطلب" reference="HW-1024" /></div>`);
  const line = root.querySelector('.hw-confirmation-reference')!; expect(line.textContent).toBe('رقم الطلب HW-1024'); expect(line.querySelector('bdi')!.textContent).toBe('HW-1024'); expect(root.querySelector('section')!.hasAttribute('dir')).toBe(false);
});
