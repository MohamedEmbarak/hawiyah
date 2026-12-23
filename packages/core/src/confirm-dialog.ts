// What a ConfirmDialog does alike in the four adapters, beside what createModal does for every dialog.
import { createCleanup } from './cleanup.js';
import type { FocusTarget } from './dialog.js';
import type { HeadingLevel } from './heading.js';
import type { IconName } from './icons.js';
import { observeReadonlyChoice } from './readonly-choice.js';
import { observeReadonlySelect } from './readonly-select.js';
import type { toneIcons } from './tone-icons.js';

/** A question that the application asks from code, with the inputs of the component. */
export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel: string;
  /** Without it the dialog has one button. */
  cancelLabel?: string;
  tone?: keyof typeof toneIcons;
  icon?: IconName | false;
  headingLevel?: HeadingLevel;
  finalFocus?: FocusTarget;
}

/** The answer that the application waits for. One question is open at a time: the next one answers it with `false`. */
export interface ConfirmQuestion {
  readonly open: boolean;
  /** Calls `show` and waits for the answer. On a server nothing is shown, and the answer is `false`. */
  ask(show: () => void): Promise<boolean>;
  /** Without an open question nothing happens. */
  answer(confirmed: boolean): void;
}
export function createConfirmQuestion(): ConfirmQuestion {
  let waiting: ((confirmed: boolean) => void) | undefined;
  const answer = (confirmed: boolean) => { const resolve = waiting; waiting = undefined; resolve?.(confirmed); };
  return {
    get open() { return waiting !== undefined; }, answer,
    ask(show) {
      answer(false);
      if (typeof document === 'undefined') return Promise.resolve(false);
      const answered = new Promise<boolean>(resolve => { waiting = resolve; });
      show(); return answered;
    },
  };
}

/** What takes the first focus: the button that confirms. Before an action that cannot be taken back it is the button beside
 * it, so that a key pressed by habit destroys nothing. */
export function getConfirmFocus(dialog: HTMLElement, tone: string | undefined): HTMLElement | null {
  const buttons = [...dialog.querySelectorAll<HTMLElement>('.hw-dialog-footer > .hw-button')].filter(button => button.closest('dialog') === dialog);
  return buttons.at(tone === 'danger' ? 0 : -1) ?? null;
}

/** Keeps the fields in `area` as they are while the application works with their values. They stay in the tab order and can be
 * read and copied, and the one with the focus keeps it. The returned function gives them back. */
export function holdFields(area: HTMLElement): () => void {
  const scope = createCleanup();
  for (const field of area.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input, textarea, select')) {
    // HTML has no read-only state for a select, and none that a checkbox or a radio button would follow.
    const select = field.localName === 'select', name = select ? 'data-hw-readonly' : 'readonly';
    if (field.getAttribute(name) === (select ? 'true' : '')) continue;
    const held = field.getAttribute(name); field.setAttribute(name, select ? 'true' : '');
    scope.add(() => { if (held === null) field.removeAttribute(name); else field.setAttribute(name, held); });
    if (select) scope.add(observeReadonlySelect(field as HTMLSelectElement).destroy);
    else if (field.type === 'checkbox' || field.type === 'radio') scope.add(observeReadonlyChoice(field as HTMLInputElement).destroy);
  }
  return scope.destroy;
}
