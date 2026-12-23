import { createApp, createSSRApp, defineComponent, h, reactive, ref, nextTick, type App, type VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { afterEach, beforeEach, expect, it, onTestFinished, vi } from 'vitest';
import { resetTextWarnings, type ErrorSummaryItem } from '@hawiyah/core';
import { Accordion, ErrorSummary, RadioGroup } from '../src/index.js';

const items: readonly ErrorSummaryItem[] = [{ fieldId: 'name', message: 'أدخل الاسم' }, { fieldId: 'delivery', message: 'اختر طريقة الاستلام' }];
let app: App | undefined; let container: HTMLDivElement; let warn: ReturnType<typeof vi.spyOn>;
const warnings = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.startsWith('Hawiyah:'));
const settle = async () => { await Promise.resolve(); await nextTick(); await nextTick(); };
async function render(view: () => VNodeChild) { app = createApp(defineComponent(() => () => h('div', [view()]))); app.mount(container); await settle(); }
const summary = () => container.querySelector<HTMLElement>('.hw-error-summary')!;
const links = () => [...summary().querySelectorAll<HTMLAnchorElement>('.hw-error-summary-list a')];
/** Whether the summary took the click over. A click it leaves to the browser is stopped here, before jsdom follows it. */
async function click(link: HTMLElement, init: MouseEventInit = {}): Promise<boolean> {
  let taken = false;
  document.addEventListener('click', event => { taken = event.defaultPrevented; event.preventDefault(); }, { once: true });
  link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init })); await settle();
  return taken;
}
const frame = () => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
/** Markup with the attributes in name order: attribute order is not part of the contract. */
function markup(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const element = node as Element;
  return `<${element.localName}${[...element.attributes].map(attribute => ` ${attribute.name}="${attribute.value}"`).sort().join('')}>${[...element.childNodes].map(markup).join('')}</${element.localName}>`;
}
const ofSummary = (props: Record<string, unknown> = {}, slot?: () => VNodeChild) => h(ErrorSummary, { title: 'تعذر إرسال الطلب', items, ...props }, slot ? { default: slot } : undefined);
/** jsdom has no layout and no scrollIntoView: a summary that takes focus counts as out of view. */
const watchScrolling = () => {
  const scrolled: Element[] = []; HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) { scrolled.push(this); };
  onTestFinished(() => { Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView'); }); return scrolled;
};

beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); });
afterEach(() => { app?.unmount(); app = undefined; container.remove(); vi.restoreAllMocks(); });

it('[es-markup] renders the documented markup with Arabic text in a right-to-left page', async () => {
  await render(() => h('div', { dir: 'rtl' }, [ofSummary({ id: 'errors', class: 'extra' }, () => h('p', 'صحح الحقول التالية'))]));
  expect(markup(summary())).toBe('<div aria-labelledby="errors-title" class="extra hw-error-summary" id="errors" role="group" tabindex="-1"><h2 class="hw-error-summary-title" id="errors-title">تعذر إرسال الطلب</h2><p>صحح الحقول التالية</p>'
    + '<ul class="hw-error-summary-list"><li><a class="hw-link" href="#name">أدخل الاسم</a></li><li><a class="hw-link" href="#delivery">اختر طريقة الاستلام</a></li></ul></div>');
  expect(summary().closest('[dir]')!.getAttribute('dir')).toBe('rtl'); expect(container.querySelector('[role=alert], [aria-live]')).toBeNull(); expect(warnings()).toEqual([]);
});
it('[es-heading] headingLevel chooses the element, which names the summary through a generated id', async () => {
  await render(() => ofSummary({ headingLevel: 3 }));
  const heading = summary().firstElementChild!; expect(heading.localName).toBe('h3'); expect(heading.id).toBeTruthy(); expect(summary().getAttribute('aria-labelledby')).toBe(heading.id);
});
it('[es-heading-range] a heading level that HTML does not have becomes the nearest one', async () => {
  const level = ref(9); await render(() => ofSummary({ headingLevel: level.value }));
  for (const [value, element] of [[9, 'h6'], [0, 'h1'], [3.7, 'h3'], [Number.NaN, 'h2']] as const) { level.value = value; await settle(); expect(summary().firstElementChild!.localName).toBe(element); }
});
it('[es-empty] renders nothing without items', async () => {
  await render(() => ofSummary({ items: [] })); expect(container.querySelectorAll('div > *')).toHaveLength(1); expect(container.textContent).toBe(''); expect(document.activeElement).toBe(document.body);
});
it('[es-missing-title] a missing title renders no heading and no name, and warns once', async () => {
  await render(() => [ofSummary({ title: undefined }), ofSummary({ title: ' ' })]);
  expect(container.querySelector('.hw-error-summary-title')).toBeNull(); expect(summary().hasAttribute('aria-labelledby')).toBe(false); expect(links()).toHaveLength(2);
  expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: ErrorSummary requires "title"']);
});
it('[es-missing-message] an item without a message is left out and warns once', async () => {
  await render(() => ofSummary({ items: [{ fieldId: 'a', message: '' }, items[0]!, { fieldId: 'b', message: ' ' }] }));
  expect(links().map(link => link.textContent)).toEqual(['أدخل الاسم']); expect(warnings().map(message => message.split('.')[0])).toEqual(['Hawiyah: ErrorSummary requires "message"']);
});
it('[es-autofocus] takes focus when the errors appear, on mount and later, and not when they change', async () => {
  const state = reactive<{ items: readonly ErrorSummaryItem[] }>({ items });
  await render(() => [h('input', { id: 'other' }), ofSummary({ items: state.items })]); expect(document.activeElement).toBe(summary());
  const other = container.querySelector<HTMLElement>('#other')!; other.focus();
  state.items = [items[1]!]; await settle(); expect(document.activeElement).toBe(other); expect(links()).toHaveLength(1);
  state.items = []; await settle(); expect(summary()).toBeNull(); expect(document.activeElement).toBe(other);
  state.items = items; await settle(); expect(document.activeElement).toBe(summary());
});
it('[es-focus-kept] an error that leaves takes no focus from the link of another one', async () => {
  const third = { fieldId: 'delivery', message: 'اختر عنوانًا' };
  const state = reactive<{ items: readonly ErrorSummaryItem[] }>({ items: [...items, third] }); await render(() => ofSummary({ items: state.items }));
  const link = links()[2]!; link.focus();
  state.items = [items[1]!, third]; await settle(); expect(document.activeElement).toBe(link); expect(links()[1]).toBe(link);
  state.items = [third]; await settle(); expect(links().map(item => item.textContent)).toEqual([third.message]);
  state.items = [...items, third]; await settle(); expect(links().map(item => item.textContent)).toEqual([...items, third].map(item => item.message));
});
it('[es-no-autofocus] leaves focus alone with autoFocus false; the exposed focus() focuses the root on request', async () => {
  const exposed = ref<{ focus(): void }>();
  await render(() => ofSummary({ autoFocus: false, ref: exposed })); expect(document.activeElement).toBe(document.body);
  exposed.value!.focus(); expect(document.activeElement).toBe(summary());
});
it('[es-scroll] shows the summary from its start when it takes focus, by itself and on request', async () => {
  const scrolled = watchScrolling(), exposed = ref<{ focus(): void }>(); await render(() => ofSummary({ ref: exposed })); expect(scrolled).toEqual([summary()]);
  exposed.value!.focus(); expect(scrolled).toEqual([summary(), summary()]); expect(document.activeElement).toBe(summary());
});
it('[es-link] activating a link focuses the control and leaves the address to the application', async () => {
  await render(() => [ofSummary(), h('input', { id: 'name' })]);
  expect(await click(links()[0]!)).toBe(true); expect(document.activeElement).toBe(document.getElementById('name')); expect(location.hash).toBe('');
  expect(await click(links()[0]!, { ctrlKey: true })).toBe(false);
});
it('[es-content-link] a link in the introductory text belongs to the application', async () => {
  await render(() => [ofSummary({}, () => h('p', [h('a', { class: 'hw-link', href: '/help#name' }, 'Help')])), h('input', { id: 'name' })]); const link = summary().querySelector('p a') as HTMLElement;
  link.focus(); expect(await click(link)).toBe(false); expect(link.getAttribute('href')).toBe('/help#name'); expect(document.activeElement).toBe(link);
});
it('[es-link-group] a link to a group goes to its checked radio, else to its first enabled one', async () => {
  const options = [{ value: 'a', label: 'A', disabled: true }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }]; const state = reactive({ value: '' });
  await render(() => [ofSummary(), h(RadioGroup, { id: 'delivery', label: 'Delivery', name: 'delivery', options, modelValue: state.value })]);
  await click(links()[1]!); expect((document.activeElement as HTMLInputElement).value).toBe('b');
  state.value = 'c'; await settle(); await click(links()[1]!); expect((document.activeElement as HTMLInputElement).value).toBe('c');
});
it('[es-details] opens the closed details around the field before focus moves', async () => {
  let openAtFocus: boolean | undefined;
  await render(() => [ofSummary(), h('details', [h('summary', 'More'), h('input', { id: 'name', onFocus: (event: FocusEvent) => { openAtFocus = (event.currentTarget as Element).closest('details')!.open; } })])]);
  await click(links()[0]!); expect(container.querySelector('details')!.open).toBe(true); expect(openAtFocus).toBe(true); expect(document.activeElement).toBe(document.getElementById('name'));
});
it('[es-accordion] opens a closed accordion item through its own state and then focuses the field inside', async () => {
  await render(() => [ofSummary(), h(Accordion, { items: [{ value: 'a', title: 'More', content: h('input', { id: 'name' }) }] })]); expect(container.querySelector('.hw-accordion-content')!.hasAttribute('inert')).toBe(true);
  await click(links()[0]!); await frame(); expect(container.querySelector('summary')!.getAttribute('aria-expanded')).toBe('true'); expect(document.activeElement).toBe(document.getElementById('name'));
});
it('[es-link-missing] a link to a field that does not exist moves nothing and warns once', async () => {
  await render(() => ofSummary()); summary().focus();
  expect(await click(links()[0]!)).toBe(true); expect(await click(links()[0]!)).toBe(true); expect(document.activeElement).toBe(summary()); expect(location.hash).toBe('');
  expect(warnings()).toHaveLength(1); expect(warnings()[0]).toContain('ErrorSummary links to "#name"');
});
it('[es-link-empty] an error without a field id is still a link in every adapter, and leads nowhere', async () => {
  await render(() => ofSummary({ items: [{ fieldId: '', message: 'Message' }] }));
  expect(links()[0]!.getAttribute('href')).toBe('#'); expect(await click(links()[0]!)).toBe(true); expect(location.hash).toBe('');
});
it('[es-items-change] a link follows the field of its item after an update', async () => {
  const state = reactive({ fieldId: 'name' });
  await render(() => [ofSummary({ items: [{ fieldId: state.fieldId, message: 'Message' }] }), h('input', { id: 'name' }), h('input', { id: 'email' })]);
  state.fieldId = 'email'; await settle(); expect(links()[0]!.getAttribute('href')).toBe('#email'); await click(links()[0]!); expect(document.activeElement!.id).toBe('email');
});
it('[es-native] passes native attributes to the root and lets the application name it', async () => {
  const state = reactive<{ name: Record<string, unknown> }>({ name: { 'aria-label': 'Errors', 'data-testid': 'summary' } }); await render(() => ofSummary(state.name));
  expect(summary().getAttribute('aria-label')).toBe('Errors'); expect(summary().hasAttribute('aria-labelledby')).toBe(false); expect(summary().dataset.testid).toBe('summary'); expect(summary().hasAttribute('title')).toBe(false);
  // A name that is not given leaves the heading as the name.
  state.name = { 'aria-label': undefined, 'aria-labelledby': undefined }; await settle(); expect(summary().getAttribute('aria-labelledby')).toBe(summary().firstElementChild!.id);
  state.name = { 'aria-labelledby': 'heading' }; await settle(); expect(summary().getAttribute('aria-labelledby')).toBe('heading');
});
it('[es-form] lists the invalid controls of a form with novalidate and leaves with its reset', async () => {
  const errors = ref<ErrorSummaryItem[]>([]);
  const onSubmit = (event: Event) => { event.preventDefault(); errors.value = [...(event.currentTarget as HTMLFormElement).querySelectorAll('input')].filter(input => !input.validity.valid).map(input => ({ fieldId: input.id, message: `Fill in ${input.id}` })); };
  await render(() => h('form', { novalidate: true, onSubmit, onReset: () => { errors.value = []; } }, [h(ErrorSummary, { title: 'Errors', items: errors.value }), h('input', { id: 'first', required: true }), h('input', { id: 'second', required: true, value: 'x' })]));
  const form = container.querySelector('form')!; expect(summary()).toBeNull();
  form.requestSubmit(); await settle(); expect(links().map(link => link.textContent)).toEqual(['Fill in first']); expect(document.activeElement).toBe(summary());
  await click(links()[0]!); expect(document.activeElement!.id).toBe('first');
  form.reset(); await settle(); expect(summary()).toBeNull();
});
it('[es-cleanup] an unmounted summary stops handling its links', async () => {
  await render(() => ofSummary()); const link = links()[0]!; const field = document.createElement('input'); field.id = 'name'; document.body.append(field);
  app!.unmount(); app = undefined; document.body.append(link);
  expect(await click(link)).toBe(false); expect(document.activeElement).not.toBe(field); link.remove(); field.remove();
});
it('[es-ssr] renders on the server and hydrates without a mismatch, then takes focus', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const Application = defineComponent(() => () => h('main', [h(ErrorSummary, { title: 'Errors', items }, () => h('p', 'Intro')), h(ErrorSummary, { title: 'Other', items: [] })]));
  container.innerHTML = await renderToString(createSSRApp(Application)); const before = summary(), html = before.outerHTML; expect(links()[0]!.getAttribute('href')).toBe('#name');
  app = createSSRApp(Application); app.mount(container); await settle();
  expect(summary()).toBe(before); expect(summary().outerHTML).toBe(html); expect(error).not.toHaveBeenCalled(); expect(warn).not.toHaveBeenCalled(); expect(document.activeElement).toBe(summary());
});
