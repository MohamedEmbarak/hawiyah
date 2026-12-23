import { act, createRef, StrictMode, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, onTestFinished, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { Accordion, ErrorSummary, RadioGroup } from './src/index.js';
import type { ErrorSummaryProps } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const items = [{ fieldId: 'name', message: 'أدخل الاسم' }, { fieldId: 'delivery', message: 'اختر طريقة الاستلام' }];
let container: HTMLDivElement; let root: Root | undefined; let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
async function render(node: ReactNode) { root ??= createRoot(container); await act(async () => root!.render(node)); }
const summary = () => container.querySelector<HTMLElement>('.hw-error-summary')!;
const links = () => [...summary().querySelectorAll<HTMLAnchorElement>('.hw-error-summary-list a')];
/** Whether the summary took the click over. A click it leaves to the browser is stopped here, before jsdom follows it. */
async function click(link: HTMLElement, init: MouseEventInit = {}): Promise<boolean> {
  let taken = false;
  document.addEventListener('click', event => { taken = event.defaultPrevented; event.preventDefault(); }, { once: true });
  await act(async () => { link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init })); });
  return taken;
}
const frame = async () => { await act(async () => { await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0))); }); };
/** Markup with the attributes in name order: attribute order is not part of the contract. */
function markup(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const element = node as Element;
  return `<${element.localName}${[...element.attributes].map(attribute => ` ${attribute.name}="${attribute.value}"`).sort().join('')}>${[...element.childNodes].map(markup).join('')}</${element.localName}>`;
}
const ofSummary = (props: Partial<ErrorSummaryProps> = {}) => <ErrorSummary title="تعذر إرسال الطلب" items={items} {...props} />;
/** jsdom has no layout and no scrollIntoView: a summary that takes focus counts as out of view. */
const watchScrolling = () => {
  const scrolled: Element[] = []; HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) { scrolled.push(this); };
  onTestFinished(() => { Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView'); }); return scrolled;
};

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; container.remove(); vi.restoreAllMocks(); });

it('[es-markup] renders the documented markup with Arabic text in a right-to-left page', async () => {
  await render(<div dir="rtl">{ofSummary({ id: 'errors', className: 'extra', children: <p>صحح الحقول التالية</p> })}</div>);
  expect(markup(summary())).toBe('<div aria-labelledby="errors-title" class="hw-error-summary extra" id="errors" role="group" tabindex="-1"><h2 class="hw-error-summary-title" id="errors-title">تعذر إرسال الطلب</h2><p>صحح الحقول التالية</p>'
    + '<ul class="hw-error-summary-list"><li><a class="hw-link" href="#name">أدخل الاسم</a></li><li><a class="hw-link" href="#delivery">اختر طريقة الاستلام</a></li></ul></div>');
  expect(summary().closest('[dir]')!.getAttribute('dir')).toBe('rtl'); expect(container.querySelector('[role=alert], [aria-live]')).toBeNull(); expect(warnings()).toEqual([]);
});
it('[es-heading] headingLevel chooses the element, which names the summary through a generated id', async () => {
  await render(ofSummary({ headingLevel: 3 }));
  const heading = summary().firstElementChild!; expect(heading.localName).toBe('h3'); expect(heading.id).toBeTruthy(); expect(summary().getAttribute('aria-labelledby')).toBe(heading.id);
});
it('[es-heading-range] a heading level that HTML does not have becomes the nearest one', async () => {
  for (const [level, element] of [[9, 'h6'], [0, 'h1'], [3.7, 'h3'], [Number.NaN, 'h2']] as const) { await render(ofSummary({ headingLevel: level as ErrorSummaryProps['headingLevel'] })); expect(summary().firstElementChild!.localName).toBe(element); }
});
it('[es-empty] renders nothing without items', async () => {
  await render(ofSummary({ items: [] })); expect(container.innerHTML).toBe(''); expect(document.activeElement).toBe(document.body);
});
it('[es-missing-title] a missing title renders no heading and no name, and warns once', async () => {
  const props = { items } as unknown as ErrorSummaryProps;
  await render(<><ErrorSummary {...props} /><ErrorSummary {...props} title=" " /></>);
  expect(container.querySelector('.hw-error-summary-title')).toBeNull(); expect(summary().hasAttribute('aria-labelledby')).toBe(false); expect(links()).toHaveLength(2);
  expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: ErrorSummary requires "title"']);
});
it('[es-missing-message] an item without a message is left out and warns once', async () => {
  await render(ofSummary({ items: [{ fieldId: 'a', message: '' }, items[0]!, { fieldId: 'b', message: ' ' }] }));
  expect(links().map(link => link.textContent)).toEqual(['أدخل الاسم']); expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: ErrorSummary requires "message"']);
});
it('[es-autofocus] takes focus when the errors appear, on mount and later, and not when they change', async () => {
  const view = (next: ErrorSummaryProps['items']) => <><input id="other" />{ofSummary({ items: next })}</>;
  await render(view(items)); expect(document.activeElement).toBe(summary());
  const other = container.querySelector<HTMLElement>('#other')!; other.focus();
  await render(view([items[1]!])); expect(document.activeElement).toBe(other); expect(links()).toHaveLength(1);
  await render(view([])); expect(document.activeElement).toBe(other);
  await render(view(items)); expect(document.activeElement).toBe(summary());
});
it('[es-focus-kept] an error that leaves takes no focus from the link of another one', async () => {
  const third = { fieldId: 'delivery', message: 'اختر عنوانًا' };
  await render(ofSummary({ items: [...items, third] })); const link = links()[2]!; link.focus();
  await render(ofSummary({ items: [items[1]!, third] })); expect(document.activeElement).toBe(link); expect(links()[1]).toBe(link);
  await render(ofSummary({ items: [third] })); expect(links().map(item => item.textContent)).toEqual([third.message]);
  await render(ofSummary({ items: [...items, third] })); expect(links().map(item => item.textContent)).toEqual([...items, third].map(item => item.message));
});
it('[es-no-autofocus] leaves focus alone with autoFocus false; the ref focuses the root on request', async () => {
  const ref = createRef<HTMLDivElement>();
  await render(ofSummary({ autoFocus: false, ref })); expect(document.activeElement).toBe(document.body);
  ref.current!.focus(); expect(document.activeElement).toBe(summary());
});
it('[es-scroll] shows the summary from its start when it takes focus, by itself and on request', async () => {
  const scrolled = watchScrolling(), ref = createRef<HTMLDivElement>(); await render(ofSummary({ ref })); expect(scrolled).toEqual([summary()]);
  ref.current!.focus(); expect(scrolled).toEqual([summary(), summary()]); summary().blur(); ref.current!.focus({ preventScroll: true }); expect(scrolled).toHaveLength(2); expect(document.activeElement).toBe(summary());
});
it('[es-link] activating a link focuses the control and leaves the address to the application', async () => {
  await render(<>{ofSummary()}<input id="name" /></>);
  expect(await click(links()[0]!)).toBe(true); expect(document.activeElement).toBe(document.getElementById('name')); expect(location.hash).toBe('');
  expect(await click(links()[0]!, { ctrlKey: true })).toBe(false);
});
it('[es-content-link] a link in the introductory text belongs to the application', async () => {
  await render(<>{ofSummary({ children: <p><a className="hw-link" href="/help#name">Help</a></p> })}<input id="name" /></>); const link = summary().querySelector('p a') as HTMLElement;
  link.focus(); expect(await click(link)).toBe(false); expect(link.getAttribute('href')).toBe('/help#name'); expect(document.activeElement).toBe(link);
});
it('[es-link-group] a link to a group goes to its checked radio, else to its first enabled one', async () => {
  const options = [{ value: 'a', label: 'A', disabled: true }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }];
  const view = (value: string) => <>{ofSummary()}<RadioGroup id="delivery" label="Delivery" name="delivery" options={options} value={value} /></>;
  await render(view('')); await click(links()[1]!); expect((document.activeElement as HTMLInputElement).value).toBe('b');
  await render(view('c')); await click(links()[1]!); expect((document.activeElement as HTMLInputElement).value).toBe('c');
});
it('[es-details] opens the closed details around the field before focus moves', async () => {
  let openAtFocus: boolean | undefined;
  await render(<>{ofSummary()}<details><summary>More</summary><input id="name" onFocus={event => { openAtFocus = event.currentTarget.closest('details')!.open; }} /></details></>);
  await click(links()[0]!); expect(container.querySelector('details')!.open).toBe(true); expect(openAtFocus).toBe(true); expect(document.activeElement).toBe(document.getElementById('name'));
});
it('[es-accordion] opens a closed accordion item through its own state and then focuses the field inside', async () => {
  const onExpandedChange = vi.fn();
  await render(<>{ofSummary()}<Accordion items={[{ value: 'a', title: 'More', content: <input id="name" /> }]} onExpandedChange={onExpandedChange} /></>); expect(container.querySelector('.hw-accordion-content')!.hasAttribute('inert')).toBe(true);
  await click(links()[0]!); await frame(); expect(onExpandedChange.mock.calls).toEqual([[['a']]]); expect(container.querySelector('summary')!.getAttribute('aria-expanded')).toBe('true'); expect(document.activeElement).toBe(document.getElementById('name'));
});
it('[es-link-missing] a link to a field that does not exist moves nothing and warns once', async () => {
  await render(ofSummary()); summary().focus();
  expect(await click(links()[0]!)).toBe(true); expect(await click(links()[0]!)).toBe(true); expect(document.activeElement).toBe(summary()); expect(location.hash).toBe('');
  expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain('ErrorSummary links to "#name"');
});
it('[es-link-empty] an error without a field id is still a link in every adapter, and leads nowhere', async () => {
  await render(ofSummary({ items: [{ fieldId: '', message: 'Message' }] }));
  expect(links()[0]!.getAttribute('href')).toBe('#'); expect(await click(links()[0]!)).toBe(true); expect(location.hash).toBe('');
});
it('[es-items-change] a link follows the field of its item after an update', async () => {
  const view = (fieldId: string) => <>{ofSummary({ items: [{ fieldId, message: 'Message' }] })}<input id="name" /><input id="email" /></>;
  await render(view('name')); await render(view('email')); expect(links()[0]!.getAttribute('href')).toBe('#email'); await click(links()[0]!); expect(document.activeElement!.id).toBe('email');
});
it('[es-native] passes native attributes to the root and lets the application name it', async () => {
  await render(ofSummary({ 'aria-label': 'Errors', 'data-testid': 'summary' } as Partial<ErrorSummaryProps>));
  expect(summary().getAttribute('aria-label')).toBe('Errors'); expect(summary().hasAttribute('aria-labelledby')).toBe(false); expect(summary().dataset.testid).toBe('summary'); expect(summary().hasAttribute('title')).toBe(false);
  // A name that is not given leaves the heading as the name.
  await render(ofSummary({ 'aria-label': undefined, 'aria-labelledby': undefined })); expect(summary().getAttribute('aria-labelledby')).toBe(summary().firstElementChild!.id);
  await render(ofSummary({ 'aria-labelledby': 'heading' })); expect(summary().getAttribute('aria-labelledby')).toBe('heading');
});
it('[es-form] lists the invalid controls of a form with novalidate and leaves with its reset', async () => {
  function Application() {
    const [errors, setErrors] = useState<ErrorSummaryProps['items']>([]);
    return <form noValidate onReset={() => setErrors([])} onSubmit={event => { event.preventDefault(); setErrors([...event.currentTarget.querySelectorAll('input')].filter(input => !input.validity.valid).map(input => ({ fieldId: input.id, message: `Fill in ${input.id}` }))); }}>
      <ErrorSummary title="Errors" items={errors} /><input id="first" required /><input id="second" required defaultValue="x" /></form>;
  }
  await render(<Application />); const form = container.querySelector('form')!; expect(summary()).toBeNull();
  await act(async () => { form.requestSubmit(); }); expect(links().map(link => link.textContent)).toEqual(['Fill in first']); expect(document.activeElement).toBe(summary());
  await click(links()[0]!); expect(document.activeElement!.id).toBe('first');
  await act(async () => { form.reset(); }); expect(summary()).toBeNull();
});
it('[es-cleanup] an unmounted summary stops handling its links', async () => {
  await render(<StrictMode>{ofSummary()}</StrictMode>); const link = links()[0]!; const field = document.createElement('input'); field.id = 'name'; document.body.append(field);
  await act(async () => root!.unmount()); root = undefined; document.body.append(link);
  expect(await click(link)).toBe(false); expect(document.activeElement).not.toBe(field); link.remove(); field.remove();
});
it('[es-ssr] renders on the server and hydrates without a mismatch, then takes focus', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined); const recoverable = vi.fn();
  const view = <StrictMode><ErrorSummary title="Errors" items={items}><p>Intro</p></ErrorSummary><ErrorSummary title="Other" items={[]} /></StrictMode>;
  container.innerHTML = renderToString(view); const before = summary(), html = before.outerHTML; expect(links()[0]!.getAttribute('href')).toBe('#name');
  await act(async () => { root = hydrateRoot(container, view, { onRecoverableError: recoverable }); });
  expect(summary()).toBe(before); expect(summary().outerHTML).toBe(html); expect(error).not.toHaveBeenCalled(); expect(recoverable).not.toHaveBeenCalled(); expect(document.activeElement).toBe(summary());
});
