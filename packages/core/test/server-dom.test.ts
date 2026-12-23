import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { afterEach, expect, it, vi } from 'vitest';
import { createAccordionMotion } from '../src/accordion-motion.js';
import { observeContentNavigation } from '../src/content-navigation.js';
import { observeFieldFocus } from '../src/field-focus.js';
import { observeFieldValue } from '../src/field-value.js';
import { observeFormReset } from '../src/form-reset.js';
import { observeReadonlyChoice } from '../src/readonly-choice.js';
import { observeReadonlySelect } from '../src/readonly-select.js';
import { observeRequiredMessage } from '../src/required-message.js';
import { createRovingFocus } from '../src/roving-focus.js';
import { observeTabOverflow } from '../src/tab-overflow.js';
import { getFirstInvalidControl, getValidateOn, observeFormSubmit } from '../src/validation.js';

// Server DOM implementations (the one bundled with Angular's platform-server, for example)
// have timers but no layout, no getRootNode and array-like, non-iterable child collections.
const without = (element: object, ...names: string[]) => { for (const name of names) Object.defineProperty(element, name, { configurable: true, value: undefined }); };
afterEach(() => { vi.useRealTimers(); document.body.replaceChildren(); });

it('does not measure tabs or start a timer when the DOM has no layout', () => {
  vi.useFakeTimers();
  document.body.innerHTML = '<div><button>One</button><button>Two</button></div>';
  const container = document.querySelector('div')!; const tabs = [...container.querySelectorAll('button')];
  without(container, 'getBoundingClientRect'); tabs.forEach(tab => without(tab, 'getBoundingClientRect'));
  const onChange = vi.fn();
  const observer = observeTabOverflow({ container, tabs: () => tabs, enabled: () => true, onChange });
  observer.refresh();
  expect(vi.getTimerCount()).toBe(0);
  expect(() => vi.runAllTimers()).not.toThrow();
  expect(onChange).not.toHaveBeenCalled();
  expect(() => { observer.destroy(); observer.destroy(); }).not.toThrow();
});

it('does not measure content sections or start a timer when the DOM has no layout', () => {
  vi.useFakeTimers();
  document.body.innerHTML = '<nav><a href="#first" data-hw-section="first">First</a></nav><section id="first">First</section>';
  const navigation = document.querySelector('nav')!;
  without(navigation, 'getBoundingClientRect'); without(document.getElementById('first')!, 'getBoundingClientRect');
  const onCurrentChange = vi.fn();
  const observer = observeContentNavigation({ navigation, getItems: () => [{ id: 'first', label: 'First' }], getScrollRoot: () => null, offset: () => 80, onCurrentChange });
  observer.refresh();
  expect(vi.getTimerCount()).toBe(0);
  expect(observer.navigate('first')).toBe(false);
  expect(onCurrentChange).not.toHaveBeenCalled();
  expect(() => { observer.destroy(); observer.destroy(); }).not.toThrow();
});

it('guards a read-only choice when the input has no getRootNode', async () => {
  document.body.innerHTML = '<form><input type="radio" name="x" value="a" checked><input type="radio" name="x" value="b" readonly></form>';
  const [first, locked] = Array.from(document.querySelectorAll('input'));
  without(locked!, 'getRootNode');
  const guard = observeReadonlyChoice(locked!);
  locked!.click(); await Promise.resolve();
  expect(first!.checked).toBe(true); expect(locked!.checked).toBe(false);
  expect(() => guard.destroy()).not.toThrow();
});

it('observes a form reset and a field value when the control has no getRootNode', async () => {
  document.body.innerHTML = '<form><input name="x" value="initial"></form>';
  const input = document.querySelector('input')!; const form = document.querySelector('form')!;
  without(input, 'getRootNode');
  const onReset = vi.fn(); const resets = observeFormReset(input, onReset); const value = observeFieldValue(input);
  input.value = ''; input.dispatchEvent(new Event('input')); await Promise.resolve();
  expect(input.dataset.hwFilled).toBe('false');
  form.reset(); await Promise.resolve();
  expect(onReset).toHaveBeenCalledTimes(1); expect(input.dataset.hwFilled).toBe('true');
  expect(() => { resets.destroy(); value.destroy(); }).not.toThrow();
});

it('creates accordion motion when child collections are not iterable and getRootNode is missing', () => {
  const details = document.createElement('details');
  details.innerHTML = '<summary>Heading</summary><div>Body</div>'; details.open = true;
  document.body.append(details);
  const [summary, content] = Array.from(details.children) as HTMLElement[];
  Object.defineProperty(details, 'children', { configurable: true, value: { length: 2, 0: summary, 1: content, item: (index: number) => [summary, content][index] } });
  without(details, 'getRootNode');
  const motion = createAccordionMotion(details, content!);
  expect(summary!.getAttribute('aria-expanded')).toBe('true');
  motion.setOpen(false, true);
  expect(details.open).toBe(false); expect(summary!.getAttribute('aria-expanded')).toBe('false');
  motion.destroy();
  expect(summary!.hasAttribute('aria-expanded')).toBe(false);
});

it('[SERVER-DOM-01] adds no listener and writes nothing where the DOM has no getRootNode, no validity and no observers', () => {
  document.body.innerHTML = '<form><div><select data-hw-readonly="true" required><option value="">-</option></select><input type="radio" name="x" required><button>One</button></div></form>';
  const authored = document.body.innerHTML, field = document.querySelector('div')!, select = document.querySelector('select')!, radio = document.querySelector('input')!, form = document.querySelector('form')!, view = document.defaultView!, { MutationObserver } = view;
  for (const element of [field, select, radio, form]) without(element, 'getRootNode', 'setCustomValidity', 'willValidate', 'validity', 'elements');
  view.MutationObserver = undefined as unknown as typeof MutationObserver;
  const listen = vi.spyOn(EventTarget.prototype, 'addEventListener'), never = () => { throw new Error('unreachable'); };
  const helpers = [createRovingFocus(field), observeRequiredMessage([select, radio], () => 'Choose'), observeReadonlySelect(select), observeFormSubmit(select, never), observeFieldFocus(field, { enter: never, release: never, leave: never })];
  for (const helper of helpers) { if ('refresh' in helper) helper.refresh(); helper.destroy(); helper.destroy(); }
  expect(listen).not.toHaveBeenCalled(); expect(document.body.innerHTML).toBe(authored); expect(getFirstInvalidControl(form)).toBeNull();
  listen.mockRestore(); view.MutationObserver = MutationObserver;
});

it('[SERVER-DOM-02] every helper does nothing in the document that Angular renders with on a server', async () => {
  // Angular runs ngAfterViewInit there too. Its collections cannot be iterated, live or not.
  const server = createRequire(import.meta.url).resolve('@angular/platform-server/package.json');
  const { default: domino } = await import(/* @vite-ignore */ new URL('third_party/domino/bundled-domino.mjs', pathToFileURL(server)).href);
  const page: Document = domino.createWindow('<form data-hw-validate-on="submit"><div><select data-hw-readonly="true" required><option value="">-</option></select><input type="radio" name="x" required><button tabindex="3">One</button></div></form>').document;
  const authored = page.body.innerHTML, field = page.querySelector('div')!, select = page.querySelector('select')!, never = () => { throw new Error('unreachable'); };
  const inputs = [field.getElementsByTagName('input'), field.querySelectorAll('input'), [select]];
  for (const begin of [() => createRovingFocus(field), ...inputs.map(list => () => observeRequiredMessage(list, () => 'Choose')), () => observeReadonlySelect(select), () => observeFormSubmit(select, never), () => observeFieldFocus(field, { enter: never, release: never, leave: never })]) {
    const helper = begin(); if ('refresh' in helper) helper.refresh(); helper.destroy(); helper.destroy();
  }
  expect(page.body.innerHTML).toBe(authored); expect(getFirstInvalidControl(page.querySelector('form'))).toBeNull(); expect(getValidateOn(select)).toBe('submit');
});
