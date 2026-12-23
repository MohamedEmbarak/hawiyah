import { missingTextWarnings } from './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import type { HwErrorSummaryItem, HwErrorSummaryComponent } from '@hawiyah/angular';
import { afterEach, beforeAll, expect, it, onTestFinished, vi } from 'vitest';
import { attributesOf, markup, page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const items: readonly HwErrorSummaryItem[] = [{ fieldId: 'name', message: 'أدخل الاسم' }, { fieldId: 'delivery', message: 'اختر طريقة الاستلام' }];
type State = Record<string, unknown>;
const attributes = 'title="تعذر إرسال الطلب" [items]="items"';
function view(template: string, state: State = {}) {
  const rendered = page<State>(template, { items, ...state }), { root } = rendered;
  const summary = () => root.querySelector<HTMLElement>('hw-error-summary')!;
  return { ...rendered, summary, links: () => [...summary().querySelectorAll<HTMLAnchorElement>('.hw-error-summary-list a')] };
}
/** Whether the summary took the click over. A click it leaves to the browser is stopped here, before jsdom follows it. */
function click(link: HTMLElement, init: MouseEventInit = {}): boolean {
  let taken = false;
  document.addEventListener('click', event => { taken = event.defaultPrevented; event.preventDefault(); }, { once: true });
  link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
  return taken;
}
/** jsdom has no layout and no scrollIntoView: a summary that takes focus counts as out of view. */
const watchScrolling = () => {
  const scrolled: Element[] = []; HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) { scrolled.push(this); };
  onTestFinished(() => { Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView'); }); return scrolled;
};

it('[es-markup] renders the documented markup with Arabic text in a right-to-left page', () => {
  const { summary, root } = view(`<div dir="rtl"><hw-error-summary id="errors" class="extra" ${attributes}><p>صحح الحقول التالية</p></hw-error-summary></div>`);
  expect(attributesOf(summary())).toEqual({ 'aria-labelledby': 'errors-title', class: 'hw-error-summary extra', id: 'errors', role: 'group', tabindex: '-1' });
  expect([...summary().children].map(markup).join('')).toBe('<h2 class="hw-error-summary-title" id="errors-title">تعذر إرسال الطلب</h2><p>صحح الحقول التالية</p>'
    + '<ul class="hw-error-summary-list"><li><a class="hw-link" href="#name">أدخل الاسم</a></li><li><a class="hw-link" href="#delivery">اختر طريقة الاستلام</a></li></ul>');
  expect(summary().closest('[dir]')!.getAttribute('dir')).toBe('rtl'); expect(root.querySelector('[role=alert], [aria-live]')).toBeNull();
});
it('[es-heading] headingLevel chooses the element, which names the summary through a generated id', () => {
  const { root } = view(`@for (level of [1, 2, 3, 4, 5, 6]; track level) {<hw-error-summary ${attributes} [headingLevel]="$any(level)" [autoFocus]="false" />}`);
  const hosts = [...root.querySelectorAll('hw-error-summary')]; expect(hosts.map(host => host.firstElementChild!.localName)).toEqual(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
  for (const host of hosts) { expect(host.firstElementChild!.id).toBeTruthy(); expect(host.getAttribute('aria-labelledby')).toBe(host.firstElementChild!.id); expect(host.firstElementChild!.className).toBe('hw-error-summary-title'); }
});
it('[es-heading-range] a heading level that HTML does not have becomes the nearest one', () => {
  const { root } = view(`@for (level of levels; track $index) {<hw-error-summary ${attributes} [headingLevel]="$any(level)" [autoFocus]="false" />}`, { levels: [9, 0, 3.7, Number.NaN] });
  expect([...root.querySelectorAll('hw-error-summary')].map(host => host.firstElementChild!.localName)).toEqual(['h6', 'h1', 'h3', 'h2']);
});
it('[es-empty] renders nothing without items: the host is empty and hidden', () => {
  const { summary } = view(`<hw-error-summary ${attributes}><p>Intro</p></hw-error-summary>`, { items: [] });
  expect(summary().children).toHaveLength(0); expect(summary().hasAttribute('hidden')).toBe(true); expect(summary().hasAttribute('aria-labelledby')).toBe(false); expect(document.activeElement).toBe(document.body);
});
it('[es-missing-title] a missing title renders no heading and no name, and warns once', () => {
  const warnings = missingTextWarnings(); const { root, summary, links } = view('<hw-error-summary title="" [items]="items" /><hw-error-summary title=" " [items]="items" /><hw-error-summary [title]="none" [items]="items" />', { none: undefined });
  expect(root.querySelector('.hw-error-summary-title')).toBeNull(); expect(summary().hasAttribute('aria-labelledby')).toBe(false); expect(links()).toHaveLength(2);
  expect(warnings.map(message => message.split('.')[0])).toEqual(['Hawiyah: hw-error-summary requires "title"']);
});
it('[es-missing-message] an item without a message is left out and warns once', () => {
  const warnings = missingTextWarnings(); const { links } = view(`<hw-error-summary ${attributes} />`, { items: [{ fieldId: 'a', message: '' }, items[0]!, { fieldId: 'b', message: ' ' }] });
  expect(links().map(link => link.textContent)).toEqual(['أدخل الاسم']); expect(warnings.map(message => message.split('.')[0])).toEqual(['Hawiyah: hw-error-summary requires "message"']);
});
it('[es-autofocus] takes focus when the errors appear, on mount and later, and not when they change', () => {
  const { root, summary, links, update } = view(`<input id="other"><hw-error-summary ${attributes} />`); expect(document.activeElement).toBe(summary());
  const other = root.querySelector<HTMLElement>('#other')!; other.focus();
  update({ items: [items[1]!] }); expect(document.activeElement).toBe(other); expect(links()).toHaveLength(1);
  update({ items: [] }); expect(document.activeElement).toBe(other); expect(summary().hasAttribute('hidden')).toBe(true);
  update({ items }); expect(document.activeElement).toBe(summary()); expect(summary().hasAttribute('hidden')).toBe(false);
});
it('[es-focus-kept] an error that leaves takes no focus from the link of another one', () => {
  const third = { fieldId: 'delivery', message: 'اختر عنوانًا' };
  const { links, update } = view(`<hw-error-summary ${attributes} />`, { items: [...items, third] });
  const link = links()[2]!; link.focus();
  update({ items: [items[1]!, third] }); expect(document.activeElement).toBe(link); expect(links()[1]).toBe(link);
  update({ items: [third] }); expect(links().map(item => item.textContent)).toEqual([third.message]);
  update({ items: [...items, third] }); expect(links().map(item => item.textContent)).toEqual([...items, third].map(item => item.message));
});
it('[es-no-autofocus] leaves focus alone with autoFocus false; focus() focuses the root on request', () => {
  let component!: HwErrorSummaryComponent; const keep = (value: HwErrorSummaryComponent) => { component = value; };
  const { summary } = view(`<hw-error-summary #summary ${attributes} autoFocus="false" /><button (click)="keep(summary)"></button>`, { keep }); expect(document.activeElement).toBe(document.body);
  document.querySelector('button')!.click(); component.focus(); expect(document.activeElement).toBe(summary());
});
it('[es-scroll] shows the summary from its start when it takes focus, by itself and on request', () => {
  const scrolled = watchScrolling(); let component!: HwErrorSummaryComponent;
  const { summary } = view(`<hw-error-summary #summary ${attributes} /><button (click)="keep(summary)"></button>`, { keep: (value: HwErrorSummaryComponent) => { component = value; } }); expect(scrolled).toEqual([summary()]);
  document.querySelector('button')!.click(); component.focus(); expect(scrolled).toEqual([summary(), summary()]); expect(document.activeElement).toBe(summary());
});
it('[es-link] activating a link focuses the control and leaves the address to the application', () => {
  const { links } = view(`<hw-error-summary ${attributes} /><input id="name">`);
  expect(click(links()[0]!)).toBe(true); expect(document.activeElement).toBe(document.getElementById('name')); expect(location.hash).toBe('');
  expect(click(links()[0]!, { ctrlKey: true })).toBe(false);
});
it('[es-content-link] a link in the introductory text belongs to the application', () => {
  const { summary } = view(`<hw-error-summary ${attributes}><p><a class="hw-link" href="/help#name">Help</a></p></hw-error-summary><input id="name">`); const link = summary().querySelector('p a') as HTMLElement;
  link.focus(); expect(click(link)).toBe(false); expect(link.getAttribute('href')).toBe('/help#name'); expect(document.activeElement).toBe(link);
});
it('[es-link-group] a link to a group goes to its checked radio, else to its first enabled one', () => {
  const options = [{ value: 'a', label: 'A', disabled: true }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }];
  const { links, update } = view(`<hw-error-summary ${attributes} /><hw-radio-group controlId="delivery" label="Delivery" name="delivery" [options]="options" [value]="value" />`, { options, value: '' });
  click(links()[1]!); expect((document.activeElement as HTMLInputElement).value).toBe('b');
  update({ value: 'c' }); click(links()[1]!); expect((document.activeElement as HTMLInputElement).value).toBe('c');
});
it('[es-details] opens the closed details around the field before focus moves', () => {
  const seen = vi.fn(); const { root, links } = view(`<hw-error-summary ${attributes} /><details #details><summary>More</summary><input id="name" (focus)="seen(details.open)"></details>`, { seen });
  click(links()[0]!); expect(root.querySelector('details')!.open).toBe(true); expect(seen.mock.calls).toEqual([[true]]); expect(document.activeElement).toBe(document.getElementById('name'));
});
it('[es-accordion] opens a closed accordion item through its own state and then focuses the field inside', async () => {
  const expanded = vi.fn(); const { root, links, update } = view(`<hw-error-summary ${attributes} /><ng-template #inside><input id="name"></ng-template><hw-accordion [items]="sections" [contentTemplate]="inside" (expandedChange)="expanded($event)" />`, { sections: [{ value: 'a', title: 'More' }], expanded });
  expect(root.querySelector('.hw-accordion-content')!.hasAttribute('inert')).toBe(true);
  click(links()[0]!); update(); await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
  expect(expanded.mock.calls).toEqual([[['a']]]); expect(root.querySelector('summary')!.getAttribute('aria-expanded')).toBe('true'); expect(document.activeElement).toBe(document.getElementById('name'));
});
it('[es-link-missing] a link to a field that does not exist moves nothing and warns once', () => {
  const warnings = missingTextWarnings(); const { summary, links } = view(`<hw-error-summary ${attributes} />`); summary().focus();
  expect(click(links()[0]!)).toBe(true); expect(click(links()[0]!)).toBe(true); expect(document.activeElement).toBe(summary()); expect(location.hash).toBe('');
  expect(warnings).toHaveLength(1); expect(warnings[0]).toContain('ErrorSummary links to "#name"');
});
it('[es-link-empty] an error without a field id is still a link in every adapter, and leads nowhere', () => {
  missingTextWarnings(); const { links } = view(`<hw-error-summary ${attributes} />`, { items: [{ fieldId: '', message: 'Message' }] });
  expect(links()[0]!.getAttribute('href')).toBe('#'); expect(click(links()[0]!)).toBe(true); expect(location.hash).toBe('');
});
it('[es-items-change] a link follows the field of its item after an update', () => {
  const { links, update } = view(`<hw-error-summary ${attributes} /><input id="name"><input id="email">`, { items: [{ fieldId: 'name', message: 'Message' }] });
  update({ items: [{ fieldId: 'email', message: 'Message' }] }); expect(links()[0]!.getAttribute('href')).toBe('#email'); click(links()[0]!); expect(document.activeElement!.id).toBe('email');
});
it('[es-native] keeps the attributes of the application on the root, lets it name the root and writes no title', () => {
  const { root } = view(`<h2 id="heading">Errors</h2><hw-error-summary aria-label="Errors" data-testid="summary" ${attributes} /><hw-error-summary aria-labelledby="heading" ${attributes} />`);
  const [labelled, labelledBy] = [...root.querySelectorAll('hw-error-summary')];
  expect(labelled!.getAttribute('aria-label')).toBe('Errors'); expect(labelled!.hasAttribute('aria-labelledby')).toBe(false); expect(labelled!.getAttribute('data-testid')).toBe('summary'); expect(labelled!.hasAttribute('title')).toBe(false); expect(labelledBy!.getAttribute('aria-labelledby')).toBe('heading');
});
it('[es-form] lists the invalid controls of a form with novalidate and leaves with its reset', async () => {
  const rendered = view(`<form ngNoForm novalidate (submit)="check($event)" (reset)="items = []"><hw-error-summary ${attributes} /><hw-text-field controlId="first" label="First" required /><hw-text-field controlId="second" label="Second" required value="x" /></form>`, {
    items: [], check(event: Event) { event.preventDefault(); (this as unknown as State)['items'] = [...(event.currentTarget as HTMLFormElement).querySelectorAll('input')].filter(input => !input.validity.valid).map(input => ({ fieldId: input.id, message: `Fill in ${input.id}` })); },
  });
  const { root, summary, links, update } = rendered, form = root.querySelector('form')!; expect(summary().hidden).toBe(true);
  form.requestSubmit(); update(); expect(links().map(link => link.textContent)).toEqual(['Fill in first']); expect(document.activeElement).toBe(summary());
  click(links()[0]!); expect(document.activeElement!.id).toBe('first');
  form.reset(); await Promise.resolve(); update(); expect(summary().hidden).toBe(true); expect(summary().children).toHaveLength(0);
});
it('[es-cleanup] a destroyed summary stops handling its links', () => {
  const { fixture, links } = view(`<hw-error-summary ${attributes} />`); const link = links()[0]!; const field = document.createElement('input'); field.id = 'name'; document.body.append(field);
  fixture.destroy(); document.body.append(link); expect(click(link)).toBe(false); expect(document.activeElement).not.toBe(field);
});
