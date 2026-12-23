import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { provideHawiyah } from '@hawiyah/angular';
import { attributesOf, contentOf, markup, page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

interface Value { helpful: boolean | null; comment: string }
const texts = 'label="Was this page helpful?" yesLabel="Yes" noLabel="No" commentLabel="Tell us more" submitLabel="Send" successMessage="Thank you"';
const type = (textarea: HTMLTextAreaElement, value: string) => { textarea.value = value; textarea.dispatchEvent(new Event('input', { bubbles: true })); };
const pressed = (root: Element) => [...root.querySelectorAll('.hw-feedback-actions button')].map(button => button.getAttribute('aria-pressed'));

// The Angular side of tests/feedback-parity.test.ts: the same case ids and assertions on the DOM.
describe('Feedback', () => {
  it('[FEEDBACK-01][service-patterns-13] first render: a group labelled by the question, two secondary buttons with aria-pressed=false, no textarea, an empty status', () => {
    const { root } = page(`<hw-feedback ${texts}><p id="extra">More</p></hw-feedback>`);
    const group = root.querySelector('hw-feedback > div.hw-feedback')!, question = group.querySelector('p')!;
    expect(question.textContent).toBe('Was this page helpful?'); expect(attributesOf(group)).toEqual({ 'aria-labelledby': question.id, class: 'hw-feedback', role: 'group' });
    expect(contentOf(group).map(node => (node as Element).localName)).toEqual(['p', 'div', 'div', 'p']); expect(attributesOf(group.querySelector('.hw-feedback-actions')!)).toEqual({ class: 'hw-feedback-actions' });
    const buttons = [...group.querySelectorAll('.hw-feedback-actions > button')];
    expect(buttons.map(attributesOf)).toEqual([0, 1].map(() => ({ 'aria-pressed': 'false', class: 'hw-button', 'data-size': 'md', 'data-variant': 'secondary', type: 'button' })));
    expect(buttons.map(button => contentOf(button).map(node => markup(node as Element)).join(''))).toEqual(['<hw-icon aria-hidden="true" class="hw-icon hw-feedback-icon" data-icon="thumbs-up"></hw-icon><span class="hw-feedback-label">Yes</span>', '<hw-icon aria-hidden="true" class="hw-icon hw-feedback-icon" data-icon="thumbs-down"></hw-icon><span class="hw-feedback-label">No</span>']);
    expect(group.querySelector('textarea, .hw-feedback-comment')).toBeNull(); expect(attributesOf(group.querySelector('[role=status]')!)).toEqual({ role: 'status' }); expect(group.querySelector('[role=status]')!.textContent).toBe('');
    expect(root.querySelector('form, fieldset, legend, input, h2, section')).toBeNull(); expect(group.lastElementChild!.id).toBe('extra');
  });

  it('[FEEDBACK-02][service-patterns-12][R05] choosing yes sets aria-pressed, notifies {helpful: true, comment: \'\'} once and shows the labelled textarea and the submit button', () => {
    const { root, state, update } = page(`<hw-feedback ${texts} (valueChange)="values.push($event)" (feedback)="sent.push($event)" />`, { values: [] as Value[], sent: [] as Value[] });
    const [yes] = [...root.querySelectorAll<HTMLButtonElement>('.hw-feedback-actions button')];
    yes!.focus(); yes!.click(); update();
    expect(pressed(root)).toEqual(['true', 'false']); expect(state.values).toEqual([{ helpful: true, comment: '' }]); expect(state.sent).toEqual([]);
    const step = root.querySelector('.hw-feedback-comment')!, textarea = step.querySelector('textarea')!;
    expect(step.querySelector(`label[for="${textarea.id}"]`)!.textContent).toBe('Tell us more'); expect(attributesOf(step.querySelector(':scope > button')!)).toEqual({ class: 'hw-button', 'data-size': 'md', 'data-variant': 'primary', type: 'button' }); expect(step.querySelector(':scope > button')!.textContent).toBe('Send');
    expect(root.querySelector('[role=status]')!.textContent).toBe('');
    // The step follows the choices and precedes the status; focus stays on the pressed choice.
    expect(step.previousElementSibling!.className).toBe('hw-feedback-actions'); expect(step.nextElementSibling!.getAttribute('role')).toBe('status'); expect(document.activeElement).toBe(yes);
    yes!.click(); update(); expect(state.values).toHaveLength(1);
  });

  it('[FEEDBACK-03] typing then submit notifies feedback once with the comment, and the thanks take the place of the form', () => {
    const { root, state, update } = page(`<hw-feedback ${texts} (valueChange)="values.push($event)" (feedback)="sent.push($event)" />`, { values: [] as Value[], sent: [] as Value[] });
    const [yes] = [...root.querySelectorAll<HTMLButtonElement>('.hw-feedback-actions button')];
    yes!.click(); update(); type(root.querySelector('textarea')!, 'Thanks'); update();
    expect(state.values).toEqual([{ helpful: true, comment: '' }, { helpful: true, comment: 'Thanks' }]);
    root.querySelector<HTMLButtonElement>('.hw-feedback-comment > button')!.click(); update();
    expect(state.sent).toEqual([{ helpful: true, comment: 'Thanks' }]); expect(root.querySelector('[role=status]')!.textContent!.trim()).toBe('Thank you'); expect(state.values).toHaveLength(2);
    expect(root.querySelector('button, textarea')).toBeNull();
  });

  // Convention controlled-and-observable-state for Angular: a written value is the initial state and the component then
  // updates its own field, so a value that the application does not write back still follows the reader.
  it('[STATE-02] a bound value that the application does not update is the initial state: the choice is reported once and the component follows it', () => {
    const { root, state, update } = page(`<hw-feedback ${texts} [value]="value" (valueChange)="values.push($event)" />`, { value: { helpful: null, comment: '' } as Value, values: [] as Value[] });
    root.querySelector<HTMLButtonElement>('.hw-feedback-actions button')!.click(); update();
    expect(state.values).toEqual([{ helpful: true, comment: '' }]); expect(state.value).toEqual({ helpful: null, comment: '' });
    expect(pressed(root)).toEqual(['true', 'false']); expect(root.querySelector('.hw-feedback-comment')).not.toBeNull();
    // A later write of the application is followed without a notification.
    update({ value: { helpful: null, comment: '' } }); expect(pressed(root)).toEqual(['false', 'false']); expect(root.querySelector('.hw-feedback-comment')).toBeNull(); expect(state.values).toHaveLength(1);
  });

  it('[STATE-03][STATE-04] a value written by the application does not notify; [(value)] round-trips', () => {
    const { root, state, update } = page(`<hw-feedback ${texts} [(value)]="value" (valueChange)="values.push($event)" />`, { value: { helpful: false, comment: 'Unclear' } as Value, values: [] as Value[] });
    expect(pressed(root)).toEqual(['false', 'true']); expect(root.querySelector('textarea')!.value).toBe('Unclear'); expect(state.values).toEqual([]);
    update({ value: { helpful: null, comment: '' } }); expect(pressed(root)).toEqual(['false', 'false']); expect(root.querySelector('.hw-feedback-comment')).toBeNull(); expect(state.values).toEqual([]);
    root.querySelector<HTMLButtonElement>('.hw-feedback-actions button')!.click(); update();
    expect(state.value).toEqual({ helpful: true, comment: '' }); expect(state.values).toHaveLength(1); expect(pressed(root)).toEqual(['true', 'false']);
  });

  it('[FEEDBACK-04] disabled: both choices, the textarea and submit are disabled and nothing notifies; the controls follow each other in the document', () => {
    const { root, state, update } = page(`<hw-feedback ${texts} [disabled]="disabled" [value]="{helpful: true, comment: ''}" (valueChange)="values.push($event)" (feedback)="sent.push($event)" />`, { disabled: true, values: [] as Value[], sent: [] as Value[] });
    const controls = [...root.querySelectorAll<HTMLButtonElement | HTMLTextAreaElement>('button, textarea')];
    expect(controls.map(control => control.localName)).toEqual(['button', 'button', 'textarea', 'button']); expect(controls.map(control => control.disabled)).toEqual([true, true, true, true]);
    for (const control of controls) if (control.localName === 'button') control.click();
    update(); expect(state.values).toEqual([]); expect(state.sent).toEqual([]);
    update({ disabled: false }); expect(controls.map(control => control.disabled)).toEqual([false, false, false, false]);
    // Native controls in document order and none with a tabindex: Tab visits yes, no, the textarea, submit.
    expect(controls.every(control => !control.hasAttribute('tabindex'))).toBe(true);
  });

  it('[FEEDBACK-04] focus stays on the pressed choice when the comment step appears', () => {
    const { root, update } = page(`<hw-feedback ${texts} />`);
    const no = root.querySelectorAll<HTMLButtonElement>('.hw-feedback-actions button')[1]!;
    no.focus(); no.click(); update();
    expect(root.querySelector('.hw-feedback-comment textarea')).not.toBeNull(); expect(document.activeElement).toBe(no); expect(no.getAttribute('aria-pressed')).toBe('true');
  });

  it('[TEXT-01] each missing text renders nothing in its place and warns once under hw-feedback', () => {
    const warnings = missingTextWarnings();
    const { root, update } = page(`<hw-feedback [yesLabel]="''" [noLabel]="''" [commentLabel]="''" [submitLabel]="''" [successMessage]="''" [value]="{helpful: true, comment: ''}" />`);
    root.querySelector<HTMLButtonElement>('.hw-feedback-comment > button')!.click(); update(); update();
    const group = root.querySelector('.hw-feedback')!;
    expect(group.textContent).toBe(''); expect(group.hasAttribute('aria-labelledby')).toBe(false); expect(group.hasAttribute('aria-label')).toBe(false); expect(group.querySelector('label')).toBeNull(); expect(group.querySelectorAll(':scope > p')).toHaveLength(1);
    expect(warnings.map(warning => warning.split('.')[0]).sort()).toEqual(['commentLabel', 'label', 'noLabel', 'submitLabel', 'successMessage', 'yesLabel'].map(name => `Hawiyah: hw-feedback requires "${name}"`));
  });

  it('[NAME-02] an application aria-label alone needs no label and renders no question', () => {
    const { root, update } = page(`<hw-feedback aria-label="Page feedback" yesLabel="Yes" noLabel="No" commentLabel="More" submitLabel="Send" successMessage="Thanks" />`); update();
    const group = root.querySelector('.hw-feedback')!;
    expect(group.getAttribute('aria-label')).toBe('Page feedback'); expect(group.hasAttribute('aria-labelledby')).toBe(false); expect(group.firstElementChild!.className).toBe('hw-feedback-actions');
  });

  it('[FEEDBACK-01] choiceVariant is written on the group', () => {
    const { root } = page(`<hw-feedback ${texts} choiceVariant="icon" /><hw-feedback ${texts} choiceVariant="icon-text" />`);
    expect([...root.querySelectorAll('.hw-feedback')].map(group => group.getAttribute('data-choice-variant'))).toEqual(['icon', 'icon-text']);
  });

  const reasons = { yesReasons: [{ value: 'clear', label: 'Clear' }, { value: 'quick', label: 'Quick' }], noReasons: [{ value: 'unclear', label: 'Unclear' }, { value: 'missing', label: 'Missing information' }, { value: 'old', label: 'Out of date' }] };
  const boxes = (root: Element) => [...root.querySelectorAll<HTMLInputElement>('.hw-feedback-reasons label.hw-choice > input.hw-checkbox[type=checkbox]')];
  it('[FEEDBACK-07] the reasons of the chosen answer are a labelled group of checkboxes before the comment field; the value lists the checked ones in list order and a new answer empties it', () => {
    const { root, state, update } = page(`<hw-feedback ${texts} [yesReasons]="yesReasons" [noReasons]="noReasons" reasonsLabel="What was the reason?" (valueChange)="values.push($event)" />`, { ...reasons, values: [] as Value[] });
    expect(root.querySelector('fieldset')).toBeNull();
    root.querySelectorAll<HTMLButtonElement>('.hw-feedback-actions button')[1]!.click(); update();
    expect(state.values).toEqual([{ helpful: false, comment: '', reasons: [] }]);
    const group = root.querySelector('.hw-feedback-comment > fieldset.hw-field.hw-feedback-reasons')!;
    expect(group.nextElementSibling!.localName).toBe('hw-textarea'); expect(group.querySelector(':scope > legend.hw-label')!.textContent).toBe('What was the reason?');
    expect(boxes(root).map(box => [box.value, box.parentElement!.textContent, box.checked, box.name])).toEqual([['unclear', 'Unclear', false, ''], ['missing', 'Missing information', false, ''], ['old', 'Out of date', false, '']]);
    boxes(root)[2]!.click(); update(); boxes(root)[0]!.click(); update();
    expect(state.values.at(-1)).toEqual({ helpful: false, comment: '', reasons: ['unclear', 'old'] }); expect(boxes(root).map(box => box.checked)).toEqual([true, false, true]);
    boxes(root)[0]!.click(); update(); expect(state.values.at(-1)).toEqual({ helpful: false, comment: '', reasons: ['old'] });
    root.querySelectorAll<HTMLButtonElement>('.hw-feedback-actions button')[0]!.click(); update();
    expect(state.values.at(-1)).toEqual({ helpful: true, comment: '', reasons: [] });
    expect(boxes(root).map(box => [box.value, box.checked])).toEqual([['clear', false], ['quick', false]]);
  });

  it('[FEEDBACK-07] an answer without reasons shows none and still carries an empty list; disabled disables the group; a missing legend warns', () => {
    const warnings = missingTextWarnings();
    const { root, state, update } = page(`<hw-feedback ${texts} [noReasons]="noReasons" reasonsLabel="Why?" (valueChange)="values.push($event)" /><hw-feedback id="disabled" ${texts} [yesReasons]="yesReasons" [noReasons]="noReasons" reasonsLabel="Why?" disabled [value]="{helpful: true, comment: '', reasons: ['quick']}" /><hw-feedback id="unnamed" ${texts} [yesReasons]="yesReasons" [value]="{helpful: true, comment: ''}" />`, { ...reasons, values: [] as Value[] });
    root.querySelector<HTMLButtonElement>('hw-feedback:not([id]) .hw-feedback-actions button')!.click(); update();
    expect(root.querySelector('hw-feedback:not([id]) fieldset')).toBeNull(); expect(state.values).toEqual([{ helpful: true, comment: '', reasons: [] }]);
    expect(root.querySelector<HTMLFieldSetElement>('#disabled .hw-feedback-reasons')!.disabled).toBe(true); expect(boxes(root.querySelector('#disabled')!).map(box => box.checked)).toEqual([false, true]);
    expect(root.querySelector('#unnamed .hw-feedback-reasons legend')).toBeNull(); expect(warnings.some(warning => warning.startsWith('Hawiyah: hw-feedback requires "reasonsLabel"'))).toBe(true);
  });
});

// An answer on its way, one that failed and one that arrived. The ids are those of the other adapters.
describe('Feedback: where the answer is', () => {
  type Status = 'idle' | 'loading' | 'error' | 'success';
  const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!, $$ = <T extends Element = HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
  const sending = `${texts} loadingMessage="Sending your answer" errorMessage="Your answer did not arrive. Send it again."`, answered = { helpful: true, comment: 'Slow', reasons: ['clear'] };
  const answers = () => $$<HTMLButtonElement>('.hw-feedback-actions > button'), send = () => $<HTMLButtonElement>('.hw-feedback-comment > button');
  const thanks = () => $('.hw-feedback-success'), live = () => $('.hw-feedback > [role=status]'), states = (element: Element) => ['aria-busy', 'aria-disabled', 'disabled'].map(name => element.getAttribute(name));
  const packaged = '<p class="hw-feedback-success" tabindex="-1"><hw-icon aria-hidden="true" class="hw-icon" data-icon="checkmark-circle-02"></hw-icon> Thank you</p>';
  /** What the shared hidden regions say; they get a text about a tenth of a second after it was asked for. */
  const said = async () => { await new Promise(done => setTimeout(done, 160)); return $('[data-hw-announcer][role="status"]')?.textContent; };
  const withReasons = '[yesReasons]="[{value: \'clear\', label: \'Clear\'}, {value: \'quick\', label: \'Quick\'}]" reasonsLabel="Why?"';

  it('[FEEDBACK-08] a slow answer: the button that sends keeps its place and the focus and says that it is at work; the answers stay, and nothing counts twice', async () => {
    const { state, update } = page(`<hw-feedback ${sending} ${withReasons} [value]="value" [status]="status" (feedback)="sent.push($event)" (valueChange)="values.push($event)" />`, { value: answered, status: 'idle' as Status, sent: [] as Value[], values: [] as Value[] });
    expect($('.hw-feedback').dataset['status']).toBe('idle'); expect($$('[data-hw-announcer]')).toHaveLength(2);
    const button = send(), [yes, no] = answers(); button.focus(); button.click(); update(); expect(state.sent).toEqual([answered]);
    update({ status: 'loading' });
    expect(send()).toBe(button); expect(document.activeElement).toBe(button); expect(states(button)).toEqual(['true', 'true', null]); expect($('.hw-feedback').dataset['status']).toBe('loading');
    expect([yes!, no!].map(states)).toEqual([[null, 'true', null], [null, 'true', null]]); expect($<HTMLTextAreaElement>('textarea').readOnly).toBe(true);
    const box = $<HTMLInputElement>('input[value=quick]'); expect(box.getAttribute('aria-disabled')).toBe('true');
    for (const control of [button, no!, box, button]) { control.click(); update(); }
    expect(state.sent).toHaveLength(1); expect(state.values).toEqual([]); expect(box.checked).toBe(false); expect(yes!.getAttribute('aria-pressed')).toBe('true');
    expect(await said()).toBe('Sending your answer'); expect(live().textContent).toBe('');
    $('[data-hw-announcer][role="status"]').textContent = ''; update({ status: 'loading' }); expect(await said()).toBe('');
    update({ status: 'idle' }); expect([button, yes!, no!, box].map(states)).toEqual([[null, null, null], [null, null, null], [null, null, null], [null, null, null]]); expect($<HTMLTextAreaElement>('textarea').readOnly).toBe(false);
  });

  it('[FEEDBACK-09] a failing answer: the alert stands below the button, the answer stays and can be sent again', () => {
    const { state, update } = page(`<hw-feedback ${sending} [value]="value" [status]="status" (feedback)="sent.push($event)" />`, { value: { helpful: false, comment: 'Slow' }, status: 'loading' as Status, sent: [] as Value[] });
    send().focus(); update({ status: 'error' });
    const alert = $('.hw-error'); expect(markup(alert)).toBe('<p class="hw-error" role="alert">Your answer did not arrive. Send it again.</p>'); expect(alert.previousElementSibling).toBe(send()); expect(alert.nextElementSibling).toBeNull();
    expect(document.activeElement).toBe(send()); expect(answers().map(button => button.getAttribute('aria-pressed'))).toEqual(['false', 'true']); expect($<HTMLTextAreaElement>('textarea').value).toBe('Slow');
    send().click(); update(); expect(state.sent).toEqual([{ helpful: false, comment: 'Slow' }]);
    update({ status: 'loading' }); expect($('.hw-error')).toBeNull();
  });

  it('[FEEDBACK-10] the thanks replace the question, the answers and the step; they take the focus of a control that goes, and otherwise the status element says them', () => {
    const { update } = page(`<button id="other">Other</button><hw-feedback ${sending} ${withReasons} [value]="value" [status]="status"><p id="own">1,284 answers</p></hw-feedback>`, { value: answered, status: 'loading' as Status });
    const element = live(); send().focus(); update({ status: 'success' });
    expect($('.hw-feedback').firstElementChild).toBe(thanks()); expect(markup(thanks())).toBe(packaged); expect(document.activeElement).toBe(thanks());
    expect($$('.hw-feedback button, .hw-feedback textarea, .hw-feedback input')).toEqual([]); expect($('.hw-feedback').hasAttribute('aria-labelledby')).toBe(false);
    expect(live()).toBe(element); expect(element.textContent).toBe(''); expect($('#own').textContent).toBe('1,284 answers'); expect($$('.hw-feedback-success')).toHaveLength(1);
    // The next answer: the question is back, and the focus stands on the first answer.
    update({ status: 'idle' }); expect(thanks()).toBeNull(); expect(document.activeElement).toBe(answers()[0]); expect($('.hw-feedback > p').textContent).toBe('Was this page helpful?'); expect($('.hw-feedback').getAttribute('aria-labelledby')).toBe($('.hw-feedback > p').id);
    $('#other').focus(); update({ status: 'loading' }); update({ status: 'success' });
    expect(document.activeElement).toBe($('#other')); expect(live()).toBe(element); expect(contentOf(element).map(node => markup(node as Element))).toEqual([packaged]); expect($$('.hw-feedback-success')).toHaveLength(1);
    update({ status: 'idle' }); expect(document.activeElement).toBe($('#other')); expect(element.textContent).toBe('');
  });

  it('[FEEDBACK-11] without a status the thanks come right after the report, once', () => {
    const { state, update } = page(`<hw-feedback ${sending} [status]="status" (feedback)="sent.push($event)" />`, { status: undefined as Status | undefined, sent: [] as Value[] });
    expect($('.hw-feedback').hasAttribute('data-status')).toBe(false);
    answers()[0]!.click(); update(); send().focus(); send().click(); update();
    expect(state.sent).toEqual([{ helpful: true, comment: '' }]); expect(document.activeElement).toBe(thanks()); expect($('.hw-feedback').dataset['status']).toBe('success'); expect(answers()).toEqual([]);
    // From here on the application says where the answer is.
    update({ status: 'idle' }); expect(answers()).toHaveLength(2); update({ status: undefined }); expect(answers()).toHaveLength(2);
  });

  it('[TEXT-01] the texts for sending and failing are asked for while their status is shown, and the common one comes from the page as well', async () => {
    const warnings = missingTextWarnings(), named = () => warnings.map(warning => /requires "(\w+)"/.exec(warning)?.[1]);
    const { update } = page(`<hw-feedback ${texts} [value]="{helpful: true, comment: ''}" [status]="status" />`, { status: 'idle' as Status }); expect(warnings).toEqual([]);
    update({ status: 'loading' }); expect(named()).toEqual(['loadingMessage']); expect(states(send())).toEqual(['true', 'true', null]);
    update({ status: 'error' }); expect(named()).toEqual(['loadingMessage', 'errorMessage']); expect($('.hw-error')).toBeNull();
    TestBed.resetTestingModule(); TestBed.configureTestingModule({ providers: [provideHawiyah({ texts: { loadingMessage: 'Working' } })] });
    page(`<hw-feedback ${texts} status="loading" />`); expect(await said()).toBe('Working');
  });

  it('[FEEDBACK-12] the root says the look of the answers only where it is not that of a text', () => {
    page(['', 'choiceVariant="text"', 'choiceVariant="icon"', 'choiceVariant="icon-text"'].map(variant => `<hw-feedback ${texts} ${variant} />`).join(''));
    expect($$('.hw-feedback').map(group => group.getAttribute('data-choice-variant'))).toEqual([null, null, 'icon', 'icon-text']);
  });
});
