import type { StepProgressItem } from '@hawiyah/core';
import { createCleanup, getStepControl, getStepStates, isStepChosen, warnInDevelopment } from '@hawiyah/core/internal';
import { buttonType, emit, eventElement, nameRoot, requireText, text } from './dom.js';
import { bindSettings } from './provider.js';

export interface StepperOptions {
  /** Zero-based active step. -1 = not started; step count = complete. */
  activeIndex?: number;
  /** Accessible name of the list (data-hw-label), used only when the list has no aria-label or aria-labelledby. Required. */
  label?: string;
  /** Visually hidden state text of a complete step (data-hw-complete-label). Required. */
  completeLabel?: string;
  /** Visually hidden state text of an upcoming step (data-hw-upcoming-label). Required. */
  upcomingLabel?: string;
  /** Visually hidden state text of a step with an error (data-hw-error-label). Required with such a step. */
  errorLabel?: string;
  /** Prints the number in the marker of a step, for example with the digits of the page; as given without it. */
  formatValue?: (value: number) => string;
  /** The reader chose a complete step, or an upcoming one with data-hw-selectable="true"; `value` is the data-hw-value of the step
   * (also as hw:change detail {stepSelect}). With it the names of those steps and of the current one become buttons; a button or a
   * link with the class hw-step-trigger in the markup does the same for its step. The page answers with setActiveIndex. */
  onStepSelect?: (value: string) => void;
}
export interface StepperController {
  readonly activeIndex: number;
  setActiveIndex(index: number): void;
  /** Re-read direct children and explicit data-status overrides after markup changes. */
  refresh(): void;
  destroy(): void;
}

/** The name of a step: its first element that is neither the state text nor the description. */
export const nameOf = (step: Element) => [...step.children].find(child => !child.matches('[data-hw-step-status], .hw-hint')) as HTMLElement | undefined;
const isTrigger = (name: Element, tag: string) => name.localName === tag && name.classList.contains('hw-step-trigger');

/** Updates existing semantic list items and says which steps the reader can go to. It moves nothing by itself. */
export function createStepper(element: HTMLOListElement, options: StepperOptions = {}): StepperController {
  return bindStepper(element, options, 'Stepper', value => { emit<'Stepper'>(element, { stepSelect: value }); options.onStepSelect?.(value); });
}

/** createStepper for a component that holds a Stepper: `owner` is the name under which a missing text is reported, once, and `report`
 * sends the step that the reader chose. Not exported from the package. */
export function bindStepper(element: HTMLOListElement, options: StepperOptions, owner: string, report: (value: string) => void): StepperController {
  const saved = new Map<HTMLElement, Map<string, string | null>>();
  const scope = createCleanup(); bindSettings(scope, element, owner, () => refresh());
  const steps = () => Array.from(element.children).filter((child): child is HTMLLIElement => child.tagName === 'LI' && child.classList.contains('hw-step'));
  const remember = (node: HTMLElement, names: readonly string[]) => {
    if (!saved.has(node)) saved.set(node, new Map(names.map(name => [name, node.getAttribute(name)])));
  };
  remember(element, ['aria-label', 'data-active-index']);
  // The texts of the states: destroy() gives an authored one its text and its place back and removes one that was made here.
  const authoredStatus = new Map<HTMLElement, { value: string | null; parent: Node; next: Node | null }>(), madeStatus = new Set<HTMLElement>();
  // The name of a step is plain text or a control, so its content moves between the authored element and one that is made for the other form.
  const names = new Map<HTMLElement, { authored: HTMLElement; shown: HTMLElement; made?: HTMLElement }>();
  scope.add(() => {
    madeStatus.forEach(status => status.remove());
    names.forEach(({ authored, shown }) => { if (shown !== authored) { authored.append(...shown.childNodes); shown.replaceWith(authored); } });
    authoredStatus.forEach(({ value, parent, next }, status) => { status.textContent = value; parent.insertBefore(status, next?.parentNode === parent ? next : null); });
    saved.forEach((attributes, node) => attributes.forEach((value, name) => value === null ? node.removeAttribute(name) : node.setAttribute(name, value)));
  });
  /** Shows the name of a step as a link, as a button or as plain text, and returns the element that holds it. */
  const showName = (step: HTMLElement, state: StepProgressItem['status']) => {
    const found = nameOf(step); let name = names.get(step);
    if (!found) { if (options.onStepSelect) warnInDevelopment(`${owner}\u0000hw-step`, `Hawiyah: ${owner} needs an element, such as a span, around the name of a step that the reader can go to.`); return {}; }
    if (found !== name?.shown) { names.set(step, name = { authored: found, shown: found }); if (isTrigger(found, 'button')) buttonType(scope, found); }
    const { authored, shown } = name, { hwSelectable } = step.dataset;
    const control = getStepControl({ href: isTrigger(authored, 'a') ? authored.getAttribute('href') : undefined, selectable: hwSelectable === undefined ? undefined : hwSelectable !== 'false' }, state!, isTrigger(authored, 'button') || !!options.onStepSelect);
    if (control ? isTrigger(authored, control === 'link' ? 'a' : 'button') : !authored.classList.contains('hw-step-trigger')) name.shown = authored;
    else {
      const tag = control ? 'button' : 'span';
      if (name.made?.localName !== tag) { name.made = step.ownerDocument.createElement(tag); if (control) { name.made.className = 'hw-step-trigger'; name.made.setAttribute('type', 'button'); } }
      name.shown = name.made;
    }
    if (name.shown !== shown) { name.shown.append(...shown.childNodes); shown.replaceWith(name.shown); }
    return { name: name.shown, control };
  };
  /** Steps whose data-state="error" was written here, for a data-status. Any other one is the author's. */
  const marked = new Set<HTMLElement>();
  const statusOf = (step: HTMLElement): StepProgressItem['status'] => {
    const { status, state } = step.dataset;
    if (status === 'complete' || status === 'current' || status === 'upcoming' || status === 'error') { if (status === 'error') marked.add(step); else marked.delete(step); return status; }
    return state === 'error' && !marked.delete(step) ? state : undefined;
  };
  const declared = element.getAttribute('data-active-index');
  let activeIndex = options.activeIndex ?? (declared !== null && declared.trim() !== '' ? Number(declared) : steps().findIndex(step => step.dataset.state === 'current' || [step, nameOf(step)].some(node => node?.getAttribute('aria-current') === 'step')));
  const refresh = () => {
    if (scope.destroyed) return;
    const items = steps();
    activeIndex = Number.isInteger(activeIndex) && activeIndex >= -1 && activeIndex <= items.length ? activeIndex : -1;
    element.dataset.activeIndex = String(activeIndex);
    nameRoot(element, owner, text(element, 'label', options.label));
    const states = getStepStates(items.map(step => ({ value: step.dataset.hwValue ?? '', status: statusOf(step) })), undefined, activeIndex);
    items.forEach((step, index) => {
      const { status: state, current } = states[index]!;
      remember(step, ['data-state', 'aria-current', 'data-hw-step-number']);
      const { name, control } = showName(step, state);
      if (name && names.get(step)!.authored === name) remember(name, ['aria-current']);
      step.dataset.state = state;
      if (options.formatValue) step.dataset.hwStepNumber = options.formatValue(index + 1);
      for (const node of [step, name]) if (node) { if (current && (node === name) === !!control) node.setAttribute('aria-current', 'step'); else node.removeAttribute('aria-current'); }
      const input = state === 'complete' ? 'completeLabel' : state === 'upcoming' ? 'upcomingLabel' : state === 'error' ? 'errorLabel' : undefined;
      const value = input && text(element, input, options[input]);
      const wanted = input && requireText(owner, input, value, input === 'errorLabel' ? 'a step has the status error' : undefined) ? ` ${value}` : undefined;
      let status = step.querySelector<HTMLElement>(':scope > [data-hw-step-status], :scope > * > [data-hw-step-status]');
      if (status && !madeStatus.has(status) && !authoredStatus.has(status)) authoredStatus.set(status, { value: status.textContent, parent: status.parentNode!, next: status.nextSibling });
      if (wanted === undefined) {
        if (status && madeStatus.delete(status)) status.remove(); else if (status) status.textContent = '';
        return;
      }
      if (!status) { status = step.ownerDocument.createElement('span'); status.className = 'hw-sr-only'; status.dataset.hwStepStatus = ''; madeStatus.add(status); }
      if (status.textContent !== wanted) status.textContent = wanted;
      // Inside a control the state belongs to its name; else it follows the name.
      if (control) { if (status.parentNode !== name) name.append(status); }
      else if (name) { if (status.previousElementSibling !== name) name.after(status); }
      else if (status.parentNode !== step) step.insertBefore(status, step.querySelector(':scope > .hw-hint'));
    });
  };
  refresh();
  scope.listen(element, 'click', event => {
    const name = eventElement(event)?.closest<HTMLElement>('.hw-step-trigger'), step = steps().find(item => item === name?.parentElement);
    if (!name || !step || !isStepChosen(event as MouseEvent, name.localName === 'a' ? 'link' : 'button', name.getAttribute('aria-current') === 'step')) return;
    const { hwValue } = step.dataset;
    if (hwValue) report(hwValue);
    else if (name.localName === 'button') warnInDevelopment(`${owner}\u0000data-hw-value`, `Hawiyah: ${owner} found a step without data-hw-value, so the choice of the reader is not reported.`);
  });
  return {
    get activeIndex() { return activeIndex; },
    setActiveIndex(index) { if (!scope.destroyed) { activeIndex = index; refresh(); } },
    refresh,
    destroy: () => scope.destroy(),
  };
}
