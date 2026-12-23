import type { StepProgressItem } from '@hawiyah/core';
import { createCleanup, getStepProgressState, hasText } from '@hawiyah/core/internal';
import { nameRoot, named, ownText, remember, required, requireText, templated, text } from './dom.js';
import { bindSettings } from './provider.js';
import { bindStepper } from './stepper.js';

/** One authored li.hw-step: `value` is its data-hw-value and `label` the text of its first element, or its own text without one. */
export interface StepProgressStep extends StepProgressItem { label: string }
/** Texts fall back to `data-hw-*` attributes on the root. */
export interface StepProgressOptions {
  /** Value of the current step (data-hw-value on its li). Without it and activeIndex the authored aria-current step is current. */
  current?: string;
  /** Zero-based active step. -1 = not started; step count = complete. Overrides current. */
  activeIndex?: number;
  /** Accessible name of the list and of the group of the radial view (data-hw-label), used where the markup has none. Required. */
  label?: string;
  /** Visually hidden state text of a complete step (data-hw-complete-label). Required. */
  completeLabel?: string;
  /** Visually hidden state text of an upcoming step (data-hw-upcoming-label). Required. */
  upcomingLabel?: string;
  /** Text of the place in the sequence (template data-hw-progress-label with {position} and {total}). Required. */
  getProgressLabel?: string | ((position: number, total: number) => string);
  /** Text for the step after the current one (template data-hw-next-label with {label} and {value}). Not rendered on the last step. */
  getNextLabel?: string | ((item: StepProgressStep) => string);
  /** Prints the two numbers inside the decorative ring; as given without it. */
  formatValue?: (value: number) => string;
}
export interface StepProgressController {
  /** Value of the current step; undefined before the first step and once all are complete. */
  readonly current: string | undefined;
  /** Zero-based current step; -1 = not started, step count = complete. */
  readonly activeIndex: number;
  /** Makes the step with this value current. An unknown value means not started. */
  setCurrent(value: string): void;
  setActiveIndex(index: number): void;
  /** Reads the steps again after the markup changed. The current step stays current, also when its place changed. */
  refresh(): void;
  destroy(): void;
}

/** The label is not the state text that Stepper adds to a step, nor the hint. */
function labelOf(step: Element): string {
  const element = [...step.children].find(child => !child.matches('[data-hw-step-status], .hw-hint'));
  return (element ? element.textContent : [...step.childNodes].map(node => node.nodeType === 3 ? node.textContent : '').join(''))?.trim() ?? '';
}

/** Keeps the Stepper list and the radial view of an authored .hw-stepper-responsive on the same step. It adds no navigation. */
export function createStepProgress(root: HTMLElement, options: StepProgressOptions = {}): StepProgressController {
  const list = required<HTMLOListElement>(root, '.hw-stepper'), group = required<HTMLElement>(root, '.hw-stepper-mobile');
  const ring = required<HTMLElement>(group, '.hw-stepper-ring'), summary = required<HTMLElement>(group, '.hw-stepper-summary');
  const scope = createCleanup();
  const steps = (): StepProgressStep[] => [...list.querySelectorAll<HTMLElement>(':scope > li.hw-step')].map(step => {
    const { hwValue, status } = step.dataset;
    return { value: hwValue ?? '', label: labelOf(step), status: status === 'complete' || status === 'current' || status === 'upcoming' ? status : undefined };
  });
  const indexOf = (value: string) => steps().findIndex(step => step.value === value);
  // The list keeps its own attributes when it has them. A missing text is reported once, also for the list.
  bindSettings(scope, root, 'StepProgress');
  const given = (name: 'label' | 'completeLabel' | 'upcomingLabel') => { const own = ownText(root, name, options[name]); return hasText(own) ? own : text(list, name); };
  const label = given('label');
  if (!named(list)) requireText('StepProgress', 'label', label);
  requireText('StepProgress', 'completeLabel', given('completeLabel')); requireText('StepProgress', 'upcomingLabel', given('upcomingLabel'));
  remember(scope, group, ['role', 'aria-label']); remember(scope, ring, ['aria-hidden', 'style']);
  if (!group.hasAttribute('role')) group.setAttribute('role', 'group');
  if (!ring.hasAttribute('aria-hidden')) ring.setAttribute('aria-hidden', 'true');
  nameRoot(group, 'StepProgress', label);

  const progressLabel = templated(root, 'getProgressLabel', options.getProgressLabel, (position, total) => ({ position, total }));
  const nextLabel = templated(root, 'getNextLabel', options.getNextLabel, item => ({ label: item.label, value: item.value }));
  const print = options.formatValue ?? String;
  const restore = (element: Element) => { const nodes = [...element.childNodes]; scope.add(() => element.replaceChildren(...nodes)); };
  // The three texts of the summary: an authored element is filled, a missing one is created, and one without text is taken out until it has some.
  restore(summary); restore(ring);
  const part = (selector: string, tag: 'p' | 'strong', className?: string) => {
    let element = summary.querySelector<HTMLElement>(`:scope > ${selector}`);
    if (element) restore(element);
    else { element = summary.ownerDocument.createElement(tag); if (className) element.className = className; }
    return element;
  };
  const parts = [part('.hw-stepper-position', 'p', 'hw-stepper-position'), part('strong', 'strong'), part('.hw-stepper-next', 'p', 'hw-stepper-next')];

  const requested = options.activeIndex ?? (options.current === undefined ? undefined : indexOf(options.current));
  const stepper = bindStepper(list, { activeIndex: requested, label, get completeLabel() { return given('completeLabel'); }, get upcomingLabel() { return given('upcomingLabel'); } }, 'StepProgress');
  scope.add(() => stepper.destroy());
  const state = () => getStepProgressState(steps(), undefined, stepper.activeIndex);
  // The value of the step at stepper.activeIndex, by which refresh() finds it again.
  let active: string | undefined;
  const render = () => {
    active = steps()[stepper.activeIndex]?.value;
    const { position, total, progress, current, next } = state();
    ring.style.setProperty('--hw-step-progress', `${progress}%`);
    ring.textContent = `${print(position)}/${print(total)}`;
    const place = progressLabel(position, total);
    const texts = [requireText('StepProgress', 'getProgressLabel', place) ? place : undefined, current?.label, next && nextLabel(next)];
    let previous: Element | undefined;
    parts.forEach((element, index) => {
      const value = texts[index];
      if (!value) { element.remove(); return; }
      if (element.textContent !== value) element.textContent = value;
      if (element.parentNode !== summary) { if (previous) previous.after(element); else summary.prepend(element); }
      previous = element;
    });
  };
  render();
  const setActiveIndex = (index: number) => { if (!scope.destroyed) { stepper.setActiveIndex(index); render(); } };
  return {
    get current() { return state().current?.value; },
    get activeIndex() { return state().index; },
    setCurrent: value => setActiveIndex(indexOf(value)),
    setActiveIndex,
    refresh() { const moved = active ? indexOf(active) : -1; setActiveIndex(moved >= 0 ? moved : Math.min(stepper.activeIndex, steps().length)); },
    destroy: () => scope.destroy(),
  };
}
