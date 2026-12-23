import { afterEach, describe, expect, it, vi } from 'vitest';
import { observeRequiredMessage } from '../src/internal.js';

const observers: { destroy(): void }[] = [];
afterEach(() => { observers.splice(0).forEach(observer => observer.destroy()); vi.useRealTimers(); document.body.replaceChildren(); });
const page = (html: string) => { document.body.innerHTML = html; return document.body; };
const input = (selector: string) => document.querySelector<HTMLInputElement>(selector)!;
const message = (selector: string) => input(selector).validationMessage;
const observe = (inputs: Iterable<HTMLInputElement | HTMLSelectElement>, getMessage: () => string | null | undefined = () => 'Choose an answer') => {
  const observer = observeRequiredMessage(inputs, getMessage); observers.push(observer); return observer;
};
/** The reader chooses: the browser sets the value, then it sends both events. */
const choose = (select: HTMLElement, value: string) => { (select as HTMLSelectElement).value = value; for (const type of ['input', 'change']) select.dispatchEvent(new Event(type, { bubbles: true })); };
const select = (attributes = '') => `<select ${attributes}><option value="">-</option><option value="a">A</option></select>`;

describe('observeRequiredMessage', () => {
  it('[REQUIRED-MESSAGE-01] is the message of the control only while the answer is missing, and a handler of the application finds the right state', () => {
    page(`<form>${select('id="s" required')}</form>`); const control = input('#s'), seen: boolean[] = [];
    document.body.addEventListener('input', () => { seen.push(control.checkValidity()); }, { capture: true, once: true });
    observe([control]); expect(message('#s')).toBe('Choose an answer'); expect(control.checkValidity()).toBe(false); expect(control.validity.valueMissing).toBe(true);
    choose(control, 'a'); expect(seen).toEqual([true]); expect(message('#s')).toBe(''); expect(control.checkValidity()).toBe(true);
    choose(control, ''); expect(message('#s')).toBe('Choose an answer');
    control.required = false; choose(control, ''); expect(control.checkValidity()).toBe(true);
  });

  it('[REQUIRED-MESSAGE-02] follows a click on a checkbox, and a reset once the browser has put the values back', async () => {
    page('<form id="a"><input id="on" type="checkbox" checked required><input id="off" type="checkbox" required></form><form id="b"><input></form>');
    observe([input('#on')]); observe([input('#off')]); expect([message('#on'), message('#off')]).toEqual(['', 'Choose an answer']);
    input('#on').click(); input('#off').click(); expect([message('#on'), message('#off')]).toEqual(['Choose an answer', '']);
    input('#b input').form!.reset(); await Promise.resolve(); expect([message('#on'), message('#off')]).toEqual(['Choose an answer', '']);
    input('#on').form!.reset(); await Promise.resolve(); expect([message('#on'), message('#off')]).toEqual(['', 'Choose an answer']);
  });

  it('[REQUIRED-MESSAGE-03] every radio button with the name and the form gets and loses it together, whichever is handed over', () => {
    page('<form id="f"><input type="radio" name="x" value="1" required><input type="radio" name="x" value="2"><input id="unlike" type="radio" name="y" required></form><input id="outside" type="radio" name="x" value="3" form="f" required><form><input id="elsewhere" type="radio" name="x" required></form><input id="nameless" type="radio" required>');
    const group = [...document.querySelectorAll<HTMLInputElement>('#f [name="x"]')], custom = (...selectors: string[]) => selectors.map(selector => input(selector).validity.customError);
    observe([group[1]!]); expect([...group.map(radio => radio.validationMessage), message('#outside')]).toEqual(['Choose an answer', 'Choose an answer', 'Choose an answer']); expect(custom('#unlike', '#elsewhere', '#nameless')).toEqual([false, false, false]);
    // jsdom does not count the button outside the form element to the group: core-values.spec.ts chooses that one.
    group[0]!.click(); expect(group.every(radio => radio.checkValidity())).toBe(true);
    // A radio button without a name is a group of its own.
    observe([input('#nameless')], () => 'Accept it'); expect(message('#nameless')).toBe('Accept it'); expect(custom('#unlike', '#elsewhere')).toEqual([false, false]);
  });

  it('[REQUIRED-MESSAGE-04] several observers of one group do not overwrite each other, and the next one takes over', () => {
    page('<form><input id="one" type="radio" name="x" required><input id="two" type="radio" name="x" required></form>');
    const first = observe([input('#one')], () => 'First'), second = observe([input('#two')], () => 'Second');
    expect([message('#one'), message('#two')]).toEqual(['First', 'First']); second.refresh(); expect(message('#two')).toBe('First');
    first.destroy(); expect([input('#one'), input('#two')].map(radio => radio.validity.customError)).toEqual([false, false]); second.refresh(); expect([message('#one'), message('#two')]).toEqual(['Second', 'Second']);
    input('#one').click(); expect([message('#one'), message('#two')]).toEqual(['', '']);
  });

  it('[REQUIRED-MESSAGE-05] never touches a custom validity of the application', () => {
    page(`<form>${select('id="s" required')}</form>`); const control = input('#s'); control.setCustomValidity('Closed today');
    const observer = observe([control]); expect(message('#s')).toBe('Closed today'); choose(control, 'a'); expect(message('#s')).toBe('Closed today'); choose(control, ''); expect(message('#s')).toBe('Closed today');
    // The application takes its text back, and later sets one over ours.
    control.setCustomValidity(''); observer.refresh(); expect(message('#s')).toBe('Choose an answer');
    control.setCustomValidity('Taken'); observer.refresh(); choose(control, 'a'); expect(message('#s')).toBe('Taken');
    observer.destroy(); expect(message('#s')).toBe('Taken');
  });

  it('[REQUIRED-MESSAGE-06] refresh follows a value, a text and a state that a script writes', () => {
    page(`<form>${select('id="s" required')}</form>`); const control = input('#s'); let text: string | null | undefined = 'Choose an answer';
    const observer = observe([control], () => text);
    control.value = 'a'; observer.refresh(); expect(message('#s')).toBe(''); control.value = ''; observer.refresh(); expect(message('#s')).toBe('Choose an answer');
    text = '\u0627\u062e\u062a\u0631'; observer.refresh(); expect(message('#s')).toBe(text);
    // Without a text the browser answers in its own words.
    for (text of [undefined, null, '', '  ']) { observer.refresh(); expect(control.validity.customError).toBe(false); expect(control.validity.valueMissing).toBe(true); }
    text = 'Choose'; observer.refresh(); control.required = false; observer.refresh(); expect(control.checkValidity()).toBe(true);
  });

  it('[REQUIRED-MESSAGE-07] comes back when the application refuses the answer in the same event', () => {
    page(`<form>${select('id="s" required')}</form>`); const control = input('#s'); observe([control]);
    // React writes the old value of a controlled component after its handlers, without another render.
    document.body.addEventListener('change', () => { control.value = ''; }, { once: true });
    choose(control, 'a'); expect(message('#s')).toBe('Choose an answer');
  });

  it('[REQUIRED-MESSAGE-08] is there when a script has removed the answer and the form is submitted', () => {
    page(`<form>${select('id="s" required')}<button>Send</button></form>`); const control = input('#s'); control.value = 'a'; observe([control]);
    control.value = ''; expect(control.validity.customError).toBe(false); document.querySelector('button')!.click(); expect(message('#s')).toBe('Choose an answer');
  });

  it('[REQUIRED-MESSAGE-09] leaves nothing on a control that is disabled in between', () => {
    page('<form><fieldset><input id="c" type="checkbox" required></fieldset></form>'); const control = input('#c'), observer = observe([control]);
    control.disabled = true; observer.refresh(); control.disabled = false; expect(control.validity.customError).toBe(false); observer.refresh(); expect(message('#c')).toBe('Choose an answer');
    document.querySelector('fieldset')!.disabled = true; observer.destroy(); document.querySelector('fieldset')!.disabled = false; expect(control.validity.customError).toBe(false);
  });

  it('[REQUIRED-MESSAGE-10] reads the inputs again at each check, so options may come and go', async () => {
    page('<form><div id="group"></div></form>'); const group = document.querySelector('#group')!, live = group.getElementsByTagName('input');
    const observer = observe(live); const radio = (id: string) => { const next = document.createElement('input'); next.type = 'radio'; next.name = 'x'; next.required = true; next.id = id; return next; };
    group.append(radio('a'), radio('b')); observer.refresh(); expect([message('#a'), message('#b')]).toEqual(['Choose an answer', 'Choose an answer']);
    const gone = input('#a'); gone.remove(); observer.refresh(); expect(gone.validity.customError).toBe(false); expect(message('#b')).toBe('Choose an answer');
    group.append(radio('c')); observer.refresh(); expect(message('#c')).toBe('Choose an answer');
    // The first input went, and still a reset is heard.
    input('#c').click(); expect(message('#c')).toBe(''); input('#c').form!.reset(); await Promise.resolve(); expect(message('#c')).toBe('Choose an answer');
  });

  it('[REQUIRED-MESSAGE-11] knows its own message when the browser shortens it', () => {
    page(`<form>${select('id="s" required')}</form>`); const control = input('#s'); let set = '';
    vi.spyOn(control, 'setCustomValidity').mockImplementation(text => { set = text; HTMLSelectElement.prototype.setCustomValidity.call(control, text); });
    Object.defineProperty(control, 'validationMessage', { get: () => set.slice(0, 8) });
    const observer = observe([control]); observer.refresh(); choose(control, 'a'); expect(control.validity.customError).toBe(false); expect(control.setCustomValidity).toHaveBeenCalledTimes(2);
  });

  it('[REQUIRED-MESSAGE-12] ends with destroy: its message goes, and nothing sets it again', async () => {
    page(`<form>${select('id="s" required')}</form>`); const control = input('#s'), observer = observe([control]);
    observer.destroy(); observer.destroy(); expect(control.validity.customError).toBe(false);
    observer.refresh(); choose(control, ''); (control.form as HTMLFormElement).reset(); await Promise.resolve(); control.checkValidity(); expect(control.validity.customError).toBe(false);
  });

  it('[REQUIRED-MESSAGE-13] works in a shadow tree and in a form that is connected later', () => {
    const host = document.createElement('div'); document.body.append(host); const shadow = host.attachShadow({ mode: 'open' }); shadow.innerHTML = '<form><input type="radio" name="x" required><input type="radio" name="x" required></form>';
    const [one, two] = [...shadow.querySelectorAll('input')]; observe([one!]); expect(two!.validationMessage).toBe('Choose an answer'); two!.click(); expect(one!.validationMessage).toBe('');
    const form = document.createElement('form'); form.innerHTML = select('required'); const late = form.querySelector('select')!; observe([late]); expect(late.validationMessage).toBe('Choose an answer');
    document.body.append(form); choose(late, 'a'); expect(late.validationMessage).toBe('');
  });

  it('[REQUIRED-MESSAGE-14] does not take a text of the application for its own once the control is disabled', () => {
    page(`<form>${select('id="s" required')}</form>`); const control = input('#s'), observer = observe([control]);
    // While it is disabled a control does not tell which text it has.
    control.setCustomValidity('Taken'); observer.refresh(); control.disabled = true; observer.refresh(); control.disabled = false; expect(message('#s')).toBe('Taken');
    control.disabled = true; observer.destroy(); control.disabled = false; expect(message('#s')).toBe('Taken');
  });

  it('[REQUIRED-MESSAGE-15] leaves a text that the browser cannot read to the browser: its value is empty, but it is no missing answer', () => {
    page('<form><input id="n" type="number" required></form>'); const control = input('#n'), observer = observe([control]); expect(message('#n')).toBe('Choose an answer');
    const unreadable = vi.spyOn(control.validity, 'badInput', 'get').mockReturnValue(true); observer.refresh(); expect(control.validity.valueMissing).toBe(true); expect(control.validity.customError).toBe(false);
    unreadable.mockReturnValue(false); observer.refresh(); expect(message('#n')).toBe('Choose an answer');
  });
});
