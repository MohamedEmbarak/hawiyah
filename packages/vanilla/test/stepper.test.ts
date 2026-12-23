import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { stepperCases, stepItems, stepTexts, type StepsItem } from '../../core/test/fixtures/stepper.js';
import { createStepper } from '../src/stepper.js';
import { enhance } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
function setup() {
  const list = document.createElement('ol'); list.className = 'hw-stepper'; list.dataset.hwCompleteLabel = 'مكتملة'; list.dataset.hwUpcomingLabel = 'قادمة';
  list.innerHTML = '<li class="hw-step"><span>البيانات</span></li><li class="hw-step" aria-current="step"><span>المراجعة</span></li><li class="hw-step"><span>الإرسال</span></li>';
  document.body.append(list); return list;
}
/** The markup of the steps as an author writes it: a name with an address is a link, any other one is plain text. */
const stepMarkup = (items: readonly StepsItem[]) => items.map(({ value, label, description, status, href, selectable }) => `<li class="hw-step" data-hw-value="${value}"${status ? ` data-status="${status}"` : ''}${selectable === undefined ? '' : ` data-hw-selectable="${selectable}"`}>${href ? `<a class="hw-step-trigger" href="${href}">${label}</a>` : `<span>${label}</span>`}${description ? `<p class="hw-hint">${description}</p>` : ''}</li>`).join('');
stepperCases(async ({ items = [], listens, current, activeIndex, orientation, labelPlacement, ...options }) => {
  const root = document.createElement('div'), chosen: string[] = []; document.body.append(root);
  root.innerHTML = `<ol class="hw-stepper"${orientation === 'vertical' ? ' data-orientation="vertical"' : ''}${labelPlacement === 'bottom' ? ' data-label-placement="bottom"' : ''}>${stepMarkup(items)}</ol>`;
  const list = root.querySelector('ol')!, indexOf = (value?: string) => items.findIndex(item => item.value === value);
  const controller = createStepper(list, { ...stepTexts, ...options, activeIndex: activeIndex ?? indexOf(current), onStepSelect: listens ? value => chosen.push(value) : undefined });
  return { root, chosen, act: async run => run(), go: async value => controller.setActiveIndex(indexOf(value)) };
});

it('[stepper-controls] the names that change their form take their content along, and destroy() leaves the markup as it was written', () => {
  const list = setup(); list.innerHTML = '<li class="hw-step" data-hw-value="a"><button class="hw-step-trigger"><b>Account</b></button></li><li class="hw-step" data-hw-value="b" data-hw-selectable="true"><a class="hw-step-trigger" href="#b"><b>Details</b></a></li><li class="hw-step" data-hw-value="c"><a class="hw-step-trigger" href="#c" aria-current="step"><b>Files</b><span class="hw-sr-only" data-hw-step-status></span></a><p class="hw-hint">PDF</p></li><li class="hw-step" data-hw-value="d"><a class="hw-step-trigger" href="#d"><b>Review</b></a></li><li class="hw-step" data-hw-value="e"><span><b>Send</b></span><span class="hw-sr-only" data-hw-step-status>Later</span><p class="hw-hint">Last</p></li>';
  const before = list.cloneNode(true), bold = [...list.querySelectorAll('b')], written = [...list.querySelectorAll('button, a')], forms = () => [...list.children].map(step => [...step.children].map(part => part.localName).join(' '));
  const heard: unknown[] = []; list.addEventListener('hw:change', event => heard.push((event as CustomEvent).detail)); const chosen = vi.fn(), controller = createStepper(list, { label: 'Progress', onStepSelect: chosen });
  expect(controller.activeIndex).toBe(2); expect(forms()).toEqual(['button', 'a', 'a p', 'span span', 'span span p']); expect(list.querySelector('button')!.type).toBe('button');
  expect([...list.querySelectorAll('b')]).toEqual(bold); expect(written.map(name => name.isConnected)).toEqual([true, true, true, false]);
  // A press on the content of a name counts, and hw:change comes before the callback of the option.
  bold[0]!.click(); expect(heard).toEqual([{ stepSelect: 'a' }]); expect(chosen.mock.calls).toEqual([['a']]); expect(controller.activeIndex).toBe(2);
  controller.setActiveIndex(5); expect(forms()).toEqual(['button', 'a', 'a p', 'a', 'button p']); expect([...list.querySelectorAll('.hw-step-trigger')].map(name => name.textContent)).toEqual(['Account', 'Details', 'Files', 'Review', 'Send'].map(name => `${name} مكتملة`));
  controller.setActiveIndex(0); expect(forms()).toEqual(['button', 'a', 'span span p', 'span span', 'span span p']); expect(list.lastElementChild!.children[1]!.textContent).toBe(' قادمة');
  controller.destroy(); expect(list.isEqualNode(before)).toBe(true); expect([...list.querySelectorAll('b')]).toEqual(bold); bold[0]!.click(); expect(chosen).toHaveBeenCalledTimes(1);
});
it('[stepper-controls] in the markup alone a button is the control of its step, a link opens by itself, and only the steps of this list are chosen', () => {
  const list = setup(); list.dataset.hw = 'stepper'; list.setAttribute('aria-label', 'Progress'); const heard: unknown[] = []; list.addEventListener('hw:change', event => heard.push((event as CustomEvent).detail));
  list.innerHTML = '<li class="hw-step" data-hw-value="a"><button type="button" class="hw-step-trigger">Account</button><ol class="hw-stepper"><li class="hw-step" data-hw-value="nested"><button type="button" class="hw-step-trigger">Nested</button></li></ol></li><li class="hw-step"><button type="button" class="hw-step-trigger">Details</button></li><li class="hw-step" data-hw-value="c" aria-current="step"><span>Files</span></li>';
  const cleanup = enhance(list), press = (name: string) => [...list.querySelectorAll('button')].find(button => button.textContent!.startsWith(name))!.click();
  press('Account'); press('Nested'); expect(heard).toEqual([{ stepSelect: 'a' }]); expect(warn).not.toHaveBeenCalled(); expect(list.lastElementChild!.firstElementChild!.localName).toBe('span');
  press('Details'); expect(heard).toHaveLength(1); expect(warn.mock.calls).toEqual([[expect.stringContaining('without data-hw-value')]]); cleanup();
});
it('[stepper-controls] a name without an element is reported once, because it can hold no control', () => {
  const list = setup(); list.innerHTML = '<li class="hw-step" data-hw-value="a">Account</li><li class="hw-step" aria-current="step">Files</li>';
  const quiet = createStepper(list, { label: 'Progress' }); expect(warn).not.toHaveBeenCalled(); expect(list.firstElementChild!.textContent).toBe('Account مكتملة'); quiet.destroy();
  const controller = createStepper(list, { label: 'Progress', onStepSelect() {} }); controller.refresh(); expect(warn.mock.calls).toEqual([[expect.stringContaining('an element, such as a span, around the name')]]); expect(list.querySelector('button')).toBeNull(); controller.destroy();
});
it('[stepper-error] an authored data-state="error" stays, and one that followed from data-status goes with it', () => {
  const list = setup(); list.dataset.hwErrorLabel = 'تحتاج إلى تصحيح'; list.children[0]!.setAttribute('data-state', 'error'); list.children[2]!.setAttribute('data-status', 'error'); const before = list.cloneNode(true);
  const controller = createStepper(list, { label: 'Progress' }), state = () => [...list.children].map(step => step.getAttribute('data-state')); expect(state()).toEqual(['error', 'current', 'error']); expect(statusTexts(list)).toEqual([' تحتاج إلى تصحيح', null, ' تحتاج إلى تصحيح']);
  controller.setActiveIndex(2); expect(state()).toEqual(['error', 'complete', 'error']); expect(list.querySelector('[aria-current]')).toBe(list.children[2]);
  list.children[2]!.removeAttribute('data-status'); controller.refresh(); expect(state()).toEqual(['error', 'complete', 'current']);
  list.children[2]!.setAttribute('data-status', 'error'); controller.destroy(); expect(list.isEqualNode(before)).toBe(true);
});
it('[stepper-digits] a number in the markup stays, and destroy() takes away the ones that were written here', () => {
  const list = setup(); list.children[0]!.setAttribute('data-hw-step-number', '١'); const before = list.cloneNode(true), numbers = () => [...list.children].map(step => step.getAttribute('data-hw-step-number'));
  createStepper(list, { label: 'Progress' }).destroy(); expect(list.isEqualNode(before)).toBe(true); const plain = createStepper(list, { label: 'Progress' }); expect(numbers()).toEqual(['١', null, null]); plain.destroy();
  const controller = createStepper(list, { label: 'Progress', formatValue: value => `${value}.` }); expect(numbers()).toEqual(['1.', '2.', '3.']); controller.destroy(); expect(list.isEqualNode(before)).toBe(true);
});

it('keeps direct list item state, aria-current and original DOM synchronized and restores on destroy', () => {
  const list = setup(); const before = list.cloneNode(true); const labels = [...list.querySelectorAll('li > span:first-child')];
  const controller = createStepper(list, { label: 'التقدم' });
  const states = () => [...list.querySelectorAll<HTMLElement>('li')].map(step => step.dataset.state);
  expect(controller.activeIndex).toBe(1); expect(states()).toEqual(['complete', 'current', 'upcoming']);
  expect(list.getAttribute('aria-label')).toBe('التقدم');
  controller.setActiveIndex(2); expect(states()).toEqual(['complete', 'complete', 'current']);
  controller.setActiveIndex(0); expect(states()).toEqual(['current', 'upcoming', 'upcoming']);
  controller.setActiveIndex(3); expect(states()).toEqual(['complete', 'complete', 'complete']); expect(list.querySelector('[aria-current]')).toBeNull();
  for (const invalid of [-1, -2, 1.5, Infinity, NaN, 4]) {
    controller.setActiveIndex(invalid); expect(states()).toEqual(['upcoming', 'upcoming', 'upcoming']); expect(controller.activeIndex).toBe(-1);
  }
  expect([...list.querySelectorAll('li > span:first-child')]).toEqual(labels); expect(list.querySelector('button, a, [tabindex]')).toBeNull();
  controller.destroy(); controller.setActiveIndex(2); controller.refresh(); controller.destroy(); expect(list.isEqualNode(before)).toBe(true);
});
it('supports explicit states, accessible labels, dynamic direct items and excludes nested lists', () => {
  const list = setup(); list.setAttribute('aria-labelledby', 'heading');
  list.children[0]!.setAttribute('data-status', 'upcoming'); list.children[1]!.setAttribute('data-status', 'current');
  const controller = createStepper(list, { activeIndex: 3 });
  expect([...list.children].map(step => step.getAttribute('data-state'))).toEqual(['upcoming', 'current', 'complete']);
  expect(list.hasAttribute('aria-label')).toBe(false);
  list.insertAdjacentHTML('beforeend', '<li class="hw-step"><span>New</span><ol><li class="hw-step" data-state="untouched">Nested</li></ol></li>');
  controller.refresh(); expect(list.children[3]!.getAttribute('data-state')).toBe('current');
  expect(list.querySelector('ol')!.querySelector('li')!.getAttribute('data-state')).toBe('untouched');
  controller.destroy(); expect(list.children[3]!.hasAttribute('data-state')).toBe(false);
});
it('enhances declarative markup and retains an explicit English name', () => {
  const list = setup(); list.dataset.hw = 'stepper'; list.dataset.activeIndex = '2'; list.setAttribute('aria-label', 'Progress');
  const before = list.cloneNode(true); const cleanup = enhance(list);
  expect(list.children[2]!.getAttribute('aria-current')).toBe('step'); expect(list.getAttribute('aria-label')).toBe('Progress');
  cleanup(); expect(list.isEqualNode(before)).toBe(true);
});

const statusTexts = (list: HTMLElement) => [...list.children].map(step => step.querySelector(':scope > [data-hw-step-status]')?.textContent ?? null);
it('[STEPPER-01] [STEPPER-02] complete and upcoming steps carry a visually hidden state text after their label', () => {
  const list = setup(); const controller = createStepper(list, { label: 'Progress', completeLabel: 'Completed', upcomingLabel: 'Not started' });
  const [first, second, third] = [...list.children] as HTMLElement[];
  expect(first!.children[1]!.outerHTML).toBe('<span class="hw-sr-only" data-hw-step-status=""> Completed</span>');
  expect(third!.children[1]!.textContent).toBe(' Not started'); expect(second!.querySelector('[data-hw-step-status]')).toBeNull(); expect(second!.getAttribute('aria-current')).toBe('step');
  controller.destroy(); third!.dataset.status = 'complete'; const again = createStepper(list, { label: 'Progress', completeLabel: 'Completed', upcomingLabel: 'Not started' });
  expect(statusTexts(list)).toEqual([' Completed', null, ' Completed']); again.destroy(); expect(warn).not.toHaveBeenCalled();
});
it('[TEXT-01] a missing completeLabel renders no state span on complete steps and warns once', () => {
  const list = setup(); delete list.dataset.hwCompleteLabel; const controller = createStepper(list, { label: 'Progress' });
  expect(statusTexts(list)).toEqual([null, null, ' قادمة']); controller.setActiveIndex(2);
  expect(warn.mock.calls.filter(([message]: unknown[]) => String(message).includes('"completeLabel"'))).toHaveLength(1); controller.destroy();
});
it('[STEPPER-03] setActiveIndex moves the texts; destroy() removes created spans and restores an authored one', () => {
  const list = setup(); list.children[2]!.insertAdjacentHTML('beforeend', '<span class="hw-sr-only" data-hw-step-status>authored</span>'); const before = list.cloneNode(true);
  const controller = createStepper(list, { label: 'Progress' });
  expect(statusTexts(list)).toEqual([' مكتملة', null, ' قادمة']); controller.setActiveIndex(2);
  expect(statusTexts(list)).toEqual([' مكتملة', ' مكتملة', '']); controller.setActiveIndex(0); expect(statusTexts(list)).toEqual([null, ' قادمة', ' قادمة']);
  controller.destroy(); expect(list.isEqualNode(before)).toBe(true);
});
it('[STEPPER-04] [SHAPE-01] the documented step markup: label span, then the state text, then the description in p.hw-hint', () => {
  const list = setup(); list.children[0]!.insertAdjacentHTML('beforeend', '<p class="hw-hint">Your details</p>');
  const controller = createStepper(list, { label: 'Progress' }); const first = list.children[0]!;
  expect([...first.children].map(node => node.localName + (node.hasAttribute('data-hw-step-status') ? '[status]' : '') + (node.className === 'hw-hint' ? '.hw-hint' : ''))).toEqual(['span', 'span[status]', 'p.hw-hint']);
  expect(list.querySelector('small')).toBeNull(); expect([...list.children].map(step => step.getAttribute('data-state'))).toEqual(['complete', 'current', 'upcoming']); controller.destroy();
});
