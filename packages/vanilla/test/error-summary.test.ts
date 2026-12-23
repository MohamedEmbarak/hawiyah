import { afterEach, beforeEach, expect, it, onTestFinished, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { createAccordion, createErrorSummary, enhance, type ErrorSummaryController, type ErrorSummaryOptions } from '../src/index.js';

const items = [{ fieldId: 'name', message: 'أدخل الاسم' }, { fieldId: 'delivery', message: 'اختر طريقة الاستلام' }];
let warn: ReturnType<typeof vi.spyOn>; let controller: ErrorSummaryController | undefined;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
const summary = () => document.querySelector<HTMLElement>('.hw-error-summary')!;
const links = () => [...summary().querySelectorAll<HTMLAnchorElement>('.hw-error-summary-list a')];
/** Whether the summary took the click over. A click it leaves to the browser is stopped here, before jsdom follows it. */
function click(link: HTMLElement, init: MouseEventInit = {}): boolean {
  let taken = false;
  document.addEventListener('click', event => { taken = event.defaultPrevented; event.preventDefault(); }, { once: true });
  link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
  return taken;
}
/** Markup with the attributes in name order: attribute order is not part of the contract. */
function markup(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const element = node as Element;
  return `<${element.localName}${[...element.attributes].map(attribute => ` ${attribute.name}="${attribute.value}"`).sort().join('')}>${[...element.childNodes].map(markup).join('')}</${element.localName}>`;
}
const empty = (attributes = '', content = '') => `<div class="hw-error-summary" data-hw="error-summary" ${attributes}>${content}</div>`;
const authored = '<h2 class="hw-error-summary-title">Errors</h2><ul class="hw-error-summary-list"><li><a class="hw-link" href="#name">Enter the name</a></li></ul>';
function create(html: string, options: ErrorSummaryOptions = {}): ErrorSummaryController { document.body.innerHTML = html; return controller = createErrorSummary(summary(), options); }
/** jsdom has no layout and no scrollIntoView: a summary that takes focus counts as out of view. */
const watchScrolling = () => {
  const scrolled: Element[] = []; HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) { scrolled.push(this); };
  onTestFinished(() => { Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView'); }); return scrolled;
};

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { controller?.destroy(); controller = undefined; document.body.replaceChildren(); vi.restoreAllMocks(); });

it('[es-markup] writes the documented markup with Arabic text in a right-to-left page', () => {
  create(`<div dir="rtl">${empty('id="errors"', '<p>صحح الحقول التالية</p>')}</div>`, { title: 'تعذر إرسال الطلب', items });
  expect(markup(summary())).toBe('<div aria-labelledby="errors-title" class="hw-error-summary" data-hw="error-summary" id="errors" role="group" tabindex="-1"><h2 class="hw-error-summary-title" id="errors-title">تعذر إرسال الطلب</h2><p>صحح الحقول التالية</p>'
    + '<ul class="hw-error-summary-list"><li><a class="hw-link" href="#name">أدخل الاسم</a></li><li><a class="hw-link" href="#delivery">اختر طريقة الاستلام</a></li></ul></div>');
  expect(summary().closest('[dir]')!.getAttribute('dir')).toBe('rtl'); expect(document.querySelector('[role=alert], [aria-live]')).toBeNull(); expect(warnings()).toEqual([]);
});
it('[es-heading] headingLevel or data-hw-heading-level chooses the element, which names the summary through a generated id', () => {
  create(empty('data-hw-title="Errors" data-hw-heading-level="4"'), { items }); const heading = summary().firstElementChild!;
  expect(heading.localName).toBe('h4'); expect(heading.id).toBeTruthy(); expect(summary().getAttribute('aria-labelledby')).toBe(heading.id); controller!.destroy();
  create(empty('data-hw-title="Errors"'), { items, headingLevel: 3 }); expect(summary().firstElementChild!.localName).toBe('h3'); controller!.destroy();
  for (const [level, element] of [[9, 'h6'], [0, 'h1'], [3.7, 'h3'], [Number.NaN, 'h2']] as const) { create(empty('data-hw-title="Errors"'), { items, headingLevel: level as ErrorSummaryOptions['headingLevel'] }); expect(summary().firstElementChild!.localName).toBe(element); controller!.destroy(); }
});
it('[es-heading-authored] an authored heading is used as written; an empty one is filled and emptied again', () => {
  create(empty('data-hw-title="Attribute"', authored), { title: 'Option', items }); const heading = () => summary().querySelector('.hw-error-summary-title')!;
  expect(heading().textContent).toBe('Errors'); expect(summary().getAttribute('aria-labelledby')).toBe(heading().id); controller!.destroy();
  create(empty('data-hw-title="Attribute"', '<h2 class="hw-error-summary-title"></h2>'), { items }); expect(heading().textContent).toBe('Attribute'); controller!.destroy(); expect(heading().textContent).toBe('');
});
it('[es-empty] is hidden without items', () => {
  create(empty('data-hw-title="Errors"')); expect(summary().hidden).toBe(true); expect(document.activeElement).toBe(document.body);
});
it('[es-missing-title] a missing title renders no heading and no name, and warns once', () => {
  create(empty(), { items }).destroy(); create(empty(), { items, title: ' ' });
  expect(summary().querySelector('.hw-error-summary-title')).toBeNull(); expect(summary().hasAttribute('aria-labelledby')).toBe(false); expect(links()).toHaveLength(2);
  expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: ErrorSummary requires "title"']);
});
it('[es-missing-message] an item without a message is left out and warns once', () => {
  create(empty('data-hw-title="Errors"'), { items: [{ fieldId: 'a', message: '' }, items[0]!, { fieldId: 'b', message: ' ' }] });
  expect(links().map(link => link.textContent)).toEqual(['أدخل الاسم']); expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: ErrorSummary requires "message"']);
});
it('[es-autofocus] takes focus when the errors appear, on creation and later, and not when they change', () => {
  create(`<input id="other">${empty('data-hw-title="Errors"')}`, { items }); expect(document.activeElement).toBe(summary());
  const other = document.getElementById('other')!; other.focus();
  controller!.update([items[1]!]); expect(document.activeElement).toBe(other); expect(links()).toHaveLength(1);
  controller!.update([]); expect(document.activeElement).toBe(other); expect(summary().hidden).toBe(true);
  controller!.update(items); expect(document.activeElement).toBe(summary()); expect(summary().hidden).toBe(false);
  links()[0]!.focus(); controller!.update([{ fieldId: 'name', message: 'Changed' }]); expect(document.activeElement).toBe(links()[0]); expect(links()[0]!.textContent).toBe('Changed');
});
it('[es-focus-kept] an error that leaves takes no focus from the link of another one', () => {
  const third = { fieldId: 'delivery', message: 'اختر عنوانًا' };
  create(empty('data-hw-title="Errors"'), { items: [...items, third] });
  const link = links()[2]!; link.focus();
  controller!.update([items[1]!, third]); expect(document.activeElement).toBe(link); expect(links()[1]).toBe(link);
  controller!.update([third]); expect(links().map(item => item.textContent)).toEqual([third.message]);
  controller!.update([...items, third]); expect(links().map(item => item.textContent)).toEqual([...items, third].map(item => item.message));
});
it('[es-no-autofocus] leaves focus alone when it is off; focus() focuses the root on request', () => {
  create(empty('data-hw-title="Errors" data-hw-auto-focus="false"'), { items }); expect(document.activeElement).toBe(document.body); controller!.focus(); expect(document.activeElement).toBe(summary()); controller!.destroy();
  create(empty('data-hw-title="Errors"'), { items, autoFocus: false }); expect(document.activeElement).toBe(document.body);
});
it('[es-scroll] shows the summary from its start when it takes focus, by itself and on request', () => {
  const scrolled = watchScrolling(); create(empty('data-hw-title="Errors"'), { items }); expect(scrolled).toEqual([summary()]);
  controller!.focus(); expect(scrolled).toEqual([summary(), summary()]); expect(document.activeElement).toBe(summary());
});
it('[es-link] activating a link focuses the control and leaves the address to the application', () => {
  create(`${empty('data-hw-title="Errors"')}<input id="name">`, { items });
  expect(click(links()[0]!)).toBe(true); expect(document.activeElement).toBe(document.getElementById('name')); expect(location.hash).toBe('');
  expect(click(links()[0]!, { ctrlKey: true })).toBe(false);
});
it('[es-link-authored] links authored in the list keep working, count as errors and are restored', () => {
  const html = `${empty('', authored)}<input id="name">`; document.body.innerHTML = html; const before = document.body.innerHTML;
  create(html); expect(summary().hidden).toBe(false); expect(document.activeElement).toBe(summary()); expect(summary().getAttribute('aria-labelledby')).toBe(summary().querySelector('h2')!.id);
  expect(click(links()[0]!)).toBe(true); expect(document.activeElement).toBe(document.getElementById('name'));
  controller!.update(items); expect(links()).toHaveLength(2); controller!.destroy(); expect(document.body.innerHTML).toBe(before);
});
it('[es-link-elsewhere] an authored error without a link, or with a link to another page, is shown and left as it is', () => {
  const list = (content: string) => empty('', `<h2 class="hw-error-summary-title">Errors</h2><ul class="hw-error-summary-list">${content}</ul>`);
  create(list('<li>The service is not available.</li>')); expect(summary().hidden).toBe(false); expect(document.activeElement).toBe(summary()); controller!.destroy();
  create(`${list('<li><a href="/step-1#name">Enter the name</a></li><li><a href="/help">Help</a></li>')}<input id="name">`); expect(summary().hidden).toBe(false);
  for (const [index, href] of ['/step-1#name', '/help'].entries()) { links()[index]!.focus(); expect(click(links()[index]!)).toBe(false); expect(links()[index]!.getAttribute('href')).toBe(href); }
  expect(document.activeElement).toBe(links()[1]); expect(warnings()).toEqual([]); controller!.destroy();
  create(list('<li> </li>')); expect(summary().hidden).toBe(true);
});
it('[es-content-link] a link in the introductory text belongs to the application', () => {
  create(`${empty('data-hw-title="Errors"', '<p><a class="hw-link" href="/help#name">Help</a></p>')}<input id="name">`, { items }); const link = summary().querySelector('p a') as HTMLElement;
  link.focus(); expect(click(link)).toBe(false); expect(link.getAttribute('href')).toBe('/help#name'); expect(document.activeElement).toBe(link);
});
it('[es-link-group] a link to a group goes to its checked radio, else to its first enabled one', () => {
  create(`${empty('data-hw-title="Errors"')}<fieldset id="delivery"><input type="radio" name="d" value="a" disabled><input type="radio" name="d" value="b"><input type="radio" name="d" value="c"></fieldset>`, { items });
  click(links()[1]!); expect((document.activeElement as HTMLInputElement).value).toBe('b');
  document.querySelector<HTMLInputElement>('[value=c]')!.checked = true; click(links()[1]!); expect((document.activeElement as HTMLInputElement).value).toBe('c');
});
it('[es-details] opens the closed details around the field before focus moves', () => {
  create(`${empty('data-hw-title="Errors"')}<details><summary>More</summary><input id="name"></details>`, { items }); const details = document.querySelector('details')!; let openAtFocus: boolean | undefined;
  document.getElementById('name')!.addEventListener('focus', () => { openAtFocus = details.open; }); click(links()[0]!); expect(details.open).toBe(true); expect(openAtFocus).toBe(true);
});
it('[es-accordion] opens a closed accordion item through its own state and then focuses the field inside', () => {
  create(`${empty('data-hw-title="Errors"')}<div class="hw-accordion"><details class="hw-accordion-item" data-hw-value="a"><summary>More</summary><div><input id="name"></div></details></div>`, { items });
  const onExpandedChange = vi.fn(); const accordion = createAccordion(document.querySelector<HTMLElement>('.hw-accordion')!, { onExpandedChange }); expect(document.querySelector('details > div')!.hasAttribute('inert')).toBe(true);
  click(links()[0]!); expect(onExpandedChange.mock.calls).toEqual([[['a']]]); expect(document.querySelector('summary')!.getAttribute('aria-expanded')).toBe('true'); expect(document.activeElement).toBe(document.getElementById('name')); accordion.destroy();
});
it('[es-link-missing] a link to a field that does not exist moves nothing and warns once', () => {
  create(empty('data-hw-title="Errors"'), { items }); expect(click(links()[0]!)).toBe(true); expect(click(links()[0]!)).toBe(true); expect(document.activeElement).toBe(summary()); expect(location.hash).toBe('');
  expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain('ErrorSummary links to "#name"');
});
it('[es-link-empty] an error without a field id is still a link in every adapter, and leads nowhere', () => {
  create(empty('data-hw-title="Errors"'), { items: [{ fieldId: '', message: 'Message' }] });
  expect(links()[0]!.getAttribute('href')).toBe('#'); expect(click(links()[0]!)).toBe(true); expect(location.hash).toBe('');
});
it('[es-items-change] a link follows the field of its item after an update', () => {
  create(`${empty('data-hw-title="Errors"')}<input id="name"><input id="email">`, { items: [{ fieldId: 'name', message: 'Message' }] }); click(links()[0]!);
  controller!.update([{ fieldId: 'email', message: 'Message' }]); expect(links()[0]!.getAttribute('href')).toBe('#email'); click(links()[0]!); expect(document.activeElement!.id).toBe('email');
});
it('[es-native] keeps an authored name, role and tabindex', () => {
  create(empty('aria-label="Errors" role="region" tabindex="0"'), { title: 'Heading', items }); expect(summary().getAttribute('aria-label')).toBe('Errors'); expect(summary().hasAttribute('aria-labelledby')).toBe(false); expect(summary().getAttribute('role')).toBe('region'); expect(summary().tabIndex).toBe(0);
});
it('[es-form] lists the invalid controls of a form with novalidate and leaves with its reset', () => {
  create(`<form novalidate>${empty('data-hw-title="Errors"')}<input id="first" required><input id="second" required value="x"></form>`); const form = document.querySelector('form')!;
  form.addEventListener('submit', event => { event.preventDefault(); controller!.update([...form.querySelectorAll('input')].filter(input => !input.validity.valid).map(input => ({ fieldId: input.id, message: `Fill in ${input.id}` }))); }); form.addEventListener('reset', () => controller!.update([]));
  form.requestSubmit(); expect(links().map(link => link.textContent)).toEqual(['Fill in first']); expect(document.activeElement).toBe(summary()); click(links()[0]!); expect(document.activeElement!.id).toBe('first');
  form.reset(); expect(summary().hidden).toBe(true);
});
it('[es-cleanup] destroy() removes what was written, stops handling the links, and the summary can be created again', () => {
  const html = `${empty('data-hw-title="Errors"', '<p>Intro</p>')}<input id="name">`; document.body.innerHTML = html; const before = document.body.innerHTML;
  create(html, { items }); const link = links()[0]!; controller!.destroy(); expect(document.body.innerHTML).toBe(before);
  document.body.append(link); expect(click(link)).toBe(false); link.remove(); controller!.update(items); controller!.focus(); expect(document.body.innerHTML).toBe(before);
  controller = createErrorSummary(summary(), { items }); expect(links()).toHaveLength(2); expect(document.activeElement).toBe(summary());
});
it('[es-enhance] enhance() binds data-hw="error-summary"', () => {
  document.body.innerHTML = `${empty('', authored)}<input id="name">`; const release = enhance(document.body); click(links()[0]!); expect(document.activeElement!.id).toBe('name'); release(); expect(summary().hasAttribute('role')).toBe(false);
});
