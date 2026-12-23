// The four adapters render the same steps, so their tests run the same cases: each one mounts Stepper and StepProgress in its own way.
import { resetTextWarnings } from '@hawiyah/core';
import { expect, it, vi } from 'vitest';

export interface StepsItem { value: string; label: string; description?: string; status?: 'complete' | 'current' | 'upcoming' | 'error'; href?: string; selectable?: boolean }
export interface StepsProps {
  items?: readonly StepsItem[]; current?: string; activeIndex?: number;
  errorLabel?: string; formatValue?: (value: number) => string;
  orientation?: 'horizontal' | 'vertical'; labelPlacement?: 'end' | 'bottom';
  /** Of StepProgress alone. */
  getProgressLabel?: (position: number, total: number, complete: boolean) => string;
  getPreviousLabel?: (item: { label: string }) => string; getNextLabel?: (item: { label: string }) => string; describedby?: string;
  /** The application listens to the choice of the reader. */
  listens?: boolean;
}
export interface StepsView {
  root: Element;
  /** The steps that the component reported, in their order. */
  chosen: string[];
  /** Does something as the reader would, and waits until the adapter has answered. */
  act(run: () => void): Promise<void>;
  /** The application moves on to another step. */
  go(current: string): Promise<void>;
}
export type MountSteps = (props: StepsProps) => Promise<StepsView>;
export const stepTexts = { label: 'Application progress', completeLabel: 'Completed', upcomingLabel: 'Not started' };
export const placeText = (position: number, total: number) => `Step ${position} of ${total}`;
export const stepItems: readonly StepsItem[] = [
  { value: 'account', label: 'Account' }, { value: 'details', label: 'Details', selectable: false }, { value: 'files', label: 'Files', description: 'One PDF each' },
  { value: 'review', label: 'Review' }, { value: 'send', label: 'Send', selectable: true },
];
const linked = stepItems.map(item => ({ ...item, href: `#${item.value}` }));
const wrong = stepItems.map(item => item.value === 'files' ? { ...item, status: 'error' as const } : item);
const arabicDigits = (value: number) => new Intl.NumberFormat('ar-SA-u-nu-arab').format(value);

const steps = ({ root }: StepsView) => [...root.querySelectorAll<HTMLElement>('ol.hw-stepper > li.hw-step')];
/** Each step as the element that holds its name, with everything it says; "current" stands where the aria-current is. */
const outline = (view: StepsView) => steps(view).map(step => {
  const mark = (element: Element) => element.getAttribute('aria-current') === 'step' ? 'current ' : '', [name] = step.children;
  return `${mark(step)}li > ${mark(name!)}${name!.localName}${name!.className && `.${name!.className}`}: ${[...step.children].filter(part => !part.matches('.hw-hint')).map(part => part.textContent).join('')}`;
});
const control = (view: StepsView, label: string) => [...view.root.querySelectorAll<HTMLElement>('ol.hw-stepper .hw-step-trigger')].find(element => element.textContent!.startsWith(label))!;
const states = (view: StepsView) => steps(view).map(step => step.dataset.state);
const numbers = (view: StepsView) => steps(view).map(step => step.getAttribute('data-hw-step-number'));
/** The missing texts that a component reports while `run` mounts it. */
async function reports(run: () => Promise<unknown>): Promise<string[]> {
  resetTextWarnings(); const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try { await run(); return warn.mock.calls.map(([message]) => String(message)).filter(message => message.startsWith('Hawiyah:')); } finally { warn.mockRestore(); resetTextWarnings(); }
}

export function stepperCases(mount: MountSteps): void {
  it('[stepper-controls] a name is a link or a button where the reader can go: to a complete step, and to an upcoming one that allows it', async () => {
    const plain = await mount({ items: stepItems, current: 'files' });
    expect(outline(plain)).toEqual(['li > span: Account Completed', 'li > span: Details Completed', 'current li > span: Files', 'li > span: Review Not started', 'li > span: Send Not started']);
    const action = await mount({ items: stepItems, current: 'files', listens: true });
    expect(outline(action)).toEqual(['li > button.hw-step-trigger: Account Completed', 'li > span: Details Completed', 'li > current button.hw-step-trigger: Files', 'li > span: Review Not started', 'li > button.hw-step-trigger: Send Not started']);
    expect(control(action, 'Account').getAttribute('type')).toBe('button');
    const links = await mount({ items: linked, current: 'files' });
    expect(outline(links)).toEqual(['li > a.hw-step-trigger: Account Completed', 'li > span: Details Completed', 'li > current a.hw-step-trigger: Files', 'li > span: Review Not started', 'li > a.hw-step-trigger: Send Not started']);
    expect(control(links, 'Account').getAttribute('href')).toBe('#account');
    for (const view of [plain, action, links]) {
      expect(states(view)).toEqual(['complete', 'complete', 'current', 'upcoming', 'upcoming']);
      expect(steps(view)[2]!.querySelector('p.hw-hint')!.parentElement).toBe(steps(view)[2]); expect(view.root.querySelector('[tabindex], [aria-disabled]')).toBeNull();
    }
  });

  it('[stepper-select] a choice is reported once and moves nothing until the application answers, and the current step reports nothing', async () => {
    const view = await mount({ items: stepItems, current: 'files', listens: true }), account = control(view, 'Account'); account.focus();
    await view.act(() => account.click()); expect(view.chosen).toEqual(['account']); expect(outline(view)[2]).toBe('li > current button.hw-step-trigger: Files');
    await view.act(() => control(view, 'Files').click()); expect(view.chosen).toEqual(['account']);
    await view.go('account'); expect(outline(view)).toEqual(['li > current button.hw-step-trigger: Account', 'li > span: Details Not started', 'li > span: Files Not started', 'li > span: Review Not started', 'li > button.hw-step-trigger: Send Not started']);
    // The step that the reader pressed is the same button still, with the focus on it.
    expect(document.activeElement).toBe(account); expect(account.isConnected).toBe(true); await view.act(() => control(view, 'Send').click()); expect(view.chosen).toEqual(['account', 'send']);
  });

  it('[stepper-select] of a link a plain press is reported, one that opens the address elsewhere is not', async () => {
    const view = await mount({ items: linked, current: 'files', listens: true }), press = (label: string, init: MouseEventInit) => view.act(() => { control(view, label).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init })); });
    for (const key of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey'] as const) await press('Account', { [key]: true });
    await press('Files', {}); expect(view.chosen).toEqual([]); await press('Account', {}); expect(view.chosen).toEqual(['account']); history.replaceState(null, '', location.pathname);
  });

  it('[stepper-error] a step can need attention and be the current one at once, and its text is required', async () => {
    const here = await mount({ items: wrong, current: 'files', errorLabel: 'Needs correction' });
    expect(states(here)).toEqual(['complete', 'complete', 'error', 'upcoming', 'upcoming']); expect(outline(here)[2]).toBe('current li > span: Files Needs correction');
    const past = await mount({ items: wrong, current: 'review', errorLabel: 'Needs correction', listens: true });
    expect(states(past)).toEqual(['complete', 'complete', 'error', 'current', 'upcoming']); expect(outline(past).slice(2, 4)).toEqual(['li > button.hw-step-trigger: Files Needs correction', 'li > current button.hw-step-trigger: Review']);
    const missing = await reports(async () => { const view = await mount({ items: wrong, current: 'files' }); expect(outline(view)[2]).toBe('current li > span: Files'); });
    expect(missing).toHaveLength(1); expect(missing[0]).toMatch(/requires "errorLabel" when a step has the status error/); expect(await reports(() => mount({ items: stepItems, current: 'files' }))).toEqual([]);
  });

  it('[stepper-digits] the markers print the numbers as the application writes them, and count by themselves without it', async () => {
    expect(numbers(await mount({ items: stepItems, current: 'files', formatValue: arabicDigits }))).toEqual(['١', '٢', '٣', '٤', '٥']);
    expect(numbers(await mount({ items: stepItems, current: 'files' }))).toEqual([null, null, null, null, null]);
  });

  it('[stepper-layout] the list says that its steps stand below each other or that the names stand under the markers, and nothing else', async () => {
    const layout = async (props: StepsProps) => { const list = (await mount({ items: stepItems, ...props })).root.querySelector('ol')!; return [list.getAttribute('data-orientation'), list.getAttribute('data-label-placement')]; };
    expect(await layout({ orientation: 'vertical' })).toEqual(['vertical', null]); expect(await layout({ labelPlacement: 'bottom' })).toEqual([null, 'bottom']);
    expect(await layout({ orientation: 'horizontal', labelPlacement: 'end' })).toEqual([null, null]); expect(await layout({})).toEqual([null, null]);
  });
}

export function stepProgressCases(mount: MountSteps): void {
  const texts = { getPreviousLabel: (item: { label: string }) => `Previous: ${item.label}`, getNextLabel: (item: { label: string }) => `Next: ${item.label}` };
  const lines = ({ root }: StepsView) => [...root.querySelector('.hw-stepper-summary')!.children].map(line => `${line.className || line.localName}: ${line.textContent}`);
  it('[step-progress-context] the summary holds the place, the name and the description of the step and its neighbours, each only with a text', async () => {
    const view = await mount({ items: linked, current: 'files', ...texts });
    expect(lines(view)).toEqual(['hw-stepper-position: Step 3 of 5', 'strong: Files', 'hw-stepper-description: One PDF each', 'hw-stepper-previous: Previous: Details', 'hw-stepper-next: Next: Review']);
    expect(view.root.querySelector('[role=group] :is(a, button)')).toBeNull();
    await view.go('account'); expect(lines(view)).toEqual(['hw-stepper-position: Step 1 of 5', 'strong: Account', 'hw-stepper-next: Next: Details']);
    await view.go('send'); expect(lines(view)).toEqual(['hw-stepper-position: Step 5 of 5', 'strong: Send', 'hw-stepper-previous: Previous: Review']);
    expect(lines(await mount({ items: stepItems, current: 'files' }))).toEqual(['hw-stepper-position: Step 3 of 5', 'strong: Files', 'hw-stepper-description: One PDF each']);
  });

  it('[step-progress-complete] the text of the place knows the end from the last step', async () => {
    const getProgressLabel = (position: number, total: number, complete: boolean) => complete ? 'All steps are done' : placeText(position, total);
    expect(lines(await mount({ items: stepItems, activeIndex: 4, getProgressLabel }))).toEqual(['hw-stepper-position: Step 5 of 5', 'strong: Send']);
    expect(lines(await mount({ items: stepItems, activeIndex: 5, getProgressLabel }))).toEqual(['hw-stepper-position: All steps are done']);
  });

  it('[step-progress-controls] the steps are links or buttons in the list alone, and a choice is reported once', async () => {
    const view = await mount({ items: stepItems, current: 'files', listens: true, ...texts });
    expect(outline(view)[0]).toBe('li > button.hw-step-trigger: Account Completed'); expect(view.root.querySelectorAll('button')).toHaveLength(3); expect(view.root.querySelector('[role=group] button')).toBeNull();
    await view.act(() => control(view, 'Account').click()); await view.act(() => control(view, 'Files').click()); expect(view.chosen).toEqual(['account']);
    await view.go('account'); expect(lines(view)[1]).toBe('strong: Account'); expect(outline(view)[0]).toBe('li > current button.hw-step-trigger: Account');
    expect((await mount({ items: stepItems, current: 'files' })).root.querySelector('button')).toBeNull();
  });

  it('[step-progress-error] a current step that needs attention says so in both views, and a missing text is reported once', async () => {
    const view = await mount({ items: wrong, current: 'files', errorLabel: 'Needs correction' });
    expect(outline(view)[2]).toBe('current li > span: Files Needs correction'); expect(lines(view)[1]).toBe('strong: Files Needs correction'); expect(view.root.querySelector('strong > span.hw-stepper-error')!.textContent).toBe(' Needs correction');
    const missing = await reports(async () => { const bare = await mount({ items: wrong, current: 'files' }); expect(lines(bare)[1]).toBe('strong: Files'); expect(bare.root.querySelector('.hw-stepper-error')).toBeNull(); });
    expect(missing).toHaveLength(1); expect(missing[0]).toMatch(/^Hawiyah: (?:StepProgress|hw-step-progress) requires "errorLabel" when a step has the status error/);
  });

  it('[step-progress-digits] the markers and the ring print the numbers as the application writes them', async () => {
    const view = await mount({ items: stepItems, current: 'files', formatValue: arabicDigits }); expect(numbers(view)).toEqual(['١', '٢', '٣', '٤', '٥']); expect(view.root.querySelector('.hw-stepper-ring')!.textContent).toBe('٣/٥');
  });

  it('[step-progress-described] a description belongs to the list and to the group, one of which is shown, and not to the box around them', async () => {
    const { root } = await mount({ items: stepItems, current: 'files', describedby: 'about' });
    expect([...root.querySelectorAll('[aria-describedby]')].map(element => element.className)).toEqual(['hw-stepper', 'hw-stepper-mobile']); expect(root.matches('[aria-describedby]')).toBe(false);
  });
}
